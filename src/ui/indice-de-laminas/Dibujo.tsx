/** El dibujo de línea de una lámina, tal como sale en su capítulo. */
import type { ReactNode } from 'react';
import { laminaCompuesta } from '#ui/anatomia/registro.ts';

export function Dibujo({ id }: { readonly id: string }): ReactNode {
  return laminaCompuesta(id).estampa?.nodo ?? null;
}
