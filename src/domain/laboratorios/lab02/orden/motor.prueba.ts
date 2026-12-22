import { describe, expect, it } from 'vitest';
import { defectosDe, motorDeOrden } from './motor.ts';
import { finalesAlcanzables, finalesImaginables, movimientosPosibles } from './modelo.ts';
import type { Accion, Configuracion, Estado, Instruccion, Movimiento } from './tipos.ts';

const [X, Y] = [0, 1];
const escribir = (variable: number, valor = 1): Instruccion => ({ tipo: 'escribir', variable, valor });
const leer = (registro: string, variable: number): Instruccion => ({ tipo: 'leer', variable, registro });
const BARRERA: Instruccion = { tipo: 'barrera' };

const avanza = (nucleo: number): Movimiento => ({ tipo: 'ejecutar', nucleo });
const sale = (nucleo: number): Movimiento => ({ tipo: 'vaciar', nucleo });
const OTRA_RONDA: Accion = { tipo: 'otra-ronda' };

const BANDERAS: Configuracion = {
  modelo: 'tso',
  variables: ['x', 'y'],
  programas: [
    [escribir(X), leer('r1', Y)],
    [escribir(Y), leer('r2', X)],
  ],
  alFinal: [],
  conCaches: false,
  guion: [],
};

const iniciar = (cambios: Partial<Configuracion> = {}): Estado =>
  motorDeOrden.iniciar({ ...BANDERAS, ...cambios });
const hacer = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motorDeOrden.reducir(actual, accion).estado, estado);
const narrado = (estado: Estado, accion: Accion): string =>
  motorDeOrden
    .reducir(estado, accion)
    .sucesos.map((suceso) => motorDeOrden.narrar(suceso).texto)
    .join(' ');

describe('el búfer', () => {
  it('esconde una escritura a los demás y no a quien la ha hecho', () => {
    const estado = hacer(iniciar({ programas: [[escribir(X), leer('r1', X)], [leer('r2', X)]] }), avanza(0));
    expect(narrado(estado, avanza(0))).toBe(
      'El núcleo 0 lee `x` y encuentra su propia escritura, que sigue en el búfer. En `r1` queda 1. En la memoria, `x` vale 0.',
    );
    expect(narrado(estado, avanza(1))).toBe(
      'El núcleo 1 lee `x` en la memoria. En `r2` queda 0. El núcleo 0 ya ha hecho `x = 1`, pero nadie más lo ve mientras siga en su búfer.',
    );
  });

  it('da la escritura más nueva a quien la busca y saca antes la más antigua', () => {
    const programas = [[escribir(X, 1), escribir(X, 2), leer('r1', X)]];
    const estado = hacer(iniciar({ programas }), avanza(0), avanza(0));
    expect(hacer(estado, avanza(0)).maquina.nucleos[0]?.registros[0]).toMatchObject({
      valor: 2,
      de: 'bufer',
    });
    expect(narrado(estado, sale(0))).toBe(
      'Sale del búfer del núcleo 0 `x = 1`, que era la más antigua. Ya está en la memoria, pero todavía no la lee nadie, porque cada núcleo tiene otra suya esperando.',
    );
    expect(hacer(estado, sale(0)).maquina.visibles[X]).toMatchObject({ valor: 1 });
  });

  it('dice qué núcleos no ven todavía una escritura que ha salido', () => {
    const programas = [[escribir(X, 1)], [escribir(X, 2)], [escribir(X, 3)]];
    const dos = hacer(iniciar({ programas }), avanza(0), avanza(1));
    expect(narrado(dos, sale(0))).toBe(
      'Sale del búfer del núcleo 0 `x = 1`. Ya está en la memoria. La ven todos menos el núcleo 1, que tiene otra suya esperando.',
    );
    expect(narrado(hacer(dos, avanza(2)), sale(0))).toBe(
      'Sale del búfer del núcleo 0 `x = 1`. Ya está en la memoria. La ven todos menos los núcleos 1 y 2, que tienen otra suya esperando.',
    );
    expect(narrado(hacer(dos, sale(0)), sale(1))).toBe(
      'Sale del búfer del núcleo 1 `x = 2`. Ya está en la memoria, a la vista de todos.',
    );
  });

  it('para a `mfence` y a `xchg` hasta que está vacío', () => {
    const programas = [
      [escribir(X), BARRERA],
      [escribir(Y), { tipo: 'intercambiar', variable: X, valor: 2, registro: 'r1' } as const],
    ];
    const estado = hacer(iniciar({ programas }), avanza(0), avanza(1));
    expect(movimientosPosibles(estado.configuracion, estado.maquina)).toEqual([sale(0), sale(1)]);
    expect(narrado(estado, avanza(0))).toBe(
      'El núcleo 0 no puede hacer `mfence` mientras le queden escrituras en el búfer.',
    );
    const vacio = hacer(estado, sale(0), sale(1));
    expect(narrado(vacio, avanza(0))).toBe(
      'El núcleo 0 pasa la barrera, porque no le queda ninguna escritura en el búfer.',
    );
    expect(narrado(vacio, avanza(1))).toBe(
      'El núcleo 1 hace `x = 2` con `xchg`. Tiene el búfer vacío, y la escritura va directa a la memoria. En `r1` queda 1.',
    );
  });
});

describe('lo que no se puede hacer', () => {
  it.each([
    ['un núcleo que no existe', BANDERAS, [], avanza(2), 'No hay ningún núcleo 2. Van del 0 al 1.'],
    ['un búfer vacío', BANDERAS, [], sale(0), 'En el búfer del núcleo 0 no hay nada.'],
    [
      'un programa acabado',
      BANDERAS,
      [avanza(0), avanza(0)],
      avanza(0),
      'El núcleo 0 ya ha hecho todo su programa.',
    ],
    [
      'un búfer que no hay',
      { ...BANDERAS, modelo: 'sc' },
      [avanza(0)],
      sale(0),
      'Aquí no hay búferes. Cada escritura llega a la memoria en cuanto se hace.',
    ],
    ['una ronda sin empezar', BANDERAS, [], OTRA_RONDA, 'Esta ronda está todavía sin empezar.'],
  ] as const)('%s: lo dice y no cambia nada', (_, configuracion, antes, accion, texto) => {
    const estado = hacer(motorDeOrden.iniciar(configuracion), ...antes);
    const { estado: despues, sucesos } = motorDeOrden.reducir(estado, accion);
    expect(despues).toBe(estado);
    expect(sucesos).toEqual([{ tipo: 'no-procede', texto, piezas: [] }]);
  });
});

describe('las rondas', () => {
  const LOS_DOS_CEROS = [avanza(0), avanza(1), avanza(0), avanza(1), sale(0), sale(1)];
  const EN_FILA = [avanza(0), sale(0), avanza(0), avanza(1), sale(1), avanza(1)];
  const AL_REVES = [avanza(1), sale(1), avanza(1), avanza(0), sale(0), avanza(0)];
  const JUNTOS = [avanza(0), avanza(1), sale(0), sale(1), avanza(0), avanza(1)];
  const ultima = (estado: Estado, ronda: readonly Accion[]): string =>
    narrado(hacer(estado, ...ronda.slice(0, -1)), ronda.at(-1) ?? OTRA_RONDA);

  it('apuntan cada final una vez y dicen si es nuevo', () => {
    let estado = iniciar();
    expect(ultima(estado, EN_FILA)).toContain(
      'Se acabó la ronda, con `r1 = 0` y `r2 = 1`. Es un final nuevo.',
    );
    estado = hacer(estado, ...EN_FILA, OTRA_RONDA);
    expect(estado).toMatchObject({ ronda: 2, conseguidos: [[0, 1]] });
    expect(ultima(estado, EN_FILA)).toContain('Ese final ya lo tenías.');
    estado = hacer(estado, ...EN_FILA, OTRA_RONDA, ...LOS_DOS_CEROS, OTRA_RONDA, ...AL_REVES, OTRA_RONDA);
    expect(estado.conseguidos).toEqual([
      [0, 1],
      [0, 0],
      [1, 0],
    ]);
    expect(ultima(estado, JUNTOS)).toContain('Era el último que faltaba.');
  });

  it('con todos los posibles conseguidos, dicen que el que falta no sale', () => {
    const sinSalir = (ronda: readonly Movimiento[]) => ronda.filter(({ tipo }) => tipo === 'ejecutar');
    const estado = hacer(
      iniciar({ modelo: 'sc' }),
      ...sinSalir(EN_FILA),
      OTRA_RONDA,
      ...sinSalir(AL_REVES),
      OTRA_RONDA,
    );
    expect(ultima(estado, sinSalir(JUNTOS))).toContain(
      'Con él ya los tienes todos: el que queda en blanco no sale en ningún orden.',
    );
  });

  it('siguen el guion mientras se puede, y si no, lo primero que haya', () => {
    const estado = iniciar({ guion: [sale(0), avanza(1), avanza(1)] });
    expect(motorDeOrden.siguiente(estado)).toEqual(avanza(1));
    const despues = hacer(estado, avanza(1));
    expect(despues.guion).toEqual([sale(0), avanza(1)]);
    expect(motorDeOrden.siguiente(hacer(despues, avanza(1)))).toEqual(avanza(0));
    expect(motorDeOrden.siguiente(hacer(estado, ...LOS_DOS_CEROS))).toBeNull();
  });
});

describe('con las cachés delante', () => {
  it('una escritura en el búfer no cambia ninguna línea; al salir invalida las demás', () => {
    const estado = hacer(iniciar({ conCaches: true }), avanza(0), avanza(1), avanza(0));
    expect(narrado(estado, avanza(1))).toBe(
      'El núcleo 1 lee `x` en su caché. En `r2` queda 0. El núcleo 0 ya ha hecho `x = 1`, pero nadie más lo ve mientras siga en su búfer. La línea de `x` no está en la caché del 0 y está en E en la del 1.',
    );
    expect(narrado(hacer(estado, avanza(1)), sale(0))).toBe(
      'Sale del búfer del núcleo 0 `x = 1`. Ya está en su caché, a la vista de todos. La línea de `x` está en M en la caché del 0 y está en I en la del 1.',
    );
  });

  it('se llega a los mismos finales', () => {
    expect(finalesAlcanzables({ ...BANDERAS, conCaches: true })).toEqual(finalesAlcanzables(BANDERAS));
  });
});

describe('los finales que se pueden imaginar', () => {
  it('combinan los valores que alguien escribe, y al acabar una variable escrita no vale 0', () => {
    const configuracion: Configuracion = {
      ...BANDERAS,
      programas: [
        [escribir(X, 1), leer('r1', X), leer('r2', Y)],
        [escribir(Y, 2), escribir(X, 2)],
      ],
      alFinal: [X],
    };
    expect(finalesImaginables(configuracion)).toHaveLength(3 * 2 * 2);
    expect(finalesAlcanzables(configuracion)).toEqual([
      [1, 0, 1],
      [1, 0, 2],
      [1, 2, 1],
      [1, 2, 2],
      [2, 2, 2],
    ]);
  });

  it('una variable que nadie escribe se queda en 0', () => {
    expect(finalesImaginables({ ...BANDERAS, programas: [[leer('r1', X)]], alFinal: [Y] })).toEqual([[0, 0]]);
  });
});

describe('las configuraciones que no valen', () => {
  it.each([
    ['sin núcleos', { programas: [] }, 'Tiene que haber entre 1 y 4 núcleos.'],
    ['con cinco', { programas: Array.from({ length: 5 }, () => []) }, 'Tiene que haber entre 1 y 4 núcleos.'],
    ['sin variables', { variables: [], programas: [[]] }, /^Tiene que haber entre 1 y \d variables\.$/u],
    [
      'con un nombre raro',
      { variables: ['x', 'La Y'] },
      'Los nombres llevan solo letras minúsculas y cifras, y empiezan por una letra.',
    ],
    [
      'con dos registros iguales',
      { programas: [[leer('r1', X)], [leer('r1', Y)]] },
      'Cada variable y cada registro tiene que tener su propio nombre.',
    ],
    [
      'con un registro que se llama como una variable',
      { programas: [[leer('x', X)]] },
      'Cada variable y cada registro tiene que tener su propio nombre.',
    ],
    [
      'con una variable de más',
      { programas: [[escribir(2)]] },
      'Hay una instrucción con una variable que no existe.',
    ],
    ['mirando una que no hay', { alFinal: [2] }, 'Hay una instrucción con una variable que no existe.'],
    [
      'con un valor de dos cifras',
      { programas: [[escribir(X, 10)]] },
      'Los valores que se escriben van del 0 al 9.',
    ],
    [
      'con más instrucciones de las que da tiempo a probar',
      { programas: [Array.from({ length: 13 }, () => escribir(X))] },
      'Entre todos los núcleos caben 12 instrucciones, y hay 13.',
    ],
    [
      'con un tablero que no se puede dibujar',
      {
        programas: Array.from({ length: 4 }, (__, nucleo) => [
          escribir(nucleo % 2, nucleo + 1),
          leer(`a${nucleo}`, X),
          leer(`b${nucleo}`, Y),
        ]),
        alFinal: [],
      },
      'El tablero tendría 6561 huecos, y caben 256. Quita alguna lectura.',
    ],
  ] as const)('%s', (_, cambios, defecto) => {
    const configuracion: Configuracion = { ...BANDERAS, ...cambios };
    expect(defectosDe(configuracion)).toEqual([
      typeof defecto === 'string' ? defecto : expect.stringMatching(defecto),
    ]);
    expect(() => motorDeOrden.iniciar(configuracion)).toThrow(defecto);
  });

  it('doce instrucciones y 256 huecos todavía caben', () => {
    const lecturas = (nucleo: number): readonly Instruccion[] =>
      Array.from({ length: 2 }, (__, i) => leer(`r${nucleo}${i}`, X));
    const programas = [
      [escribir(X, 1), escribir(X, 2), escribir(X, 3), ...lecturas(0)],
      [...lecturas(1), BARRERA],
      Array.from({ length: 4 }, () => BARRERA),
    ];
    expect(programas.flat()).toHaveLength(12);
    expect(defectosDe({ ...BANDERAS, programas, alFinal: [] })).toEqual([]);
  });

  it('las de las escenas valen', () => {
    expect(defectosDe(BANDERAS)).toEqual([]);
  });
});
