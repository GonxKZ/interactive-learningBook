import { describe, expect, test } from 'vitest';
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { mesaDeFlushReload } from './instrumento.ts';
import { candidatas, motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const base: Configuracion = {
  lineas: 4,
  secreto: 2,
  acierto: 100,
  fallo: 400,
  ruido: 0,
  umbral: 250,
  ajenas: [],
  vaciar: true,
  rondas: 1,
  semilla: 7,
};

const preparar = { tipo: 'preparar' } as const;
const actuar = { tipo: 'dejar-actuar' } as const;
const medir = (linea: number): Accion => ({ tipo: 'medir', linea });

const tras = (cambio: Partial<Configuracion>, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce(
    (estado, accion) => motor.reducir(estado, accion).estado,
    motor.iniciar({ ...base, ...cambio }),
  );

function sola(cambio: Partial<Configuracion>): Final<Estado> {
  let estado = motor.iniciar({ ...base, ...cambio });
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    estado = motor.reducir(estado, accion).estado;
  return { estado, terminada: true };
}

function dice(estado: Estado, accion: Accion): string {
  const [suceso] = motor.reducir(estado, accion).sucesos;
  return suceso === undefined ? '' : motor.narrar(suceso).texto;
}

const valor = (estado: Estado, pieza: string): string | undefined => motor.examinar(estado, pieza)?.valor;
const explica = (estado: Estado, pieza: string): string | undefined =>
  motor.examinar(estado, pieza)?.explicacion;

describe('una ronda', () => {
  test('al empezar están todas las líneas, y prepararla las echa', () => {
    expect(tras({}).enCache).toEqual([true, true, true, true]);
    expect(tras({}, preparar).enCache).toEqual([false, false, false, false]);
  });

  test('la víctima trae la suya y no deja ninguna otra señal', () => {
    const estado = tras({}, preparar, actuar);
    expect(estado.enCache).toEqual([false, false, true, false]);
    expect(candidatas(estado)).toEqual([]);
    expect(dice(tras({}, preparar), actuar)).toBe('La víctima lee una de las líneas. No dice cuál.');
  });

  test('sola, mide todas por orden y acierta', () => {
    const { estado } = sola({});
    expect(estado.medidas.map((medida) => medida?.ciclos)).toEqual([400, 400, 100, 400]);
    expect(candidatas(estado)).toEqual([2]);
    expect(estado.hechas).toBe(4);
    expect(motor.siguiente(estado)).toBeNull();
  });

  test('sin vaciar antes, salen rápidas todas', () => {
    const { estado } = sola({ vaciar: false });
    expect(estado.rapidas).toEqual([1, 1, 1, 1]);
    expect(candidatas(estado)).toEqual([0, 1, 2, 3]);
  });
});

describe('medir una línea', () => {
  test('la trae a la caché, y la segunda vez sale rápida sin querer decir nada', () => {
    const una = tras({}, preparar, actuar, medir(0));
    expect(una.medidas[0]).toEqual({ ciclos: 400, repetida: false });
    expect(una.enCache[0]).toBe(true);
    const dos = motor.reducir(una, medir(0)).estado;
    expect(dos.medidas[0]).toEqual({ ciclos: 100, repetida: true });
    expect(dos.rapidas[0]).toBe(0);
    expect(dos.hechas).toBe(2);
  });

  test('antes de que actúe la víctima no cuenta como pista', () => {
    const estado = tras({ vaciar: false }, preparar, medir(1));
    expect(estado.medidas[1]?.ciclos).toBe(100);
    expect(estado.rapidas).toEqual([0, 0, 0, 0]);
  });

  test('cada resultado se cuenta de una manera', () => {
    const estado = tras({}, preparar, actuar);
    expect(dice(estado, medir(2))).toBe(
      'La línea 2 tarda 100 ciclos. Estaba en la caché, así que alguien la ha leído.',
    );
    expect(dice(estado, medir(1))).toBe('La línea 1 tarda 400 ciclos. Ha habido que traerla de la memoria.');
    expect(dice(motor.reducir(estado, medir(1)).estado, medir(1))).toContain('No dice nada nuevo');
  });

  test('una medida que coincide con el umbral no se da por rápida', () => {
    expect(tras({ umbral: 100 }, preparar, actuar, medir(2)).rapidas[2]).toBe(0);
    expect(tras({ umbral: 101 }, preparar, actuar, medir(2)).rapidas[2]).toBe(1);
  });

  test('el ruido se queda dentro de su margen y es el mismo cada vez', () => {
    const { estado } = sola({ ruido: 30, lineas: 40, secreto: 5 });
    const desvios = estado.medidas.map((medida, linea) => (medida?.ciclos ?? 0) - (linea === 5 ? 100 : 400));
    expect(Math.max(...desvios)).toBeLessThanOrEqual(30);
    expect(Math.min(...desvios)).toBeGreaterThanOrEqual(-30);
    expect(new Set(desvios).size).toBeGreaterThan(10);
    expect(Math.max(...desvios)).toBeGreaterThan(15);
    expect(Math.min(...desvios)).toBeLessThan(-15);
    expect(sola({ ruido: 30, lineas: 40, secreto: 5 }).estado.medidas).toEqual(estado.medidas);
  });
});

describe('varias rondas', () => {
  const conGente = { rondas: 2, ajenas: [[0], [3]] };

  test('en la primera hay dos sospechosas, y en la segunda solo queda la de verdad', () => {
    const primera = tras(conGente, preparar, actuar, medir(0), medir(1), medir(2), medir(3));
    expect(candidatas(primera)).toEqual([0, 2]);
    expect(motor.siguiente(primera)).toEqual(preparar);
    const { estado } = sola(conGente);
    expect(estado.rapidas).toEqual([1, 0, 2, 1]);
    expect(candidatas(estado)).toEqual([2]);
  });

  test('empezar otra ronda borra las medidas y conserva la cuenta', () => {
    const estado = tras(conGente, preparar, actuar, medir(2), preparar);
    expect(estado.medidas).toEqual([null, null, null, null]);
    expect(estado.rapidas).toEqual([0, 0, 1, 0]);
    expect(estado.ronda).toBe(2);
  });
});

describe('lo que no procede no cambia nada y dice por qué', () => {
  test.each([
    ['actuar sin ronda', tras({}), actuar, 'Antes hay que empezar una ronda.'],
    [
      'actuar dos veces',
      tras({}, preparar, actuar),
      actuar,
      'La víctima ya ha hecho su lectura en esta ronda.',
    ],
    ['otra ronda de más', sola({}).estado, preparar, 'Ya se han hecho todas las rondas de esta escena.'],
    ['una línea que no existe', tras({}, preparar), medir(4), 'Esa línea no es de las que se vigilan.'],
  ])('%s', (_, estado, accion, motivo) => {
    expect(motor.reducir(estado, accion).estado).toBe(estado);
    expect(dice(estado, accion)).toBe(motivo);
  });
});

describe('las piezas', () => {
  test('la víctima dice si ha leído, pero no cuál', () => {
    expect(valor(tras({}), 'victima')).toBe('en espera');
    expect(explica(tras({}), 'victima')).toBe('Todavía no ha empezado ninguna ronda.');
    expect(explica(tras({}, preparar), 'victima')).toBe('Está a punto de leer una de las líneas.');
    const leida = tras({}, preparar, actuar);
    expect(valor(leida, 'victima')).toBe('ha leído una');
    expect(explica(leida, 'victima')).not.toContain('2');
    expect(motor.examinar(leida, 'victima')?.relaciones.map(({ hacia }) => hacia)).toEqual(['cache']);
  });

  test('una línea sin medir no enseña si está en la caché', () => {
    const leida = tras({}, preparar, actuar);
    expect(valor(leida, 'linea/2')).toBe('sin medir');
    expect(explica(leida, 'linea/2')).toBe(explica(leida, 'linea/1'));
  });

  test('y medida, dice qué significa su tiempo', () => {
    const estado = tras({}, preparar, actuar, medir(2), medir(1), medir(0), medir(0));
    expect(valor(estado, 'linea/2')).toBe('100 ciclos');
    expect(explica(estado, 'linea/2')).toContain('Ha tardado poco');
    expect(explica(estado, 'linea/1')).toContain('Ha tardado mucho');
    expect(explica(estado, 'linea/0')).toContain('más de una vez');
    expect(motor.examinar(estado, 'linea/2')?.cifras?.[0]?.valor).toBe('1 de 1');
  });

  test('el reloj describe las que se han medido', () => {
    const estado = tras({}, preparar, actuar, medir(3), medir(1));
    expect(valor(estado, 'reloj')).toBe('2 medidas');
    expect(motor.examinar(estado, 'reloj')?.relaciones.map(({ hacia }) => hacia)).toEqual([
      'linea/1',
      'linea/3',
    ]);
  });

  test('la deducción cambia con lo que se sabe', () => {
    expect(valor(tras({}, preparar), 'deduccion')).toBe('nada todavía');
    expect(explica(tras({}, preparar), 'deduccion')).toContain('Ninguna línea');
    expect(valor(sola({}).estado, 'deduccion')).toBe('la 2');
    expect(explica(sola({}).estado, 'deduccion')).toBe('Es la línea que más veces ha salido rápida.');
    const todas = sola({ vaciar: false }).estado;
    expect(valor(todas, 'deduccion')).toBe('la 0, la 1, la 2 y la 3');
    expect(explica(todas, 'deduccion')).toContain('no se pueden distinguir');
    expect(motor.examinar(todas, 'deduccion')?.relaciones).toHaveLength(4);
  });

  test('las líneas vigiladas son partes de la caché, y no hay otras', () => {
    const estado = tras({});
    expect(motor.examinar(estado, 'cache')?.partes).toEqual(['linea/0', 'linea/1', 'linea/2', 'linea/3']);
    expect(valor(estado, 'cache')).toBe('4 líneas');
    expect(['linea/4', 'linea/x', 'otra/1', 'otra'].map((id) => motor.examinar(estado, id))).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });
});

test('cada acción se anuncia antes de hacerla', () => {
  expect(motor.describir(preparar, tras({}))).toBe('Echa todas las líneas de la caché');
  expect(motor.describir(preparar, tras({ vaciar: false }))).toBe('Empieza una ronda sin vaciar nada');
  expect(motor.describir(actuar, tras({}))).toBe('Deja que la víctima haga su lectura');
  expect(motor.describir(medir(3), tras({}))).toBe('Cronometra la línea 3');
});

test('empezar una ronda cuenta si se ha vaciado la caché', () => {
  expect(dice(tras({}), preparar)).toBe('Ronda 1. Las líneas salen de la caché, todas.');
  expect(dice(tras({ vaciar: false }), preparar)).toBe(
    'Ronda 1. Nadie ha vaciado nada, y las líneas siguen como estaban.',
  );
});

describe('las preguntas de las escenas', () => {
  const escena = (id: string) => {
    const encontrada = mesaDeFlushReload.escenarios.find((cada) => cada.id === id);
    if (encontrada === undefined) throw new Error(`No hay ninguna escena ${id}`);
    return encontrada;
  };

  test('sin vaciar salen rápidas las dieciséis', () => {
    const { configuracion, comparar, prediccion } = escena('sin-vaciar');
    if (comparar === undefined || prediccion?.segun !== 'las-dos-historias')
      throw new Error('Falta la pregunta');
    const vaciando = sola(configuracion);
    const sinVaciar = sola(comparar.configuracion);
    expect(prediccion.correcta([vaciando, sinVaciar])).toBe(2);
    expect(prediccion.explicacion([vaciando, sinVaciar])).toContain('sale rápida 1, y sin vaciar, 16.');
    expect(prediccion.correcta([sinVaciar, vaciando])).toBe(1);
    expect(prediccion.correcta([vaciando, { estado: tras({}), terminada: true }])).toBe(0);
  });

  test('con otro programa en marcha queda una sospechosa de cuatro', () => {
    const { configuracion, prediccion } = escena('con-gente-alrededor');
    if (prediccion?.segun !== 'esta-historia') throw new Error('Falta la pregunta');
    const final = sola(configuracion);
    expect(prediccion.correcta([final])).toBe(0);
    expect(prediccion.explicacion([final])).toContain('alguna vez 4 líneas, y solo la 6 en las 3 rondas.');
    const cuantas = (ajenas: readonly (readonly number[])[]) =>
      prediccion.correcta([sola({ ...configuracion, ajenas, rondas: 1 })]);
    expect(cuantas([[1]])).toBe(1);
    expect(cuantas([[1, 2, 3]])).toBe(2);
  });

  test('cada historia dura lo que dice su horizonte', () => {
    for (const { configuracion, horizonte } of mesaDeFlushReload.escenarios)
      expect(sola(configuracion).estado.rondas * (configuracion.lineas + 2)).toBe(horizonte);
  });
});
