import type { ReactNode } from "react";
import { useApp } from "../../store/app";
import type { SkinId } from "../../types";

/**
 * A picture that belongs to one skin. It is only in the page while that skin is worn: hidden with CSS alone, the pictures
 * of the other three were built, measured and kept up to date behind the one you see.
 */
export function Worn({ by, children }: { by: SkinId; children: ReactNode }) {
  return useApp((s) => s.settings.skin) === by ? children : null;
}
