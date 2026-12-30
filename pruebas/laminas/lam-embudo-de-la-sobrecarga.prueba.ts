/** La que cae en la última fila en cada situación de la lámina es la que han llamado GCC y Clang. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { COLUMNAS, PLACAS, SITUACIONES } from '#contenido/laminas/lam-embudo-de-la-sobrecarga/situaciones.ts';
import type {
  Argumento,
  Cual,
  Situacion,
} from '#contenido/laminas/lam-embudo-de-la-sobrecarga/situaciones.ts';

const { pasos } = z
  .object({ pasos: z.array(z.object({ id: z.string(), codigoDeSalida: z.number(), salida: z.string() })) })
  .parse(JSON.parse(readFileSync('ejemplos/especializar-y-sobrecargar/embudo/resultados.json', 'utf8')));

/** El paso del ejemplo en el que está compilada cada una, y lo que escribe la función a la que se llama. */
const COMPILADA: readonly (readonly [Cual, paso: string, escribe: string | null])[] = [
  ['una-carta', 'carta', 'correo::enviar(Carta const&)'],
  ['con-copias', 'copias', 'correo::enviar(Carta const&, int)'],
  ['con-un-siete', 'siete', 'enviar(int)'],
  ['con-un-texto', 'texto', 'enviar(std::string const&)'],
  ['con-un-bool', 'bool', 'enviar(bool)'],
  ['la-de-fuera', 'de-fuera', 'enviar(int)'],
  ['con-explicit', 'explicita', null],
  ['un-valor-por-defecto', 'por-defecto', null],
  ['cada-una-gana-en-uno', 'dos-argumentos', null],
  ['nadie-puede', 'nadie', null],
  ['la-mejor-borrada', 'borrada', null],
  ['una-plantilla-que-empata', 'empata', 'correo::enviar(Carta const&)'],
  ['una-plantilla-que-gana', 'gana', 'enviar(T&)'],
  ['una-postal', 'postal', 'enviar(T const&)'],
  ['dos-plantillas', 'puntero', 'enviar(T*)'],
  ['la-que-exige-mas', 'entero', 'enviar(T), con T entero'],
  ['la-que-no-cumple', 'no-cumple', 'enviar(T)'],
  ['una-plantilla-que-no-entra', 'lista', 'correo::enviar(Carta const&)'],
  ['una-letra', 'letra', 'enviar(int)'],
  ['un-long', 'largo', null],
  ['con-puntos-suspensivos', 'puntos', 'correo::enviar(Carta const&)'],
];
/** GCC deja pasar una que la norma no admite. Con `-pedantic-errors` hace lo que Clang. */
const CON_GCC: Readonly<Record<string, string>> = { 'dos-argumentos': 'dos-argumentos-estricto' };

/** Lo que se le hace a cada argumento, en placas. El `const` de más quita media. */
const alturas = (recibe: readonly (Argumento | string | undefined)[]): readonly number[] =>
  recibe.flatMap((una) =>
    typeof una === 'object' ? [PLACAS[una.manera] - (una.conAlgoMas === true ? 0.5 : 0)] : [],
  );
/** Mejor es no perder en ningún argumento y ganar en alguno. */
const gana = (una: readonly number[], otra: readonly number[]): boolean =>
  una.every((alto, i) => alto >= (otra[i] ?? 0)) && una.some((alto, i) => alto > (otra[i] ?? 0));

/** Las que no pierden contra ninguna de las que pueden. */
function lasMejores({ candidatas }: Situacion): readonly string[] {
  const pueden = COLUMNAS.flatMap((id) => {
    const { entra, recibe } = candidatas[id];
    const suyas = alturas(recibe);
    return entra && suyas.length > 0 ? [{ id, suyas }] : [];
  });
  return pueden.flatMap(({ id, suyas }) => (pueden.some((otra) => gana(otra.suyas, suyas)) ? [] : [id]));
}

describe('la que cae en la última fila', () => {
  it('está compilada en todas las situaciones', () => {
    expect(COMPILADA.map(([cual]) => cual)).toEqual(Object.keys(SITUACIONES));
  });

  it.each(
    COMPILADA.flatMap(([cual, paso, escribe]) =>
      [CON_GCC[paso] ?? paso, `${paso}-clang`].map((id) => [cual, id, escribe] as const),
    ),
  )('en «%s» es la que se llama en el paso %s', (cual, id, escribe) => {
    const { codigoDeSalida, salida } = pasos.find((paso) => paso.id === id) ?? {};
    const situacion: Situacion = SITUACIONES[cual];
    expect(codigoDeSalida).toBeDefined();
    expect(codigoDeSalida === 0 ? salida?.trim() : null).toBe(escribe);
    // Si no llega ninguna, si llegan dos o si la que llega está borrada, el programa no compila.
    expect(situacion.llegan.length === 1 && situacion.prohibida !== true).toBe(escribe !== null);
  });

  it.each(COMPILADA)('en «%s» es la que menos pierde, o la que gana el desempate', (cual) => {
    const situacion: Situacion = SITUACIONES[cual];
    const mejores = lasMejores(situacion);
    if (situacion.decide === undefined) expect(situacion.llegan).toEqual(mejores);
    else {
      expect(mejores.length).toBeGreaterThan(1);
      expect(mejores).toEqual(expect.arrayContaining([...situacion.llegan]));
    }
  });
});
