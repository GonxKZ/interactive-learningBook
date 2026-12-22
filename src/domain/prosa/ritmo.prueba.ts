import { describe, expect, it } from 'vitest';
import { dato, documento, elemento, titulo } from './_pruebas/documentos.ts';
import { fragmentosDe, hallazgosDe } from './_pruebas/revision.ts';
import { revisar } from './revisar.ts';
import { dosPuntos, ritmoDeMetronomo } from './ritmo.ts';

/** Una frase de `n` palabras que empieza por `primera`. */
const frase = (primera: string, n: number): string =>
  `${[primera, ...Array<string>(n - 1).fill('pala')].join(' ')}.`;
/** `cuantas` frases de `n` palabras, numeradas para poder reconocerlas. */
const frasesDe = (cuantas: number, n: number, desde = 1): string =>
  Array.from({ length: cuantas }, (_, indice) => frase(`F${String(desde + indice)}`, n)).join(' ');

describe('ritmo de metrónomo', () => {
  it('avisa de seis frases seguidas de entre 8 y 20 palabras, en la primera de ellas', () => {
    const hallazgos = hallazgosDe(ritmoDeMetronomo, frasesDe(6, 10));
    expect(hallazgos.map(({ fragmento, mensaje, gravedad }) => [fragmento, mensaje, gravedad])).toEqual([
      [frase('F1', 10), 'Empiezan 6 frases seguidas de entre 8 y 20 palabras: suenan a metrónomo.', 'aviso'],
    ]);
  });

  it('cuenta la racha entera y la sigue de un párrafo a otro y por encima de las listas', () => {
    expect(
      hallazgosDe(ritmoDeMetronomo, frasesDe(4, 8), elemento('un punto de la lista'), frasesDe(5, 20, 5)).map(
        ({ mensaje }) => mensaje,
      ),
    ).toEqual(['Empiezan 9 frases seguidas de entre 8 y 20 palabras: suenan a metrónomo.']);
  });

  it('calla si una frase se sale de la medida o si un titular corta la racha', () => {
    expect(fragmentosDe(ritmoDeMetronomo, frasesDe(5, 10))).toEqual([]);
    expect(
      fragmentosDe(ritmoDeMetronomo, `${frasesDe(3, 10)} ${frase('Larga', 21)} ${frasesDe(3, 10)}`),
    ).toEqual([]);
    expect(
      fragmentosDe(
        ritmoDeMetronomo,
        `${frasesDe(3, 10)} Corta de siete palabras aquí y ya. ${frasesDe(3, 10)}`,
      ),
    ).toEqual([]);
    expect(
      fragmentosDe(ritmoDeMetronomo, frasesDe(3, 10), titulo(2, 'Otro apartado'), frasesDe(3, 10)),
    ).toEqual([]);
  });

  it('una frase que es solo código o un nombre de la ontología no corta la racha ni suma', () => {
    const texto = `${frasesDe(3, 10)} Memoria caché. ${frasesDe(3, 10)}`;
    const hallazgos = revisar(documento(texto), {
      reglas: [ritmoDeMetronomo],
      terminos: new Set(['memoria caché']),
    });
    expect(hallazgos.map(({ mensaje }) => mensaje)).toEqual([
      'Empiezan 6 frases seguidas de entre 8 y 20 palabras: suenan a metrónomo.',
    ]);
  });

  it('no cuenta el código ni los nombres de la ontología al medir una frase', () => {
    const conCodigo = 'Esta frase tiene siete palabras y además `una llamada larga con muchos argumentos`.';
    expect(fragmentosDe(ritmoDeMetronomo, `${frasesDe(3, 10)} ${conCodigo} ${frasesDe(3, 10)}`)).toEqual([]);
    const conTermino = 'La memoria caché guarda una copia de los datos.';
    const texto = `${frasesDe(3, 10)} ${conTermino} ${frasesDe(3, 10)}`;
    expect(revisar(documento(texto), { reglas: [ritmoDeMetronomo] })).toHaveLength(1);
    expect(
      revisar(documento(texto), { reglas: [ritmoDeMetronomo], terminos: new Set(['memoria caché']) }),
    ).toEqual([]);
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
