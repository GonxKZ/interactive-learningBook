import { describe, expect, it } from 'vitest';
import { LIBRO, nombrado } from './_pruebas/libro-pequeno.ts';
import { escribirIndice, leerIndice } from './formato.ts';
import { CAMPOS, crearNombres } from './nombres.ts';
import type { Nombrado } from './nombrados.ts';

function leer(libro: readonly Nombrado[]) {
  const indice = leerIndice(escribirIndice(libro));
  const nombres = crearNombres(indice);
  const { formas, palabras, usos, campos } = nombres;
  const formasDe = (texto: number): readonly (string | undefined)[] =>
    [...palabras.valores.subarray(palabras.inicios[texto], palabras.inicios[texto + 1])].map(
      (forma) => formas[forma],
    );
  /** Los nombres por los que se encuentra una entrada, con el campo de cada uno. */
  const usosDe = (entrada: number): readonly (readonly [string | undefined, string])[] =>
    Array.from({ length: (usos.inicios[entrada + 1] ?? 0) - (usos.inicios[entrada] ?? 0) }, (_, cual) => {
      const uso = (usos.inicios[entrada] ?? 0) + cual;
      return [CAMPOS[campos[uso] ?? -1], formasDe(usos.valores[uso] ?? -1).join(' ')];
    });
  return { indice, nombres, formasDe, usosDe };
}

describe('los nombres, con números', () => {
  it('cada texto son sus palabras, sin tildes, sin mayúsculas y sin signos', () => {
    const { indice, formasDe } = leer([
      nombrado('termino:a', 'línea de caché'),
      nombrado('mito:1', '¿Qué es «la caché»?'),
    ]);
    expect(indice.filas.map(({ titulo }) => formasDe(titulo))).toEqual([
      ['linea', 'de', 'cache'],
      ['que', 'es', 'la', 'cache'],
    ]);
  });

  it('las formas no se repiten, y se sabe cuáles pueden faltar', () => {
    const { nombres } = leer([
      nombrado('termino:linea-de-cache', 'línea de caché'),
      nombrado('termino:linea-de-la-cache', 'Línea de la CACHE'),
    ]);
    expect(nombres.formas.toSorted()).toEqual(['cache', 'de', 'la', 'linea']);
    const vacias = nombres.formas.filter((_, forma) => nombres.vacias[forma] === 1);
    expect(vacias.toSorted()).toEqual(['de', 'la']);
  });

  it('el largo de un nombre son sus letras, con los signos y los espacios', () => {
    const titulos = [
      'TLB',
      'línea de caché',
      'La TLB (por dentro)',
      '¿Y si no está?',
      'El C++ de Linux in 1991',
    ];
    const { indice, nombres } = leer([
      ...titulos.map((titulo, cual) => nombrado(`mito:${cual}`, titulo)),
      nombrado('recurso:a', 'Reading of the Linux kernel, one line at a time'),
      ...LIBRO,
    ]);
    const largos = indice.filas.map(({ titulo }) => nombres.largos[titulo]);
    expect(largos).toEqual(indice.filas.map(({ titulo }) => indice.texto(titulo).length));
  });

  it('de una palabra escrita junta se guardan los trozos, y de las demás nada', () => {
    const { indice, nombres } = leer([
      nombrado('termino:a', 'la SwissTable'),
      nombrado('termino:b', 'tabla'),
    ]);
    const { formas, partes, palabras } = nombres;
    const [donde = -1] = partes.keys();
    expect([...partes.values()].map((trozos) => trozos.map((forma) => formas[forma]))).toEqual([
      ['swiss', 'table'],
    ]);
    expect(formas[palabras.valores[donde] ?? -1]).toBe('swisstable');
    expect(donde - (palabras.inicios[indice.filas[0]?.titulo ?? -1] ?? 0)).toBe(1);
  });
});

describe('por qué nombres se encuentra cada entrada', () => {
  it('por el suyo, los otros, los de los términos que explica y sus datos, cada uno en su campo', () => {
    const { usosDe } = leer([
      nombrado('termino:tlb', 'TLB', { alias: ['translation lookaside buffer'] }),
      nombrado('capitulo:tlb', 'Una caché', { alias: ['2·8'], explica: ['termino:tlb'] }),
      nombrado('recurso:a', 'Paging', { datos: ['Tom Kilburn', '1962'] }),
    ]);
    expect(usosDe(0)).toEqual([
      ['titulo', 'tlb'],
      ['otro-nombre', 'translation lookaside buffer'],
    ]);
    expect(usosDe(1)).toEqual([
      ['titulo', 'una cache'],
      ['otro-nombre', '2 8'],
      ['explica', 'tlb'],
      ['explica', 'translation lookaside buffer'],
    ]);
    expect(usosDe(2)).toEqual([
      ['titulo', 'paging'],
      ['datos', 'tom kilburn'],
      ['datos', '1962'],
    ]);
  });
});
