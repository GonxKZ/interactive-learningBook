/**
 * Hay letras que el navegador no pide hasta que se encuentra con un carácter suyo: el «+» de «C++», un exponente, un
 * apellido de fuera. Aunque el archivo ya esté precargado, al ponerlas coloca otra vez todo el texto de esa familia. Por
 * eso se piden en la cabeza de la página, antes de que haya texto.
 */
import { ARCHIVOS_DE_LETRA } from './letra.ts';

/** Como se escribe en `document.fonts.load`: la letra y un carácter de los que trae. */
export type LetraSuelta = readonly [letra: string, caracter: string];

/** Salen de archivos que se precargan siempre, y las usan casi todos los capítulos. */
const DE_SIEMPRE: readonly LetraSuelta[] = [
  ['400 1em "Estratos Signos"', '+'],
  ['400 1em "Estratos Exponentes"', '²'],
  ['600 1em "Estratos Exponentes"', '²'],
];

/** Las de siempre y las de estos archivos, que son los que una página precarga además de los esenciales. */
export function letrasSueltas(archivos: readonly string[]): readonly LetraSuelta[] {
  const suyas = ARCHIVOS_DE_LETRA.filter(
    ({ familia, ruta }) => familia === 'texto' && archivos.includes(ruta),
  );
  return [
    ...DE_SIEMPRE,
    ...suyas.flatMap(({ peso, estilo, parte, rango }): readonly LetraSuelta[] => {
      const primero = String.fromCodePoint(Number.parseInt(rango.slice('U+'.length), 16));
      const letra = `${estilo === 'italic' ? 'italic ' : ''}${String(peso)} 1em`;
      return [
        [`${letra} "Estratos Texto"`, primero],
        // Los exponentes de los rótulos son los de la prosa, declarados aparte.
        ...(parte === 'signos' && estilo === 'normal'
          ? ([[`${letra} "Estratos Exponentes"`, '⁶']] as const)
          : []),
      ];
    }),
  ];
}
