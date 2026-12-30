import { describe, expect, it } from 'vitest';
import { avanzar, configurar, correr } from './_pruebas/cuadro.ts';
import { invariantes } from './invariantes.ts';
import type { EstadoDeNucleo } from './tipos.ts';

const PROGRAMA = [
  'div t0, a0, a1',
  'add t1, t0, t0',
  'li t0, 5',
  'sw t0, 0(s0)',
  'fadd.s fa0, ft0, ft1',
  'lw t2, 4(s0)',
];
const REGISTROS = [
  { banco: 'x', numero: 8, valor: 0x2000 },
  { banco: 'x', numero: 10, valor: 60 },
  { banco: 'x', numero: 11, valor: 2 },
  { banco: 'f', numero: 0, valor: 0x3f800000 },
] as const;
const DENTRO = avanzar(configurar(PROGRAMA, { registros: REGISTROS, anchura: 3 }), 6);
const rotos = (estado: EstadoDeNucleo): readonly string[] =>
  invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);
const DUENO = 'ningún registro físico tiene dos dueños, ni se pierde ninguno';
const MAPA = 'cada nombre apunta al registro de la última que lo escribe';
const RETIRADO = 'lo retirado es lo mismo que si se hubiera ejecutado de una en una';
const ORDEN = 'se retira en el orden del programa';
const CABEN = 'no hay más instrucciones dentro de las que caben';
const cambiar = (lista: readonly number[], posicion: number, valor: number): readonly number[] =>
  lista.map((antes, cual) => (cual === posicion ? valor : antes));

describe('lo que el núcleo promete', () => {
  it('se cumple a mitad de un programa y al final', () => {
    expect(DENTRO.enVuelo).toHaveLength(6);
    expect(rotos(DENTRO)).toEqual([]);
    expect(rotos(correr(PROGRAMA, { registros: REGISTROS }))).toEqual([]);
    expect(rotos(correr(['li t0, 1', 'lw t1, 1(zero)', 'li t2, 1']))).toEqual([]);
  });

  it('un registro libre dos veces, o ninguna, se nota', () => {
    const { libres } = DENTRO;
    const [primero = 0, ...resto] = libres.x;
    expect(rotos({ ...DENTRO, libres: { ...libres, x: [primero, primero, ...resto] } })).toEqual([DUENO]);
    expect(rotos({ ...DENTRO, libres: { ...libres, x: resto } })).toEqual([DUENO]);
    expect(rotos({ ...DENTRO, libres: { ...libres, x: [...resto, 0] } })).toEqual([DUENO]);
    expect(rotos({ ...DENTRO, libres: { ...libres, f: libres.f.slice(1) } })).toEqual([DUENO]);
  });

  it('un nombre que apunta a otro sitio se nota', () => {
    const { mapa } = DENTRO;
    expect(rotos({ ...DENTRO, mapa: { ...mapa, x: cambiar(mapa.x, 20, 6) } })).toEqual([MAPA]);
    expect(rotos({ ...DENTRO, mapa: { ...mapa, f: cambiar(mapa.f, 10, 10) } })).toEqual([MAPA]);
    const enVuelo = DENTRO.enVuelo.map((una) =>
      una.id === 3 && una.destino !== null ? { ...una, destino: { ...una.destino, anterior: 5 } } : una,
    );
    expect(rotos({ ...DENTRO, enVuelo })).toEqual([MAPA]);
  });

  it('un valor retirado que no toca se nota, en los registros y en la memoria', () => {
    const { fisicos, memoria } = DENTRO;
    const otro = fisicos.x.map((uno, cual) => (cual === 20 ? { ...uno, valor: 9 } : uno));
    expect(rotos({ ...DENTRO, fisicos: { ...fisicos, x: otro } })).toEqual([RETIRADO]);
    const [pagina = [], ...demas] = memoria.paginas;
    const escrita = { ...memoria, paginas: [cambiar(pagina, 0, 5), ...demas] };
    expect(rotos({ ...DENTRO, memoria: escrita })).toEqual([RETIRADO]);
    expect(rotos({ ...DENTRO, cuentas: { ...DENTRO.cuentas, retiradas: 1 } })).toEqual([RETIRADO]);
  });

  it('un final que no es el del programa se nota', () => {
    const fin = correr(PROGRAMA, { registros: REGISTROS });
    expect(fin.parada).not.toBeNull();
    const parada = { causa: 'fin', pc: 0x1000, direccion: 0x1000 } as const;
    expect(rotos({ ...fin, parada })).toEqual([RETIRADO]);
  });

  it('retirar una más joven antes que otra se nota, y las tiradas no cuentan', () => {
    const fin = correr(PROGRAMA, { registros: REGISTROS });
    expect(rotos({ ...fin, salidas: fin.salidas.toReversed() })).toEqual([ORDEN]);
    const tirada = fin.salidas.map((una) =>
      una.id === 6 ? { ...una, id: 2, como: 'tirada-por-salto' as const } : una,
    );
    expect(rotos({ ...fin, salidas: tirada })).toEqual([]);
  });

  it.each([
    ['bufer', { bufer: 5 }],
    ['estaciones de enteros', { estaciones: { x: 0, f: 4 } }],
    ['cargas', { cargas: 0 }],
    ['almacenamientos', { almacenamientos: 0 }],
  ])('pasarse de sitio se nota: %s', (_, cambios) => {
    expect(rotos({ ...DENTRO, configuracion: { ...DENTRO.configuracion, ...cambios } })).toEqual([CABEN]);
  });

  it('las estaciones de coma flotante se cuentan aparte', () => {
    const flotantes = avanzar(
      configurar(['fadd.s fa0, ft0, ft1', 'fadd.s fa1, fa0, ft1', 'fadd.s fa2, fa1, ft1']),
      3,
    );
    const configuracion = { ...flotantes.configuracion, estaciones: { x: 6, f: 1 } };
    expect(rotos(flotantes)).toEqual([]);
    expect(rotos({ ...flotantes, configuracion })).toEqual([CABEN]);
  });
});
