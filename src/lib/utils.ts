import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        { text: ["caption", "body-sm", "body", "body-lg", "heading-sm", "heading", "heading-lg", "display"] },
      ],
      shadow: [{ shadow: ["soft", "card", "card-hover", "lift", "cta", "glass"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function AvatarFallbackName(name: string) {
  if (!name) return "";
  const parts = name.split(" ");
  return parts.length > 1 ? parts[0].charAt(0) + parts[1].charAt(0) : parts[0].charAt(0) + parts[0].charAt(1);
}
