/**
 * Devuelve sus colores a las salidas de terminal (```ansi) con el tema `css-variables` de Shiki 4.6.
 *
 * Shiki prepara el tema sobre una copia superficial: cambia los colores de terminal por otros de relleno
 * (`#000000NN`) en el objeto que recibe y apunta cómo deshacer el cambio solo en la copia. Astro le pasa
 * ese mismo objeto en cada bloque, así que desde el segundo los colores de terminal se quedan en los de
 * relleno, casi transparentes. A cada salida de terminal se le da un tema recién hecho, con las variables
 * que tenía al principio.
 */
import type { AstroUserConfig } from 'astro';

type ConfiguracionDeShiki = NonNullable<NonNullable<AstroUserConfig['markdown']>['shikiConfig']>;
type Transformador = NonNullable<ConfiguracionDeShiki['transformers']>[number];

/** La variable que pone Shiki en cada color del tema: «terminal.ansiBrightRed» → `var(--astro-code-ansi-bright-red)`. */
function variableDe(clave: string): string | null {
  if (clave === 'editor.foreground') return 'var(--astro-code-foreground)';
  if (clave === 'editor.background') return 'var(--astro-code-background)';
  const nombre = /^terminal\.ansi([A-Z]\w*)$/u.exec(clave)?.[1];
  if (nombre === undefined) return null;
  return `var(--astro-code-ansi-${nombre.replaceAll(/(?<=[a-z])(?=[A-Z])/gu, '-').toLowerCase()})`;
}

export const salidasDeTerminal: Transformador = {
  name: 'estratos:salidas-de-terminal',
  preprocess(_codigo, opciones) {
    if (opciones.lang !== 'ansi' || !('theme' in opciones) || typeof opciones.theme !== 'object') return;
    const colores = Object.entries(opciones.theme.colors ?? {}).map(([clave, valor]): [string, string] => [
      clave,
      variableDe(clave) ?? valor,
    ]);
    opciones.theme = { ...opciones.theme, colors: Object.fromEntries(colores) };
  },
};
