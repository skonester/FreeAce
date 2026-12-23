# FreeAce

A free, safe open-source file archiver for Windows, in the spirit of WinAce.

<div align="center">
  <table>
    <tr>
      <td valign="middle" align="center" width="220">
        <img src="./media/GPL3.png"
             alt="FreeAce logo" width="140" />
      </td>
      <td valign="middle" align="center">
        <p align="center">
  <img width="85%" height="850" alt="FreeAce screenshot" src="./media/FreeAce-1.png" />
&nbsp;
</p>
      </td>
    </tr>
  </table>
</div>

FreeAce opens and creates the everyday archive formats (7z, ZIP, TAR, gzip,
bzip2, xz), opens RAR and FreeArc, and introduces its own high-ratio format,
`.freeace`, made by the Gleipnir compressor. Double-click an archive and it
extracts next to the original file. Right-click in Explorer to extract or
compress without opening the app.

It is built with [Tauri 2](https://tauri.app): a TypeScript front end on a Rust
back end that drives bundled, verified copies of 7-Zip, Gleipnir and a FreeArc
decoder. See [ARCHITECTURE.md](ARCHITECTURE.md), [CONTRIBUTING.md](CONTRIBUTING.md)
and [SECURITY.md](SECURITY.md).

## From WinAce to FreeAce

I grew up with WinAce and the retro compression scene of the late 1990s.
FreeAce is my take on what WinAce could have become: one friendly program for
every archive you meet, with a format of its own, but built in the open and
built to be safe.

### A short history of WinAce

- **1999: ACE arrives.** Marcel Lemke's ACE format and its Windows program,
  WinAce, were released in July 1999. For a few years ACE compressed slightly
  better than RAR, and its popularity peaked around 1999–2001.
- **A closed format.** ACE was proprietary, and it was later bought by
  e-merge GmbH. Only WinAce could create ACE archives; other archivers
  extracted them through a closed-source library from e-merge. The free,
  GPL-licensed UnAce 1.2b couldn't read the newer ACE 2.0 archives, and the
  later UnAce source came under a restrictive license.
- **Adware.** Starting with version 2.65, WinAce came bundled with the WhenU
  SaveNow adware, offered as the alternative to paying for registration.
- **Abandoned.** Version 2.69 came out in November 2007, followed by a final
  2.69i build in 2011. WinAce is discontinued.
- **2019: the security hole.** Check Point researchers disclosed
  CVE-2018-20250 in UNACEV2.DLL, the ACE library inside WinRAR. A crafted ACE
  archive could write files anywhere on disk, such as the Windows Startup
  folder, and so run code at the next login. The library hadn't been updated in
  over a decade and its source code wasn't available, so instead of fixing it,
  WinRAR removed ACE support in version 5.70. The flaw was exploited in the
  wild and is in CISA's catalog of known exploited vulnerabilities. Even before
  that, ACE archives had been used since at least 2015 to slip malware past
  email security tools that handled the format poorly.

ACE's real weakness wasn't its compression. It was closed: once its company
stopped, nobody else could fix it, check it or carry it forward.

Sources: Wikipedia on [WinAce](https://en.wikipedia.org/wiki/WinAce) and
[the ACE format](<https://en.wikipedia.org/wiki/ACE_(compressed_file_format)>),
[Check Point Research](https://research.checkpoint.com/2019/extracting-code-execution-from-winrar/),
[NVD: CVE-2018-20250](https://nvd.nist.gov/vuln/detail/CVE-2018-20250).

### What FreeAce does differently

| WinAce and ACE                                                                         | FreeAce                                                                                                                                                                                                                   |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Proprietary format: only WinAce could create ACE archives.                             | `.freeace` is open: Gleipnir's encoder and decoder are GPL-3.0-or-later, so anyone can build, audit or fork them.                                                                                                         |
| Closed source, so nobody could fix it once development stopped.                        | FreeAce is GPL-3.0-or-later, and every engine it bundles has public source code. The project can outlive any one maintainer.                                                                                              |
| The extraction library trusted the file paths stored inside archives (CVE-2018-20250). | Extraction runs in a staging folder. Every extracted entry must sit inside the extract folder, and symlinks, reparse points and hard links that point elsewhere are refused. Only output that passes is moved into place. |
| Bundled adware from version 2.65.                                                      | No ads, no bundled offers, no telemetry. The only network request is the update check to GitHub.                                                                                                                          |
| Discontinued; the last build is from 2011.                                             | Signed releases with automatic updates, so fixes reach you.                                                                                                                                                               |
| One CRC-32 checksum per file.                                                          | `.freeace` stores a SHA-256 hash per file plus checksums on every segment, so damage is found and pinned to the exact segment.                                                                                            |
| Designed for the PCs of 1999.                                                          | Uses every CPU thread, in both 7-Zip and Gleipnir.                                                                                                                                                                        |

FreeAce deliberately doesn't open `.ace` files. The only complete ACE 2.0
decoder is the UnAce source, which is under a restrictive license and would
need security patches before it could be bundled safely. If you still have ACE
archives, extract them once inside a disposable virtual machine and re-pack
them as `.7z` or `.freeace`.

## Gleipnir and the `.freeace` format

`.freeace` archives are made by
[Gleipnir](https://github.com/ValisSowilo/Gleipnir), an open-source
context-mixing compressor by ValisSowilo that ships with FreeAce. Context
mixing is the approach behind the strongest compressors, such as the PAQ
family. Instead of only looking for repeated strings, it predicts every bit
from many models at once and blends their guesses with a mixer that keeps
learning as it goes. It trades speed for ratio.

What Gleipnir brings:

- **It looks at what the data is.** Gleipnir classifies data in small windows
  rather than whole files. x86 machine code goes through a filter that rewrites
  relative call and jump targets as absolute addresses, so repeated calls to the
  same function look identical. Data that is already compressed skips the
  model, and code and text keep separate mixer weights.
- **It unpacks compressed data inside your files.** DEFLATE streams (the
  compression used inside ZIP files, PNG images and many software packages)
  are inflated, compressed properly, and rebuilt byte for byte on extraction.
  Gleipnir only does this when it can reproduce the original bytes exactly, so
  a miss costs ratio, never data.
- **Identical files are stored once.**
- **It uses all your cores.** Data is split into segments (64 MB by default)
  that compress and decode independently, in parallel. Gleipnir lowers the
  thread count to fit your installed RAM.
- **Damage stays contained.** Corruption inside one segment loses only that
  segment; every other segment still extracts, and a test reports exactly which
  segments are damaged.
- **Checksums everywhere.** A SHA-256 hash per file, XXH64 checksums on every
  segment (both compressed and decoded), and a checksummed header, index and
  trailer. A quick test checks the stored checksums at disk speed.
- **Built to stream.** The index is written at the end, so Gleipnir never
  seeks backwards and never holds the whole archive in memory. The index
  position is recorded twice, so a damaged header alone doesn't cost you the
  archive.
- **Self-extracting archives.** A `.freeace` archive can be a standalone
  `.exe` that extracts on all cores.
- **Recovery records (format only).** The format can store parity blocks that
  rebuild a damaged segment. FreeAce doesn't offer this option yet.

The trade-offs, honestly:

- Context mixing is slow: roughly 0.3–1.3 MB/s per thread, when compressing and
  when extracting.
- More threads mean slightly larger archives, because each chunk starts with a
  fresh model.
- Level 9 uses well over a gigabyte of RAM per thread.
- Gleipnir opens files with ANSI paths, so `.freeace` archives in folders whose
  names use characters outside your system code page can't be opened yet.
- `.freeace` is young. For archives that matter, 7z is still the format to use.

FreeAce is a personal hobby project and a work in progress, meant to slot into
your existing workflow and take care of day-to-day archive opening.

## Features

- **One-click extract.** Opening an archive extracts it into a folder right
  next to it.
- **Explorer integration.** Open, extract and compress from the right-click
  menu, including the Windows 11 modern context menu.
- **Basic and Power modes.** Basic keeps it simple; Power exposes compression
  level, method, dictionary, solid blocks, threads and command preview.
- **Crash-safe.** Create and update operations write to a temporary archive
  and swap it in at the end, so a failed or cancelled job never leaves a
  half-written result. Interrupted operations are recovered on the next start.
  The arguments passed to 7-Zip are checked against an allow-list.
- **Extract in place (consume archive).** Optional: extracts and verifies the
  output before removing the source archive, for when disk space is tight. See
  [in-place extraction and disk images](docs/IN-PLACE-EXTRACTION.md).
- **Disk images.** Mounts read-only optical media images directly in FreeAce,
  including images extracted from an archive.
- **Self-extracting archives.** Create `.exe` archives in the 7z and FreeAce
  formats.
- **Encryption.** Password-protected 7z and ZIP archives (ZIP uses AES-256),
  with optional encrypted file names for 7z.
- **Built-in benchmark** that explains the score it gives.

## Supported formats

| Format        | Extensions                 | Open and extract | Create |
| ------------- | -------------------------- | ---------------- | ------ |
| FreeAce       | `.freeace`, `.tar.freeace` | Yes              | Yes    |
| 7z            | `.7z`                      | Yes              | Yes    |
| ZIP           | `.zip`                     | Yes              | Yes    |
| TAR           | `.tar`                     | Yes              | Yes    |
| gzip          | `.gz`, `.tgz`              | Yes              | Yes    |
| bzip2         | `.bz2`, `.tbz2`            | Yes              | Yes    |
| xz            | `.xz`, `.txz`              | Yes              | Yes    |
| RAR           | `.rar`                     | Yes              | No     |
| FreeArc       | `.arc`, `.bin`             | Yes              | No     |
| Split volumes | `.001`, `.002`, ...        | Yes              | Yes    |

### FreeArc

Choose **Open Archive** and select a FreeArc `.arc` file or a FreeArc
installer payload such as `setup-1.bin`. FreeAce browses, tests and extracts
supported payloads directly, including the RUNE variant with a custom checksum.
Open each numbered `.bin` separately when each is a complete archive. Support
is read-only and covers the built-in codecs listed in the
[decoder documentation](third_party/freeace-unarc/README.md).

## System requirements

- Windows 10 version 2004 (build 19041) or later, on x64 or ARM64.
- The Windows 11 modern context menu needs the signed installer.

FreeAce is Windows-only. macOS and Linux (including Flatpak) support was
dropped in December 2026. Their packaging files are kept in [legacy/](legacy/)
for reference and are not built or tested.

## Install

Download the latest installer from
[Releases](../../releases/latest) and run it. FreeAce installs per user, with
no administrator rights needed, and keeps itself up to date.

## Explorer integration

- Installed builds register common archive file types.
- The installer adds per-user Explorer verbs **Open with FreeAce**,
  **Extract with FreeAce** and **Compress with FreeAce** as the classic menu,
  which Windows 11 shows under **Show more options**.
- Signed builds also register a Windows 11 modern context menu (a **FreeAce**
  submenu, plus a top-level **Extract** on archives) through a sparse-identity
  MSIX and `freeace_shell.dll`. Once that registration succeeds, the classic
  verbs are removed so entries don't appear twice; they stay as the fallback if
  registration fails. FreeAce itself remains a normal per-user Win32 install:
  the MSIX is not a Store app, it only gives Explorer the package identity it
  needs to load the shell extension. See `src-tauri/windows/shell/README.md`
  and [docs/QA-CONTEXT-MENUS.md](docs/QA-CONTEXT-MENUS.md).

## Development

Requirements and toolchain setup are in [build-setup.md](build-setup.md). Rust
is pinned to 1.99 by `rust-toolchain.toml`.

```powershell
npm install
npm run tauri:dev     # run the app in development
npm run test:all      # every quality gate, including native E2E
npm run build:win     # build the Windows installer
cargo doc --manifest-path src-tauri/Cargo.toml
```

Direct Cargo commands work without running `npm run prepare:7z` first: the
Tauri build script refreshes the ignored sidecar binaries from tracked assets
before the native build.

CI runs one Windows job on Rust 1.99. It never builds release binaries,
publishes releases or touches release signing secrets.

## Releasing (maintainers)

Signed releases are deliberately manual.

1. After changing `version` in `package.json`, run `npm run u` (or `u2`). This
   copies the version into the native manifests and changelog download URLs
   and refreshes lockfiles, without installing packages or running dependency
   code. `npm run sync-version -- --check` only validates.
2. Run `npm run release:win`. It runs every non-E2E quality gate once, builds,
   signs and stages the updater manifests, artifacts, checksum files and
   detached `.asc` signatures in the matching draft GitHub release. If
   `release:prepare` was already run separately on the same machine, use
   `release:win:resume` instead. Its build session is tied to the exact commit,
   lockfiles, architecture and Node/Rust toolchain, and expires after 24 hours.
3. Check the draft with `npm run release:verify:draft` (read-only).
4. After publishing, run `npm run release:verify:published`. It checks the
   exact release version and the full required target set for the stable or
   beta channel, downloads every referenced updater artifact and verifies its
   signature. Stable verification also requires the beta endpoints that move
   final-beta installs onto stable.

Notes:

- Beta `release:win:continue` signing publishes the `latest-*-beta-*.json`
  manifests onto the latest stable `/releases/latest` as soon as they are
  signed, **even while the tag is still a draft**. This is intentional: beta
  clients poll the live feed. Use `npm run release:sync-beta-manifests` only to
  recover or re-sync after a published beta.
- GitHub may briefly expose an unpublished draft under an `untagged-*` name.
  The release scripts accept it only when the draft name and target commit
  match exactly, and set the intended `vX.Y.Z` tag on publication.
- Optional GPG signing: `npm run release:sign:gpg`.
- Don't push a release tag until every artifact is present and its updater
  signature and checksum have been verified.

## License

FreeAce is licensed under the GNU General Public License v3.0 or later. See
[LICENSE](LICENSE).

FreeAce is a fork of the BurntToasters project. That upstream code remains
under the Mozilla Public License 2.0 ([text](docs/MPL-2.0.txt)), which permits
distributing it as part of this GPL-3.0-or-later work.

Bundled components keep their own licenses: 7-Zip (LGPL, BSD and unRAR
restriction), Gleipnir (GPL-3.0-or-later), freeace-unarc (GPL-2.0, from
go-unarc), HatchZip core (MIT or Apache-2.0) and DIM (MIT). The FreeAce logo,
Rosie the Cat, is adapted from the GNU IceCat logo by Hitflip, used under
GPL-2.0-or-later. Every license can be viewed in the app under
Settings › App › View Open-Source Licenses.

FreeAce is an independent project and is not affiliated with WinAce, e-merge
GmbH or ACE Compression Software.
