import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { CASOS, contar, restosDe } from '#contenido/laminas/lam-tres-caras-de-euclides/casos.ts';
import type { Estado } from '#contenido/laminas/lam-tres-caras-de-euclides/casos.ts';
import lamina from '#contenido/laminas/lam-tres-caras-de-euclides/lamina.ts';
import {
  alMirar,
  estadoDelPaso,
  igualesA,
  montaje,
  REPOSO,
} from '#contenido/laminas/lam-tres-caras-de-euclides/montaje.ts';
import { OBRAS, RELATOS } from '#contenido/laminas/lam-tres-caras-de-euclides/relatos.ts';
import { destinosDe, partir } from '#dominio/anatomia/relato.ts';
import { cabeEnSuDibujo, correspondeALaLamina, encendidas, losTextosCaben } from '../editorial/montajes.ts';

const iguales = (pieza: string | null): readonly string[] => [...igualesA(pieza)].toSorted();
type Caso = keyof typeof CASOS;
const alAcabar = (caso: Caso): Estado => {
  const { estado } = CASOS[caso].pasos.at(-1) ?? CASOS[caso].pasos[0];
  return estado;
};

describe('las piezas que hacen lo mismo', () => {
  it.each([
    ['palabras/empieza', ['dibujo/inicio', 'palabras/empieza', 'programa/parametros']],
    ['palabras/divide', ['palabras/divide', 'programa/resto']],
    ['dibujo/vuelta/accion', ['dibujo/vuelta/accion', 'palabras/repite', 'programa/pasar']],
    ['programa/mientras', ['dibujo/vuelta/guarda', 'programa/mientras']],
    ['palabras/para', ['dibujo/salida', 'palabras/para']],
    ['programa/devolver', ['dibujo/final', 'palabras/respuesta', 'programa/devolver']],
  ])('con %s se encienden las suyas, con los números del papel', (pieza, esperadas) => {
    expect(iguales(pieza)).toEqual(esperadas);
    expect(encendidas(montaje(alMirar(pieza)))).toEqual(esperadas);
    expect(alMirar(pieza)).toEqual({ ...REPOSO, pieza });
  });

  it('da igual cuál de ellas se toque', () => {
    for (const { id } of lamina.piezas) {
      for (const otra of igualesA(id)) expect(iguales(otra)).toEqual(iguales(id));
    }
  });

  it('un hilo une cada pareja de iguales que está encendida, y en reposo no hay ninguno', () => {
    // Un hilo va por el papel, así que lleva un trozo por cada hoja que cruza, y el nombre de la hoja al final.
    const hilos = (estado: Estado): number => {
      const trozos = montaje(estado).solidos.filter(({ id }) => id.startsWith('igual-'));
      return new Set(trozos.map(({ id }) => id.replace(/-[a-z]+$/u, ''))).size;
    };
    const cuantos = ['dibujo/vuelta/accion', 'palabras/divide', 'dibujo/burbuja', 'dibujo'].map((pieza) =>
      hilos(alMirar(pieza)),
    );
    expect(cuantos).toEqual([2, 1, 2, 0]);
    expect(hilos(REPOSO)).toBe(0);
  });
});

/** Lo que se lee en una pieza con la otra tinta, que es lo que sale en ese momento. */
const loQueSaleEn = (pieza: string, estado: Estado): readonly string[] =>
  montaje(estado)
    .solidos.filter((solido) => solido.pieza === pieza)
    .flatMap((solido) => (solido.forma === 'hoja' ? (solido.hoja.impresos ?? []) : []))
    .filter(({ tinta }) => tinta === 'acento')
    .map(({ texto }) => texto);

describe('el dibujo', () => {
  /** En cada paso de un caso, el número que mira la flecha que vuelve, si se puede seguir y la pareja que deja. */
  const laFlecha = (caso: Caso): readonly string[] =>
    CASOS[caso].pasos.map(({ estado }) =>
      ['dibujo/vuelta/guarda', 'dibujo/vuelta/accion']
        .flatMap((pieza) => loQueSaleEn(pieza, estado))
        .filter((texto) => texto !== '')
        .join(' · '),
    );

  it.each<[Caso, readonly string[]]>([
    [
      'la-cuenta',
      [
        ...Array.from({ length: 4 }, () => '462 ≠ 0 · sí · 462, 147'),
        '147 ≠ 0 · sí · 147, 21',
        '21 ≠ 0 · sí · 21, 0',
        '0 ≠ 0 · no',
        '0 ≠ 0 · no',
      ],
    ],
    [
      'uno-negativo',
      [
        ...Array.from({ length: 4 }, () => '−18 ≠ 0 · sí · −18, 12'),
        '12 ≠ 0 · sí · 12, −6',
        '−6 ≠ 0 · sí · −6, 0',
        '0 ≠ 0 · no',
        '0 ≠ 0 · no',
      ],
    ],
    ['b-es-cero', Array.from({ length: 4 }, () => '0 ≠ 0 · no')],
    ['una-vuelta-despacio', Array.from({ length: 7 }, () => '462 ≠ 0 · sí · 462, 147')],
  ])('en %s, la flecha dice la vuelta que se acaba de dar, y antes de darla, la que toca', (caso, dice) => {
    expect(laFlecha(caso)).toEqual(dice);
  });

  it('al mirar la condición dice lo que sale, y al acabar contestan los tres', () => {
    const [{ estado: empieza }, { estado: mira }, ...mas] = CASOS['la-cuenta'].pasos;
    const [salida, final] = mas.slice(-2).map(({ estado }) => estado);
    if (salida === undefined || final === undefined) throw new Error('Faltan pasos');
    const sale = (estado: Estado) =>
      ['programa/mientras', 'dibujo/salida', 'programa/devolver', 'palabras/cuenta'].map((pieza) =>
        loQueSaleEn(pieza, estado),
      );
    expect(sale(empieza)).toEqual([[], [], [], []]);
    expect(sale(mira)).toEqual([['sí'], [], [], []]);
    expect(sale(salida)).toEqual([['no'], ['sí'], [], []]);
    expect(sale(final)).toEqual([['no'], ['sí'], ['21'], ['21']]);
  });

  it('tiene todas las piezas de la lámina, cabe entero y las letras caben en su papel', () => {
    correspondeALaLamina(montaje(REPOSO), lamina);
    cabeEnSuDibujo(montaje(REPOSO));
    for (const { id, pasos } of lamina.recorridos)
      for (const paso of pasos.keys()) losTextosCaben(montaje(estadoDelPaso(id, paso)));
  });
});

/** Lo que escribió cada programa al ejecutarlo de verdad, por el nombre de su paso. */
const grabado = new Map(
  z
    .object({
      pasos: z.array(
        z.object({ id: z.string(), salida: z.string(), errores: z.string(), senal: z.string().nullable() }),
      ),
    })
    .parse(JSON.parse(readFileSync('ejemplos/que-es-calcular/euclides-cambiado/resultados.json', 'utf8')))
    .pasos.map((paso) => [paso.id, paso]),
);

describe('lo que se ve hacer al programa es lo que hizo al ejecutarlo', () => {
  const salidaDe = (id: string): string => grabado.get(id)?.salida ?? '';

  it.each<[Caso, number, string]>([
    ['sin-guardar-el-resto', 462, 'sin guardar el resto: 462'],
    ['cambiadas-de-orden', 0, 'al cambiar de orden: 0 y 0'],
  ])('en %s contesta %i', (caso, contesta, renglon) => {
    expect(alAcabar(caso)).toMatchObject({ devuelve: contesta, memoria: { a: { vale: contesta } } });
    expect(salidaDe('cambios').split('\n')).toContain(renglon);
  });

  it('con un solo signo igual contesta el primer número', () => {
    expect(alAcabar('con-un-solo-igual')).toMatchObject({ devuelve: 1071, memoria: { a: { vale: 1071 } } });
    expect(salidaDe('un-solo-igual')).toBe('1071\n');
  });

  it('con el número que no cabe pasa por las mismas parejas y contesta 1', () => {
    const { memoria, respuesta, devuelve } = alAcabar('no-caben');
    expect([memoria.a?.vale, memoria.b?.vale]).toEqual([1, 0]);
    expect([respuesta, devuelve]).toEqual([3, 1]);
    expect(salidaDe('no-cabe')).toBe('a = 5, b = 3\na = 3, b = 2\na = 2, b = 1\nmcd: 1\n');
    expect(4_294_967_301 - 2 ** 32).toBe(5);
  });

  it('sin mirar si `b` es 0 llega a 21 y 0, y ahí el sistema lo para', () => {
    const { senal, errores } = grabado.get('sin-mirar') ?? {};
    expect(senal).toBe('SIGFPE');
    expect(errores?.trimEnd().split('\n').at(-1)).toBe('a = 21, b = 0');
    const { pasos } = CASOS['sin-la-guarda'];
    const [{ estado }] = pasos;
    expect([estado.memoria.a?.vale, estado.memoria.b?.vale]).toEqual([21, 0]);
    expect(pasos.map(({ estado: suyo }) => suyo.devuelve ?? 'nada')).toEqual(pasos.map(() => 'nada'));
  });

  it('mientras el programa esté entero, la condición dice que sí si en `b` no hay un 0', () => {
    const enteros = Object.values(CASOS).flatMap(({ pasos }) =>
      pasos.flatMap(({ estado }) => (estado.escrito?.['programa/mientras'] === undefined ? [estado] : [])),
    );
    const miradas = enteros.filter(({ otraVuelta }) => otraVuelta !== undefined);
    expect(miradas.length).toBeGreaterThan(20);
    for (const { otraVuelta, memoria } of miradas) expect(otraVuelta).toBe(memoria.b?.vale !== 0);
  });
});

/** Las vueltas que da el programa con dos números. */
const vueltas = (a: number, b: number): number => restosDe(a, b).length - 2;

describe('las cuentas que se dan hechas en los relatos', () => {
  const texto = (pieza: string): string =>
    (RELATOS[pieza]?.apartados ?? []).flatMap(({ parrafos }) => parrafos).join(' ');

  it('ninguna pareja de 1071 con otro más pequeño pasa de once vueltas, y 1071 y 662 las da', () => {
    expect(texto('dibujo/vuelta')).toContain(
      'ninguna pasa de once, que son las que dan, por ejemplo, 1071 y 662',
    );
    const todas = Array.from({ length: 1070 }, (_, i) => vueltas(1071, i + 1));
    expect(Math.max(...todas)).toBe(11);
    expect(vueltas(1071, 662)).toBe(11);
    // El tope que se saca sin probarlas: partido once veces por la mitad, ya no llega a 1.
    expect([1071 / 2 ** 10 >= 1, 1071 / 2 ** 11 < 1]).toEqual([true, true]);
  });

  it('21 y 13 dan seis vueltas, y con el mayor delante no hay otra pareja más pequeña que las dé', () => {
    expect(texto('palabras/para')).toContain(
      'no hay otra pareja más pequeña, con el mayor delante, que necesite tantas',
    );
    expect(vueltas(21, 13)).toBe(6);
    const menores = Array.from({ length: 21 }, (_, i) => i + 1).flatMap((a) =>
      Array.from({ length: a - 1 }, (_, i) => [a, i + 1] as const),
    );
    expect(menores.filter(([a, b]) => vueltas(a, b) >= 6)).toEqual([[21, 13]]);
  });

  it('6765 y 4181 dan dieciocho, y 462 y 1071, una más que al derecho', () => {
    expect(texto('programa/sitios')).toContain('Las dieciocho vueltas de 6765 y 4181');
    expect(vueltas(6765, 4181)).toBe(18);
    expect([vueltas(1071, 462), vueltas(462, 1071)]).toEqual([3, 4]);
  });

  it('1071 y 462 son 51 y 22 baldosas de 21, y 51 y 22 no comparten nada', () => {
    expect([1071, 462]).toEqual([51 * 21, 22 * 21]);
    expect([51, 22]).toEqual([3 * 17, 2 * 11]);
    const comparten = Array.from({ length: 462 }, (_, i) => i + 1).filter(
      (uno) => 1071 % uno === 0 && 462 % uno === 0,
    );
    expect(comparten).toEqual([1, 3, 7, 21]);
    expect(alAcabar('lo-que-no-cambia').comparten).toEqual(comparten);
  });

  it('con 12 y −18 las parejas son las que dice', () => {
    expect(texto('programa/parametros')).toContain('(12, −18), (−18, 12), (12, −6) y (−6, 0), y contesta −6');
    expect(restosDe(12, -18)).toEqual([12, -18, 12, -6, 0]);
  });
});

describe('contar con dos números', () => {
  const dice = (a: number, b: number): readonly string[] => contar({ a, b }).pasos.map(({ texto }) => texto);

  it('dice cuántas veces cabe uno en otro y qué sobra', () => {
    expect(dice(1071, 462)).toEqual([
      'Se empieza con 1071 y 462. En la hoja, en la burbuja y en la memoria están los mismos dos números.',
      '`b` vale 462, que no es 0. Se puede dar la vuelta.',
      '462 cabe dos veces en 1071 y sobran 147. El programa guarda ese 147 en `resto`.',
      'El 462 pasa a ser el primero y el 147, el segundo. El 1071 ya no hace falta.',
      'Segunda vuelta. 147 cabe tres veces en 462 y sobran 21. Quedan 147 y 21.',
      'Tercera vuelta. 21 cabe siete veces en 147 y no sobra nada. Quedan 21 y 0.',
      '`b` vale 0 y no hay más vueltas. Con palabras se había visto ya, al no sobrar nada.',
      'La respuesta es 21, que cabe 51 veces en 1071 y 22 veces en 462 sin que sobre nada.',
    ]);
  });

  it.each([
    [462, 1071, '1071 no cabe ninguna vez en 462 y sobran 462.', 'La vuelta solo los ha cambiado de sitio.'],
    [22, 21, '21 cabe una vez en 22 y sobra 1.', 'El 22 ya no hace falta.'],
    [12, -18, '12 entre −18 da 0 y el resto es 12.', 'El −18 pasa a ser el primero y el 12, el segundo.'],
    [-18, 9, '−18 entre 9 da −2 y no sobra nada.', 'El 9 pasa a ser el primero y el 0, el segundo.'],
    [7, 7, '7 cabe una vez en 7 y no sobra nada.', 'El 7 pasa a ser el primero y el 0, el segundo.'],
    [12, 4, '4 cabe tres veces en 12 y no sobra nada. El programa guarda un 0', 'El 12 ya no hace falta.'],
  ])('con %i y %i, la primera vuelta', (a, b, division, despues) => {
    const [, , divide, pasa] = dice(a, b);
    expect(divide).toContain(division);
    expect(pasa).toContain(despues);
  });

  it.each([
    [1071, 0, 'El dibujo y el programa contestan 1071. Con palabras sigue faltando el resto'],
    [0, 0, 'El dibujo y el programa contestan 0. A 0 lo divide cualquier número'],
    [-6, 0, 'El dibujo y el programa contestan −6. El máximo común divisor es 6'],
    [12, -18, 'Contesta −6. El máximo común divisor es 6'],
    [21, 13, 'La respuesta es 1. Ningún número mayor divide a los dos.'],
    [7, 7, 'La respuesta es 7. Los dos son el mismo número, y ninguno mayor que él puede dividirlo.'],
    [0, 5, 'A 0 lo divide cualquier número, y el mayor de los que dividen a 5 es el propio 5.'],
    [4, 12, 'La respuesta es 4, que cabe una vez en 4 y tres veces en 12 sin que sobre nada.'],
    [
      18,
      -12,
      'La respuesta es 6, que divide a los dos sin que sobre nada: 18 entre 6 da 3, y −12 entre 6 da −2.',
    ],
  ])('con %i y %i, la respuesta', (a, b, contesta) => {
    expect(dice(a, b).at(-1)).toContain(contesta);
  });

  it('cada vuelta se dice con su nombre, también en la pareja que más da', () => {
    const vueltasDichas = dice(4181, 6765).filter((una) => /^\p{L}+ vuelta\. /u.test(una));
    expect(new Set(vueltasDichas.map((una) => una.split(' ')[0])).size).toBe(18);
    expect(vueltasDichas.at(-1)).toMatch(/^Decimonovena vuelta\. 1 cabe dos veces en 2/u);
  });
});

describe('los relatos', () => {
  const piezas = new Set(lamina.piezas.map(({ id }) => id));
  const destinos = Object.entries(RELATOS).map(([id, relato]) => ({ id, ...destinosDe(relato) }));

  it('todas las piezas tienen el suyo, y ninguno es de una pieza que no exista', () => {
    expect(Object.keys(RELATOS).toSorted()).toEqual([...piezas].toSorted());
  });

  it('se puede ir a todas las piezas y a todos los casos, y ningún enlace lleva a ninguna parte', () => {
    for (const { id, piezas: a } of destinos)
      expect([id, a.filter((otra) => !piezas.has(otra) || otra === id)]).toEqual([id, []]);
    expect([...piezas].filter((id) => !destinos.some(({ piezas: a }) => a.includes(id)))).toEqual([]);
    expect(new Set(destinos.flatMap(({ casos }) => casos))).toEqual(new Set(Object.keys(CASOS)));
  });

  it('entre dos cifras no hay un punto, que se leería como el de un decimal', () => {
    const escrito = [
      ...Object.values(CASOS).flatMap(({ pasos }) => pasos.map(({ texto }) => texto)),
      ...Object.values(RELATOS).flatMap(({ apartados }) => apartados.flatMap(({ parrafos }) => parrafos)),
    ];
    expect(escrito.filter((uno) => /\d\. [`[]?−?\d/u.test(uno))).toEqual([]);
  });

  it('desde cada pieza se puede ver ocurrir algo', () => {
    expect(destinos.filter(({ casos }) => casos.length === 0).map(({ id }) => id)).toEqual([]);
  });

  it('cada obra que se cita está en la ficha de la lámina', () => {
    const citadas = new Set(lamina.fuentes.map(({ recurso }) => recurso));
    const obras = Object.values(RELATOS)
      .flatMap(({ apartados }) => apartados.flatMap(({ parrafos }) => parrafos.flatMap(partir)))
      .flatMap((trozo) => (trozo.clase === 'cita' ? [OBRAS[trozo.obra]] : []));
    expect(obras.length).toBeGreaterThan(20);
    for (const obra of obras) expect(citadas).toContain(obra);
  });
});
