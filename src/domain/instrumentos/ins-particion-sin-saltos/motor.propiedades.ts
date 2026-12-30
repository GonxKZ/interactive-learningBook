import { fc, test as propiedad } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { mesaDeLaParticion } from './instrumento.ts';
import { cambiar, conTantosMenores, DEL_CAPITULO, menoresQue, preparar, VEINTE } from './lista.ts';
import type { Manera, Orden } from './lista.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const { motor, escenarios } = mesaDeLaParticion;
const PASO: Accion = { tipo: 'paso' };

const con = (manera: Manera, mas: Partial<Configuracion> = {}): Estado =>
  motor.iniciar({ manera, numeros: DEL_CAPITULO, orden: 'como-viene', pivote: 30, ...mas });

/** Da todos los pasos y apunta cómo queda la lista en cada uno y qué se dice. */
function entera(inicio: Estado) {
  const pasos: { readonly estado: Estado; readonly dicho: string; readonly tipo: string }[] = [];
  let estado = inicio;
  while (!estado.acabado) {
    const { estado: siguiente, sucesos } = motor.reducir(estado, PASO);
    const [suceso] = sucesos;
    if (suceso === undefined) break;
    estado = siguiente;
    pasos.push({ estado, dicho: motor.narrar(suceso).texto, tipo: suceso.tipo });
  }
  return { estado, pasos };
}

const tras = (inicio: Estado, cuantos: number): Estado => entera(inicio).pasos[cuantos - 1]?.estado ?? inicio;

/** Las listas por las que pasa, sin repetir las que no cambian. */
const listas = (inicio: Estado): readonly string[] => {
  const vistas = [inicio, ...entera(inicio).pasos.map(({ estado }) => estado)].map(({ numeros }) =>
    numeros.join(' '),
  );
  return vistas.filter((lista, lugar) => lista !== vistas[lugar - 1]);
};

describe('hace lo mismo que los programas del capítulo', () => {
  // Copiado de la salida grabada en `ejemplos/ordenar/particion`, sin los corchetes.
  it('Lomuto, con el 30 de pivote', () => {
    expect(listas(con('con-salto'))).toEqual([
      '31 7 60 12 45 28 50 3 40 18 22 30',
      '7 31 60 12 45 28 50 3 40 18 22 30',
      '7 12 60 31 45 28 50 3 40 18 22 30',
      '7 12 28 31 45 60 50 3 40 18 22 30',
      '7 12 28 3 45 60 50 31 40 18 22 30',
      '7 12 28 3 18 60 50 31 40 45 22 30',
      '7 12 28 3 18 22 50 31 40 45 60 30',
      '7 12 28 3 18 22 30 31 40 45 60 50',
    ]);
    expect(entera(con('con-salto')).estado).toMatchObject({ intercambios: 7, comparaciones: 11 });
  });

  it('Hoare, con el 28 de pivote, que es el que está en medio', () => {
    const inicio = con('hoare', { pivote: 28 });
    expect(inicio.numeros).toEqual(DEL_CAPITULO);
    expect(listas(inicio)).toEqual([
      '31 7 60 12 45 28 50 3 40 18 22 30',
      '22 7 60 12 45 28 50 3 40 18 31 30',
      '22 7 18 12 45 28 50 3 40 60 31 30',
      '22 7 18 12 3 28 50 45 40 60 31 30',
    ]);
    const { estado, pasos } = entera(inicio);
    expect(estado).toMatchObject({ intercambios: 3 });
    expect(pasos.at(-1)?.dicho).toBe('Los dedos se han cruzado, y ya está. A la izquierda quedan 6 números.');
  });

  it('sin salto hay un intercambio por número, y los mayores quedan en otro orden', () => {
    const { estado } = entera(con('sin-salto'));
    // Lo que da `sin_salto` de `ejemplos/ordenar/sin-saltos/particion.hpp` con esta lista, compilado con GCC.
    expect(estado.numeros).toEqual([7, 12, 28, 3, 18, 22, 30, 50, 31, 40, 45, 60]);
    expect(estado).toMatchObject({ intercambios: 12, comparaciones: 11, fallos: 0 });
  });
});

const MANERAS: readonly Manera[] = ['con-salto', 'sin-salto', 'lomuto', 'hoare'];
const ORDENES: readonly Orden[] = ['como-viene', 'en-orden', 'al-reves'];

propiedad.prop([
  fc.uniqueArray(fc.integer({ min: 1, max: 99 }), { minLength: 2, maxLength: 20 }),
  fc.constantFrom(...MANERAS),
  fc.constantFrom(...ORDENES),
  fc.nat(19),
])(
  'sea cual sea la lista, los menores acaban delante y no se pierde ninguno',
  (numeros, manera, orden, cual) => {
    const pivote = conTantosMenores(numeros, cual % numeros.length);
    const { estado } = entera(motor.iniciar({ manera, numeros, orden, pivote }));
    expect(estado.numeros.toSorted((una, otra) => una - otra)).toEqual(
      numeros.toSorted((una, otra) => una - otra),
    );
    const menores = menoresQue(numeros, pivote);
    const delante = estado.numeros.slice(0, menores);
    expect(delante.every((numero) => numero <= pivote)).toBe(true);
    if (manera !== 'hoare') {
      expect(estado.numeros[menores]).toBe(pivote);
      expect(estado.comparaciones).toBe(numeros.length - 1);
    }
  },
);

describe('el adivino', () => {
  it('con los números del capítulo falla en seis de once, que son justo los menores', () => {
    const { fallos, izquierda, mirados } = entera(con('con-salto')).estado;
    expect([fallos, izquierda]).toEqual([6, 6]);
    // En esta manera de partir solo se cambian los menores.
    expect(mirados.every(({ seCambio, fallo }) => seCambio === fallo)).toBe(true);
  });

  it('con la lista en orden solo falla al cambiar de menores a mayores', () => {
    const { mirados } = entera(con('con-salto', { orden: 'en-orden', pivote: 30 })).estado;
    // Empieza apostando que no. Falla con el primero y acierta con los demás menores; con los mayores tarda dos en cambiar.
    expect(mirados.map(({ fallo }) => fallo)).toEqual([
      ...[true, false, false, false, false, false],
      ...[true, true, false, false, false],
    ]);
  });

  it('el contador no pasa de 3 ni baja de 0', () => {
    const { pasos } = entera(con('con-salto', { orden: 'en-orden' }));
    expect(pasos.map(({ estado }) => estado.confianza)).toEqual([2, 3, 3, 3, 3, 3, 2, 1, 0, 0, 0, 0]);
  });
});

describe('el ejercicio del doble de intercambios', () => {
  const intercambios = (menores: number, orden: Orden = 'como-viene'): readonly [number, number] => {
    const pivote = conTantosMenores(VEINTE, menores);
    const una = (manera: Manera): number =>
      entera(motor.iniciar({ manera, numeros: VEINTE, orden, pivote })).estado.intercambios;
    return [una('lomuto'), una('hoare')];
  };

  it('con el pivote en medio, Lomuto hace el doble que Hoare', () => {
    expect(intercambios(10)).toEqual([11, 5]);
  });

  it('con un pivote mayor que casi todos, diez veces más', () => {
    const [lomuto, hoare] = intercambios(18);
    expect(lomuto / hoare).toBeGreaterThanOrEqual(9);
  });

  it('en orden, Hoare no mueve a ninguno', () => {
    expect(intercambios(10, 'en-orden')[1]).toBeLessThanOrEqual(1);
  });
});

describe('la lista', () => {
  it('el pivote va al final para Lomuto y en medio para Hoare', () => {
    expect(preparar([3, 1, 2, 5, 4], 'como-viene', 2, 'con-salto')).toEqual([3, 1, 5, 4, 2]);
    expect(preparar([3, 1, 2, 5, 4], 'como-viene', 3, 'hoare')).toEqual([1, 2, 3, 5, 4]);
    expect(preparar([3, 1, 2, 5, 4], 'en-orden', 2, 'sin-salto')).toEqual([1, 3, 4, 5, 2]);
    expect(preparar([3, 1, 2, 5, 4], 'al-reves', 2, 'sin-salto')).toEqual([5, 4, 3, 1, 2]);
  });

  it('se puede pedir el pivote por los que tiene por debajo', () => {
    expect(menoresQue(DEL_CAPITULO, 30)).toBe(6);
    expect(conTantosMenores(DEL_CAPITULO, 6)).toBe(30);
    expect(conTantosMenores(DEL_CAPITULO, 99)).toBe(60);
  });

  it('cambiar dos casillas, y nada si alguna no existe', () => {
    expect(cambiar([1, 2, 3], 0, 2)).toEqual([3, 2, 1]);
    expect(cambiar([1, 2, 3], 0, 9)).toEqual([1, 2, 3]);
  });
});

describe('cómo se cuenta', () => {
  it('con salto dice si se cambia y si el adivino acertó', () => {
    const { pasos } = entera(con('con-salto'));
    expect(pasos[0]?.dicho).toBe(
      'El 31 no es menor que 30, y se queda donde está. El adivino había apostado que no lo era, y acierta.',
    );
    expect(pasos[1]?.dicho).toBe(
      'El 7 es menor que 30, y se cambia con el 31. El adivino había apostado que no lo era, y falla.',
    );
    expect(pasos.at(-1)?.dicho).toBe(
      'El 30 se cambia con el 50 y queda en su sitio, con 6 menores a la izquierda.',
    );
    const [primero] = entera(con('con-salto', { orden: 'en-orden' })).pasos;
    expect(primero?.dicho).toContain('El 3 es menor que 30, y ya está donde le toca.');
  });

  it('sin salto dice qué hace la cuenta', () => {
    const { pasos } = entera(con('sin-salto'));
    expect(pasos[0]?.dicho).toBe(
      'El 31 se cambia consigo mismo. No es menor que 30, y la cuenta se queda en 0.',
    );
    expect(pasos[1]?.dicho).toBe(
      'El 7 y el 31 se cambian, haga falta o no. Es menor que 30, y la cuenta sube a 1.',
    );
  });

  it('sin adivino solo dice si se cambia', () => {
    const { pasos } = entera(con('lomuto'));
    expect(pasos[0]?.dicho).toBe('El 31 no es menor que 30, y se queda donde está.');
    expect(pasos[1]?.dicho).toBe('El 7 es menor que 30, y se cambia con el 31.');
  });

  it('en Hoare, en qué números se paran los dedos', () => {
    expect(entera(con('hoare', { pivote: 28 })).pasos[0]?.dicho).toBe(
      'Los dedos se paran en el 31 y en el 22. Cada uno está en el lado que no es, y al cambiarlos se arreglan los dos.',
    );
  });

  it('antes de cada paso, qué se va a hacer, y al acabar, que ya está', () => {
    expect(motor.describir(PASO, con('con-salto'))).toBe('Mirar el 31');
    expect(motor.describir(PASO, tras(con('con-salto'), 11))).toBe('Poner el 30 detrás de los menores');
    expect(motor.describir(PASO, con('hoare'))).toBe('Acercar los dos dedos hasta que se paren');
    const { estado } = entera(con('con-salto'));
    const [suceso] = motor.reducir(estado, PASO).sucesos;
    expect(suceso === undefined ? '' : motor.narrar(suceso).texto).toBe('La lista ya está partida.');
    expect(motor.siguiente(estado)).toBeNull();
    const [mayor] = entera(con('con-salto', { pivote: 60 })).pasos.slice(-1);
    expect(mayor?.dicho).toBe('El 60 ya está en su sitio, con 11 menores a la izquierda.');
  });
});

describe('las piezas', () => {
  it('la lista lleva dos rayas, por donde va la partición', () => {
    expect(motor.examinar(con('con-salto'), 'lista')?.valor).toBe(
      '– | – | 31 7 60 12 45 28 50 3 40 18 22 30',
    );
    expect(motor.examinar(tras(con('con-salto'), 4), 'lista')?.valor).toBe(
      '7 12 | 60 31 | 45 28 50 3 40 18 22 30',
    );
    expect(motor.examinar(tras(con('hoare', { pivote: 28 }), 1), 'lista')?.valor).toBe(
      '22 | 7 60 12 45 28 50 3 40 18 | 31 30',
    );
  });

  it('el adivino solo está cuando hay un salto que adivinar', () => {
    expect(motor.examinar(con('con-salto'), 'adivino')?.valor).toBe('apuesta que no, 1');
    expect(motor.examinar(tras(con('con-salto', { orden: 'en-orden' }), 2), 'adivino')?.valor).toBe(
      'apuesta que sí, 3',
    );
    expect(motor.examinar(con('sin-salto'), 'adivino')).toBeNull();
    expect(motor.examinar(con('hoare'), 'fallos')).toBeNull();
    expect(motor.examinar(con('lomuto'), 'adivino')).toBeNull();
    expect(motor.examinar(con('con-salto'), 'nada')).toBeNull();
  });

  it('las cuentas y el pivote', () => {
    const { estado } = entera(con('con-salto'));
    expect(
      ['pivote', 'comparaciones', 'intercambios', 'fallos'].map((id) => motor.examinar(estado, id)?.valor),
    ).toEqual(['30', '11', '7', '6']);
  });
});

it('las escenas son dos', () => {
  expect(escenarios.map(({ id }) => id)).toEqual(['con-y-sin-salto', 'lomuto-y-hoare']);
});
