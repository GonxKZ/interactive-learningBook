import { fc, test as propiedad } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { mesaDelRadix } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';
import { comoQueda } from './palabras.ts';
import { cifraDe, COMO_LLEGAN, contar, conTresCifras, enOrdenPor, sumar } from './reparto.ts';

const { motor, escenarios } = mesaDelRadix;
const PASO: Accion = { tipo: 'paso' };

const con = (mas: Partial<Configuracion> = {}): Estado =>
  motor.iniciar({ numeros: COMO_LLEGAN, cifras: [0, 1, 2], desdeElPrimero: true, ...mas });

function entera(inicio: Estado) {
  const pasos: { readonly estado: Estado; readonly dicho: string }[] = [];
  let estado = inicio;
  while (estado.fase !== 'fin') {
    const paso = motor.reducir(estado, PASO);
    estado = paso.estado;
    pasos.push({ estado, dicho: paso.sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ') });
  }
  return { estado, pasos };
}

const tras = (inicio: Estado, cuantos: number): Estado => entera(inicio).pasos[cuantos - 1]?.estado ?? inicio;

/** Cómo queda la lista al acabar cada reparto. */
const repartos = (inicio: Estado): readonly string[] =>
  entera(inicio)
    .pasos.filter(({ estado }, lugar, todos) => estado.reparto !== (todos[lugar - 1]?.estado.reparto ?? 0))
    .map(({ estado }) => estado.de.map(conTresCifras).join(' '));

describe('los repartos', () => {
  it('dejan las mismas listas que el programa del capítulo', () => {
    // Copiado de la salida grabada en `ejemplos/ordenar/radix`.
    expect(repartos(con())).toEqual([
      '270 073 913 905 075 436 418 408',
      '905 408 913 418 436 270 073 075',
      '073 075 270 408 418 436 905 913',
    ]);
  });

  it('empezando por las centenas, solo quedan en orden las unidades', () => {
    const { estado } = entera(con({ cifras: [2, 1, 0] }));
    expect(estado.de.map(conTresCifras).join(' ')).toBe('270 913 073 905 075 436 408 418');
    expect(enOrdenPor(estado.de, [0])).toBe(true);
    expect(enOrdenPor(estado.de, [0, 1])).toBe(false);
  });

  it('colocando desde el último, los empates se dan la vuelta y la lista no queda en orden', () => {
    const { estado } = entera(con({ desdeElPrimero: false }));
    expect(estado.de.map(conTresCifras).join(' ')).toBe('073 075 270 436 418 408 913 905');
  });

  it.each([
    [
      'las unidades primero',
      con(),
      ['En orden por las unidades', 'En orden por decenas y unidades', 'La lista está en orden'],
    ],
    [
      'las centenas primero',
      con({ cifras: [2, 1, 0] }),
      ['En orden por las centenas', 'En orden solo por las decenas', 'En orden solo por las unidades'],
    ],
    [
      'desde el último',
      con({ desdeElPrimero: false }),
      ['En orden por las unidades', 'En orden solo por las decenas', 'En orden solo por las centenas'],
    ],
  ])('se dice cómo queda la lista al acabar cada uno, con %s', (_, inicio, dice) => {
    const alAcabar = [10, 20, 30].map((cuantos) => comoQueda(tras(inicio, cuantos)));
    expect(alAcabar.map((queda) => queda?.dice)).toEqual(dice);
    expect(alAcabar.map((queda) => queda?.seHaPerdido)).toEqual(dice.map((uno) => uno.includes('solo')));
    expect(comoQueda(inicio)).toBeNull();
  });

  propiedad.prop([fc.uniqueArray(fc.nat(999), { minLength: 1, maxLength: 12 })])(
    'ordenan cualquier lista, y sin comparar',
    (numeros) => {
      expect(entera(con({ numeros })).estado.de).toEqual(numeros.toSorted((una, otra) => una - otra));
    },
  );
});

describe('los contadores', () => {
  it('primero cuentan y después dicen dónde empieza cada montón', () => {
    expect(contar(COMO_LLEGAN, 0)).toEqual([1, 0, 0, 2, 0, 2, 1, 0, 2, 0]);
    expect(sumar([1, 0, 0, 2, 0, 2, 1, 0, 2, 0])).toEqual([0, 1, 1, 1, 3, 3, 5, 6, 6, 8]);
    expect(cifraDe(436, 1)).toBe(3);
    expect(cifraDe(73, 2)).toBe(0);
  });

  it('al colocar, el del montón avanza', () => {
    const despues = tras(con(), 3);
    expect(despues.a).toEqual([null, null, null, null, null, null, 418, null]);
    expect(despues.montones).toEqual([0, 1, 1, 1, 3, 3, 5, 6, 7, 8]);
  });
});

describe('cómo se cuenta', () => {
  const { pasos } = entera(con());

  it('cada paso', () => {
    expect(pasos.slice(0, 3).map(({ dicho }) => dicho)).toEqual([
      'Se recorre la lista entera y se cuenta cuántos tienen cada cifra en las unidades. Hay 5 montones con alguno.',
      'Cada montón empieza detrás de todos los anteriores. Ahora los contadores dicen en qué casilla va el siguiente de cada uno.',
      'El 418 tiene un 8 en las unidades y va a la casilla 6.',
    ]);
    expect(pasos[9]?.dicho).toBe(
      'El 408 tiene un 8 en las unidades y va a la casilla 7. Era el último. Mirando solo las cifras que ya han pasado, la lista está en orden. Se vuelve a repartir.',
    );
    expect(pasos.at(-1)?.dicho).toBe(
      'El 075 tiene un 0 en las centenas y va a la casilla 1. Era el último. Mirando solo las cifras que ya han pasado, la lista está en orden.',
    );
  });

  it('si se pierde lo de antes, lo dice', () => {
    expect(entera(con({ cifras: [2, 1, 0] })).pasos[19]?.dicho).toContain(
      'Lo que habían ordenado los repartos de antes se ha perdido.',
    );
  });

  it('antes de cada paso dice qué toca, y al acabar, que ya está', () => {
    expect(motor.describir(PASO, con())).toBe('Contar cuántos hay de cada cifra en las unidades');
    expect(motor.describir(PASO, tras(con(), 1))).toBe('Sumar los que van antes de cada montón');
    expect(motor.describir(PASO, tras(con(), 2))).toBe('Colocar el 418');
    expect(motor.describir(PASO, tras(con({ desdeElPrimero: false }), 2))).toBe('Colocar el 408');
    const { estado } = entera(con());
    expect(motor.describir(PASO, estado)).toBe('Seguir repartiendo');
    expect(motor.siguiente(estado)).toBeNull();
    const [suceso] = motor.reducir(estado, PASO).sucesos;
    expect(suceso === undefined ? '' : motor.narrar(suceso).texto).toBe(
      'Ya se han hecho todos los repartos.',
    );
  });
});

describe('las piezas', () => {
  it('un número dice qué cifra se le mira y dónde está', () => {
    expect(motor.examinar(con(), 'numero-73')).toMatchObject({
      nombre: 'El 073',
      valor: 'en la casilla 1 de la lista que se lee',
      explicacion: 'Tiene un 3 en las unidades, que es lo único que se mira en este reparto.',
    });
    const antes = tras(con(), 2);
    expect(motor.examinar(antes, 'numero-418')?.explicacion).toBe(
      'Tiene un 8 en las unidades. Si le tocara ahora, iría a la casilla 6.',
    );
    expect(motor.examinar(tras(con(), 3), 'numero-418')?.valor).toBe('colocado en la casilla 6');
    expect(motor.examinar(entera(con()).estado, 'numero-418')?.explicacion).toBe('Ya no se mueve más.');
  });

  it('los contadores y la cifra que se mira', () => {
    expect(motor.examinar(tras(con(), 1), 'montones')).toMatchObject({
      valor: '1 0 0 2 0 2 1 0 2 0',
      explicacion:
        'Cuántos números hay con cada cifra. Para saber dónde empieza un montón falta sumar los de antes.',
    });
    expect(motor.examinar(con(), 'cifra')?.valor).toBe('unidades');
    expect(motor.examinar(entera(con()).estado, 'cifra')?.valor).toBe('ninguna, ya se ha acabado');
  });

  it.each(['numero-1', 'numero-073', 'numero-', 'nada'])('no existe «%s»', (id) => {
    expect(motor.examinar(con(), id)).toBeNull();
  });
});

it('las escenas son dos, y duran treinta pasos', () => {
  expect(escenarios.map(({ id, horizonte }) => [id, horizonte])).toEqual([
    ['por-donde-se-empieza', 30],
    ['los-empates', 30],
  ]);
  expect(entera(con()).pasos).toHaveLength(30);
});
