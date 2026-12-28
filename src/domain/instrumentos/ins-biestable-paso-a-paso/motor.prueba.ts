import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDelBiestable } from './instrumento.ts';
import { motor, queGuarda } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

/** Deja que la simulación siga sola, como mucho `maximo` pasos. */
function sola(configuracion: Configuracion, maximo = 100): Estado {
  let estado = motor.iniciar(configuracion);
  for (let i = 0; i < maximo; i += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) return estado;
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
}

const srSuelto: Configuracion = { circuito: 'sr', guarda: 0, entradas: { s: 1, r: 1 }, guion: [] };

describe('el motor del biestable', () => {
  it('empieza quieto y con lo que se le ha dicho que guarde', () => {
    for (const circuito of ['sr', 'latch', 'flanco'] as const) {
      for (const guarda of [0, 1] as const) {
        const estado = motor.iniciar({ circuito, guarda, entradas: {}, guion: [] });
        expect(estado.quieto).toBe(true);
        expect(motor.siguiente(estado)).toBeNull();
        expect(queGuarda(estado)).toBe(guarda);
      }
    }
  });

  it('sigue el guion y deja pasar el tiempo entre un toque y otro', () => {
    const fin = sola({
      ...srSuelto,
      guion: [
        { en: 2, entrada: 's', valor: 0 },
        { en: 6, entrada: 's', valor: 1 },
      ],
    });
    expect(fin.paso).toBeGreaterThanOrEqual(6);
    expect(queGuarda(fin)).toBe(1);
    expect(fin.guion).toEqual([]);
  });

  it('un anillo impar no acaba nunca y uno par no llega a moverse', () => {
    const anillo = (inversores: number): Configuracion => ({
      circuito: 'anillo',
      inversores,
      guarda: 0,
      entradas: {},
      guion: [],
    });
    expect(sola(anillo(3), 50).paso).toBe(50);
    expect(sola(anillo(2), 50).paso).toBe(0);
  });

  it('cuenta las puertas que han cambiado en cada paso', () => {
    let { estado } = motor.reducir(motor.iniciar(srSuelto), { tipo: 'toque', entrada: 's', valor: 0 });
    const { sucesos, estado: despues } = motor.reducir(estado, { tipo: 'paso' });
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual(['Q cambia a 1.']);
    estado = despues;
    expect(
      motor.reducir(estado, { tipo: 'paso' }).sucesos.map((suceso) => motor.narrar(suceso).texto),
    ).toEqual(['Q̄ cambia a 0. El circuito se ha quedado quieto.']);
  });

  it('explica por qué no procede un toque', () => {
    const estado = motor.iniciar(srSuelto);
    for (const [accion, motivo] of [
      [{ tipo: 'toque', entrada: 'd', valor: 1 }, 'Este circuito no tiene ninguna entrada que se llame así.'],
      [{ tipo: 'toque', entrada: 's', valor: 1 }, 'S̄ ya estaba a 1.'],
    ] as const) {
      const { estado: igual, sucesos } = motor.reducir(estado, accion);
      expect(igual).toBe(estado);
      expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([motivo]);
    }
  });
});

/** Da esas acciones una detrás de otra y devuelve cómo queda y qué se ha ido contando. */
function dar(configuracion: Configuracion, acciones: readonly Accion[]) {
  let estado = motor.iniciar(configuracion);
  const cuentos: { texto: string; piezas?: readonly string[] }[] = [];
  for (const accion of acciones) {
    const transicion = motor.reducir(estado, accion);
    ({ estado } = transicion);
    cuentos.push(...transicion.sucesos.map((suceso) => motor.narrar(suceso)));
  }
  return { estado, cuentos };
}

const paso: Accion = { tipo: 'paso' };
const reloj = (valor: 0 | 1): Accion => ({ tipo: 'toque', entrada: 'reloj', valor });
const anilloDe = (inversores: number, guarda: 0 | 1 = 0): Configuracion => ({
  circuito: 'anillo',
  inversores,
  guarda,
  entradas: {},
  guion: [],
});
/** Un biestable que guarda un 0 y tiene un 1 esperando en D. La entrada `s` no es suya y no cuenta. */
const flanco: Configuracion = { circuito: 'flanco', guarda: 0, entradas: { d: 1, s: 0 }, guion: [] };

describe('lo que cuenta en cada paso', () => {
  it('al subir el reloj, el bit pasa del primer latch al segundo en tres pasos', () => {
    const { cuentos, estado } = dar(flanco, [reloj(1), paso, paso, paso, paso]);
    expect(cuentos).toEqual([
      { texto: 'El reloj se pone a 1.', piezas: ['segundo', 'reloj'] },
      {
        texto:
          'Cambian el reloj invertido a 0, la puerta de poner del segundo latch a 0 y la puerta de quitar del segundo latch a 0.',
        piezas: ['primero', 'sin-reloj', 'segundo/pone', 'segundo/quita'],
      },
      {
        texto:
          'Cambian la puerta de poner del primer latch a 1, la puerta de quitar del segundo latch a 1 y Q del segundo latch a 1.',
        piezas: ['segundo', 'primero/pone', 'segundo/quita', 'segundo/q'],
      },
      {
        texto: 'Q̄ del segundo latch cambia a 0. El circuito se ha quedado quieto.',
        piezas: ['segundo/q-barra'],
      },
      { texto: 'El circuito está quieto: sin tocar ninguna entrada no va a cambiar nada.' },
    ]);
    expect(estado.paso).toBe(3);
    expect(queGuarda(estado)).toBe(1);
  });

  it('si solo pasa el tiempo, no dice que el circuito acabe de quedarse quieto', () => {
    const conGuion: Configuracion = { ...srSuelto, guion: [{ en: 3, entrada: 's', valor: 0 }] };
    expect(dar(conGuion, [paso]).cuentos).toEqual([
      { texto: 'Pasa el tiempo y no cambia nada.', piezas: [] },
    ]);
  });

  it('el guion espera a su paso, y otro toque de la misma entrada no lo gasta', () => {
    const conGuion: Configuracion = { ...srSuelto, guion: [{ en: 1, entrada: 's', valor: 0 }] };
    expect(motor.siguiente(motor.iniciar(conGuion))).toEqual(paso);
    const { estado } = dar(conGuion, [paso, { tipo: 'toque', entrada: 's', valor: 1 }]);
    expect(estado.guion).toHaveLength(1);
    expect(motor.siguiente(estado)).toEqual({ tipo: 'toque', entrada: 's', valor: 0 });
  });
});

describe('lo que recuerda de los pasos anteriores', () => {
  it('apunta lo que valía cada punto, con los mandos como se dejaron en ese paso', () => {
    const toca = (entrada: string, valor: 0 | 1): Accion => ({ tipo: 'toque', entrada, valor });
    const baja = toca('s', 0);
    expect(motor.iniciar(srSuelto).historia).toEqual([]);
    expect(dar(srSuelto, [baja]).estado.historia).toEqual([]);
    expect(dar(srSuelto, [baja, paso, paso, toca('s', 1), toca('r', 0), paso]).estado.historia).toEqual([
      { s: 0, r: 1, q: 0, 'q-barra': 1 },
      { s: 0, r: 1, q: 1, 'q-barra': 1 },
      { s: 1, r: 0, q: 1, 'q-barra': 0 },
    ]);
  });
});

describe('lo que se lee en cada pieza', () => {
  it('un latch dice si está abierto y qué bit tiene, y qué puertas lleva dentro', () => {
    const { estado } = dar(flanco, []);
    expect(motor.examinar(estado, 'primero')).toEqual({
      id: 'primero',
      padre: null,
      nombre: 'Primer latch',
      valor: 'abierto, deja pasar un 1',
      explicacion: 'Tiene permiso, así que su salida sigue al dato que le llega.',
      termino: 'latch',
      partes: ['primero/pone', 'primero/quita', 'primero/q', 'primero/q-barra'],
      relaciones: [
        { tipo: 'alimenta', hacia: 'segundo', explicacion: 'Su salida es el dato del segundo latch.' },
      ],
    });
    expect(motor.examinar(estado, 'segundo')).toMatchObject({
      nombre: 'Segundo latch',
      valor: 'cerrado, con un 0',
      explicacion: 'No tiene permiso, así que se queda con lo último que vio.',
      relaciones: [],
    });
    const { estado: arriba } = dar(flanco, [reloj(1), paso, paso, paso]);
    expect(motor.examinar(arriba, 'primero')?.valor).toBe('cerrado, con un 1');
    expect(motor.examinar(arriba, 'segundo')?.valor).toBe('abierto, deja pasar un 1');
  });

  it('un latch que se cierra con el dato a medio llegar no dice que tenga un bit', () => {
    const conPrisa: Configuracion = { ...flanco, guarda: 1, entradas: {} };
    const baja: Accion = { tipo: 'toque', entrada: 'd', valor: 0 };
    const { estado } = dar(conPrisa, [baja, paso, reloj(1), paso, paso, paso]);
    expect(motor.examinar(estado, 'primero')).toMatchObject({
      valor: 'cerrado, a medias',
      explicacion: 'Se cerró con el dato a medio llegar, y sus dos puertas cruzadas no paran de cambiar.',
    });
  });

  it('una puerta dice de dónde le llegan sus entradas, cuánto valen y quién la mira', () => {
    const { estado } = dar(flanco, []);
    expect(motor.examinar(estado, 'primero/q')).toEqual({
      id: 'primero/q',
      padre: 'primero',
      nombre: 'Q del primer latch',
      valor: '1',
      explicacion:
        'Es la salida que se lee. Vuelve a la puerta de enfrente, y por eso se sostiene sola. Es una puerta NAND: la puerta de poner del primer latch vale 0 y Q̄ del primer latch vale 0.',
      partes: [],
      relaciones: [
        {
          tipo: 'alimenta',
          hacia: 'primero/q-barra',
          explicacion: 'Es una de las entradas de Q̄ del primer latch.',
        },
        {
          tipo: 'alimenta',
          hacia: 'segundo/pone',
          explicacion: 'Es una de las entradas de la puerta de poner del segundo latch.',
        },
      ],
    });
  });

  it('un inversor es una NAND con las dos entradas unidas', () => {
    expect(motor.examinar(motor.iniciar(anilloDe(3)), 'c1')).toMatchObject({
      padre: null,
      nombre: 'El inversor 1',
      valor: '0',
      explicacion:
        'Da siempre lo contrario de lo que le llega. Es una puerta NAND con las dos entradas unidas: el inversor 3 vale 0.',
      relaciones: [{ hacia: 'c2', explicacion: 'Es una de las entradas del inversor 2.' }],
    });
    expect(motor.examinar(motor.iniciar(flanco), 'reloj')?.relaciones[0]?.explicacion).toBe(
      'Es una de las entradas del reloj invertido.',
    );
  });

  it('una entrada no es ninguna puerta, y lo que no existe no se puede examinar', () => {
    const estado = motor.iniciar(srSuelto);
    expect(motor.examinar(estado, 's')).toMatchObject({
      nombre: 'S̄',
      explicacion: 'Es el mando de poner. Actúa cuando vale 0; a 1 está suelto.',
    });
    expect(motor.examinar(estado, 'primero')).toBeNull();
    expect(motor.piezas(estado)).toEqual(['s', 'r', 'q', 'q-barra']);
    expect(motor.piezas(motor.iniciar(flanco))).toEqual(['d', 'reloj', 'sin-reloj', 'primero', 'segundo']);
  });
});

describe('qué se considera guardado', () => {
  it('un anillo par guarda lo que valga su primer inversor, y uno impar no guarda nada', () => {
    const estado = motor.iniciar(anilloDe(4, 1));
    expect(estado.bits).toEqual({ c1: 1, c2: 0, c3: 1, c4: 0 });
    expect(queGuarda(estado)).toBe(1);
    expect(queGuarda(motor.iniciar(anilloDe(3)))).toBeNull();
  });

  it('con los dos mandos pulsados las dos salidas valen 1 y no hay ningún bit guardado', () => {
    const estado = motor.iniciar({ ...srSuelto, entradas: { s: 0, r: 0 } });
    expect(estado.quieto).toBe(true);
    expect(queGuarda(estado)).toBeNull();
  });
});

describe('las comprobaciones que vigilan el motor', () => {
  const seCumplen = (estado: Estado): readonly boolean[] =>
    motor.invariantes.map(({ seCumple }) => seCumple(estado));
  const suelto = motor.iniciar(srSuelto);

  it('aceptan los estados buenos', () => {
    for (const bueno of [
      suelto,
      motor.iniciar({ ...srSuelto, entradas: { s: 0, r: 0 } }),
      motor.iniciar(anilloDe(3)),
      motor.iniciar(anilloDe(2)),
      dar(anilloDe(3), [paso, paso]).estado,
    ])
      expect(seCumplen(bueno)).toEqual([true, true, true, true]);
  });

  it('protestan si las dos salidas dicen lo mismo sin que estén pulsados los dos mandos', () => {
    const iguales = (s: 0 | 1, r: 0 | 1): Estado => ({ ...suelto, bits: { s, r, q: 1, 'q-barra': 1 } });
    for (const [s, r] of [
      [1, 1],
      [0, 1],
      [1, 0],
    ] as const)
      expect(seCumplen(iguales(s, r))[1]).toBe(false);
    const latch = motor.iniciar({ circuito: 'latch', guarda: 1, entradas: {}, guion: [] });
    expect(seCumplen({ ...latch, bits: { ...latch.bits, 'q-barra': 1 } })[1]).toBe(false);
  });

  it('protestan si un anillo impar dice que está quieto', () => {
    expect(seCumplen({ ...motor.iniciar(anilloDe(3)), quieto: true })).toEqual([false, true, false, true]);
    expect(seCumplen({ ...suelto, inversores: 3 })[2]).toBe(true);
  });

  it('protestan si falta o sobra algún paso de los que ha dado', () => {
    expect(seCumplen({ ...suelto, paso: 1 })[3]).toBe(false);
    expect(seCumplen({ ...suelto, historia: [suelto.bits] })[3]).toBe(false);
  });
});

describe('las escenas contestan lo que cuenta el capítulo', () => {
  it.each([
    ['tres-inversores', 'No para de cambiar'],
    ['soltar-el-mando', '1, aunque S̄ haya vuelto a donde estaba'],
    ['soltar-los-dos', 'Ninguno: no para de cambiar'],
    ['latch-o-flanco', 'El latch un 1 y el biestable un 0'],
    ['dato-con-prisa', 'Ninguno: no para de cambiar'],
  ])('%s: %s', (id, esperada) => {
    const escena = mesaDelBiestable.escenarios.find((escenario) => escenario.id === id);
    const respuesta = escena === undefined ? null : responderEscena(motor, escena);
    expect(
      respuesta?.clase === 'respondida' ? escena?.prediccion?.opciones[respuesta.opcion] : respuesta,
    ).toBe(esperada);
  });
});
