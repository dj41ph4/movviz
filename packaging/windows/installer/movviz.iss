; ============================================================================
;  Movviz - Windows installer (Inno Setup 6)
;
;  Produces a clean, user-friendly setup .exe that behaves like any pro app:
;    - installs the program under Program Files\Movviz
;    - stores data & settings under ProgramData\Movviz (the service data area)
;    - bundles a Node runtime + a service wrapper so nothing else is required
;    - registers the Movviz Windows service (auto-start at boot, auto-restart)
;    - adds Start Menu shortcuts + a proper uninstaller in Add/Remove Programs
;
;  Built by packaging/windows/installer/build.ps1 (stages files, then ISCC).
; ============================================================================

#ifndef AppVersion
  #define AppVersion "0.1.0"
#endif

#define AppName "Movviz"
#define AppPublisher "Movviz"
#define AppExeUrl "http://localhost:9810"
#define ServiceName "Movviz"

[Setup]
AppId={{7C3F2A10-9E4B-4F8A-A1D2-4B6E0C9F1A22}
AppName={#AppName}
AppVersion={#AppVersion}
AppVerName={#AppName} {#AppVersion}
AppPublisher={#AppPublisher}
DefaultDirName={autopf}\{#AppName}
DefaultGroupName={#AppName}
DisableProgramGroupPage=yes
DisableDirPage=auto
UninstallDisplayName={#AppName}
UninstallDisplayIcon={app}\movviz.ico
OutputDir=..\..\..\dist
OutputBaseFilename=Movviz-Setup-{#AppVersion}
SetupIconFile=movviz.ico
WizardStyle=modern
Compression=lzma2/max
SolidCompression=yes
ArchitecturesInstallIn64BitMode=x64compatible
ArchitecturesAllowed=x64compatible
PrivilegesRequired=admin
SetupLogging=yes
; updater\apply-update.ps1 stops Movviz itself, once every file is copied. Restart
; Manager must never stop the independent updater executing this installer.
CloseApplications=no
RestartApplications=no
; --- Data/settings live outside Program Files, like any pro app ---
UsePreviousAppDir=yes

[Languages]
Name: "french"; MessagesFile: "compiler:Languages\French.isl"
Name: "english"; MessagesFile: "compiler:Default.isl"
Name: "italian"; MessagesFile: "compiler:Languages\Italian.isl"
Name: "dutch"; MessagesFile: "compiler:Languages\Dutch.isl"
Name: "german"; MessagesFile: "compiler:Languages\German.isl"

[Dirs]
; Data directory (config, library index, logs) - the service data area.
Name: "{commonappdata}\{#AppName}"; Permissions: users-modify
Name: "{commonappdata}\{#AppName}\logs"; Permissions: users-modify

[InstallDelete]
; Only the staging folders of an earlier attempt. The installed program itself
; is never deleted here: Movviz keeps running while the new files are copied,
; and updater\apply-update.ps1 swaps the two afterwards, reversibly.
Type: filesandordirs; Name: "{app}\new"
Type: filesandordirs; Name: "{app}\new.next"

[Files]
; Bundled Node runtime.
Source: "stage\runtime\*"; DestDir: "{app}\new\runtime"; Flags: recursesubdirs ignoreversion
; Service manager (WinSW).
Source: "stage\service\*"; DestDir: "{app}\new\service"; Flags: recursesubdirs ignoreversion
; The application (Next.js standalone server + assets).
Source: "stage\app\*"; DestDir: "{app}\new\app"; Flags: recursesubdirs ignoreversion createallsubdirs
; Separate service: never delete its directory or replace its running wrapper.
; PowerShell uses the Windows runtime, independent from app/runtime payloads.
Source: "stage\updater\movviz-updater.exe"; DestDir: "{app}\updater"; Flags: onlyifdoesntexist
Source: "stage\updater\*.xml"; DestDir: "{app}\updater"; Flags: ignoreversion
Source: "stage\updater\*.ps1"; DestDir: "{app}\updater"; Flags: ignoreversion
; Icon + web shortcut.
Source: "movviz.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "Movviz.url"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\Movviz"; Filename: "{app}\Movviz.url"; IconFilename: "{app}\movviz.ico"
Name: "{group}\Uninstall Movviz"; Filename: "{uninstallexe}"
Name: "{autodesktop}\Movviz"; Filename: "{app}\Movviz.url"; IconFilename: "{app}\movviz.ico"; Tasks: desktopicon

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

; --- Uninstall: optional "delete personal data" confirmation -----------------
; All user data (libraries, history, downloads, settings) lives in ProgramData
; and survives an uninstall on purpose, so a reinstall restores everything.
; The uninstaller asks whether to erase it permanently via a native MsgBox
; whose DEFAULT answer is No — so the safe path (keep everything) is the one
; taken by any misclick or quick "Next > Next >" uninstall. A custom wizard
; page is NOT an option here: Inno Setup's uninstaller runtime does not
; support CreateInputOptionPage/CreateCustomPage (only the installer does),
; which crashed the uninstaller with "Cannot call CreateInputOptionPage".
[CustomMessages]
ApplyStatus=Starting the new version of Movviz...
ApplyRestored=The new version could not be installed. Your previous version of Movviz has been put back and is running again.%n%nDetails: %1
ApplyFailed=Movviz could not be started. Restart Windows, then run this installer again.%n%nDetails: %1
DataDeleteWarnText=All your personal data (libraries, history, downloads, settings) will be permanently deleted. Continue?

french.ApplyStatus=Démarrage de la nouvelle version de Movviz...
french.ApplyRestored=La nouvelle version n'a pas pu être installée. Votre version précédente de Movviz a été remise en place et fonctionne de nouveau.%n%nDétails : %1
french.ApplyFailed=Movviz n'a pas pu démarrer. Redémarrez Windows, puis relancez cet installeur.%n%nDétails : %1
french.DataDeleteWarnText=Toutes vos données personnelles (bibliothèques, historique, téléchargements, réglages) seront définitivement supprimées. Continuer ?

italian.ApplyStatus=Avvio della nuova versione di Movviz...
italian.ApplyRestored=Non è stato possibile installare la nuova versione. La versione precedente di Movviz è stata ripristinata ed è di nuovo in funzione.%n%nDettagli: %1
italian.ApplyFailed=Impossibile avviare Movviz. Riavvia Windows, poi esegui di nuovo questo programma di installazione.%n%nDettagli: %1
italian.DataDeleteWarnText=Tutti i tuoi dati personali (librerie, cronologia, download, impostazioni) verranno eliminati definitivamente. Continuare?

dutch.ApplyStatus=De nieuwe versie van Movviz wordt gestart...
dutch.ApplyRestored=De nieuwe versie kon niet worden geïnstalleerd. Uw vorige versie van Movviz is teruggezet en werkt weer.%n%nDetails: %1
dutch.ApplyFailed=Movviz kon niet worden gestart. Start Windows opnieuw op en voer dit installatieprogramma opnieuw uit.%n%nDetails: %1
dutch.DataDeleteWarnText=Al uw persoonlijke gegevens (bibliotheken, geschiedenis, downloads, instellingen) worden definitief verwijderd. Doorgaan?

german.ApplyStatus=Die neue Version von Movviz wird gestartet...
german.ApplyRestored=Die neue Version konnte nicht installiert werden. Ihre vorherige Movviz-Version wurde wiederhergestellt und läuft wieder.%n%nDetails: %1
german.ApplyFailed=Movviz konnte nicht gestartet werden. Starten Sie Windows neu und führen Sie dieses Installationsprogramm erneut aus.%n%nDetails: %1
german.DataDeleteWarnText=Alle Ihre persönlichen Daten (Bibliotheken, Verlauf, Downloads, Einstellungen) werden endgültig gelöscht. Fortfahren?

[Code]
{ The web server spawns the download engine as a detached child process
  (see src/lib/engine/bootstrap.ts) so it survives web server restarts - but
  that also means stopping the Windows service does NOT stop the engine's
  node.exe, since it was never a child of the service process to begin with.
  A leftover engine process, or a node.exe from a manual dev run, keeps
  files inside the install directory open, which is exactly what makes the
  installer fail with a file-in-use error. Force-killing every node.exe
  whose command line points inside the install directory closes that gap
  without touching unrelated node processes elsewhere on the machine. }
procedure KillMovvizNodeProcesses();
var
  ResultCode: Integer;
  AppPath: String;
  Q: String;
  Script: String;
begin
  AppPath := ExpandConstant('{app}');
  Q := Chr(39); { single quote — sidesteps Pascal-string escaping entirely }
  Script :=
    '$ErrorActionPreference=' + Q + 'SilentlyContinue' + Q + '; ' +
    'Get-CimInstance Win32_Process | Where-Object { $_.Name -eq ' + Q + 'node.exe' + Q +
    ' -and $_.CommandLine -like ' + Q + '*' + AppPath + '*' + Q + ' } | ' +
    'ForEach-Object { Stop-Process -Id $_.ProcessId -Force }';

  Exec(ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'),
    '-NoProfile -NonInteractive -Command "' + Script + '"',
    '', SW_HIDE, ewWaitUntilTerminated, ResultCode);

  { Belt and braces: force-kill the service wrapper itself and anything it
    spawned, by name, in case "stop" didn't fully take. }
  Exec(ExpandConstant('{sys}\taskkill.exe'), '/F /IM movviz-service.exe /T', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);

  { Give Windows a moment to actually release the file handles before the
    installer starts copying/deleting. }
  Sleep(500);
end;

var
  { 0: installed. 20: previous version put back. Anything else: not usable. }
  ApplyResult: Integer;

function RunUpdaterScript(Script, Parameters: String): Integer;
var
  ResultCode: Integer;
begin
  if Exec(ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'),
    '-NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "' + ExpandConstant('{app}\updater\') + Script + '"' + Parameters,
    '', SW_HIDE, ewWaitUntilTerminated, ResultCode) then
    Result := ResultCode
  else
    Result := 21;
  Log(Format('%s: exit code %d', [Script, Result]));
end;

{ The reason written by apply-update.ps1, for the person or the support. }
function ApplyDetails(): String;
var
  Content: AnsiString;
begin
  Result := '';
  if LoadStringFromFile(ExpandConstant('{commonappdata}\MovvizUpdater\last-install.json'), Content) then
    Result := String(Content);
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
  if CurStep = ssPostInstall then
  begin
    WizardForm.StatusLabel.Caption := CustomMessage('ApplyStatus');
    ApplyResult := RunUpdaterScript('apply-update.ps1', ' -Version {#AppVersion}');
    Log('Apply report: ' + ApplyDetails());
    { Movviz itself comes first: a problem with the update service must not
      leave the computer without it. }
    if RunUpdaterScript('register-updater.ps1', '') <> 0 then
      Log('Movviz Update could not be registered or started');
    if ApplyResult = 20 then
      SuppressibleMsgBox(FmtMessage(CustomMessage('ApplyRestored'), [ApplyDetails()]), mbError, MB_OK, IDOK)
    else if ApplyResult <> 0 then
      SuppressibleMsgBox(FmtMessage(CustomMessage('ApplyFailed'), [ApplyDetails()]), mbCriticalError, MB_OK, IDOK);
  end;
end;

{ Raising an exception after the files are copied would still end with exit
  code 0: the update service needs to know that the version was refused. }
function GetCustomSetupExitCode(): Integer;
begin
  Result := ApplyResult;
end;

{ Data removal at uninstall: the app deliberately keeps user data (libraries,
  history, downloads, settings) in ProgramData so a reinstall restores
  everything. At the very end of the uninstall, a native confirmation asks
  whether to erase that data for good — the DEFAULT answer is No, so the safe
  path (keep everything) is the one taken by any misclick or quick "Next >
  Next >" uninstall. Note: a custom wizard page cannot be used here because
  Inno Setup's uninstaller runtime does not support CreateInputOptionPage
  (installer only) — calling it crashes the uninstaller with a runtime error. }
procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
begin
  { [UninstallRun] already asks the service to stop/uninstall before files are
    removed; also force-kill any straggling node.exe (detached engine,
    manually-started dev processes) so file deletion never hits a lock. }
  if CurUninstallStep = usUninstall then
    KillMovvizNodeProcesses();

  { Runs after everything else is removed. Only when the user explicitly
    confirms (No by default) does the data directory — the whole
    ProgramData\Movviz tree: config, library index, logs — go. }
  if (CurUninstallStep = usPostUninstall) then
  begin
    if MsgBox(CustomMessage('DataDeleteWarnText'), mbConfirmation, MB_YESNO or MB_DEFBUTTON2) = IDYES then
      DelTree(ExpandConstant('{commonappdata}\{#AppName}'), True, True, True);
  end;
end;

[Run]
; Service installation/start is done and checked in ssPostInstall above.
; Offer to open Movviz in the browser after install.
Filename: "{app}\Movviz.url"; Description: "Open Movviz"; \
  Flags: postinstall shellexec skipifsilent nowait

[UninstallRun]
Filename: "{sys}\WindowsPowerShell\v1.0\powershell.exe"; Parameters: "-NoLogo -NoProfile -NonInteractive -Command ""Get-NetFirewallRule -Group Movviz -ErrorAction SilentlyContinue | Remove-NetFirewallRule"""; Flags: runhidden waituntilterminated; RunOnceId: "RemoveMovvizFirewall"
Filename: "{app}\updater\movviz-updater.exe"; Parameters: "stop"; Flags: runhidden waituntilterminated skipifdoesntexist; RunOnceId: "StopMovvizUpdater"
Filename: "{app}\updater\movviz-updater.exe"; Parameters: "uninstall"; Flags: runhidden waituntilterminated skipifdoesntexist; RunOnceId: "RemoveMovvizUpdater"
; Stop + remove the service before files are deleted.
Filename: "{app}\service\movviz-service.exe"; Parameters: "stop"; \
  Flags: runhidden waituntilterminated; RunOnceId: "StopMovvizService"
Filename: "{app}\service\movviz-service.exe"; Parameters: "uninstall"; \
  Flags: runhidden waituntilterminated; RunOnceId: "RemoveMovvizService"

[UninstallDelete]
; Moved into place after the copy, so the uninstall log does not know them.
Type: filesandordirs; Name: "{app}\app"
Type: filesandordirs; Name: "{app}\runtime"
Type: filesandordirs; Name: "{app}\service"
Type: filesandordirs; Name: "{app}\new"
Type: filesandordirs; Name: "{app}\new.next"
Type: filesandordirs; Name: "{app}\old"
Type: files; Name: "{app}\swap.json"
