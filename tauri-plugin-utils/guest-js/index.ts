import { invoke } from "@tauri-apps/api/core";

export async function navigate(lat: string, lon: string): Promise<void> {
  await invoke<{ lat?: string; lon?: string }>("plugin:utils|navigate", {
    payload: { lat, lon },
  });
}
