import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  isChecksumTextName,
  requiredLinuxTargetKeys,
} from "../../scripts/gpg-sign.js";

const read = (file: string) =>
  fs.readFileSync(path.resolve(process.cwd(), file), "utf8");

describe("cross-platform release policy", () => {
  it("builds Windows x64 and arm64 installers", () => {
    const build = read(".github/workflows/windows-build.yml");
    for (const runner of ["windows-latest", "windows-11-arm"]) {
      expect(build).toContain(`os: ${runner}`);
    }
    expect(build).toContain('RUST_VERSION: "1.99"');
  });

  it("requires present Linux architectures without blocking other platform signers", () => {
    const packageJson = JSON.parse(read("package.json")) as {
      scripts: Record<string, string>;
    };
    const signer = read("scripts/gpg-sign.js");
    expect(signer).toContain('REQUIRED_LINUX_TARGETS || ""');
    expect(signer).toContain(
      "isExplicitTruthy(\n  process.env.REQUIRE_LINUX_AARCH64",
    );
    expect(signer).toContain("requiredLinuxTargetKeys(");
    expect(signer).toContain(
      'if (target.os === "linux") tokens.push(target.arch)',
    );
    expect(signer).toContain("latest-${installerKey}.json");
    const live = read("scripts/validate-updater-live.js");
    expect(live).toContain('"linux-beta-aarch64-appimage"');
    expect(live).toContain('"linux-beta-x86_64-deb"');
    expect(live).toContain("EXPECTED_UPDATER_VERSION");
    expect(live).toContain("REQUIRED_UPDATER_TARGETS");
    expect(packageJson.scripts["release:verify:published"]).toContain(
      "--expected-version=current",
    );
    expect(packageJson.scripts["validate:updater:live"]).toContain(
      "--shape-only",
    );
  });

  it("scopes automatic Linux updater requirements to the current signing session", () => {
    const channels = [
      { targetSuffix: "", baseUrl: "stable" },
      { targetSuffix: "-beta", baseUrl: "beta" },
    ];
    expect(
      requiredLinuxTargetKeys(
        channels,
        new Map([["FreeAce-Windows-x64.exe", "/tmp/windows"]]),
      ),
    ).toEqual(new Set());
    expect(
      requiredLinuxTargetKeys(
        channels,
        new Map([["FreeAce-Linux-arm64.deb", "/tmp/linux"]]),
      ),
    ).toEqual(new Set(["linux-aarch64", "linux-beta-aarch64"]));
  });

  it("uploads checksum manifests for prerelease target keys", () => {
    expect(isChecksumTextName("SHA256SUMS-windows-beta-x86_64.txt")).toBe(true);
    expect(isChecksumTextName("SHA256SUMS-darwin-beta-aarch64.txt")).toBe(true);
  });
});
