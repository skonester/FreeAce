import { invoke } from "@tauri-apps/api/core";

/**
 * In-place extraction (and mounting, which runs through it) is built on the
 * HatchZip engine, which has no FreeArc reader. Turn those options off for
 * FreeArc inputs instead of letting the run fail with a parser error.
 */
export const IN_PLACE_TOGGLE_IDS = [
  "extract-in-place",
  "extract-mount-image",
  "basic-extract-in-place",
  "basic-extract-mount-image",
] as const;

export const FREEARC_IN_PLACE_NOTE =
  "FreeArc archives cannot be extracted in place yet. They are extracted normally, and the archive is kept.";

export async function isFreearcArchive(path: string): Promise<boolean> {
  if (!path) return false;
  try {
    return (await invoke<boolean>("detect_freearc_archive", { path })) === true;
  } catch {
    return false;
  }
}

export function applyInPlaceAvailability(freearc: boolean): void {
  for (const id of IN_PLACE_TOGGLE_IDS) {
    const input = document.getElementById(id) as HTMLInputElement | null;
    if (!input) continue;
    input.disabled = freearc;
    if (freearc) input.checked = false;
    const label = input.closest("label");
    if (label) label.title = freearc ? FREEARC_IN_PLACE_NOTE : "";
  }
  document
    .querySelectorAll<HTMLElement>("[data-freearc-in-place-note]")
    .forEach((note) => {
      note.hidden = !freearc;
      note.textContent = freearc ? FREEARC_IN_PLACE_NOTE : "";
    });
}

let latestCheck = 0;

/**
 * Re-checks the selected inputs. Only the newest call applies its result, so
 * a slow check for an old selection cannot overwrite a newer one.
 */
export async function refreshInPlaceAvailability(
  inputs: readonly string[],
): Promise<boolean> {
  const check = ++latestCheck;
  let freearc = false;
  for (const path of inputs) {
    if (await isFreearcArchive(path)) {
      freearc = true;
      break;
    }
    if (check !== latestCheck) return false;
  }
  if (check !== latestCheck) return false;
  applyInPlaceAvailability(freearc);
  return freearc;
}
