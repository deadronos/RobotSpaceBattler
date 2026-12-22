import * as THREE from "three";
import type { ArenaTheme } from "../simulation/types";

const floorTextureCache = new Map<string, THREE.CanvasTexture>();

/**
 * Generates a procedural sci-fi metallic deck plate texture with seams,
 * recessed panels, and subtle rivets. Cached per arena theme key.
 */
export function getDeckTexture(theme: ArenaTheme): THREE.CanvasTexture {
  const key = `${theme.floorBase}|${theme.floorLine}|${theme.floorAccent}`;
  const cached = floorTextureCache.get(key);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Base deck steel
    ctx.fillStyle = theme.floorBase;
    ctx.fillRect(0, 0, size, size);

    // Subtle diagonal brushed sheen
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, "rgba(255,255,255,0.04)");
    grad.addColorStop(0.5, "rgba(0,0,0,0.06)");
    grad.addColorStop(1, "rgba(255,255,255,0.03)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Sub-tile recessed plates
    const sub = size / 4;
    ctx.strokeStyle = theme.floorLine;
    ctx.lineWidth = 2;
    for (let x = 0; x < size; x += sub) {
      for (let y = 0; y < size; y += sub) {
        ctx.strokeRect(x + 3, y + 3, sub - 6, sub - 6);
        // Corner rivets
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fillRect(x + 9, y + 9, 4, 4);
        ctx.fillRect(x + sub - 13, y + 9, 4, 4);
        ctx.fillRect(x + 9, y + sub - 13, 4, 4);
        ctx.fillRect(x + sub - 13, y + sub - 13, 4, 4);
      }
    }

    // Major heavy bulkhead grid border
    ctx.strokeStyle = theme.floorLine;
    ctx.lineWidth = 6;
    ctx.strokeRect(0, 0, size, size);

    // Subtle accent crosshair dot at tile center
    ctx.fillStyle = theme.floorAccent;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(size / 2 - 14, size / 2 - 2, 28, 4);
    ctx.fillRect(size / 2 - 2, size / 2 - 14, 4, 28);
    ctx.globalAlpha = 1;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  floorTextureCache.set(key, texture);
  return texture;
}

/** Resolves a model path relative to Vite's BASE_URL. */
export function resolveAssetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL ?? "/";
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  return `${normalizedBase}${relativePath.replace(/^\/+/, "")}`;
}
