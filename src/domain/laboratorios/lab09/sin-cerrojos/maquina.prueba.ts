import { describe, expect, it } from 'vitest';
import {
  alcanzables,
  avanzar,
  contenido,
  iniciar,
  operacionDe,
  parecenIguales,
  pasoDe,
  pasosDe,
  quienImpide,
  recoger,
} from './maquina.ts';
import type { Configuracion, Estado, Hilo, Operacion, Suceso } from './tipos.ts';

const SACAR: Operacion = { tipo: 'sacar' };
const LEER: Operacion = { tipo: 'leer' };
const meter = (valor: number): Operacion => ({ tipo: 'meter', valor });
const publicar = (valor: number): Operacion => ({ tipo: 'publicar', valor });

const empezar = (cambios: Partial<Configuracion>): Estado =>
  iniciar({ estructura: 'pila', recuperacion: 'nunca', hilos: [], inicial: [], turnos: [], ...cambios });

/** Avanza unos hilos, uno detrás de otro, y falla si alguno no tiene nada que hacer. */
function mover(estado: Estado, ...hilos: readonly number[]): Estado {
  return hilos.reduce((actual, hilo) => {
    const avance = avanzar(actual, hilo);
    if (avance === null) throw new Error(`el hilo ${hilo} no puede avanzar`);
    return avance.estado;
  }, estado);
}

/** Avanza un hilo hasta que acabe la operación que tiene entre manos. */
function acabar(estado: Estado, hilo: number): Estado {
  const antes = estado.marcha[hilo - 1]?.acabadas ?? 0;
  let actual = mover(estado, hilo);
  while ((actual.marcha[hilo - 1]?.acabadas ?? 0) === antes) actual = mover(actual, hilo);
  return actual;
}

const sucesosAl = (estado: Estado, hilo: number): readonly Suceso[] => avanzar(estado, hilo)?.sucesos ?? [];

const elHilo = ({ marcha }: Estado, hilo: number): Hilo => {
  const suyo = marcha[hilo - 1];
  if (suyo === undefined) throw new Error(`no hay hilo ${hilo}`);
  return suyo;
};

const devueltos = (estado: Estado, hilo: number): readonly unknown[] =>
  elHilo(estado, hilo).historia.map(({ resultado }) => resultado);

describe('cómo empieza', () => {
  it('una pila: cada nodo apunta al siguiente y la cabeza, al primero', () => {
    const estado = empezar({ inicial: [7, 8] });
    expect(estado.cabeza).toEqual({ a: 'A', cuenta: 0, vida: 1 });
    expect(estado.final.a).toBeNull();
    expect(estado.nodos).toEqual([
      { direccion: 'A', estado: 'en-uso', vida: 1, valor: 7, siguiente: { a: 'B', cuenta: 0, vida: 1 } },
      { direccion: 'B', estado: 'en-uso', vida: 1, valor: 8, siguiente: { a: null, cuenta: 0, vida: 0 } },
    ]);
    expect(contenido(estado)).toEqual([7, 8]);
  });

  it('una cola lleva delante un nodo que no cuenta, y tiene final', () => {
    const estado = empezar({ estructura: 'cola', inicial: [7, 8] });
    expect([estado.cabeza.a, estado.final.a]).toEqual(['A', 'C']);
    expect(estado.nodos.map(({ valor }) => valor)).toEqual([0, 7, 8]);
    expect(contenido(estado)).toEqual([7, 8]);
    expect(contenido(empezar({ estructura: 'cola' }))).toEqual([]);
  });

  it('las letras no se acaban', () => {
    const { nodos } = empezar({ inicial: Array.from({ length: 53 }, () => 0) });
    expect([0, 25, 26, 51, 52].map((orden) => nodos[orden]?.direccion)).toEqual(['A', 'Z', 'A2', 'Z2', 'A3']);
  });

  it('seguir punteros se para en un nodo liberado y no da vueltas', () => {
    const { nodos, cabeza } = empezar({ inicial: [1, 2, 3] });
    const [a, b, c] = nodos;
    if (a === undefined || b === undefined || c === undefined) throw new Error('faltan nodos');
    const letras = (otros: typeof nodos): readonly string[] =>
      alcanzables(otros, cabeza).map(({ direccion }) => direccion);
    expect(letras(nodos)).toEqual(['A', 'B', 'C']);
    expect(letras([a, { ...b, estado: 'libre' }, c])).toEqual(['A']);
    expect(letras([a, b, { ...c, siguiente: cabeza }])).toEqual(['A', 'B', 'C']);
  });
});

describe('los pasos de cada operación', () => {
  const pasos = (
    estructura: Configuracion['estructura'],
    recuperacion: Configuracion['recuperacion'],
    operacion: Operacion,
  ): string => pasosDe(empezar({ estructura, recuperacion }), operacion).join(' ');

  it('sin proteger, los de los artículos', () => {
    expect(pasos('pila', 'nunca', meter(1))).toBe('crear cambiar');
    expect(pasos('pila', 'inmediata', SACAR)).toBe('leer-cabeza seguir cambiar retirar');
    expect(pasos('cola', 'nunca', meter(1))).toBe(
      'crear leer-final seguir comprobar ayudar enlazar mover-final',
    );
    expect(pasos('cola', 'contador', SACAR)).toBe(
      'leer-cabeza leer-final seguir comprobar ayudar leer-valor cambiar retirar',
    );
    expect(pasos('publicado', 'nunca', LEER)).toBe('leer-cabeza leer-valor');
    expect(pasos('publicado', 'rcu', publicar(1))).toBe('crear cambiar retirar');
  });

  it('con punteros de peligro se anota y se vuelve a mirar antes de seguir el puntero', () => {
    expect(pasos('pila', 'peligro', SACAR)).toBe('leer-cabeza anotar comprobar seguir cambiar retirar');
    expect(pasos('publicado', 'peligro', LEER)).toBe('leer-cabeza anotar comprobar leer-valor');
    expect(pasos('cola', 'peligro', meter(1))).toBe(
      'crear leer-final anotar comprobar seguir ayudar enlazar mover-final',
    );
    expect(pasos('cola', 'peligro', SACAR)).toBe(
      'leer-cabeza anotar comprobar leer-final seguir anotar-siguiente comprobar-siguiente ayudar leer-valor cambiar retirar',
    );
  });

  it('con épocas y con RCU se entra antes de leer nada y se sale al final', () => {
    for (const recuperacion of ['epocas', 'rcu'] as const) {
      expect(pasos('pila', recuperacion, SACAR)).toBe('entrar leer-cabeza seguir cambiar retirar salir');
      expect(pasos('publicado', recuperacion, LEER)).toBe('entrar leer-cabeza leer-valor salir');
      expect(pasos('cola', recuperacion, meter(1))).toBe(
        'entrar crear leer-final seguir comprobar ayudar enlazar mover-final salir',
      );
      expect(pasos('pila', recuperacion, meter(1))).toBe('crear cambiar');
    }
  });

  it('dice qué operación y qué paso le tocan a cada hilo', () => {
    const estado = empezar({ hilos: [[meter(1), SACAR], []] });
    expect(operacionDe(estado, 1)).toEqual(meter(1));
    expect(pasoDe(estado, 1)).toBe('crear');
    expect(pasoDe(mover(estado, 1), 1)).toBe('cambiar');
    expect(pasoDe(acabar(estado, 1), 1)).toBe('leer-cabeza');
    expect([operacionDe(estado, 2), operacionDe(estado, 3), pasoDe(estado, 2)]).toEqual([
      undefined,
      undefined,
      null,
    ]);
    expect([avanzar(estado, 0), avanzar(estado, 2), avanzar(estado, 3)]).toEqual([null, null, null]);
  });
});

describe('un hilo solo', () => {
  it.each(['nunca', 'inmediata', 'contador', 'peligro', 'epocas', 'rcu'] as const)(
    'con %s, la pila devuelve lo último que entró y la cola, lo primero',
    (recuperacion) => {
      const hilos = [[meter(2), meter(3), SACAR, SACAR, SACAR, SACAR]];
      const jugar = (estructura: 'pila' | 'cola'): Estado => {
        let estado = empezar({ estructura, recuperacion, hilos, inicial: [1] });
        while (operacionDe(estado, 1) !== undefined) estado = acabar(estado, 1);
        return estado;
      };
      const [pila, cola] = [jugar('pila'), jugar('cola')];
      expect(devueltos(pila, 1).slice(2)).toEqual([3, 2, 1, null]);
      expect(devueltos(cola, 1).slice(2)).toEqual([1, 2, 3, null]);
      expect([contenido(pila), contenido(cola)]).toEqual([[], []]);
      expect([pila.rotura, cola.rotura]).toEqual([null, null]);
      expect(elHilo(pila, 1)).toMatchObject({
        acabadas: 6,
        paso: null,
        registros: {},
        peligros: [],
        dentro: null,
      });
    },
  );

  it.each(['inmediata', 'peligro', 'epocas', 'rcu'] as const)(
    'con %s, publicar cambia lo que se lee y retira lo anterior',
    (recuperacion) => {
      const inicio = empezar({
        estructura: 'publicado',
        recuperacion,
        hilos: [[LEER, publicar(2), LEER]],
        inicial: [1],
      });
      const fin = acabar(acabar(acabar(inicio, 1), 1), 1);
      expect(devueltos(fin, 1)).toEqual([1, null, 2]);
      expect(fin.nodos[0]?.estado).toBe(recuperacion === 'inmediata' ? 'libre' : 'retirado');
    },
  );
});

describe('un CAS', () => {
  it('compara la dirección y el contador, y no la vida', () => {
    const puntero = { a: 'A', cuenta: 1, vida: 1 };
    expect(parecenIguales(puntero, { ...puntero, vida: 2 })).toBe(true);
    expect(parecenIguales(puntero, { ...puntero, cuenta: 2 })).toBe(false);
    expect(parecenIguales(puntero, { ...puntero, a: 'B' })).toBe(false);
  });

  it('si falla al meter, el nodo pasa a apuntar a lo que ha encontrado', () => {
    const cruzados = mover(empezar({ hilos: [[meter(2)], [meter(3)]], inicial: [1] }), 1, 2, 2);
    expect(sucesosAl(cruzados, 1)).toEqual([
      {
        tipo: 'cas',
        hilo: 1,
        donde: 'cabeza',
        de: null,
        esperado: { a: 'A', cuenta: 0, vida: 1 },
        encontrado: { a: 'C', cuenta: 0, vida: 1 },
        nuevo: { a: 'B', cuenta: 0, vida: 1 },
        acierta: false,
        iba: null,
        para: 'meter',
      },
    ]);
    const fallado = mover(cruzados, 1);
    expect(pasoDe(fallado, 1)).toBe('cambiar');
    expect(contenido(mover(fallado, 1))).toEqual([2, 3, 1]);
  });

  it('si falla al sacar, se vuelve a leer la cabeza', () => {
    const cruzados = mover(empezar({ hilos: [[SACAR], [SACAR]], inicial: [1, 2] }), 1, 1, 2, 2, 2);
    const fallado = mover(cruzados, 1);
    expect(pasoDe(fallado, 1)).toBe('leer-cabeza');
    expect(devueltos(acabar(fallado, 1), 1)).toEqual([2]);
  });

  it('con contador, cada cambio suma uno a lo que había', () => {
    const uno = acabar(empezar({ recuperacion: 'contador', hilos: [[meter(2), SACAR]], inicial: [1] }), 1);
    expect(uno.cabeza).toEqual({ a: 'B', cuenta: 1, vida: 1 });
    expect(acabar(uno, 1).cabeza).toEqual({ a: 'A', cuenta: 2, vida: 1 });
    const sinContador = acabar(empezar({ hilos: [[meter(2)]], inicial: [1] }), 1);
    expect(sinContador.cabeza.cuenta).toBe(0);
  });

  it('escribir sin mirar pisa lo que haya puesto otro, y dice si se pierde algo', () => {
    const cruzados = mover(empezar({ hilos: [[meter(2)], [meter(3)]], inicial: [1], sinMirar: true }), 1, 2);
    expect(sucesosAl(cruzados, 2)[0]).toMatchObject({ tipo: 'escribe-sin-mirar', sePierde: false });
    const pisado = mover(cruzados, 2);
    expect(sucesosAl(pisado, 1)[0]).toMatchObject({ tipo: 'escribe-sin-mirar', sePierde: true });
    expect(contenido(mover(pisado, 1))).toEqual([2, 1]);
    const vacia = mover(empezar({ hilos: [[meter(2)]], sinMirar: true }), 1);
    expect(sucesosAl(vacia, 1)[0]).toMatchObject({ sePierde: false });
  });
});

describe('la memoria se vuelve a usar', () => {
  it('quien pide un nodo recibe el último que liberó, y si no tiene, uno nuevo', () => {
    let estado = empezar({
      recuperacion: 'inmediata',
      hilos: [[SACAR, SACAR, meter(3), meter(4), meter(5)]],
      inicial: [1, 2],
    });
    estado = acabar(acabar(estado, 1), 1);
    expect(elHilo(estado, 1).cajon).toEqual(['B', 'A']);
    expect(sucesosAl(estado, 1)[0]).toEqual({ tipo: 'crea', hilo: 1, direccion: 'B', valor: 3, vida: 2 });
    estado = acabar(acabar(estado, 1), 1);
    expect(sucesosAl(estado, 1)[0]).toEqual({ tipo: 'crea', hilo: 1, direccion: 'C', valor: 5, vida: 1 });
    expect(estado.nodos).toHaveLength(2);
  });

  it('el cajón de un hilo no lo usa otro', () => {
    const estado = acabar(
      empezar({ recuperacion: 'inmediata', hilos: [[SACAR], [meter(3)]], inicial: [1, 2] }),
      1,
    );
    expect(sucesosAl(estado, 2)[0]).toMatchObject({ direccion: 'C', vida: 1 });
  });

  it('con contador, el número de `sig` sigue donde estaba', () => {
    let estado = empezar({
      estructura: 'cola',
      recuperacion: 'contador',
      hilos: [[meter(1), SACAR, meter(2)]],
    });
    estado = acabar(acabar(estado, 1), 1);
    expect(estado.nodos[0]).toMatchObject({
      direccion: 'A',
      estado: 'libre',
      siguiente: { a: 'B', cuenta: 1 },
    });
    expect(mover(estado, 1).nodos[0]).toMatchObject({ estado: 'en-uso', siguiente: { a: null, cuenta: 1 } });
  });

  it('en la pila con contador, el número es de la cabeza y `sig` no lleva ninguno', () => {
    const inicio = empezar({
      recuperacion: 'contador',
      hilos: [[meter(2), meter(3), SACAR], [meter(4)]],
      inicial: [1],
    });
    const uno = acabar(mover(inicio, 2), 1);
    const dos = acabar(uno, 1);
    expect(dos.cabeza).toMatchObject({ a: 'D', cuenta: 2 });
    expect(dos.nodos.map(({ siguiente }) => siguiente.cuenta)).toEqual([0, 0, 0, 0]);
    // Tampoco si se lo ha apuntado después de fallar.
    const fallado = mover(dos, 2);
    expect(fallado.nodos[1]?.siguiente).toMatchObject({ a: 'D', cuenta: 0 });
    expect(elHilo(mover(fallado, 1, 1), 1).registros.siguiente).toMatchObject({ a: 'C', cuenta: 0 });
  });

  it('seguir un puntero a un nodo liberado rompe el programa, y nadie avanza más', () => {
    const estado = acabar(
      mover(empezar({ recuperacion: 'inmediata', hilos: [[SACAR], [SACAR, SACAR]], inicial: [1, 2] }), 1),
      2,
    );
    expect(sucesosAl(estado, 1)).toEqual([{ tipo: 'lee-liberado', hilo: 1, direccion: 'A' }]);
    const roto = mover(estado, 1);
    expect(roto.rotura).toEqual({ hilo: 1, direccion: 'A' });
    expect([avanzar(roto, 1), avanzar(roto, 2), recoger(roto)]).toEqual([null, null, null]);
  });

  it('con contador no rompe nada: el nodo sigue siendo del programa', () => {
    const estado = acabar(
      mover(empezar({ recuperacion: 'contador', hilos: [[SACAR], [SACAR]], inicial: [1, 2] }), 1),
      2,
    );
    const visto = mover(estado, 1);
    expect(visto.rotura).toBeNull();
    expect(pasoDe(mover(visto, 1), 1)).toBe('leer-cabeza');
  });
});

describe('ABA', () => {
  /** El hilo 1 ha leído A y B. Salen A y B, y A vuelve con un 4. */
  const vuelta = (recuperacion: Configuracion['recuperacion']): Estado => {
    const inicio = empezar({
      recuperacion,
      hilos: [[SACAR], [SACAR, meter(4)], [SACAR]],
      inicial: [1, 2, 3],
    });
    return acabar(acabar(acabar(mover(inicio, 1, 1), 2), 3), 2);
  };

  it('el CAS acierta porque la dirección es la misma, y la mesa dice qué iba detrás', () => {
    const estado = vuelta('inmediata');
    expect(estado.cabeza).toEqual({ a: 'A', cuenta: 0, vida: 2 });
    expect(sucesosAl(estado, 1)).toEqual([
      expect.objectContaining({ tipo: 'cas', acierta: true, iba: { a: 'C', cuenta: 0, vida: 1 } }),
    ]);
    const enganado = mover(estado, 1);
    expect(enganado.cabeza.a).toBe('B');
    expect(enganado.nodos.map(({ estado: como }) => como)).toEqual(['en-uso', 'libre', 'en-uso']);
    expect(sucesosAl(enganado, 1)).toContainEqual(
      expect.objectContaining({ tipo: 'lee-valor', valor: 4, sorpresa: 'es-otro' }),
    );
  });

  it('con contador el CAS falla', () => {
    expect(sucesosAl(vuelta('contador'), 1)).toEqual([
      expect.objectContaining({ acierta: false, iba: null }),
    ]);
  });

  it('si nadie ha tocado nada, no avisa de ningún engaño', () => {
    const estado = mover(empezar({ hilos: [[SACAR]], inicial: [1, 2] }), 1, 1);
    expect(sucesosAl(estado, 1)).toEqual([expect.objectContaining({ acierta: true, iba: null })]);
  });
});

describe('la cola', () => {
  it('quien ve el final atrasado lo mueve antes de meter lo suyo', () => {
    const estado = mover(
      empezar({ estructura: 'cola', hilos: [[meter(2)], [meter(3)]], inicial: [1] }),
      ...[1, 1, 1, 1, 1],
      ...[2, 2, 2, 2],
    );
    expect(pasoDe(estado, 2)).toBe('ayudar');
    const ayudado = mover(estado, 2);
    expect([ayudado.final.a, pasoDe(ayudado, 2)]).toEqual(['C', 'leer-final']);
    const fin = acabar(acabar(ayudado, 2), 1);
    expect(contenido(fin)).toEqual([1, 2, 3]);
    expect(fin.final.a).toBe('D');
  });

  it('quien saca también, si la cabeza y el final son el mismo nodo', () => {
    const estado = mover(
      empezar({ estructura: 'cola', hilos: [[meter(2)], [SACAR]] }),
      ...[1, 1, 1, 1, 1],
      ...[2, 2, 2, 2],
    );
    expect(pasoDe(estado, 2)).toBe('ayudar');
    expect(devueltos(acabar(mover(estado, 2), 2), 2)).toEqual([2]);
  });

  it('si la cabeza cambia mientras se mira, se empieza otra vez', () => {
    const estado = acabar(
      mover(empezar({ estructura: 'cola', hilos: [[SACAR], [SACAR]], inicial: [1, 2] }), 1, 1, 1),
      2,
    );
    expect(sucesosAl(estado, 1)).toEqual([
      expect.objectContaining({ tipo: 'comprueba', donde: 'cabeza', sigue: false }),
    ]);
    expect(pasoDe(mover(estado, 1), 1)).toBe('leer-cabeza');
  });

  it('quien mete vuelve a mirar el final, porque el nodo que era puede haber salido y estar otra vez en uso', () => {
    const inicio = empezar({
      estructura: 'cola',
      recuperacion: 'contador',
      hilos: [
        [meter(7), SACAR],
        [meter(8), SACAR, meter(9)],
      ],
    });
    // El 1 lee el final, A, y se para. El 2 mete, saca, libera A y se la vuelven a dar para el 9.
    const vuelto = mover(acabar(acabar(mover(inicio, 1, 1), 2), 2), 2);
    expect(vuelto.nodos[0]).toMatchObject({
      direccion: 'A',
      vida: 2,
      valor: 9,
      siguiente: { a: null, cuenta: 1 },
    });
    // Detrás de A no hay nada, y el CAS sobre su `sig` acertaría: lo único que lo impide es volver a mirar.
    const mirado = mover(vuelto, 1);
    expect(elHilo(mirado, 1).registros.siguiente).toMatchObject({ a: null, cuenta: 1 });
    expect(sucesosAl(mirado, 1)).toEqual([
      expect.objectContaining({ tipo: 'comprueba', donde: 'final', sigue: false }),
    ]);
    expect(pasoDe(mover(mirado, 1), 1)).toBe('leer-final');
    expect(devueltos(acabar(acabar(mirado, 1), 1), 1)).toEqual([null, 7]);
  });

  it('con punteros de peligro se anotan los dos nodos que se van a mirar', () => {
    const inicio = empezar({ estructura: 'cola', recuperacion: 'peligro', hilos: [[SACAR]], inicial: [1] });
    const anotado = mover(inicio, 1, 1);
    expect(elHilo(anotado, 1).peligros).toEqual(['A']);
    const losDos = mover(anotado, 1, 1, 1, 1);
    expect(elHilo(losDos, 1).peligros).toEqual(['A', 'B']);
    expect(pasoDe(losDos, 1)).toBe('comprobar-siguiente');
    const vacia = mover(
      empezar({ estructura: 'cola', recuperacion: 'peligro', hilos: [[SACAR]] }),
      1,
      1,
      1,
      1,
      1,
    );
    expect(sucesosAl(vacia, 1)).toEqual([{ tipo: 'anota', hilo: 1, direccion: null }]);
    expect(elHilo(mover(vacia, 1), 1).peligros).toEqual(['A']);
    expect(devueltos(acabar(vacia, 1), 1)).toEqual([null]);
  });

  it('al anotar otra vez el primer puntero de peligro, el segundo sigue puesto', () => {
    const inicio = empezar({
      estructura: 'cola',
      recuperacion: 'peligro',
      hilos: [[SACAR], [SACAR]],
      inicial: [1, 2],
    });
    const conLosDos = acabar(mover(inicio, 1, 1, 1, 1, 1, 1), 2);
    expect(elHilo(conLosDos, 1).peligros).toEqual(['A', 'B']);
    // La cabeza ha cambiado: vuelve a leerla y anota B, que ya tenía en el segundo.
    const otraVez = mover(conLosDos, 1, 1, 1);
    expect(elHilo(otraVez, 1).peligros).toEqual(['B', 'B']);
    expect(elHilo(mover(otraVez, 1, 1, 1, 1), 1).peligros).toEqual(['B', 'C']);
    expect(elHilo(acabar(otraVez, 1), 1).peligros).toEqual([]);
  });
});

describe('a quién espera un nodo retirado', () => {
  const lector = (recuperacion: Configuracion['recuperacion'], pasos: number): Estado => {
    const inicio = empezar({
      estructura: 'publicado',
      recuperacion,
      hilos: [[LEER], [publicar(2), publicar(3)], [LEER]],
      inicial: [1],
    });
    return acabar(mover(inicio, ...Array.from({ length: pasos }, () => 1)), 2);
  };
  const impiden = (estado: Estado): readonly (readonly number[])[] =>
    estado.retirados.map((retirado) => quienImpide(estado, retirado));

  it('con punteros de peligro, a quien lo tenga anotado', () => {
    expect(impiden(lector('peligro', 1))).toEqual([[]]);
    expect(impiden(lector('peligro', 2))).toEqual([[1]]);
    const dos = acabar(lector('peligro', 2), 2);
    expect(impiden(dos)).toEqual([[1], []]);
    expect(recoger(dos)?.estado.nodos.map(({ estado }) => estado)).toEqual(['retirado', 'libre', 'en-uso']);
  });

  it('con RCU, a los que ya estaban dentro', () => {
    const estado = mover(lector('rcu', 2), 3, 3);
    expect(estado.retirados).toEqual([{ direccion: 'A', hilo: 2, epoca: 0, lectores: [1] }]);
    expect(recoger(estado)).toBeNull();
    const fuera = acabar(estado, 1);
    expect(impiden(fuera)).toEqual([[]]);
    expect(recoger(fuera)?.sucesos).toEqual([{ tipo: 'libera', hilo: 2, direccion: 'A', miran: [] }]);
    expect(recoger(fuera)?.estado).toMatchObject({ retirados: [] });
  });

  it('con épocas, a que la época avance dos veces', () => {
    const estado = lector('epocas', 2);
    expect(impiden(estado)).toEqual([[1]]);
    const una = recoger(estado);
    expect(una?.sucesos).toEqual([{ tipo: 'avanza-la-epoca', epoca: 1 }]);
    if (una === null) throw new Error('la época tenía que avanzar');
    // El hilo 1 entró en la 0 y no deja pasar de la 1.
    expect(recoger(una.estado)).toBeNull();
    const otro = mover(una.estado, 3);
    expect(elHilo(otro, 3).dentro).toBe(1);
    expect(impiden(otro)).toEqual([[1]]);
    const dos = recoger(acabar(otro, 1));
    expect(dos?.sucesos).toEqual([
      { tipo: 'avanza-la-epoca', epoca: 2 },
      { tipo: 'libera', hilo: 2, direccion: 'A', miran: [] },
    ]);
  });

  it('sin nada retirado no hay nada que recoger, y lo que no se va a liberar no espera', () => {
    expect(recoger(empezar({ recuperacion: 'epocas', hilos: [[LEER]], inicial: [1] }))).toBeNull();
    const nunca = lector('nunca', 0);
    expect(nunca.nodos[0]?.estado).toBe('retirado');
    expect(nunca.retirados).toEqual([]);
  });

  it('al liberar se dice quién tiene todavía la dirección', () => {
    const estado = mover(
      empezar({
        estructura: 'publicado',
        recuperacion: 'inmediata',
        hilos: [[LEER], [publicar(2)], [LEER]],
        inicial: [1],
      }),
      ...[1, 3, 2, 2],
    );
    expect(sucesosAl(estado, 2)[0]).toEqual({ tipo: 'libera', hilo: 2, direccion: 'A', miran: [1, 3] });
  });
});

it('cada operación anota qué había acabado cuando empezó', () => {
  const estado = acabar(
    acabar(
      mover(
        empezar({
          hilos: [
            [meter(1), SACAR],
            [meter(2), SACAR],
          ],
        }),
        1,
      ),
      2,
    ),
    1,
  );
  expect(mover(estado, 1, 2).marcha.map(({ historia }) => historia)).toEqual([
    [
      { resultado: null, despuesDe: [0, 0] },
      { resultado: undefined, despuesDe: [1, 1] },
    ],
    [
      { resultado: null, despuesDe: [0, 0] },
      { resultado: undefined, despuesDe: [1, 1] },
    ],
  ]);
});
