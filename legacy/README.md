# Legacy macOS and Linux files

FreeAce dropped macOS and Linux (including Flatpak) support in December 2026
and now builds and tests on Windows only. The files here are the packaging,
build scripts, configs, 7-Zip binaries, and tests that only those platforms
used. They are kept for reference and are not built, tested, or shipped.

Paths mirror where each file lived in the repository root. To restore a
platform, move its files back and re-add the npm scripts, `tauri.conf.json`
bundle sections, 7-Zip manifest entries, and CI jobs removed in the same
change.

macOS and Linux Rust code in `src-tauri/src` (for example
`finder_sync_requests.rs`, `platform/linux_defaults.rs`, and `cfg(unix)`
branches) was left in place. It does not compile into Windows builds.
