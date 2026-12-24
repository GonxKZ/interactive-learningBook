import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { analizar } from './analizador.ts';
import {
  escritaPorElTipo,
  prohibicionDe,
  signoDe,
  textoDeTrozos,
  tipoDeCapas,
  trozosDe,
} from './escritura.ts';
import type { CapaElegida } from './escritura.ts';
import { fraseDe, textoDe } from './frase.ts';
import { entender } from './significado.ts';
import type { Capa } from './significado.ts';
import { escribirLimite, escribirTipo, fundamental, mismoTipo } from './tipos.ts';

const capa: fc.Arbitrary<CapaElegida> = fc.oneof(
  { weight: 3, arbitrary: fc.constant<CapaElegida>({ clase: 'puntero', cv: [] }) },
  fc.constant<CapaElegida>({ clase: 'puntero', cv: ['const'] }),
  fc.constant<CapaElegida>({ clase: 'referencia', valor: 'lvalue' }),
  fc.constant<CapaElegida>({ clase: 'referencia', valor: 'rvalue' }),
  fc.constant<CapaElegida>({ clase: 'miembro', de: 'S' }),
  fc.integer({ min: 1, max: 40 }).map((limite): CapaElegida => ({ clase: 'array', limite })),
  fc
    .constantFrom<string[][]>([], ['int'], ['char', 'double'])
    .map((parametros): CapaElegida => ({ clase: 'funcion', parametros })),
);
const cadena = fc.array(capa, { maxLength: 6 });
const ENTERO = fundamental('int');

/** La capa que ha entendido el analizador, dicha como la elige el lector. */
const signoLeido = (leida: Capa, texto: string): string =>
  leida.clase === 'array'
    ? `[${escribirLimite(leida.limite)}]`
    : leida.clase === 'puntero'
      ? signoDe({ clase: 'puntero', cv: leida.cv })
      : leida.clase === 'referencia'
        ? signoDe(leida)
        : leida.clase === 'miembro'
          ? `${leida.de}::*`
          : texto;

describe('escribir y leer son el mismo camino', () => {
  test.prop([cadena])(
    'lo que se escribe, leído otra vez, tiene las mismas capas y el mismo tipo',
    (capas) => {
      fc.pre(prohibicionDe(capas) === null);
      const texto = textoDeTrozos(trozosDe('x', capas, 'int'));
      const analisis = analizar(`struct S;\nextern ${texto}`, 'cpp');
      const { declarados, errores } = entender(analisis);
      const lectura = declarados.at(-1)?.lectura;
      expect(errores).toEqual([]);
      expect(
        lectura?.capas.map((una, i) => signoLeido(una, signoDe(capas[i] ?? { clase: 'puntero', cv: [] }))),
      ).toEqual(capas.map(signoDe));
      const tipo = tipoDeCapas(capas, ENTERO);
      expect(
        tipo !== null && lectura?.tipo !== null && lectura !== undefined && mismoTipo(tipo, lectura.tipo),
      ).toBe(true);
    },
  );

  test.prop([cadena])('por trozos y por el tipo sale el mismo texto', (capas) => {
    fc.pre(prohibicionDe(capas) === null);
    const sinHuecos = (texto: string | null): string | undefined => texto?.replace(/\s+/gu, '');
    expect(sinHuecos(escritaPorElTipo('x', capas, ENTERO))).toBe(
      sinHuecos(textoDeTrozos(trozosDe('x', capas, 'int'))),
    );
  });

  test.prop([cadena])('una cadena prohibida lo sigue siendo con más capas por delante', (capas) => {
    fc.pre(prohibicionDe(capas) !== null);
    expect(prohibicionDe([{ clase: 'puntero', cv: [] }, ...capas])).toEqual(prohibicionDe(capas));
  });

  test.prop([cadena])('la frase va en el orden de las capas y de los pasos del analizador', (capas) => {
    fc.pre(prohibicionDe(capas) === null);
    const analisis = analizar(`struct S;\nextern ${textoDeTrozos(trozosDe('x', capas, 'int'))}`, 'cpp');
    const declarado = entender(analisis).declarados.at(-1);
    const frase = declarado === undefined ? [] : fraseDe(declarado, analisis);
    const pasos = frase.map(({ paso }) => paso);
    const ordenes = frase.map(({ orden }) => orden);
    expect(pasos).toEqual([...pasos].sort((a, b) => a - b));
    expect(ordenes).toEqual([...ordenes].sort((a, b) => a - b));
    expect(textoDe(frase)).toMatch(/^`x` es /u);
    expect(escribirTipo(ENTERO)).toBe('int');
  });
});
