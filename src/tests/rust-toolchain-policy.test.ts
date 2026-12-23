import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function readRepositoryFile(...segments: string[]): string {
  return fs.readFileSync(path.resolve(process.cwd(), ...segments), "utf8");
}

describe("Rust toolchain policy", () => {
  it("pins Rust 1.99 in rustup, npm scripts and both workflows", () => {
    const rustChannel = "1.99";
    expect(readRepositoryFile("rust-toolchain.toml")).toMatch(
      new RegExp(`^channel = "${rustChannel}"$`, "m"),
    );

    const packageJson = JSON.parse(readRepositoryFile("package.json")) as {
      scripts?: Record<string, string>;
    };
    const rustScripts = Object.entries(packageJson.scripts ?? {}).filter(
      ([name]) => name.startsWith("rust:"),
    );
    expect(rustScripts.length).toBeGreaterThan(0);
    for (const [, command] of rustScripts) {
      expect(command).toContain(rustChannel);
    }

    for (const file of ["ci.yml", "windows-build.yml"]) {
      const workflow = readRepositoryFile(".github", "workflows", file);
      expect(workflow).toContain(`RUST_VERSION: "${rustChannel}"`);
      const workflowToolchains = workflow.match(/^\s+toolchain: .+$/gm) ?? [];
      expect(workflowToolchains.length).toBeGreaterThan(0);
      expect(
        workflowToolchains.every((line) =>
          line.endsWith("${{ env.RUST_VERSION }}"),
        ),
      ).toBe(true);
    }
    expect(readRepositoryFile(".github", "workflows", "ci.yml")).toContain(
      "cargo clippy --locked --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings",
    );
  });
});
