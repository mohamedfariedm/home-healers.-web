import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function AvatarFallbackName(name: string) {
  if (!name) return "";
  const parts = name.split(" ");
  return parts.length > 1 ? parts[0].charAt(0) + parts[1].charAt(0) : parts[0].charAt(0) + parts[0].charAt(1);
}
