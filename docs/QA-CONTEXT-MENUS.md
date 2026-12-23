# QA: OS context menus

## Stable-release platform matrix

Record the package hash, OS build, CPU architecture, install/upgrade/uninstall
result, archive association result, and one successful compress/extract cycle
for every applicable row:

| Platform   | Architecture | Required artifact/integration                                          |
| ---------- | ------------ | ---------------------------------------------------------------------- |
| Windows 11 | x64          | Signed NSIS, modern and classic Explorer menus, updater                |
| Windows 11 | ARM64        | Signed ARM64 NSIS, native shell DLL, modern and classic menus, updater |
| Windows 10 | x64          | Signed NSIS, classic Explorer verbs, updater                           |

The release scripts remain platform-local. This matrix is the packaged OS
integration gate that compile smoke tests cannot replace.

**CI scope:** GitHub Actions runs lint, unit tests, and Rust tests on Windows
only. It does **not** produce signed NSIS or sparse context-menu packages.
Signed Windows modern-menu behavior must be verified on release VMs using the
checklists below before publishing.

## Windows 11 modern menu

FreeAce installs as a **normal NSIS Win32 app**. The sparse `FreeAceContextMenu.msix`
is only package identity for the shell DLL (not a Store/AppX app install).

Requires a **signed** NSIS install with full `AZURE_ARTIFACT_SIGNING_PUBLISHER_DN`.

1. Confirm package + signature:
   ```powershell
   Get-AppxPackage -Name run.rosie.freeace.contextmenu
   Get-AuthenticodeSignature "…\FreeAce\shell-<current-version>\freeace_shell.dll"   # Status = Valid
   ```
2. If registration failed, check `$INSTDIR\freeace-context-menu-register.log`.
3. Right-click a `.zip`, `.7z`, `.rar`, and `.tgz` (primary menu, not “Show
   more options”). Also test the first `.001` file from a split-volume archive.
   Confirm `.rar` opens with the packaged full runtime (`7z.exe` beside
   `7z.dll`) and `.tgz` publishes the inner TAR contents in one operation.
4. Expect top-level **Extract with FreeAce** and **FreeAce** ▸ Extract / Compress
   (not “FreeAce Context Menu”, and not nested duplicate FreeAce arrows). Both
   entries should show the FreeAce logo (not an empty icon slot).
5. **Click** Extract and Compress: FreeAce must launch. Settings “Registered” only means the package is present.
6. Right-click a non-archive file/folder → one **FreeAce** ▸ Compress menu (no
   outer iconless **FreeAce** wrapper, no top-level Extract; submenu Extract disabled).
7. Right-click **empty folder background** → **FreeAce** ▸ Compress (current folder).
8. “Show more options” should **not** stack duplicate classic Extract/Compress
   verbs on top of the package entries. Expect **Open with FreeAce** (ProgId)
   plus the same package-backed Extract / FreeAce submenu already visible in the
   primary menu. Classic HKCU Extract/Compress verbs appear only when Win11
   package registration failed (see Failure modes).
9. Upgrade smoke: install an earlier 0.6.0 beta that used unversioned shell DLLs,
   invoke the modern menu once so its shell DLL is loaded, then update to the
   current build. Installation must complete without an **Error opening file for
   writing** prompt, and both modern menu entries must work after Explorer
   reloads them.
10. After a reboot, confirm older `shell-*` directories have been removed.
11. Run the current installer again after invoking its modern menu; reinstall
    must complete without a file-write prompt and both menu entries must work.
12. Uninstall → Appx packages are gone; classic `FreeAceCompress` keys are gone
    when they were present; confirm no versioned shell directories remain after
    any requested reboot.
13. OS Integration → archive defaults: formats already set to FreeAce in Windows
    Settings show green **FreeAce** / Default (not perpetual yellow “Choose in
    Windows Settings”).

> **Release gate:** Steps 5-13 are required before publishing a signed Windows
> build. CI unsigned shell compile smoke does **not** satisfy this gate.
>
> Optional (not a release): run
> `REQUIRE_UPDATER_LIVE=1 npm run validate:updater:live` on a networked machine
> to require both complete standard live channel matrices. Linux ARM64 remains
> optional unless added with `REQUIRED_UPDATER_TARGETS`. Default CI fixture
> validation remains the pre-publish check.

### Failure modes

| Scenario                            | Expect                                                             |
| ----------------------------------- | ------------------------------------------------------------------ |
| Unsigned / `SKIP_WIN_CODESIGN=1`    | Classic verbs only                                                 |
| Stub MSIX (≤1 KiB)                  | Classic verbs only                                                 |
| CN-only publisher DN                | Context-menu build fails                                           |
| MSIX missing `AllowExternalContent` | Register log shows `0x80073D2E`                                    |
| Explorer still has shell DLL loaded | Register log shows deferred `0x80073D02` retry                     |
| Reinstall / upgrade                 | Versioned shell directory + AppX retry/defer; no file-write prompt |

## Classic Windows verbs

**Fallback only** when Win11 sparse-package registration fails (stubs, missing
script, or `Add-AppxPackage` error). Do not leave these installed alongside a
successful modern-menu registration - package verbs also appear under “Show
more options,” and stacking causes duplicate Extract/Compress entries.

When the fallback path is active (HKCU):

- Archives: **Open with FreeAce** (ProgId) and **Extract with FreeAce**
- Files/folders: **Compress with FreeAce** / **Compress folder with FreeAce**
- Folder background: **Compress with FreeAce** (`%V`)

When modern packages register successfully, keep ProgId **Open with FreeAce**
only; Extract/Compress come from the sparse packages.
