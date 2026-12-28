import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelCuco } from './instrumento.ts';
import type { Accion, Estado } from './motor.ts';
import { casillaDe, dejar, dondeEsta, grupoDe, laOtra, loQueHay, sinNada, TOPE } from './tablas.ts';
import type { Tabla } from './tablas.ts';

const { motor, escenarios } = mesaDelCuco;

const meter = (clave: number): Accion => ({ tipo: 'meter', clave });
const POSAR: Accion = { tipo: 'posar' };

probarAccionesDelLector(
  mesaDelCuco,
  fc.oneof(
    { weight: 3, arbitrary: fc.integer({ min: 1, max: 99 }).map(meter) },
    { weight: 5, arbitrary: fc.constant(POSAR) },
    fc.constantFrom(0, -1, 100, 1.5).map(meter),
  ),
);

const vacias = (casillas = 10): Estado => motor.iniciar({ casillas, dentro: [], guion: [] });

/** Mete una detrás de otra y espera a que cada una acabe. Devuelve lo que se ha dicho por el camino. */
function metiendo(estado: Estado, ...claves: readonly number[]) {
  const dicho: string[] = [];
  let actual = estado;
  for (const clave of claves) {
    let accion: Accion | null = meter(clave);
    while (accion !== null) {
      const { estado: siguiente, sucesos } = motor.reducir(actual, accion);
      dicho.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
      actual = siguiente;
      accion = motor.siguiente(actual);
    }
  }
  return { estado: actual, dicho };
}

const LAS_CINCO = [11, 21, 12, 31, 22];

/** Lo mismo que escribe `cuco.cpp`, a partir de los sucesos. */
function comoElPrograma(claves: readonly number[]): string {
  const lineas: string[] = [];
  let estado = vacias();
  for (const clave of claves) {
    lineas.push(`entra la ${clave}`);
    let accion: Accion | null = meter(clave);
    while (accion !== null) {
      const paso = motor.reducir(estado, accion);
      for (const suceso of paso.sucesos) {
        if (suceso.tipo === 'se-rinde') lineas.push('  doce expulsiones: hay que rehacer las tablas');
        if (suceso.tipo !== 'se-posa') continue;
        const fin = suceso.sale === null ? ', vacía' : `: sale la ${suceso.sale}`;
        lineas.push(`  tabla ${suceso.tabla + 1}, casilla ${suceso.casilla}${fin}`);
      }
      ({ estado } = paso);
      accion = motor.siguiente(estado);
    }
  }
  return lineas.join('\n');
}

/** Copiado de la salida grabada en `ejemplos/tablas-hash/expulsar`, sin la línea que busca la 12. */
const SALIDA_GRABADA = `entra la 11
  tabla 1, casilla 1, vacía
entra la 21
  tabla 1, casilla 1: sale la 11
  tabla 2, casilla 1, vacía
entra la 12
  tabla 1, casilla 2, vacía
entra la 31
  tabla 1, casilla 1: sale la 21
  tabla 2, casilla 2, vacía
entra la 22
  tabla 1, casilla 2: sale la 12
  tabla 2, casilla 1: sale la 11
  tabla 1, casilla 1: sale la 31
  tabla 2, casilla 3, vacía
entra la 32
  tabla 1, casilla 2: sale la 22
  tabla 2, casilla 2: sale la 21
  tabla 1, casilla 1: sale la 11
  tabla 2, casilla 1: sale la 12
  tabla 1, casilla 2: sale la 32
  tabla 2, casilla 3: sale la 31
  tabla 1, casilla 1: sale la 21
  tabla 2, casilla 2: sale la 22
  tabla 1, casilla 2: sale la 12
  tabla 2, casilla 1: sale la 11
  tabla 1, casilla 1: sale la 31
  tabla 2, casilla 3: sale la 32
  doce expulsiones: hay que rehacer las tablas`;

describe('las expulsiones', () => {
  it('son las mismas que las del programa en C++', () => {
    expect(comoElPrograma([...LAS_CINCO, 32])).toBe(SALIDA_GRABADA);
  });

  it('la 42 da la vuelta al grupo, y al final le toca salir a ella', () => {
    const { estado } = metiendo(vacias(), ...LAS_CINCO, 42);
    expect(dondeEsta(estado.tablas, 42)).toEqual({ tabla: 1, casilla: 4 });
    expect(estado).toMatchObject({ enElAire: null, rendido: false, expulsiones: 5 });
  });

  it('empezar con unas claves dentro es lo mismo que meterlas de una en una', () => {
    expect(motor.iniciar({ casillas: 10, dentro: LAS_CINCO, guion: [] }).tablas).toEqual(
      metiendo(vacias(), ...LAS_CINCO).estado.tablas,
    );
  });
});

/** Un azar que siempre es el mismo: el de Lehmer, con el multiplicador de MINSTD. */
function* unAzar(semilla: number): Generator<number, never> {
  for (let actual = semilla; ;) {
    actual = (actual * 48_271) % 2_147_483_647;
    yield actual;
  }
}

/** Cuántas claves entran, de una fila, antes de que una no encuentre sitio en doce expulsiones. */
function cuantasCaben(claves: readonly number[]): number {
  let tablas = sinNada(10);
  for (const [lugar, llega] of claves.entries()) {
    let [clave, tabla]: [number | null, Tabla] = [llega, 0];
    for (let veces = 0; veces < TOPE && clave !== null; veces++) {
      const sale = loQueHay(tablas, { tabla, casilla: casillaDe(clave, tabla) });
      tablas = dejar(tablas, clave, tabla);
      [clave, tabla] = [sale, laOtra(tabla)];
    }
    if (clave !== null) return lugar;
  }
  return claves.length;
}

it('en veinte casillas casi siempre caben más de diez claves al azar, como dice el capítulo', () => {
  const azar = unAzar(6);
  const pruebas = Array.from({ length: 500 }, () =>
    cuantasCaben(
      Array.from({ length: 99 }, (_, lugar) => ({ clave: lugar + 1, turno: azar.next().value }))
        .toSorted((una, otra) => una.turno - otra.turno)
        .map(({ clave }) => clave),
    ),
  );
  expect(pruebas.filter((caben) => caben > 10).length).toBeGreaterThan(475);
});

describe('el grupo', () => {
  it('son las claves que comparten casillas, aunque sea a través de otras', () => {
    expect(grupoDe([11, 21, 53, 43, 12], 21)).toEqual({
      claves: [21, 11, 12],
      casillas: [
        { tabla: 0, casilla: 1 },
        { tabla: 1, casilla: 2 },
        { tabla: 1, casilla: 1 },
        { tabla: 0, casilla: 2 },
      ],
    });
    expect(grupoDe([11, 53, 43], 43).claves).toEqual([43, 53]);
  });

  it('con la 32 hay seis claves para cinco casillas, y con la 42, seis para seis', () => {
    const cinco = metiendo(vacias(), ...LAS_CINCO).estado;
    expect(motor.examinar(cinco, 'grupo')).toMatchObject({
      nombre: 'El grupo más grande',
      valor: 'cinco claves para cinco casillas',
    });
    const conLa32 = motor.reducir(cinco, meter(32)).estado;
    expect(motor.examinar(conLa32, 'grupo')).toMatchObject({
      nombre: 'El grupo de la 32',
      valor: 'seis claves para cinco casillas',
      explicacion: 'Hay más claves que casillas, y ninguna puede ir a otro sitio. No caben.',
    });
    expect(motor.examinar(motor.reducir(cinco, meter(42)).estado, 'grupo')?.valor).toBe(
      'seis claves para seis casillas',
    );
    expect(motor.examinar(vacias(), 'grupo')?.valor).toBe('ninguna clave para ninguna casilla');
  });
});

describe('cómo se cuenta', () => {
  it('quién se posa, a quién echa y cuándo acaba', () => {
    expect(metiendo(vacias(), 11, 21).dicho).toEqual([
      'Llega la 11. Se prueba primero en la primera tabla, en la casilla 1.',
      'La 11 encuentra vacía la casilla 1 de la primera tabla, y ahí se queda.',
      'Llega la 21. Se prueba primero en la primera tabla, en la casilla 1.',
      'La 21 se queda la casilla 1 de la primera tabla y echa a la 11.',
      'La 11 encuentra vacía la casilla 1 de la segunda tabla, y ahí se queda.',
    ]);
  });

  it('al rendirse dice por qué', () => {
    expect(metiendo(vacias(), ...LAS_CINCO, 32).dicho.at(-1)).toBe(
      'Van 12 expulsiones, y el programa se rinde. En su grupo hay seis claves para cinco casillas, así que no caben de ninguna manera. Hay que rehacer las tablas con otras dos funciones.',
    );
    const cabian = { tipo: 'se-rinde', clave: 7, claves: 9, casillas: 9, piezas: [] } as const;
    expect(motor.narrar(cabian).texto).toBe(
      'Van 12 expulsiones, y el programa se rinde. En su grupo hay nueve claves para nueve casillas, y habrían cabido dando más vueltas.',
    );
  });

  it('antes de cada paso dice qué se va a hacer', () => {
    expect(motor.describir(meter(32), vacias())).toBe('Meter la 32');
    expect(motor.describir(POSAR, vacias())).toBe('Posar la que está en el aire');
    expect(motor.describir(POSAR, motor.reducir(vacias(), meter(32)).estado)).toBe(
      'Llevar la 32 a la casilla 2 de la primera tabla',
    );
  });

  const enElAire = motor.reducir(vacias(6), meter(32)).estado;
  it.each([
    [enElAire, meter(11), 'Antes hay que encontrarle sitio a la 32.'],
    [vacias(6), POSAR, 'No hay ninguna clave en el aire.'],
    [vacias(6), meter(37), 'Esa clave no tiene sitio aquí. Una de sus dos casillas no existe.'],
    [
      vacias(6),
      meter(0),
      'La 0 no se puede meter, porque en el programa un 0 quiere decir que la casilla está vacía.',
    ],
    [metiendo(vacias(6), 32).estado, meter(32), 'La 32 ya está en las tablas.'],
    [
      metiendo(vacias(6), ...LAS_CINCO, 32).estado,
      meter(53),
      'Con estas dos funciones ya no se puede seguir. Hay que rehacer las tablas.',
    ],
  ])('lo que no se puede se dice, y no cambia nada', (estado, accion, dice) => {
    const paso = motor.reducir(estado, accion);
    expect(paso.estado).toBe(estado);
    expect(paso.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([dice]);
  });
});

describe('las piezas', () => {
  const estado = metiendo(vacias(6), 11, 21).estado;

  it('una casilla dice quién hay y quién puede ir', () => {
    expect(motor.examinar(estado, 'casilla-1-1')).toMatchObject({
      nombre: 'Casilla 1 de la primera tabla',
      valor: 'la 21',
      explicacion: 'Aquí pueden ir las claves que acaban en 1.',
      partes: ['clave-21'],
    });
    expect(motor.examinar(estado, 'casilla-2-4')).toMatchObject({
      valor: 'vacía',
      explicacion: 'Aquí pueden ir las claves que tienen un 4 en las decenas.',
      partes: [],
    });
  });

  it('una clave dice dónde está y cuál es su otra casilla', () => {
    expect(motor.examinar(estado, 'clave-21')).toMatchObject({
      padre: 'casilla-1-1',
      valor: 'en la primera tabla',
      explicacion: 'Si la echan, irá a la casilla 2 de la segunda tabla, y está vacía.',
      relaciones: [{ hacia: 'casilla-2-2', explicacion: 'Es su otra casilla.' }],
    });
    expect(motor.examinar(estado, 'clave-11')?.explicacion).toBe(
      'Si la echan, irá a la casilla 1 de la primera tabla, y ahí está la 21.',
    );
  });

  it('la que está en el aire no está en ninguna casilla', () => {
    const volando = motor.reducir(motor.reducir(estado, meter(31)).estado, POSAR).estado;
    expect(motor.piezas(volando)).toContain('clave-21');
    expect(motor.examinar(volando, 'clave-21')).toMatchObject({
      padre: null,
      valor: 'en el aire, hacia la segunda tabla',
      explicacion: 'Le toca la casilla 2, y está vacía.',
      relaciones: [{ hacia: 'casilla-2-2', explicacion: 'Es la casilla a la que va.' }],
    });
    expect(motor.examinar(volando, 'expulsiones')?.valor).toBe('1');
    const rendida = metiendo(vacias(6), ...LAS_CINCO, 32).estado;
    expect(motor.examinar(rendida, 'clave-32')?.valor).toBe('sin sitio');
  });

  it('de dos grupos con las mismas claves se habla del que tiene menos casillas', () => {
    // Primero van cuatro claves para cinco casillas, y luego, otras cuatro para cuatro.
    const justas = metiendo(vacias(), 45, 65, 85, 95, 11, 21, 22, 12).estado;
    expect(motor.examinar(justas, 'grupo')).toMatchObject({
      valor: 'cuatro claves para cuatro casillas',
      explicacion: 'Van justas. Si llega otra clave con sus dos casillas aquí, ya no cabrá.',
    });
  });

  it.each(['clave-99', 'clave-0', 'clave-', 'casilla-1-6', 'casilla-3-1', 'casilla-1', 'nada'])(
    'no existe «%s»',
    (id) => {
      expect(motor.examinar(estado, id)).toBeNull();
    },
  );
});

it('las escenas son dos, y la primera compara la 32 con la 42', () => {
  expect(escenarios.map(({ id }) => id)).toEqual(['la-sexta', 'libre']);
});
