import { beforeEach, describe, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import {
  FREEARC_IN_PLACE_NOTE,
  IN_PLACE_TOGGLE_IDS,
  refreshInPlaceAvailability,
} from "../archive/in-place-availability";

const FREEARC = new Set(["/tmp/setup-1.bin", "/tmp/payload.arc"]);

function toggle(id: string): HTMLInputElement {
  return document.getElementById(id) as HTMLInputElement;
}

beforeEach(() => {
  vi.clearAllMocks();
  document.body.innerHTML = "";
  for (const id of IN_PLACE_TOGGLE_IDS) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.id = id;
    label.append(input);
    document.body.append(label);
  }
  for (let i = 0; i < 2; i += 1) {
    const note = document.createElement("p");
    note.setAttribute("data-freearc-in-place-note", "");
    note.hidden = true;
    document.body.append(note);
  }
  vi.mocked(invoke).mockImplementation(async (command, args) => {
    if (command === "detect_freearc_archive") {
      return FREEARC.has((args as { path: string }).path);
    }
    return undefined;
  });
});

describe("in-place availability", () => {
  it.each(["/tmp/payload.arc", "/tmp/setup-1.bin"])(
    "disables and clears the in-place and mount options for FreeArc %s",
    async (path) => {
      toggle("extract-in-place").checked = true;
      toggle("basic-extract-mount-image").checked = true;
      expect(await refreshInPlaceAvailability([path])).toBe(true);
      for (const id of IN_PLACE_TOGGLE_IDS) {
        expect(toggle(id).disabled).toBe(true);
        expect(toggle(id).checked).toBe(false);
        expect(toggle(id).closest("label")?.title).toBe(FREEARC_IN_PLACE_NOTE);
      }
      const notes = document.querySelectorAll<HTMLElement>(
        "[data-freearc-in-place-note]",
      );
      for (const note of notes) {
        expect(note.hidden).toBe(false);
        expect(note.textContent).toBe(FREEARC_IN_PLACE_NOTE);
      }
    },
  );

  it("re-enables the options when the selection is no longer FreeArc", async () => {
    await refreshInPlaceAvailability(["/tmp/setup-1.bin"]);
    expect(await refreshInPlaceAvailability(["/tmp/large.7z"])).toBe(false);
    for (const id of IN_PLACE_TOGGLE_IDS) {
      expect(toggle(id).disabled).toBe(false);
      expect(toggle(id).closest("label")?.title).toBe("");
    }
    for (const note of document.querySelectorAll<HTMLElement>(
      "[data-freearc-in-place-note]",
    )) {
      expect(note.hidden).toBe(true);
    }
  });

  it("lets only the newest check apply its result", async () => {
    let release!: (value: boolean) => void;
    vi.mocked(invoke).mockImplementationOnce(
      () => new Promise((resolve) => (release = resolve as typeof release)),
    );
    const stale = refreshInPlaceAvailability(["/tmp/setup-1.bin"]);
    await refreshInPlaceAvailability(["/tmp/large.7z"]);
    release(true);
    await stale;
    expect(toggle("extract-in-place").disabled).toBe(false);
  });

  it("treats a failed check as not FreeArc", async () => {
    vi.mocked(invoke).mockRejectedValueOnce(new Error("ipc down"));
    expect(await refreshInPlaceAvailability(["/tmp/setup-1.bin"])).toBe(false);
    expect(toggle("extract-in-place").disabled).toBe(false);
  });
});
