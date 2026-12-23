import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { numeroEscrito } from '../texto/numeros.ts';
import { pieza, vinculo } from './_pruebas/nucleo.ts';
import { indexarAnatomia } from './anatomia.ts';
import type { Anatomia, Cifra, Pieza } from './anatomia.ts';
import { defectosDeRelato, destinosDe, partir, relatoDe } from './relato.ts';

describe('partir', () => {
  it('separa el texto de las piezas, los casos, las citas y las palabras en inglés', () => {
    expect(
      partir('Lo elige el [descodificador](descodificador-de-filas), *row decoder*.{salp §2.1, p. 3}'),
    ).toEqual([
      { clase: 'texto', texto: 'Lo elige el ' },
      {
        clase: 'pieza',
        palabras: [{ clase: 'texto', texto: 'descodificador' }],
        id: 'descodificador-de-filas',
      },
      { clase: 'texto', texto: ', ' },
      { clase: 'ingles', texto: 'row decoder' },
      { clase: 'texto', texto: '.' },
      { clase: 'cita', obra: 'salp', lugar: '§2.1, p. 3' },
    ]);
    expect(partir('[se cierra](caso:conflicto-de-fila)')).toEqual([
      { clase: 'caso', palabras: [{ clase: 'texto', texto: 'se cierra' }], id: 'conflicto-de-fila' },
    ]);
  });

  it('no pierde ni una letra de un texto sin marcas', () => {
    fc.assert(
      fc.property(
        fc.string().filter((texto) => texto !== '' && !/[[\]{}*`‹›]/u.test(texto)),
        (texto) => {
          expect(partir(texto)).toEqual([{ clase: 'texto', texto }]);
        },
      ),
    );
  });

  it('lo que va entre acentos graves se escribe tal cual, con las marcas que lleve dentro', () => {
    expect(partir('Escribe `a[i] = *p;` y ya')).toEqual([
      { clase: 'texto', texto: 'Escribe ' },
      { clase: 'codigo', texto: 'a[i] = *p;' },
      { clase: 'texto', texto: ' y ya' },
    ]);
  });

  it('dentro de un enlace, el código sigue siendo código y sus corchetes no lo cierran', () => {
    expect(partir('Lleva a [`v[i]` y `*p`](lee-bytes).')).toEqual([
      { clase: 'texto', texto: 'Lleva a ' },
      {
        clase: 'pieza',
        palabras: [
          { clase: 'codigo', texto: 'v[i]' },
          { clase: 'texto', texto: ' y ' },
          { clase: 'codigo', texto: '*p' },
        ],
        id: 'lee-bytes',
      },
      { clase: 'texto', texto: '.' },
    ]);
  });

  it('lo que va entre comillas simples dice qué es la pieza que se acaba de nombrar', () => {
    expect(partir('[Alimentación](vdd), ‹de donde vienen sus datos›.')).toEqual([
      { clase: 'pieza', palabras: [{ clase: 'texto', texto: 'Alimentación' }], id: 'vdd' },
      { clase: 'texto', texto: ', ' },
      { clase: 'acotacion', texto: 'de donde vienen sus datos' },
      { clase: 'texto', texto: '.' },
    ]);
    expect(() => partir('Alimentación, ‹de donde')).toThrow('Hay una marca sin cerrar en «‹de donde»');
  });

  it('una obra puede llevar un punto en su nombre', () => {
    expect(partir('{mit-6.1810-pgtbl §3}')).toEqual([
      { clase: 'cita', obra: 'mit-6.1810-pgtbl', lugar: '§3' },
    ]);
  });

  it('una marca a medias es un error de quien escribe, y se dice cuál', () => {
    expect(() => partir('Lo elige el [descodificador]')).toThrow('descodificador');
    expect(() => partir('Una cita {salp}')).toThrow('salp');
    expect(() => partir('Un `trozo')).toThrow('Hay una marca sin cerrar en «`trozo»');
  });
});

it('destinosDe reúne a dónde se puede ir desde un relato', () => {
  const relato = { apartados: [{ parrafos: ['Un [chip](chip) y [otro](chip).', '[Un caso](caso:leer).'] }] };
  expect(destinosDe(relato)).toEqual({ piezas: ['chip'], casos: ['leer'] });
});

describe('relatoDe', () => {
  it('de una unión con una pieza que no existe no dice nada', () => {
    const suelta = pieza('suelta', null, { union: { a: 'nadie', con: 'hilo', explicacion: 'Se pierde.' } });
    const { apartados } = relatoDe(
      suelta,
      indexarAnatomia({ piezas: [suelta], relaciones: [], recorridos: [] }),
    );
    expect(apartados.map(({ titulo }) => titulo)).not.toContain('Con qué está unida');
  });

  const cita = { recurso: 'la-guia', lugar: '§2, p. 3' };
  const cola = pieza('cola', null, {
    nombre: 'La *cola*, `rob`',
    queEs: 'Guarda lo que espera.',
    porQue: 'Se llena a rachas.',
    detalle: ['Es circular.'],
    familia: { cuantas: 4, seDistinguenPor: 'su número' },
    casos: [
      { cuando: 'Está llena', pasa: 'Nadie entra.', cita, recorrido: 'atasco' },
      { cuando: '¿Está vacía?', pasa: 'Nadie sale.' },
    ],
    cifras: [
      { nombre: 'Tamaño', valor: '64 entradas', categoria: 'implementacion', matiz: 'en Zen 4', cita },
      { nombre: 'Ancho', valor: '6', categoria: 'implementacion' },
    ],
    sinElla: 'Habría que parar.',
    union: { a: 'nucleo', con: 'encaje', explicacion: 'Así no se mueve' },
    cita,
  });
  const anatomia: Anatomia = {
    piezas: [cola, pieza('nucleo')],
    relaciones: [
      { ...vinculo('alimenta', 'cola', 'nucleo'), explicacion: 'Le da trabajo', cita },
      vinculo('controla', 'nucleo', 'cola'),
      vinculo('describe', 'cola', 'nucleo', 'lam-otra'),
    ],
    recorridos: [
      {
        id: 'atasco',
        titulo: 'Un atasco',
        pasos: [
          { pieza: 'cola', texto: 'a' },
          { pieza: 'nucleo', texto: 'b' },
        ],
      },
    ],
  };
  const indice = indexarAnatomia(anatomia);

  it('cuenta por orden qué es, por qué está, qué pasa, con qué está unida, sus cifras y qué pasa si falta', () => {
    expect(relatoDe(cola, indice)).toEqual({
      apartados: [
        {
          parrafos: [
            'Guarda lo que espera.{la-guia §2, p. 3}',
            'Hay 4 iguales, que se distinguen por su número.',
          ],
        },
        { titulo: 'Por qué está', parrafos: ['Se llena a rachas.', 'Es circular.'] },
        {
          titulo: 'Según lo que pase',
          parrafos: ['[Está llena](caso:atasco). Nadie entra.{la-guia §2, p. 3}', '¿Está vacía? Nadie sale.'],
        },
        {
          titulo: 'Con qué está unida',
          parrafos: [
            'Encaja en [nucleo](nucleo). Así no se mueve.',
            '[nucleo](nucleo), ‹adonde van sus datos›. Le da trabajo.{la-guia §2, p. 3}',
            '[nucleo](nucleo), ‹al mando de esto›. nucleo y cola.',
            'cola y nucleo.',
          ],
        },
        {
          titulo: 'En cifras',
          parrafos: ['Tamaño: 64 entradas, en Zen 4.{la-guia §2, p. 3}', 'Ancho: 6.'],
        },
        { titulo: 'Si faltara', parrafos: ['Habría que parar.'] },
      ],
    });
  });

  it('entre las cifras dice lo que ocupa y lo que cabe dentro', () => {
    const cifras: readonly Cifra[] = [{ nombre: 'Ancho', valor: '6', categoria: 'implementacion' }];
    const cabida: Pieza['cabida'] = [
      { cuantos: 4096, de: 'conjuntos' },
      { cuantos: 8, de: 'vías' },
    ];
    const enCifras = (datos: Partial<Pieza>) => {
      const sola = pieza('sola', null, datos);
      const { apartados } = relatoDe(sola, indexarAnatomia({ ...anatomia, piezas: [sola], relaciones: [] }));
      return apartados.find(({ titulo }) => titulo === 'En cifras')?.parrafos;
    };
    expect(
      enCifras({ cifras, cabida, ocupa: { regla: 'bits de la dirección', desde: 6, hasta: 11 } }),
    ).toEqual([
      'Bits de la dirección: 6 a 11.',
      `Dentro caben: ${numeroEscrito(4096)} conjuntos × 8 vías.`,
      'Ancho: 6.',
    ]);
    expect(enCifras({ ocupa: { regla: 'bits', desde: 0, hasta: 0 } })).toEqual(['Bits: 0.']);
    expect(enCifras({ ocupa: { regla: 'direcciones', desde: '0x0', hasta: '0xffff' } })).toEqual([
      'Direcciones: 0x0 a 0xffff.',
    ]);
    expect(enCifras({})).toBeUndefined();
  });

  it('cuenta en una frase lo que la une a varias por la misma razón, con las palabras de su matiz', () => {
    const lleva = (desde: string) => ({
      ...vinculo('apunta', desde, 'cola'),
      explicacion: 'Lleva su dirección.',
    });
    const seguidas = { matiz: 'justo-antes', explicacion: 'Sin hueco.' };
    const varias = indexarAnatomia({
      piezas: [cola, pieza('uno'), pieza('dos'), { ...pieza('tres'), nombre: '`idle`' }],
      relaciones: [
        lleva('uno'),
        { ...vinculo('precede', 'uno', 'cola'), ...seguidas },
        { ...vinculo('precede', 'dos', 'cola'), ...seguidas },
        lleva('dos'),
        { ...vinculo('precede', 'cola', 'tres'), ...seguidas },
        lleva('tres'),
      ],
      recorridos: [],
    });
    const matices = [
      {
        id: 'justo-antes',
        verbo: 'precede',
        directa: 'está justo antes que',
        inversa: 'está justo después de',
        queSignifica: 'Van seguidas.',
        detras: { directa: 'justo después de esto', inversa: 'justo antes de esto' },
      },
    ] as const;
    const unida = relatoDe(cola, varias, matices).apartados.find(
      ({ titulo }) => titulo === 'Con qué está unida',
    );
    expect(unida?.parrafos).toEqual([
      '[uno](uno), [dos](dos) e [`idle`](tres), ‹desde donde se apunta aquí›. Lleva su dirección.',
      '[uno](uno) y [dos](dos), ‹justo antes de esto›; [`idle`](tres), ‹justo después de esto›. Sin hueco.',
    ]);
  });

  it('se calla los apartados de los que no sabe nada', () => {
    const { sinElla: _, ...sola } = pieza('sola');
    expect(relatoDe(sola, indexarAnatomia({ ...anatomia, piezas: [sola] }))).toEqual({
      apartados: [{ parrafos: ['q'] }, { titulo: 'Por qué está', parrafos: ['p'] }],
    });
  });

  it('el nombre de la otra pieza conserva su código y pierde las demás marcas, que no caben en un enlace', () => {
    const parrafos = relatoDe(pieza('nucleo'), indice).apartados.flatMap((uno) => uno.parrafos);
    expect(parrafos).toContain(
      '[La cola, `rob`](cola), ‹de donde vienen sus datos›. Le da trabajo.{la-guia §2, p. 3}',
    );
  });

  it('todo lo que compone se puede partir y lleva a sitios que existen', () => {
    for (const una of anatomia.piezas) expect(defectosDeRelato(relatoDe(una, indice), anatomia)).toEqual([]);
  });

  it('avisa de los enlaces a ninguna parte', () => {
    const roto = { apartados: [{ parrafos: ['[Una](cola), [otra](nada) y [un caso](caso:nunca).'] }] };
    expect(defectosDeRelato(roto, anatomia)).toEqual([
      'Lleva a la pieza «nada», que no existe',
      'Hace ocurrir «nunca», que no es ningún recorrido',
    ]);
  });
});
