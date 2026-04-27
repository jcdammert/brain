import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getContrast(hex: string): "#1a1a1a" | "#fff" {
  const c = hex.replace("#", "");
  const r = parseInt(c.substring(0, 2), 16);
  const g = parseInt(c.substring(2, 4), 16);
  const b = parseInt(c.substring(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.6 ? "#1a1a1a" : "#fff";
}

export function isDriveUrl(url: string): boolean {
  return /(?:drive|docs)\.google\.com/.test(url);
}

export function detectLinkKind(url: string): "drive" | "notion" | "ghl" | "generic" {
  if (isDriveUrl(url)) return "drive";
  if (/notion\.so|notion\.site/.test(url)) return "notion";
  if (/gohighlevel\.com|leadconnectorhq\.com|app\.ghl\./.test(url)) return "ghl";
  return "generic";
}

export const PALETTE = [
  "#7BB89A", "#D97757", "#5B8FB9", "#9B5DE5",
  "#E07A8F", "#F4A261", "#00BFA6", "#A89568",
  "#264653", "#E76F51", "#2A9D8F", "#1a1a1a",
] as const;

export const SIZES = {
  sm: { w: 160, minH: 60, fs: 13, pad: 12 },
  md: { w: 200, minH: 80, fs: 15, pad: 16 },
  lg: { w: 240, minH: 100, fs: 18, pad: 20 },
} as const;

export type Size = keyof typeof SIZES;
