import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { cruceDe, enBytes, enTiempo, sumaDe, tiempoDe } from './cuenta.ts';
import type { Manera } from './cuenta.ts';
import { mesaDelAllreduce } from './instrumento.ts';
import { clasificacion, cuantasLleva, motor, tiempoGastado } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

const KIB = 1024;
const OCHO: Configuracion = {
  manera: 'anillo',
  tarjetas: 8,
  bytes: 1024 * KIB,
  caudal: 13.4,
  latencia: 10,
  conOtrosTamanos: false,
  regla: null,
};
const CUATRO: Configuracion = { ...OCHO, tarjetas: 4 };

function tras(configuracion: Configuracion, rondas = Infinity): Estado {
  let estado = motor.iniciar(configuracion);
  for (let i = 0; i < rondas && motor.siguiente(estado) !== null; i += 1)
    ({ estado } = motor.reducir(estado, { tipo: 'ronda' }));
  return estado;
}

const llevan = ({ tarjetas }: Estado): readonly string[] =>
  tarjetas.map((trozos) => trozos.map(cuantasLleva).join(''));

const mensajes = ({ ultimos }: Estado): readonly string[] =>
  ultimos.map(({ de, a, trozo }) => `${String(de)}→${String(a)}${trozo === null ? '' : `:${String(trozo)}`}`);

describe('en anillo', () => {
  it('en la primera vuelta se acaba un trozo en cada tarjeta, el de su número', () => {
    expect(llevan(tras(CUATRO, 0))).toEqual(['1111', '1111', '1111', '1111']);
    expect(mensajes(tras(CUATRO, 1))).toEqual(['0→1:3', '1→2:0', '2→3:1', '3→0:2']);
    expect(llevan(tras(CUATRO, 1))).toEqual(['1121', '1112', '2111', '1211']);
    expect(llevan(tras(CUATRO, 3))).toEqual(['4321', '1432', '2143', '3214']);
  });

  it('en la segunda, los trozos acabados dan la vuelta', () => {
    expect(mensajes(tras(CUATRO, 4))).toEqual(['0→1:0', '1→2:1', '2→3:2', '3→0:3']);
    expect(llevan(tras(CUATRO, 4))).toEqual(['4324', '4432', '2443', '3244']);
    expect(llevan(tras(CUATRO))).toEqual(['4444', '4444', '4444', '4444']);
    expect(tras(CUATRO).rondas).toBe(6);
  });

  it('todas mandan lo mismo', () => {
    expect(tras(OCHO).mandados).toEqual([14, 14, 14, 14, 14, 14, 14, 14]);
  });
});

describe('en árbol', () => {
  const ARBOL: Configuracion = { ...OCHO, manera: 'arbol' };

  it('se junta todo en la 0 por parejas y vuelve por donde ha venido', () => {
    expect([1, 2, 3, 4, 5, 6].map((rondas) => mensajes(tras(ARBOL, rondas)))).toEqual([
      ['1→0', '3→2', '5→4', '7→6'],
      ['2→0', '6→4'],
      ['4→0'],
      ['0→4'],
      ['0→2', '4→6'],
      ['0→1', '2→3', '4→5', '6→7'],
    ]);
    expect(llevan(tras(ARBOL, 3))[0]).toBe('88888888');
    expect(tras(ARBOL).rondas).toBe(6);
  });
});

describe('todas a la 0', () => {
  it('la 0 recibe y manda de una en una', () => {
    const todas: Configuracion = { ...CUATRO, manera: 'todas-a-la-0' };
    expect([1, 2, 3, 4, 5, 6].flatMap((rondas) => mensajes(tras(todas, rondas)))).toEqual([
      '1→0',
      '2→0',
      '3→0',
      '0→1',
      '0→2',
      '0→3',
    ]);
    expect(tras(todas).mandados).toEqual([3, 1, 1, 1]);
  });
});

describe('el tiempo', () => {
  // La tabla del programa «carrera» del capítulo, con ocho tarjetas, 10 µs y 13,4 GB/s.
  it.each([
    [4, 144, 62, 141],
    [64, 208, 89, 149],
    [1024, 1236, 530, 277],
    [16384, 17668, 7572, 2331],
  ])('con %i KiB sale lo mismo que en el programa del capítulo', (kib, conLa0, enArbol, enAnillo) => {
    const micros = (manera: Manera): number =>
      Math.round(sumaDe(tiempoGastado(tras({ ...OCHO, manera, bytes: kib * KIB }))));
    expect([micros('todas-a-la-0'), micros('arbol'), micros('anillo')]).toEqual([conLa0, enArbol, enAnillo]);
  });

  it('tiene una parte fija y otra que depende de los bytes', () => {
    expect(tiempoDe(OCHO, OCHO, 13_400_000)).toEqual({ fijo: 140, pasar: 1750 });
    expect(tiempoDe({ ...OCHO, manera: 'arbol' }, OCHO, 13_400_000)).toEqual({ fijo: 60, pasar: 6000 });
    expect(tiempoDe(OCHO, OCHO, 13_400_000, 7)).toEqual({ fijo: 70, pasar: 875 });
  });

  it('se escribe con tres cifras y en la unidad que mejor se lee', () => {
    expect([0, 276.95, 999.4, 999.6, 7572, 1_234_000].map(enTiempo)).toEqual([
      '0 µs',
      '277 µs',
      '999 µs',
      '1 ms',
      '7,57 ms',
      '1,23 s',
    ]);
    expect([512, KIB, 128 * KIB, 1.75 * KIB ** 2, KIB ** 3].map(enBytes)).toEqual([
      '512 bytes',
      '1 KiB',
      '128 KiB',
      '1,75 MiB',
      '1 GiB',
    ]);
  });

  it('se cruzan donde dice el ejercicio del capítulo: 252 KB con ocho tarjetas y 8,5 MB por NVLink', () => {
    expect(cruceDe(8, OCHO) / 1000).toBeCloseTo(252.2, 1);
    expect(cruceDe(8, { ...OCHO, caudal: 450 }) / 1e6).toBeCloseTo(8.47, 2);
    expect([cruceDe(2, OCHO), cruceDe(8, { ...OCHO, latencia: 0 })]).toEqual([0, 0]);
  });

  it('con vectores cortos gana el árbol, y con largos, el anillo', () => {
    const orden = (kib: number): readonly string[] =>
      clasificacion(motor.iniciar({ ...OCHO, bytes: kib * KIB })).map(({ manera }) => manera);
    expect(orden(4)).toEqual(['arbol', 'anillo', 'todas-a-la-0']);
    expect(orden(1024)).toEqual(['anillo', 'arbol', 'todas-a-la-0']);
  });
});

describe('lo que se lee', () => {
  const narracion = (configuracion: Configuracion, rondas: number): string => {
    const { sucesos } = motor.reducir(tras(configuracion, rondas), { tipo: 'ronda' });
    return sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');
  };

  it('en el anillo, un trozo que se suma y luego uno acabado', () => {
    expect(narracion(OCHO, 0)).toBe(
      'Cada tarjeta manda un trozo de 128 KiB a la siguiente, que lo suma al suyo. La ronda dura 19,8 µs.',
    );
    expect(narracion(OCHO, 7)).toBe(
      'Cada tarjeta manda un trozo acabado, de 128 KiB, a la siguiente, que se lo guarda. La ronda dura 19,8 µs.',
    );
    expect(narracion(OCHO, 14)).toBe('Las 8 tarjetas tienen ya la suma y no queda nada que mandar.');
  });

  it('en el árbol, quién manda a quién', () => {
    const arbol: Configuracion = { ...CUATRO, manera: 'arbol', bytes: 4 * KIB };
    expect([0, 1, 2, 3].map((rondas) => narracion(arbol, rondas))).toEqual([
      'Las tarjetas 1 y 3 mandan su vector entero, de 4 KiB, a la 0 y la 2, que lo suman. La ronda dura 10,3 µs.',
      'La tarjeta 2 manda su vector entero, de 4 KiB, a la 0, que lo suma. La ronda dura 10,3 µs.',
      'La tarjeta 0 manda la suma entera, de 4 KiB, a la 2, que la guarda. La ronda dura 10,3 µs.',
      'Las tarjetas 0 y 2 mandan la suma entera, de 4 KiB, a la 1 y la 3, que la guardan. La ronda dura 10,3 µs.',
    ]);
    expect(motor.describir({ tipo: 'ronda' }, tras(arbol, 1))).toBe(
      'La tarjeta 2 manda su vector entero, de 4 KiB, a la 0, que lo suma',
    );
    expect(motor.describir({ tipo: 'ronda' }, tras(arbol))).toBe('No queda nada que mandar');
  });

  it('una tarjeta dice qué lleva, qué ha mandado y a quién', () => {
    expect(motor.examinar(tras(CUATRO, 3), 'tarjeta-1')).toMatchObject({
      nombre: 'Tarjeta 1',
      valor: '1 de 4 trozos acabados',
      explicacion:
        'Un trozo está acabado cuando lleva sumadas las 4 tarjetas. Los de esta llevan 1, 4, 3 y 2.',
      cifras: [{ nombre: 'Ha mandado', valor: '768 KiB' }],
      relaciones: [{ hacia: 'tarjeta-2', explicacion: 'Le acaba de mandar el trozo 2 para que lo sume.' }],
    });
    expect(motor.examinar(tras(CUATRO), 'tarjeta-1')).toMatchObject({
      valor: 'tiene la suma',
      relaciones: [{ explicacion: 'Le acaba de mandar el trozo 3 para que lo guarde.' }],
    });
    expect(motor.examinar(tras({ ...CUATRO, manera: 'arbol' }, 1), 'tarjeta-1')?.relaciones).toMatchObject([
      { hacia: 'tarjeta-0', explicacion: 'Le acaba de mandar el vector entero para que lo sume.' },
    ]);
    expect(motor.examinar(tras(CUATRO), 'tarjeta-4')).toBeNull();
  });

  it('el tiempo se abre en sus dos partes', () => {
    const estado = tras(OCHO);
    expect(motor.examinar(estado, 'tiempo')).toMatchObject({
      valor: '277 µs',
      explicacion: 'Ha habido 14 rondas. En cada una hay un tiempo fijo y lo que tardan en pasar los bytes.',
      partes: ['tiempo-fijo', 'tiempo-de-pasar'],
    });
    expect(motor.examinar(tras(OCHO, 1), 'tiempo-fijo')).toMatchObject({
      padre: 'tiempo',
      valor: '10 µs',
      explicacion: 'Un mensaje cuesta 10 µs aunque vaya vacío. Ha habido 1 ronda.',
    });
    expect(motor.examinar(estado, 'tiempo-de-pasar')).toMatchObject({
      padre: 'tiempo',
      valor: '137 µs',
      explicacion: 'Cada mensaje lleva 128 KiB, y pasan 13,4 GB cada segundo. Ha habido 14 rondas.',
    });
    expect(motor.reloj?.describir(276.9)).toBe('277 µs');
  });

  it('las tres maneras solo se comparan donde no estropean una pregunta', () => {
    expect(motor.examinar(tras(OCHO), 'otros-tamanos')).toBeNull();
    const libre = motor.iniciar({ ...OCHO, conOtrosTamanos: true });
    expect(motor.piezas(libre).slice(-2)).toEqual(['tiempo', 'otros-tamanos']);
    expect(motor.examinar(libre, 'otros-tamanos')).toMatchObject({
      valor: 'con 1 MiB gana el anillo',
      explicacion:
        'Con vectores cortos manda el tiempo fijo, y gana quien da menos rondas. A partir de 246 KiB manda lo que tardan en pasar los bytes, y gana el anillo.',
      cifras: [
        { nombre: 'En anillo', valor: '277 µs' },
        { nombre: 'En árbol', valor: '530 µs' },
        { nombre: 'Todas a la 0', valor: '1,24 ms' },
      ],
    });
    expect(motor.examinar(libre, 'nada')).toBeNull();
    const deDos = motor.iniciar({ ...OCHO, tarjetas: 2, conOtrosTamanos: true });
    expect(motor.examinar(deDos, 'otros-tamanos')?.explicacion).toContain(
      'Aquí el anillo no pierde con ningún tamaño.',
    );
  });

  it('cada ronda señala las tarjetas que han cambiado', () => {
    const { sucesos } = motor.reducir(tras({ ...CUATRO, manera: 'arbol' }, 1), { tipo: 'ronda' });
    expect(sucesos.flatMap((suceso) => motor.narrar(suceso).piezas ?? [])).toEqual([
      'tarjeta-0',
      'tarjeta-1',
      'tarjeta-2',
      'tarjeta-3',
      'tiempo-fijo',
      'tiempo-de-pasar',
    ]);
  });
});

describe('las comprobaciones que vigilan el motor', () => {
  it('protestan si se suma dos veces, si se manda de más o si falta algo al final', () => {
    const fin = tras(CUATRO);
    const seCumplen = (estado: Estado): readonly boolean[] =>
      motor.invariantes.map(({ seCumple }) => seCumple(estado));
    expect(seCumplen(fin)).toEqual([true, true, true]);
    expect(seCumplen({ ...fin, repetida: true })).toEqual([false, true, true]);
    const [uno] = fin.ultimos;
    if (uno === undefined) throw new Error('no ha viajado nada');
    expect(seCumplen({ ...fin, ultimos: [uno, { ...uno, a: 3 }] })).toEqual([true, false, true]);
    expect(seCumplen({ ...fin, ultimos: [uno, { ...uno, de: 3 }] })).toEqual([true, false, true]);
    expect(seCumplen({ ...fin, tarjetas: tras(CUATRO, 5).tarjetas })).toEqual([true, true, false]);
  });
});

describe('las escenas contestan lo que cuenta el capítulo', () => {
  it.each([
    ['cuatro-en-anillo', '6'],
    ['vector-corto', 'El árbol'],
    ['vector-largo', 'Menos de la mitad que el árbol'],
    ['enlace-rapido', 'Tarda más o menos la mitad'],
  ])('%s: %s', (id, esperada) => {
    const escena = mesaDelAllreduce.escenarios.find((escenario) => escenario.id === id);
    const respuesta = escena === undefined ? null : responderEscena(motor, escena);
    expect(
      respuesta?.clase === 'respondida' ? escena?.prediccion?.opciones[respuesta.opcion] : respuesta,
    ).toBe(esperada);
  });
});
