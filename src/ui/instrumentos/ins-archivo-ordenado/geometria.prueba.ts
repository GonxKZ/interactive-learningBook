import { describe, expect, it } from 'vitest';
import { POR_DELANTE, REVUELTAS } from '#dominio/instrumentos/ins-archivo-ordenado/escenarios.ts';
import { caben, clavesDe, meter } from '#dominio/instrumentos/ins-archivo-ordenado/estado.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-archivo-ordenado/estado.ts';
import { mesaDelArchivoOrdenado } from '#dominio/instrumentos/ins-archivo-ordenado/instrumento.ts';
import type { Suceso } from '#dominio/instrumentos/ins-archivo-ordenado/motor.ts';
import { ajustes, leerClaves } from './ajustes.ts';
import { porCadaUna, trozos, ventanas } from './geometria.ts';
import { accionesDelLector, viajes } from './movimiento.ts';

const { motor } = mesaDelArchivoOrdenado;

interface Momento {
  readonly anterior: Estado;
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

function historia(configuracion: Configuracion): readonly Momento[] {
  const momentos: Momento[] = [];
  let estado = motor.iniciar(configuracion);
  for (const _clave of configuracion.claves) {
    const anterior = estado;
    const paso = motor.reducir(anterior, { tipo: 'seguir' });
    estado = paso.estado;
    momentos.push({ anterior, ...paso });
  }
  return momentos;
}

const TODAS = [POR_DELANTE, REVUELTAS].flatMap((claves) =>
  [true, false].flatMap((huecos) => historia({ huecos, claves })),
);

describe('las casillas', () => {
  it('son las del estado, y en cada paso hay una nueva dentro de lo que se ha reescrito', () => {
    for (const { estado, sucesos } of TODAS) {
      const dibujadas = trozos(estado, sucesos).flatMap(({ casillas }) => casillas);
      expect(dibujadas.map(({ clave }) => clave)).toEqual(estado.casillas);
      expect(dibujadas.filter(({ nueva }) => nueva)).toHaveLength(1);
      expect(dibujadas.filter(({ nueva, tocada }) => nueva && !tocada)).toEqual([]);
      expect(dibujadas.filter(({ tocada }) => tocada)).toHaveLength(estado.ultima?.cuantas ?? 0);
    }
  });

  it('las columnas suben de izquierda a derecha', () => {
    for (const { estado, sucesos } of TODAS) {
      const altos = trozos(estado, sucesos)
        .flatMap(({ casillas }) => casillas)
        .filter(({ clave }) => clave !== null)
        .map(({ alto }) => alto);
      expect(altos).toEqual(altos.toSorted((una, otra) => una - otra));
    }
  });
});

describe('las ventanas', () => {
  it('las menores que la repartida estaban llenas de verdad', () => {
    for (const { anterior, estado, sucesos } of TODAS.filter((momento) => momento.estado.huecos)) {
      const miradas = ventanas(estado, sucesos);
      expect(miradas.filter(({ como }) => como === 'repartida')).toHaveLength(1);
      const { ultima } = estado;
      if (ultima === null) throw new Error('ha entrado una y no se ha escrito nada');
      const clave = clavesDe(estado.casillas).find((una) => !anterior.casillas.includes(una)) ?? -1;
      const detras = anterior.casillas.findLastIndex((casilla) => casilla !== null && casilla < clave);
      for (const [piso, { cuantas, como, tiene, caben: limite }] of miradas.entries()) {
        expect(limite).toBe(caben(piso));
        if (como === 'sin-mirar') continue;
        const desde = Math.floor(Math.max(detras, 0) / cuantas) * cuantas;
        const conElla = clavesDe(anterior.casillas.slice(desde, desde + cuantas)).length + 1;
        if (como === 'llena') expect(conElla).toBeGreaterThan(limite);
        else expect(tiene).toBe(conElla);
      }
    }
  });

  it('antes de empezar no se ha mirado ninguna, y si no cabe están llenas todas', () => {
    const vacio = motor.iniciar({ huecos: true, claves: [] });
    expect(new Set(ventanas(vacio, []).map(({ como }) => como))).toEqual(new Set(['sin-mirar']));
    const lleno = historia({ huecos: true, claves: Array.from({ length: 32 }, (_, i) => i) }).at(-1);
    expect(lleno?.sucesos.map(({ tipo }) => tipo)).toEqual(['lleno']);
    if (lleno === undefined) return;
    expect(new Set(ventanas(lleno.estado, lleno.sucesos).map(({ como }) => como))).toEqual(
      new Set(['llena']),
    );
  });
});

describe('lo que se mueve', () => {
  it('viajan las claves que cambian de trozo, y ninguna más', () => {
    const sinHuecos = historia({ huecos: false, claves: [40, 30, 20, 10, 5] });
    expect(sinHuecos.slice(0, 4).flatMap(viajes)).toEqual([]);
    expect(sinHuecos.slice(4).flatMap(viajes)).toEqual([
      { desde: 'array/trozo-0', hacia: 'array/trozo-1', que: '40' },
    ]);
  });

  it('los botones meten una que cabe', () => {
    for (const { estado } of TODAS)
      for (const accion of accionesDelLector(estado))
        if (accion.tipo === 'meter') expect(meter(estado, accion.clave).entra).toBe(true);
    expect(accionesDelLector(motor.iniciar({ huecos: true, claves: [] }))).toEqual([]);
    const conLosExtremos = historia({ huecos: true, claves: [0, 99] }).at(-1);
    if (conLosExtremos !== undefined)
      expect(accionesDelLector(conLosExtremos.estado)).toEqual([{ tipo: 'vaciar' }]);
  });

  it('la media lleva un decimal', () => {
    const vacio = motor.iniciar({ huecos: false, claves: [] });
    expect(porCadaUna(vacio)).toBe(0);
    expect(porCadaUna({ ...vacio, movidas: 136, metidas: 16 })).toBe(8.5);
    expect(porCadaUna({ ...vacio, movidas: 10, metidas: 3 })).toBe(3.3);
  });
});

describe('las claves escritas', () => {
  it.each([
    ['', []],
    ['50 20, 80\n35;65', [50, 20, 80, 35, 65]],
    ['7 siete', { error: '«siete» no es un número del 0 al 99.' }],
    ['100', { error: '«100» no es un número del 0 al 99.' }],
    ['3 4 3', { error: 'El 3 está dos veces.' }],
  ])('«%s»', (escrito, leidas) => {
    expect(leerClaves(escrito)).toEqual(leidas);
  });

  it('no puede haber más que casillas', () => {
    const muchas = Array.from({ length: 33 }, (_, i) => i).join(' ');
    expect(leerClaves(muchas)).toEqual({ error: 'Son 33, y solo hay 32 casillas.' });
  });

  it('cada ajuste lee lo que pone', () => {
    const partida: Configuracion = { huecos: true, claves: [1, 2] };
    for (const ajuste of ajustes) {
      if (ajuste.clase === 'texto') {
        expect(ajuste.leer(partida)).toBe('1 2');
        expect(ajuste.poner(partida, '9 8')).toEqual({ huecos: true, claves: [9, 8] });
        expect(ajuste.poner(partida, 'x')).toHaveProperty('error');
      }
      if (ajuste.clase === 'activar') expect(ajuste.leer(ajuste.poner(partida, false))).toBe(false);
    }
  });
});
