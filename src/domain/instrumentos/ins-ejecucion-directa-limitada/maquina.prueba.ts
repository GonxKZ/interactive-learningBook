import { describe, expect, it } from 'vitest';
import { INSTRUCCIONES_POR_TURNO, dar, iniciar, pulsarTecla } from './maquina.ts';
import type { Configuracion, Estado, Hecho } from './maquina.ts';

const TODO: Configuracion = {
  modos: true,
  puertas: true,
  reloj: true,
  turno: 'alternos',
  programaDeA: 'bucle',
};

function correr(configuracion: Configuracion, pasos: number): { estado: Estado; hechos: readonly Hecho[] } {
  let estado = iniciar(configuracion);
  const hechos: Hecho[] = [];
  for (let paso = 0; paso < pasos; paso += 1) {
    const siguiente = dar(estado);
    estado = siguiente.estado;
    hechos.push(siguiente.hecho);
  }
  return { estado, hechos };
}

const tipos = (configuracion: Configuracion, pasos: number): readonly string[] =>
  correr(configuracion, pasos).hechos.map(({ tipo }) => tipo);

describe('con las tres piezas puestas', () => {
  it('el núcleo prepara la máquina, suelta a A y el reloj se lo devuelve', () => {
    expect(tipos(TODO, 13)).toEqual([
      'apunta-las-puertas',
      'pone-el-reloj',
      'elige',
      'suelta',
      ...Array.from({ length: INSTRUCCIONES_POR_TURNO }, () => 'instruccion'),
      'salta-el-reloj',
      'guarda',
      'elige',
      'suelta',
      'instruccion',
    ]);
  });

  it('los programas corren en el nivel 3 y el núcleo en el 0', () => {
    expect(correr(TODO, 4).estado).toMatchObject({ quien: 'a', nivel: 3, interrupciones: true });
    expect(correr(TODO, 9).estado).toMatchObject({ quien: 'nucleo', nivel: 0, interrupciones: false });
  });

  it('los dos programas avanzan lo mismo', () => {
    const { a, b } = correr(TODO, 4 + 2 * (INSTRUCCIONES_POR_TURNO + 4)).estado;
    expect([a.hechas, b.hechas]).toEqual([INSTRUCCIONES_POR_TURNO, INSTRUCCIONES_POR_TURNO]);
  });

  it.each(['cli', 'leer', 'apagar'] as const)(
    'si A intenta «%s», el núcleo lo cierra y sigue B',
    (programaDeA) => {
      const { estado, hechos } = correr({ ...TODO, programaDeA }, 20);
      expect(hechos.slice(4, 8).map(({ tipo }) => tipo)).toEqual(['se-niega', 'cierra', 'elige', 'suelta']);
      expect(estado).toMatchObject({ a: { cerrado: true, hechas: 0 }, colado: false, leido: false });
      expect(estado.b.hechas).toBeGreaterThan(INSTRUCCIONES_POR_TURNO);
    },
  );
});

describe('por dónde se escapa A si falta una pieza', () => {
  it.each([
    ['sin reloj, le basta el bucle', { reloj: false }],
    ['sin modos, apaga las interrupciones', { modos: false, programaDeA: 'cli' }],
    ['con las puertas libres, las apaga con la rutina del núcleo', { puertas: false, programaDeA: 'apagar' }],
  ] as const)('%s', (_, cambio) => {
    const { estado } = correr({ ...TODO, ...cambio }, 60);
    expect(estado.quien).toBe('a');
    expect(estado.b.hechas).toBe(0);
    expect(estado.seguidas).toBeGreaterThan(40);
  });

  it('con las puertas libres también lee lo que no es suyo, y después el reloj sigue funcionando', () => {
    const { estado, hechos } = correr({ ...TODO, puertas: false, programaDeA: 'leer' }, 40);
    expect(hechos.slice(4, 7).map(({ tipo }) => tipo)).toEqual([
      'se-cuela',
      'lee-sin-mirar',
      'sale-de-la-rutina',
    ]);
    expect(estado).toMatchObject({ colado: true, leido: true });
    expect(estado.b.hechas).toBeGreaterThan(0);
  });

  it('dentro de la rutina se ejecuta en el nivel 0, y al salir se vuelve al 3', () => {
    const libre: Configuracion = { ...TODO, puertas: false, programaDeA: 'apagar' };
    expect(correr(libre, 5).estado).toMatchObject({ quien: 'nucleo', nivel: 0 });
    expect(correr(libre, 7).estado).toMatchObject({ quien: 'a', nivel: 3, interrupciones: false });
  });

  it('sin modos, los programas corren en el nivel 0 y nadie les niega nada', () => {
    const { estado, hechos } = correr({ ...TODO, modos: false, programaDeA: 'leer' }, 30);
    expect(hechos.map(({ tipo }) => tipo)).not.toContain('se-niega');
    expect(estado).toMatchObject({ colado: true, leido: true, a: { cerrado: false } });
  });

  it('el reloj que salta con las interrupciones apagadas se cuenta una vez', () => {
    const vistos = tipos({ ...TODO, modos: false, programaDeA: 'cli' }, 40);
    expect(vistos.filter((tipo) => tipo === 'nadie-oye-el-reloj')).toHaveLength(1);
    expect(vistos).not.toContain('salta-el-reloj');
  });
});

describe('el nivel de antes', () => {
  it.each([
    ['con modos', {}, 3],
    ['sin modos', { modos: false }, 0],
  ] as const)('el reloj dice desde cuál se entra, %s', (_, cambio, desde) => {
    expect(correr({ ...TODO, ...cambio }, 9).hechos.at(-1)).toEqual({
      tipo: 'salta-el-reloj',
      programa: 'a',
      desde,
    });
  });
});

describe('la política', () => {
  it('con el turno siempre para A, el núcleo vuelve cada vez y B no corre nunca', () => {
    const { estado, hechos } = correr({ ...TODO, turno: 'siempre-a' }, 60);
    expect(hechos.filter(({ tipo }) => tipo === 'salta-el-reloj').length).toBeGreaterThan(5);
    expect(estado.b.hechas).toBe(0);
  });

  it('si A está cerrado, el turno es de B aunque la política diga siempre A', () => {
    const { estado } = correr({ ...TODO, turno: 'siempre-a', programaDeA: 'cli' }, 30);
    expect(estado.b.hechas).toBeGreaterThan(0);
  });
});

describe('una tecla', () => {
  it('interrumpe a un programa aunque no haya reloj', () => {
    const { estado, hecho } = pulsarTecla(correr({ ...TODO, reloj: false }, 20).estado);
    expect(hecho).toEqual({
      tipo: 'llega-la-tecla',
      programa: 'a',
      desde: 3,
      esperaba: false,
      enLaRutina: false,
    });
    expect(estado).toMatchObject({ quien: 'nucleo', tarea: 'guardar', nivel: 0 });
  });

  it('con las interrupciones apagadas se queda esperando, y entra antes de la primera instrucción', () => {
    const pulsada = pulsarTecla(correr(TODO, 2).estado);
    expect(pulsada.hecho).toEqual({ tipo: 'nadie-oye-la-tecla', manda: 'nucleo' });
    expect(pulsada.estado.teclaPendiente).toBe(true);
    let { estado } = pulsada;
    const hechos: Hecho[] = [];
    for (let paso = 0; paso < 3; paso += 1) {
      const siguiente = dar(estado);
      estado = siguiente.estado;
      hechos.push(siguiente.hecho);
    }
    expect(hechos.map(({ tipo }) => tipo)).toEqual(['elige', 'suelta', 'llega-la-tecla']);
    expect(hechos.at(-1)).toMatchObject({ programa: 'a', desde: 3, esperaba: true, enLaRutina: false });
    expect(estado).toMatchObject({ teclaPendiente: false, tarea: 'guardar', a: { hechas: 0 } });
  });

  it('si A las ha apagado para siempre, espera para siempre', () => {
    let { estado } = pulsarTecla(correr({ ...TODO, modos: false, programaDeA: 'cli' }, 10).estado);
    for (let paso = 0; paso < 40; paso += 1) ({ estado } = dar(estado));
    expect(estado).toMatchObject({ teclaPendiente: true, quien: 'a' });
  });

  it('entra también en medio de una rutina con las interrupciones encendidas, y A la acaba después', () => {
    const { estado, hecho } = pulsarTecla(correr({ ...TODO, puertas: false, programaDeA: 'leer' }, 5).estado);
    expect(hecho).toMatchObject({ tipo: 'llega-la-tecla', desde: 0, enLaRutina: true });
    let actual = estado;
    const hechos: Hecho[] = [];
    while (!actual.leido && hechos.length < 40) {
      const siguiente = dar(actual);
      actual = siguiente.estado;
      hechos.push(siguiente.hecho);
    }
    expect(hechos.filter(({ tipo }) => tipo === 'suelta').at(-1)).toEqual({
      tipo: 'suelta',
      programa: 'a',
      nivel: 0,
      enLaRutina: true,
    });
    expect(actual.b.hechas).toBe(INSTRUCCIONES_POR_TURNO);
    expect(actual.aDentro).toBeNull();
  });
});
