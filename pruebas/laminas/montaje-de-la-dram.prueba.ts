import { describe, expect, it } from 'vitest';
import {
  banco,
  cargaDePartida,
  celdas,
  dram,
  enReposo,
  escribirByte,
  LADO,
  LETRA,
  SUBARRAYS,
  TESELAS,
  tesela,
} from '#contenido/laminas/lam-organizacion-de-la-dram/montaje.ts';
import type { EstadoDeDram } from '#contenido/laminas/lam-organizacion-de-la-dram/montaje.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

const cerrada = enReposo();
const abierta: EstadoDeDram = { ...cerrada, abre: 1, bit: 1 };

const cuantos = ({ copias }: Solido): number =>
  copias === undefined ? 1 : copias.cuantas[0] * copias.cuantas[1] * copias.cuantas[2];
const conId = (montaje: Montaje, id: string): Solido => {
  const solido = montaje.solidos.find((s) => s.id === id);
  if (solido === undefined) throw new Error(`Falta el sólido «${id}»`);
  return solido;
};
const deLaPieza = (montaje: Montaje, pieza: string): readonly Solido[] =>
  montaje.solidos.filter((s) => s.pieza === pieza);
const suman = (solidos: readonly Solido[]): number => solidos.reduce((n, s) => n + cuantos(s), 0);
const medidas = (solido: Solido): readonly number[] => ('mide' in solido ? solido.mide : []);

describe('las cuentas del módulo', () => {
  const modulo = dram(cerrada);

  it('ocho chips de ocho bancos, y entre todos caben los dos gibibytes', () => {
    const capsulas = modulo.solidos.filter((s) => s.id.startsWith('capsula-'));
    expect(capsulas).toHaveLength(8);
    const bancos = deLaPieza(modulo, 'banco');
    expect(bancos).toHaveLength(8 * 8);
    for (const suyo of bancos) expect(cuantos(suyo)).toBe(TESELAS * SUBARRAYS);
    const bits = bancos.length * TESELAS * SUBARRAYS * LADO * LADO;
    expect(bits / 8).toBe(2 * 1024 ** 3);
  });

  it('240 contactos entre las dos caras, 78 bolas por chip y 64 líneas de datos', () => {
    expect(suman(deLaPieza(modulo, 'contacto'))).toBe(240);
    const bolas = modulo.solidos.filter((s) => s.id.startsWith('bolas-'));
    expect(suman(bolas)).toBe(8 * 78);
    expect(modulo.solidos.filter((s) => /^pista-\d-\d-a$/.test(s.id))).toHaveLength(64);
  });

  it('cada chip lleva su marca de orientación en la esquina de la primera bola', () => {
    for (let i = 0; i < 8; i += 1) {
      const marca = conId(modulo, `orientacion-${String(i)}`);
      const capsula = conId(modulo, `capsula-${String(i)}`);
      const primera = conId(modulo, `bolas-${String(i)}-izquierda`);
      expect(marca.en[0]).toBeCloseTo(primera.en[0], 6);
      expect(Math.abs(marca.en[2] - primera.en[2])).toBeLessThan(0.5);
      // Va encima de la resina y se levanta con ella.
      expect(marca.en[1]).toBeCloseTo(capsula.en[1] + (medidas(capsula)[1] ?? NaN), 9);
      expect(marca.aparte).toEqual(capsula.aparte);
      expect(marca.turno).toBe(capsula.turno);
    }
  });
});

describe('todos los niveles', () => {
  const camino = niveles(dram(abierta));

  it('del módulo a la celda son cuatro, cada uno más pequeño que el anterior', () => {
    expect(camino.map(({ metros }) => metros)).toEqual([1e-3, 1e-4, 1e-6, 1e-8]);
  });

  it('ningún sólido comparte nombre con otro de su nivel, y todos tienen medidas de verdad', () => {
    for (const { solidos } of camino) {
      expect(new Set(solidos.map((s) => s.id)).size).toBe(solidos.length);
      for (const solido of solidos) {
        for (const x of solido.en) expect(Number.isFinite(x), solido.id).toBe(true);
        for (const x of medidas(solido)) expect(x, solido.id).toBeGreaterThan(0);
      }
    }
  });

  it('se entra siempre en una pieza que existe, y lo relevado también', () => {
    for (const montaje of camino) {
      if (montaje.dentro === undefined) continue;
      const { pieza, releva } = montaje.dentro;
      expect(deLaPieza(montaje, pieza).length).toBeGreaterThan(0);
      if (releva !== undefined) expect(conId(montaje, releva).pieza).toBe(pieza);
    }
  });

  it('las 512 columnas y las 512 filas de una tesela están todas', () => {
    expect(suman(deLaPieza(tesela(cerrada), 'amplificador'))).toBe(LADO);
    expect(cuantos(conId(celdas(cerrada), 'condensadores'))).toBe(LADO * LADO);
    expect(cuantos(conId(celdas(cerrada), 'bits'))).toBe(LADO);
    expect(cuantos(conId(banco(cerrada), 'bufer'))).toBe(LADO);
  });
});

describe('abrir la fila', () => {
  const encendidos = (estado: EstadoDeDram): readonly string[] =>
    niveles(dram(estado)).flatMap(({ solidos }) => solidos.filter((s) => (s.luz ?? 0) > 0).map((s) => s.id));

  it('cerrada no hay nada encendido; abierta se enciende la misma fila en cada escala', () => {
    expect(encendidos(cerrada)).toEqual([]);
    expect(encendidos(abierta)).toEqual([
      'fila-en-el-chip',
      'fila-abierta',
      'fila-en-la-tesela',
      `palabra-${String(LETRA.fila)}`,
    ]);
  });

  it('mide lo mismo en metros en las cuatro, y de lejos la marca una señal que no se dibuja con su tamaño', () => {
    const [modulo, elBanco, laTesela, lasCeldas] = niveles(dram(abierta));
    if (elBanco === undefined || laTesela === undefined || lasCeldas === undefined)
      throw new Error('Faltan niveles');
    const marcas = [
      [modulo, 'fila-en-el-chip'],
      [elBanco, 'fila-abierta'],
      [laTesela, 'fila-en-la-tesela'],
      [lasCeldas, `palabra-${String(LETRA.fila)}`],
    ] as const;
    for (const [montaje, id] of marcas) {
      const marca = conId(montaje, id);
      const [, alto = NaN, ancho = NaN] = medidas(marca);
      expect(alto * montaje.metros).toBeCloseTo(50e-9, 15);
      expect(ancho * montaje.metros).toBeCloseTo(19e-9, 15);
      // Junto a los condensadores ya se ve la línea de palabra: esa es la cosa, y las otras tres son señales.
      const esSenal = montaje !== lasCeldas;
      expect([marca.minimo, marca.senal]).toEqual(esSenal ? [2.5, true] : [undefined, undefined]);
    }
  });

  it('cae en el mismo sitio vista desde el chip y vista desde el banco', () => {
    const [modulo, elBanco] = niveles(dram(abierta));
    if (modulo.dentro === undefined || elBanco === undefined) throw new Error('Faltan niveles');
    const desdeElChip = conId(modulo, 'fila-en-el-chip').en[2] * modulo.metros;
    const desdeElBanco =
      modulo.dentro.en[2] * modulo.metros + conId(elBanco, 'fila-abierta').en[2] * elBanco.metros;
    expect(desdeElChip).toBeCloseTo(desdeElBanco, 9);
  });

  it('cada línea de bit marca el dato de su celda, y a medio camino, la mitad', () => {
    const luces = (bit: number): Uint8Array =>
      conId(celdas({ ...abierta, bit }), 'bits').copias?.luces ?? new Uint8Array();
    const [todo, medio] = [luces(1), luces(0.5)];
    for (let i = 0; i < LADO; i += 1) {
      const lleno = (cerrada.carga[LETRA.fila * LADO + i] ?? 0) > 127;
      expect(todo[i]).toBe(lleno ? 255 : 0);
      expect(medio[i]).toBe(lleno ? 128 : 0);
    }
  });

  it('lo que no cambia es el mismo objeto, para que el motor no lo toque', () => {
    const [antes, despues] = [dram(cerrada), dram({ ...cerrada })];
    for (const id of ['placa', 'spd', 'esquina-0-1-x', 'vias-0-corona'])
      expect(conId(despues, id)).toBe(conId(antes, id));
  });
});

describe('la carga', () => {
  it('es la misma en cada visita, y hay más o menos tantos unos como ceros', () => {
    expect(cargaDePartida()).toEqual(cargaDePartida());
    const unos = cargaDePartida().reduce((n, v) => n + (v > 0 ? 1 : 0), 0);
    expect(Math.abs(unos / (LADO * LADO) - 0.5)).toBeLessThan(0.01);
  });

  it('la letra H son los bits 01001000, con el de más peso a la izquierda', () => {
    const suya = cerrada.carga.subarray(
      LETRA.fila * LADO + LETRA.columna,
      LETRA.fila * LADO + LETRA.columna + 8,
    );
    expect(Array.from(suya, (v) => (v > 127 ? 1 : 0))).toEqual([0, 1, 0, 0, 1, 0, 0, 0]);
  });

  it('escribir un byte no toca a sus vecinas', () => {
    const carga = new Uint8Array(LADO * LADO);
    escribirByte(carga, 3, 16, 0xff);
    expect(carga.reduce((n, v) => n + (v > 0 ? 1 : 0), 0)).toBe(8);
    expect(carga[3 * LADO + 15]).toBe(0);
    expect(carga[3 * LADO + 24]).toBe(0);
  });
});
