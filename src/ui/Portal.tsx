import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';

/** Renders overlays on <body> so animated (transformed) ancestors can't clip them. */
export default function Portal({ children }: { children: ReactNode }) {
  return createPortal(children, document.body);
}
