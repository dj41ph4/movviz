import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import { getUserById, getUserByUsername, updateUser } from "@/lib/auth/store";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { validateLocalCredentials } from "@/lib/auth/localCredentials";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

/**
 * Admin only: give an account — a Plex one included — the pseudo and
 * password it could set itself in Profile › Sign-in methods, so it can sign
 * in without Plex. Same record, same data, same Plex link (Plex sign-in
 * finds the account by its Plex id, untouched); only `username` and
 * `passwordHash` change. Same rules as the profile, minus the current
 * password: for an account that already has one, a new password is
 * optional (renaming only).
 */
export async function POST(req: NextRequest, { params }: Ctx) {
  const admin = requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const { id } = await params;
  const target = getUserById(id);
  if (!target) return NextResponse.json({ error: "not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const username = String(body.username ?? "").trim();
  const password = String(body.password ?? "");

  const error = validateLocalCredentials({
    user: target,
    username,
    password,
    currentPassword: "",
    findByUsername: getUserByUsername,
    verifyPassword,
    byAdmin: true,
  });
  if (error) return NextResponse.json({ error }, { status: error === "username_taken" ? 409 : 400 });

  updateUser(id, {
    username,
    ...(password ? { passwordHash: hashPassword(password) } : {}),
  });
  return NextResponse.json({ ok: true, username, hasPassword: !!(password || target.passwordHash) });
}
