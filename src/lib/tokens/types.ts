import type { KeyUsage } from "./scopes";

export interface ApiToken {
  id: string;
  userId: string;
  name: string;
  tokenHash: string;
  createdAt: number;
  lastUsedAt: number | null;
  /** What the key opens (see scopes.ts). Absent on keys created before usages: read as LEGACY_KEY_USAGES. */
  usages?: KeyUsage[];
  /** Epoch ms after which the key is refused. Absent / null = never expires. */
  expiresAt?: number | null;
}
