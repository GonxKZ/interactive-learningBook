import { describe, expect, it } from 'vitest';
import { dato, elemento, titulo } from './_pruebas/documentos.ts';
import type { BloqueDePrueba } from './_pruebas/documentos.ts';
import { fragmentosDe, hallazgosDe } from './_pruebas/revision.ts';
import { dosPuntos, faltanFrasesLargas } from './ritmo.ts';

/** Una frase de `n` palabras que empieza por `primera`. */
const frase = (primera: string, n: number): string =>
  `${[primera, ...Array<string>(n - 1).fill('pala')].join(' ')}.`;
/** `cuantas` frases de `n` palabras, numeradas para poder reconocerlas. */
const frasesDe = (cuantas: number, n: number, desde = 1): string =>
  Array.from({ length: cuantas }, (_, indice) => frase(`F${String(desde + indice)}`, n)).join(' ');

describe('faltan frases largas', () => {
  const avisa = (...bloques: readonly (string | BloqueDePrueba)[]): string[] =>
    hallazgosDe(faltanFrasesLargas, ...bloques).map(({ mensaje }) => mensaje);

  it('avisa una vez, en la primera frase, si menos de una de cada treinta pasa de 30 palabras', () => {
    const hallazgos = hallazgosDe(faltanFrasesLargas, frasesDe(60, 12), frasesDe(40, 30, 61));
    expect(hallazgos.map(({ fragmento, mensaje, gravedad }) => [fragmento, mensaje, gravedad])).toEqual([
      [
        frase('F1', 12),
        'Solo 0 de las 100 frases de este texto pasan de 30 palabras: faltan las que llevan su porqué dentro.',
        'aviso',
      ],
    ]);
  });

  it('calla con una de cada treinta, y avisa con una menos', () => {
    expect(avisa(frasesDe(116, 12), frasesDe(4, 31, 117))).toEqual([]);
    expect(avisa(frasesDe(117, 12), frasesDe(4, 31, 118))).toEqual([
      'Solo 4 de las 121 frases de este texto pasan de 30 palabras: faltan las que llevan su porqué dentro.',
    ]);
  });

  it('con menos de sesenta frases no se puede saber', () => {
    expect(avisa(frasesDe(59, 12))).toEqual([]);
    expect(avisa(frasesDe(60, 12))).toHaveLength(1);
  });

  it('dos frases cortas no hacen una larga porque la segunda empiece por un código o detrás de una letra', () => {
    const cortas = 'Una frase de once palabras que no llega a las treinta.';
    const pegadas = [
      ...Array<string>(30).fill(`${cortas} \`free\` ${'devuelve lo que se pidió antes y '.repeat(3)}ya.`),
      ...Array<string>(30).fill(
        `${cortas.replace('.', ' de C.')} Los ${'otros dos van más despacio que él y '.repeat(2)}ya.`,
      ),
    ];
    expect(avisa(...pegadas)).toHaveLength(1);
  });

  it('cuenta lo que se lee, también el código y las citas', () => {
    const llamada = `Una ${'uno '.repeat(12)}\`${'dos '.repeat(12)}\` «${'tres '.repeat(12)}».`;
    expect(avisa(frasesDe(100, 12), Array<string>(5).fill(llamada).join(' '))).toEqual([]);
  });

  it('solo mira los párrafos: ni títulos, ni listas, ni archivos de datos', () => {
    const largas = frasesDe(20, 40);
    expect(avisa(elemento(largas), titulo(2, largas), frasesDe(100, 12))).toHaveLength(1);
    expect(avisa(dato(frasesDe(200, 12)))).toEqual([]);
    expect(avisa('`codigo`', frasesDe(100, 12))).toHaveLength(1);
  });
});

describe('dos puntos', () => {
  const conDosPuntos = (n: number): string =>
    Array.from({ length: n }, (_, indice) => `Dato ${String(indice)}: va aquí.`).join(' ');

  /** Un texto de `total` palabras sin dos puntos. */
  const relleno = (total: number): string => Array<string>(total).fill('pala').join(' ');

  it('avisa una vez, en los primeros, cuando hay más de nueve por cada mil palabras', () => {
    const hallazgos = hallazgosDe(dosPuntos, 'Lo hace porque puede.', conDosPuntos(5));
    expect(
      hallazgos.map(({ fragmento, inicio, mensaje, gravedad }) => [fragmento, inicio, mensaje, gravedad]),
    ).toEqual([
      [
        ':',
        'Lo hace porque puede.\n\nDato 0'.length,
        'Hay 5 dos puntos dentro de las frases en 24 palabras y 1 «porque», «así que» o «por eso»: el razonamiento se va en los dos puntos.',
        'aviso',
      ],
    ]);
  });

  it('cuenta por palabras: los mismos dos puntos en un texto largo no son una muletilla', () => {
    // Cinco frases de cuatro palabras más el relleno: 9 por mil exactos son 5 en 555 palabras.
    expect(fragmentosDe(dosPuntos, conDosPuntos(5), relleno(535))).toEqual([':']);
    expect(fragmentosDe(dosPuntos, conDosPuntos(5), relleno(536))).toEqual([]);
  });

  it('calla si los conectores igualan a los dos puntos o si hay pocos', () => {
    expect(
      fragmentosDe(
        dosPuntos,
        conDosPuntos(5),
        'Porque sí, así que vale, por eso es, porque no y porque tampoco.',
      ),
    ).toEqual([]);
    expect(fragmentosDe(dosPuntos, conDosPuntos(4))).toEqual([]);
  });

  it('no suma los campos de un archivo de datos: cada uno se lee en su sitio', () => {
    expect(
      fragmentosDe(dosPuntos, ...Array.from({ length: 6 }, () => dato('Tres libros: uno de cada.'))),
    ).toEqual([]);
    expect(fragmentosDe(dosPuntos, conDosPuntos(4), dato('Tres libros: uno de cada.'))).toEqual([]);
    expect(fragmentosDe(dosPuntos, conDosPuntos(4), elemento('Otro dato: este.'))).toEqual([':']);
  });

  it('el límite es nueve por cada mil palabras, ni uno más', () => {
    // Nueve frases de cuatro palabras y 964 de relleno: nueve en mil palabras justas.
    expect(fragmentosDe(dosPuntos, conDosPuntos(9), relleno(964))).toEqual([]);
    expect(fragmentosDe(dosPuntos, conDosPuntos(9), relleno(963))).toEqual([':']);
  });

  it('un conector vale aunque se parta entre dos líneas', () => {
    expect(fragmentosDe(dosPuntos, conDosPuntos(5), 'Así\n  que sí, por\n  eso va, porque sí.')).toHaveLength(
      1,
    );
    expect(
      fragmentosDe(
        dosPuntos,
        conDosPuntos(5),
        'Así\n  que sí, por\n  eso va, porque sí, porque no y porque va.',
      ),
    ).toEqual([]);
  });

  /** Cada texto trae cinco veces el mismo uso, que bastarían para avisar si contara. */
  it.each([
    ['cierra un párrafo', Array.from({ length: 5 }, () => 'El programa queda así: ')],
    ['es de una hora', ['Sale a las 10:30, 11:45, 12:15, 13:20 y 14:05 cada día.']],
    ['sigue a una etiqueta en negrita', Array.from({ length: 5 }, () => '**Externo**: se ve desde fuera.')],
    ['va dentro de la negrita', Array.from({ length: 5 }, () => '**Interno:** solo dentro.')],
    ['es de un programa', ['El mapa `a: 1, b: 2, c: 3, d: 4, e: 5` tiene cinco claves.']],
  ])('no cuenta el que %s', (_, textos) => {
    expect(fragmentosDe(dosPuntos, ...textos)).toEqual([]);
  });

  it('una negrita en el párrafo no esconde los demás dos puntos, ni una cifra a un solo lado', () => {
    expect(fragmentosDe(dosPuntos, `La **pila** va aquí. ${conDosPuntos(5)}`)).toEqual([':']);
    expect(fragmentosDe(dosPuntos, `${conDosPuntos(5)} Al final va la **pila** entera.`)).toEqual([':']);
    expect(fragmentosDe(dosPuntos, Array<string>(5).fill('Salen 3: uno, dos y tres.').join(' '))).toEqual([
      ':',
    ]);
  });
});
