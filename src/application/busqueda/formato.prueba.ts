import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { nombradosDe } from './_pruebas/leer-nombrados.ts';
import { LIBRO, nombrado } from './_pruebas/libro-pequeno.ts';
import { PARTES_DEL_INDICE, VERSION_DEL_INDICE, escribirIndice, leerIndice } from './formato.ts';
import type { ParteDelIndice } from './formato.ts';
import type { Nombrado } from './nombrados.ts';

const idaYVuelta = (nombrados: readonly Nombrado[]): readonly Nombrado[] =>
  nombradosDe(leerIndice(escribirIndice(nombrados)));
const elementos = (nombrados: readonly Nombrado[]): readonly string[] =>
  nombrados.map(({ elemento }) => elemento);

const ConVocablos = z.object({ vocablos: z.string().nullable() });
/** Las palabras y los signos que trae una parte. */
const palabrasDeLaParte = (parte: ParteDelIndice | undefined): readonly string[] =>
  ConVocablos.parse(JSON.parse(parte?.texto ?? '')).vocablos?.split('\n') ?? [];
const primeraParte = (nombrados: readonly Nombrado[]): readonly string[] =>
  palabrasDeLaParte(escribirIndice(nombrados)[0]);

describe('el índice de nombres de viaje', () => {
  it('se lee lo mismo que se escribió, con lo urgente delante', () => {
    const leido = idaYVuelta(LIBRO);
    expect(leido).toHaveLength(LIBRO.length);
    expect(leido).toEqual(expect.arrayContaining([...LIBRO]));
    const clases = elementos(leido).map((elemento) => elemento.split(':')[0]);
    expect(clases.indexOf('seccion')).toBeGreaterThan(clases.lastIndexOf('mito'));
    expect(clases.indexOf('recurso')).toBeGreaterThan(clases.lastIndexOf('pieza'));
  });

  it('una lista vacía también', () => {
    expect(escribirIndice([])).toHaveLength(PARTES_DEL_INDICE);
    expect(idaYVuelta([])).toEqual([]);
  });

  it('con las partes que han llegado ya se lee lo suyo', () => {
    const partes = escribirIndice(LIBRO);
    const leidos = [1, 2, 3].map((cuantas) => elementos(nombradosDe(leerIndice(partes.slice(0, cuantas)))));
    expect(leidos[0]?.some((elemento) => /^(seccion|pieza|recurso):/u.test(elemento))).toBe(false);
    expect(leidos[1]?.some((elemento) => elemento.startsWith('recurso:'))).toBe(false);
    expect(leidos[2]?.slice(0, leidos[1]?.length)).toEqual(leidos[1]);
    expect(leidos[1]?.slice(0, leidos[0]?.length)).toEqual(leidos[0]);
  });
});

describe('lo que no se escribe porque se puede calcular', () => {
  it('el identificador que sale del título, entero o con sus primeras palabras', () => {
    const lista = [
      nombrado('capitulo:ambito-y-vida', 'Ámbito y vida'),
      nombrado('capitulo:tabla-de-paginas', '¿Tabla  de páginas (de 4 KiB)?'),
      nombrado(
        'seccion:ambito-y-vida#la-palabra-y-el-objeto-al-que-señala',
        'La palabra y el objeto al que señala',
      ),
      nombrado('seccion:ambito-y-vida#c20-y-el-módulo-3', 'C++20 y el módulo 3'),
    ];
    const palabras = escribirIndice(lista).flatMap(palabrasDeLaParte);
    expect(palabras.some((palabra) => palabra.includes('-') || palabra === 'c20')).toBe(false);
    expect(palabras).not.toContain('ambito');
    expect(palabras).not.toContain('paginas');
    expect(idaYVuelta(lista)).toEqual(lista);
  });

  it('el que no sale del título se escribe con las palabras del libro que ya están', () => {
    const lista = [
      nombrado('termino:pagina', 'página'),
      nombrado('capitulo:pagina-marco', 'Qué es una página'),
    ];
    expect(primeraParte(lista)).toEqual(expect.arrayContaining(['página', 'marco']));
    expect(primeraParte(lista)).not.toContain('pagina');
    expect(idaYVuelta(lista)).toEqual(lista);
  });

  it('el principio que comparten los identificadores de una clase va una vez, hasta un guion', () => {
    const lista = [
      nombrado('lamina:lam-cache-l1', 'Una vía'),
      nombrado('lamina:lam-cache-l2', 'Dos vías'),
      nombrado('lamina:lam-cable', 'Tres vías'),
      nombrado('ruta:track-uno', 'Primera'),
    ];
    const [primera] = escribirIndice(lista);
    expect(JSON.parse(primera?.texto ?? '')).toMatchObject({
      grupos: [
        { clase: 'lamina', cuantos: 3, prefijo: 'lam-' },
        { clase: 'ruta', cuantos: 1, prefijo: '' },
      ],
    });
    expect(idaYVuelta(lista)).toEqual(lista);
  });

  it('lo que el contexto dice de la propia entrada o de lo que la contiene', () => {
    const lista = [
      nombrado('termino:linea-de-cache', 'línea de caché', {
        alias: ['cache line'],
        contexto: 'Término, en inglés cache line',
      }),
      nombrado('capitulo:tlb', 'Una caché', { alias: ['2·8'], contexto: 'Capítulo 2·8' }),
      nombrado('lamina:lam-tlb', 'La TLB por dentro', { contexto: 'Lámina' }),
      nombrado('seccion:tlb#cuando-no-esta', 'Cuando no está', { contexto: '2·8 Una caché' }),
      nombrado('pieza:lam-tlb#marco', 'Marco', { contexto: 'Pieza de «La TLB por dentro»' }),
      nombrado('pieza:lam-tlb#bit', 'Bit', { contexto: 'Pieza de «La TLB por dentro»' }),
      nombrado('recurso:a', 'A', { contexto: 'Ana Ruiz, 1978', datos: ['Ana Ruiz', '1978'] }),
      nombrado('recurso:b', 'B', { contexto: 'Eva Paz, 1980', datos: ['Eva Paz', '1980', '1979'] }),
    ];
    const leido = leerIndice(escribirIndice(lista));
    expect(nombradosDe(leido)).toEqual(lista);
    // En un contexto solo quedan las palabras que no están en ningún otro sitio.
    const largo = (posicion: number): number => {
      const contexto = leido.filas[posicion]?.contexto ?? 0;
      return (leido.textos.inicios[contexto + 1] ?? 0) - (leido.textos.inicios[contexto] ?? 0);
    };
    expect(lista.map((_, posicion) => largo(posicion))).toEqual([6, 3, 1, 3, 5, 5, 1, 1]);
    // Y si es igual que el de antes, ni eso: es el mismo texto.
    expect(leido.filas[5]?.contexto).toBe(leido.filas[4]?.contexto);
  });

  it('una palabra que lleva mayúscula en algún sitio vale también donde la mayúscula ya se espera', () => {
    const lista = [
      nombrado('termino:reloj', 'reloj de Lamport'),
      nombrado('capitulo:lamport', 'Lamport pone los relojes en hora'),
      nombrado('capitulo:relojes', 'Relojes'),
    ];
    const palabras = primeraParte(lista);
    expect(palabras).toContain('Lamport');
    expect(palabras).not.toContain('lamport');
    expect(palabras).toContain('relojes');
    expect(palabras).not.toContain('Relojes');
    expect(idaYVuelta(lista)).toEqual(lista);
  });

  it('las palabras de una parte no se repiten en las siguientes', () => {
    const [primera, segunda] = escribirIndice([
      nombrado('termino:pagina', 'página'),
      nombrado('pieza:lam-tlb#pagina', 'Página virtual'),
    ]).map(palabrasDeLaParte);
    expect(primera).toEqual(['página']);
    expect(segunda).toEqual(expect.arrayContaining(['virtual']));
    expect(segunda).not.toContain('página');
  });

  it('numera primero las palabras más usadas y las demás por orden alfabético', () => {
    // 120 caben en un byte: las que salen dos veces van delante de las que salen una.
    const repetidas = Array.from({ length: 120 }, (_, cual) => `z${cual}`);
    const sueltas = ['beta', 'Alfa', 'gamma', 'alfa'];
    const palabras = primeraParte([
      nombrado('termino:a', repetidas.join(' ')),
      nombrado('termino:b', [...sueltas, ...repetidas].join(' ')),
    ]);
    expect(new Set(palabras.slice(0, 120))).toEqual(new Set(repetidas));
    expect(palabras.slice(120).map((palabra) => palabra.toLowerCase())).toEqual([
      'a',
      'alfa',
      'alfa',
      'b',
      'beta',
      'gamma',
    ]);
  });
});

describe('lo que es un error de quien escribe el libro', () => {
  it('explicar algo que no está en el índice', () => {
    expect(() => escribirIndice([nombrado('capitulo:tlb', 'TLB', { explica: ['termino:tlb'] })])).toThrow(
      'capitulo:tlb explica termino:tlb, que no está en el índice',
    );
  });

  it('un nombre con un salto de línea', () => {
    expect(() => escribirIndice([nombrado('termino:tlb', 'TLB\nrota')])).toThrow(
      'Hay un salto de línea en «\n»',
    );
  });
});

describe('un índice roto se rechaza diciendo por qué', () => {
  /** Un término y su contexto; las palabras se numeran desde ocho: TLB, Término. */
  const [entera] = escribirIndice([nombrado('termino:tlb', 'TLB', { contexto: 'Término' })]);
  if (entera === undefined) throw new Error('El índice no tiene partes');
  const leer = (cambios: Partial<ParteDelIndice>) => () => leerIndice([{ ...entera, ...cambios }]);
  const conCabecera = (cambios: Readonly<Record<string, unknown>>) =>
    leer({ texto: JSON.stringify({ ...JSON.parse(entera.texto), ...cambios }) });
  const conNumeros = (cambiar: (numeros: number[]) => readonly number[]) =>
    leer({ numeros: Uint8Array.from(cambiar([...entera.numeros])) });
  const roto = (motivo: string): string => `El índice de nombres está roto: ${motivo}`;

  it('la parte que sirve de base a los casos rotos se lee bien', () => {
    expect(nombradosDe(leer({})())).toEqual([nombrado('termino:tlb', 'TLB', { contexto: 'Término' })]);
    // Título y fin, padre, otros nombres, datos, contexto y fin, lo que explica e identificador.
    expect([...entera.numeros]).toEqual([8, 0, 0, 0, 0, 9, 0, 0, 0]);
  });

  it('de otra versión', () => {
    expect(conCabecera({ version: 1 })).toThrow(
      `El índice de nombres es de la versión 1 y este buscador lee la ${VERSION_DEL_INDICE}`,
    );
  });

  it.each([
    ['', 'la cabecera no es JSON'],
    ['3', 'no dice de qué versión es'],
    ['null', 'no dice de qué versión es'],
    ['{}', 'no dice de qué versión es'],
  ])('sin cabecera: %s', (texto, motivo) => {
    expect(leer({ texto })).toThrow(roto(motivo));
  });

  it.each([
    [{ grupos: 3 }, 'no tiene grupos'],
    [{ grupos: [3] }, 'un grupo no es un objeto'],
    [{ grupos: [null] }, 'un grupo no es un objeto'],
    [{ grupos: [{ clase: 'planeta', cuantos: 1, prefijo: '' }] }, 'la clase "planeta" no existe'],
    [
      { grupos: [{ clase: 'termino', prefijo: '' }] },
      'el grupo termino no dice cuántas entradas tiene o cómo empiezan',
    ],
    [
      { grupos: [{ clase: 'termino', cuantos: 1 }] },
      'el grupo termino no dice cuántas entradas tiene o cómo empiezan',
    ],
    [{ vocablos: 3 }, 'no tiene vocabulario'],
    [{ vocablos: null }, 'la ficha 8 no está en el vocabulario'],
    [{ vocablos: 'TLB' }, 'la ficha 9 no está en el vocabulario'],
  ])('con la cabecera estropeada: %j', (cambios, motivo) => {
    expect(conCabecera(cambios)).toThrow(roto(motivo));
  });

  it('cortado, o con algo de más', () => {
    expect(conNumeros((numeros) => numeros.slice(0, -1))).toThrow(roto('se acaba antes de tiempo'));
    expect(conNumeros((numeros) => [...numeros, 0, 0])).toThrow(roto('sobran 2 bytes al final'));
  });

  it('con posiciones de entradas que no existen', () => {
    // El padre, dos sitios más allá de «ninguno»; y un término explicado, uno más allá del primero.
    expect(conNumeros((numeros) => numeros.with(2, 4))).toThrow(
      roto('termino señala la entrada 1, que no existe'),
    );
    expect(conNumeros((numeros) => numeros.with(2, 1))).toThrow(
      roto('termino señala la entrada -2, que no existe'),
    );
    expect(conNumeros((numeros) => numeros.with(7, 1).toSpliced(8, 0, 2))).toThrow(
      roto('termino señala la entrada 1, que no existe'),
    );
  });

  it('con un primer contexto que repite el anterior', () => {
    expect(conNumeros((numeros) => numeros.with(5, 2).toSpliced(6, 1))).toThrow(
      roto('el primer contexto de termino dice que repite el anterior'),
    );
  });
});
