import { describe, expect, it } from 'vitest';
import { motor } from './motor.ts';
import { enumerar, losHilos, nombrar } from './textos.ts';
import type { Accion, Configuracion, Estado, Operacion, Suceso } from './tipos.ts';

const SACAR: Operacion = { tipo: 'sacar' };
const LEER: Operacion = { tipo: 'leer' };
const meter = (valor: number): Operacion => ({ tipo: 'meter', valor });
const publicar = (valor: number): Operacion => ({ tipo: 'publicar', valor });

const RECOGER: Accion = { tipo: 'recoger' };
const avanzar = (hilo: number): Accion => ({ tipo: 'avanzar', hilo });

const empezar = (cambios: Partial<Configuracion>): Estado =>
  motor.iniciar({
    estructura: 'pila',
    recuperacion: 'nunca',
    hilos: [],
    inicial: [],
    turnos: [],
    ...cambios,
  });

const contar = (sucesos: readonly Suceso[]): readonly string[] =>
  sucesos.map((suceso) => motor.narrar(suceso).texto);

/** Avanza unos hilos y falla si alguno no puede. */
const mover = (estado: Estado, ...hilos: readonly number[]): Estado =>
  hilos.reduce((actual, hilo) => {
    const { estado: despues } = motor.reducir(actual, avanzar(hilo));
    expect(despues, motor.describir(avanzar(hilo), actual)).not.toBe(actual);
    return despues;
  }, estado);

const loQueCuenta = (estado: Estado, accion: Accion): readonly string[] =>
  contar(motor.reducir(estado, accion).sucesos);

/** Todo lo que se cuenta si un hilo avanza unos pasos. */
function seguido(inicio: Estado, hilo: number, pasos: number): readonly string[] {
  let estado = inicio;
  const textos: string[] = [];
  for (let paso = 0; paso < pasos; paso += 1) {
    const { estado: despues, sucesos } = motor.reducir(estado, avanzar(hilo));
    textos.push(...contar(sucesos));
    estado = despues;
  }
  return textos;
}

function rechazo(estado: Estado, accion: Accion): string {
  const { estado: despues, sucesos } = motor.reducir(estado, accion);
  expect(despues).toBe(estado);
  expect(sucesos.map(({ tipo }) => tipo)).toEqual(['no-procede']);
  return contar(sucesos).join();
}

const [LINEALIZABLE, NADIE_SE_PIERDE, NO_SE_ROMPE, PROTEGIDOS, CAJONES] = [
  'lo que han devuelto las operaciones se explica haciéndolas de una en una',
  'ningún nodo en uso se queda sin nadie que llegue a él',
  'nadie sigue un puntero a memoria liberada',
  'no se libera un nodo que alguien puede estar mirando',
  'lo que espera para liberarse está retirado, y lo que está en un cajón, libre',
];

const seRompen = (estado: Estado): readonly string[] =>
  motor.invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);
const seExigen = (estado: Estado): readonly string[] =>
  motor.invariantes.filter(({ exigible }) => exigible?.(estado) ?? true).map(({ nombre }) => nombre);

describe('las palabras', () => {
  it('enumera y nombra punteros', () => {
    expect([[], ['1'], ['1', '2'], ['1', '2', '3']].map((partes) => enumerar(partes))).toEqual([
      '',
      '1',
      '1 y 2',
      '1, 2 y 3',
    ]);
    expect([losHilos([2]), losHilos([1, 3])]).toEqual(['el hilo 2', 'los hilos 1 y 3']);
    expect(
      [
        { a: null, cuenta: 0, vida: 0 },
        { a: null, cuenta: 2, vida: 0 },
        { a: 'A', cuenta: 0, vida: 1 },
        { a: 'A', cuenta: 3, vida: 1 },
      ].map(nombrar),
    ).toEqual(['nada', 'nada, con el número 2', 'A', 'A con el número 3']);
  });
});

describe('lo que se cuenta', () => {
  it('meter y sacar en una pila', () => {
    const inicio = empezar({ hilos: [[meter(2), SACAR]], inicial: [1] });
    expect(seguido(inicio, 1, 5)).toEqual([
      'El hilo 1 pide un nodo para el 2 y le dan B.',
      'El hilo 1 lee la cabeza: A.',
      'El hilo 1 espera A en la cabeza, encuentra A y pone B.',
      'El hilo 1 lee la cabeza: B.',
      'El hilo 1 mira detrás de B y ve A.',
      'El hilo 1 espera B en la cabeza, encuentra B y pone A.',
    ]);
    expect(loQueCuenta(mover(inicio, 1, 1, 1, 1, 1), avanzar(1))).toEqual([
      'El hilo 1 lee 2 en B.',
      'El hilo 1 deja B sin liberar.',
      'El hilo 1 devuelve 2.',
      'El hilo 1 ha acabado.',
    ]);
  });

  it('sacar de una pila vacía', () => {
    expect(seguido(empezar({ hilos: [[SACAR, SACAR]] }), 1, 1)).toEqual([
      'El hilo 1 lee la cabeza y no hay ningún nodo.',
      'El hilo 1 responde que no hay nada.',
    ]);
  });

  it('un CAS que falla', () => {
    const cruzados = mover(empezar({ hilos: [[meter(2)], [meter(3)]], inicial: [1] }), 1, 2, 2);
    expect(loQueCuenta(cruzados, avanzar(1))).toEqual([
      'El hilo 1 espera A en la cabeza y encuentra C. No cambia nada y lo intenta otra vez.',
    ]);
  });

  it('un CAS engañado, y el nodo que ya no era', () => {
    const inicio = empezar({
      recuperacion: 'inmediata',
      hilos: [[SACAR], [SACAR, meter(4)], [SACAR]],
      inicial: [1, 2, 3],
    });
    const vuelta = mover(inicio, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3);
    expect(loQueCuenta(vuelta, avanzar(2))).toEqual([
      'El hilo 2 pide un nodo para el 4 y le dan A. Es una dirección que él mismo había liberado.',
      'El hilo 2 lee la cabeza: C.',
    ]);
    const listo = mover(vuelta, 2, 2);
    expect(loQueCuenta(listo, avanzar(1))).toEqual([
      'El hilo 1 espera A en la cabeza, encuentra A y pone B. La dirección es la misma, pero en A hay ya otro nodo, y detrás de él iba C.',
    ]);
    expect(loQueCuenta(mover(listo, 1), avanzar(1))).toEqual([
      'El hilo 1 lee 4 en A. No es el nodo que había cuando cogió el puntero.',
      'Se libera A, y su memoria queda en el cajón del hilo 1.',
      'El hilo 1 devuelve 4.',
      'El hilo 1 ha acabado.',
    ]);
  });

  it('el mismo engaño cuando detrás no va nada', () => {
    const inicio = empezar({
      recuperacion: 'inmediata',
      hilos: [[SACAR], [SACAR, meter(4)], [SACAR]],
      inicial: [1, 2],
    });
    const vuelta = mover(inicio, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 2, 2);
    expect(loQueCuenta(vuelta, avanzar(1))).toEqual([
      'El hilo 1 espera A en la cabeza, encuentra A y pone B. La dirección es la misma, pero en A hay ya otro nodo, y detrás de él no había ninguno.',
    ]);
  });

  it('si vuelve la dirección y detrás va la misma de antes, el CAS no estropea nada', () => {
    const inicio = empezar({
      recuperacion: 'inmediata',
      hilos: [[SACAR], [SACAR, SACAR, meter(4), meter(5)]],
      inicial: [1, 2],
    });
    const vuelta = mover(inicio, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2);
    expect(loQueCuenta(vuelta, avanzar(1))).toEqual([
      'El hilo 1 espera A en la cabeza, encuentra A y pone B.',
    ]);
    expect(loQueCuenta(mover(vuelta, 1), avanzar(1))[0]).toBe(
      'El hilo 1 lee 5 en A. No es el nodo que había cuando cogió el puntero.',
    );
    expect(seRompen(mover(vuelta, 1, 1))).toEqual([]);
  });

  it('meter en una cola, con el final atrasado', () => {
    const inicio = empezar({ estructura: 'cola', hilos: [[meter(2)], [meter(3)]], inicial: [1] });
    expect(seguido(inicio, 1, 6)).toEqual([
      'El hilo 1 pide un nodo para el 2 y le dan C.',
      'El hilo 1 lee el final: B.',
      'El hilo 1 mira detrás de B y no hay ningún nodo.',
      'El hilo 1 vuelve a mirar el final, y sigue siendo B.',
      'El hilo 1 espera que no haya nada en el siguiente de B, y así es. Pone C.',
      'El hilo 1 mueve el final desde B hasta C.',
      'El hilo 1 ha acabado.',
    ]);
    const atrasado = mover(inicio, 1, 1, 1, 1, 1, 2, 2, 2, 2);
    expect(loQueCuenta(atrasado, avanzar(2))).toEqual([
      'El final se había quedado atrás. El hilo 2 lo mueve desde B hasta C y vuelve a empezar.',
    ]);
    expect(loQueCuenta(mover(atrasado, 2), avanzar(1))).toEqual([
      'El hilo 1 iba a mover el final, pero ya no está en B.',
      'El hilo 1 ha acabado.',
    ]);
    expect(loQueCuenta(mover(atrasado, 1), avanzar(2))).toEqual([
      'El hilo 2 iba a mover el final, pero ya no está en B.',
    ]);
  });

  it('un CAS que esperaba no encontrar nada, y uno que ya no encuentra nada', () => {
    const vacia = mover(empezar({ hilos: [[meter(2)], [meter(3)]] }), 1, 2, 2);
    expect(loQueCuenta(vacia, avanzar(1))).toEqual([
      'El hilo 1 espera que no haya nada en la cabeza y encuentra B. No cambia nada y lo intenta otra vez.',
    ]);
    const sacado = mover(empezar({ hilos: [[meter(2)], [SACAR]], inicial: [1] }), 1, 2, 2, 2);
    expect(loQueCuenta(sacado, avanzar(1))).toEqual([
      'El hilo 1 espera A en la cabeza y no encuentra nada. No cambia nada y lo intenta otra vez.',
    ]);
  });

  it('en la cola con contador, un hueco que no es el mismo hueco', () => {
    const inicio = empezar({
      estructura: 'cola',
      recuperacion: 'contador',
      hilos: [[meter(7)], [meter(8), SACAR, meter(9)]],
    });
    // El 1 mira detrás de A, comprueba que sigue siendo el final y se para. El 2 mete, saca y vuelve a pedir A.
    const parado = mover(inicio, 1, 1, 1, 1, ...Array.from({ length: 14 }, () => 2));
    expect(parado.nodos[0]).toMatchObject({ direccion: 'A', estado: 'en-uso', vida: 2 });
    expect(loQueCuenta(parado, avanzar(1))).toEqual([
      'El hilo 1 espera que no haya nada en el siguiente de A y encuentra el número 1. No cambia nada y lo intenta otra vez.',
    ]);
    const enElNuevo = mover(parado, 2, 2, 2);
    expect(loQueCuenta(enElNuevo, avanzar(2))).toEqual([
      'El hilo 2 espera que no haya nada en el siguiente de C, y así es. Pone A con el número 1.',
    ]);
  });

  it('con contador se puede mirar un nodo liberado, y se dice', () => {
    const inicio = empezar({
      recuperacion: 'contador',
      hilos: [[SACAR], [SACAR, meter(4)]],
      inicial: [1, 2],
    });
    const liberado = mover(inicio, 1, 2, 2, 2, 2);
    expect(loQueCuenta(liberado, avanzar(1))).toEqual([
      'El hilo 1 mira detrás de A y ve B. Ese nodo ya está liberado.',
    ]);
    expect(loQueCuenta(mover(liberado, 2), avanzar(1))).toEqual([
      'El hilo 1 mira detrás de A y ve B. No es el nodo que había cuando cogió el puntero.',
    ]);
    const cola = empezar({
      estructura: 'cola',
      recuperacion: 'contador',
      hilos: [[SACAR], [SACAR, SACAR]],
      inicial: [1, 2],
    });
    const tarde = mover(cola, 1, 1, 1, 1, ...Array.from({ length: 14 }, () => 2));
    expect(loQueCuenta(tarde, avanzar(1))).toEqual(['El hilo 1 lee 1 en B. Ese nodo ya está liberado.']);
  });

  it('volver a mirar y encontrar otra cosa', () => {
    const inicio = empezar({ recuperacion: 'peligro', hilos: [[SACAR], [meter(2)]], inicial: [1] });
    const anotado = mover(inicio, 1, 1);
    expect(loQueCuenta(mover(inicio, 1), avanzar(1))).toEqual([
      'El hilo 1 anota A en su puntero de peligro.',
    ]);
    expect(loQueCuenta(anotado, avanzar(1))).toEqual([
      'El hilo 1 vuelve a mirar la cabeza, y sigue siendo A.',
    ]);
    expect(loQueCuenta(mover(anotado, 2, 2), avanzar(1))).toEqual([
      'El hilo 1 vuelve a mirar la cabeza, y ahora es B. Empieza otra vez.',
    ]);
    const sinNada = mover(
      empezar({ recuperacion: 'peligro', hilos: [[SACAR], [SACAR]], inicial: [1] }),
      ...[1, 1, 2, 2, 2, 2, 2],
    );
    expect(loQueCuenta(sinNada, avanzar(1))).toEqual([
      'El hilo 1 vuelve a mirar la cabeza, y ya no hay nada. Empieza otra vez.',
    ]);
  });

  it('una cola vacía con punteros de peligro', () => {
    const vacia = empezar({ estructura: 'cola', recuperacion: 'peligro', hilos: [[SACAR]] });
    expect(seguido(vacia, 1, 7).slice(-4)).toEqual([
      'Detrás no hay ningún nodo, y el hilo 1 no tiene un segundo que anotar.',
      'El hilo 1 vuelve a mirar la cabeza, y sigue siendo A.',
      'El hilo 1 responde que no hay nada.',
      'El hilo 1 ha acabado.',
    ]);
  });

  it('escribir sin mirar', () => {
    const cruzados = mover(empezar({ hilos: [[meter(2)], [meter(3)]], inicial: [1], sinMirar: true }), 1, 2);
    expect(loQueCuenta(cruzados, avanzar(2))[0]).toBe('El hilo 2 pone C en la cabeza sin mirar qué hay.');
    expect(loQueCuenta(mover(cruzados, 2), avanzar(1))[0]).toBe(
      'El hilo 1 pone B en la cabeza sin mirar qué hay. Estaba C, y ya no se llega a él.',
    );
  });

  it('leer y publicar con RCU', () => {
    const inicio = empezar({
      estructura: 'publicado',
      recuperacion: 'rcu',
      hilos: [[LEER], [publicar(2)]],
      inicial: [1],
    });
    expect(seguido(inicio, 1, 4)).toEqual([
      'El hilo 1 avisa de que entra a leer.',
      'El hilo 1 lee el puntero publicado: A.',
      'El hilo 1 lee 1 en A.',
      'El hilo 1 sale. No le queda ningún puntero a mano.',
      'El hilo 1 devuelve 1.',
      'El hilo 1 ha acabado.',
    ]);
    expect(seguido(inicio, 2, 3)).toEqual([
      'El hilo 2 pide un nodo para el 2 y le dan B.',
      'El hilo 2 publica B y se queda con el anterior, A.',
      'El hilo 2 retira A. Ya no se llega a él desde la estructura, y se liberará cuando no pueda mirarlo nadie.',
      'El hilo 2 ha acabado.',
    ]);
  });

  it('las épocas que pasan', () => {
    const estado = mover(
      empezar({
        estructura: 'publicado',
        recuperacion: 'epocas',
        hilos: [[LEER], [publicar(2)]],
        inicial: [1],
      }),
      ...[1, 1, 2, 2, 2],
    );
    expect(seguido(empezar({ recuperacion: 'epocas', hilos: [[SACAR]] }), 1, 1)).toEqual([
      'El hilo 1 entra y anota la época 0.',
    ]);
    expect(loQueCuenta(estado, RECOGER)).toEqual([
      'No queda dentro nadie de una época anterior a la 0. Empieza la 1.',
    ]);
    const { estado: enLaUno } = motor.reducir(estado, RECOGER);
    expect(rechazo(enLaUno, RECOGER)).toBe('No se puede liberar nada todavía. Lo impide el hilo 1.');
    expect(loQueCuenta(mover(enLaUno, 1, 1), RECOGER)).toEqual([
      'No queda dentro nadie de una época anterior a la 1. Empieza la 2.',
      'Se libera A, y su memoria queda en el cajón del hilo 2.',
    ]);
  });

  it('leer lo que ya está liberado', () => {
    const publicado = empezar({
      estructura: 'publicado',
      recuperacion: 'inmediata',
      hilos: [[LEER], [publicar(2)], [LEER]],
      inicial: [1],
    });
    expect(loQueCuenta(mover(publicado, 1, 2, 2), avanzar(2))[0]).toBe(
      'Se libera A, y su memoria queda en el cajón del hilo 2. El hilo 1 tiene todavía un puntero a él.',
    );
    expect(loQueCuenta(mover(publicado, 1, 3, 2, 2), avanzar(2))[0]).toBe(
      'Se libera A, y su memoria queda en el cajón del hilo 2. Los hilos 1 y 3 tienen todavía un puntero a él.',
    );
    const liberado = mover(publicado, 1, 2, 2, 2);
    expect(loQueCuenta(liberado, avanzar(1))).toEqual([
      'El hilo 1 sigue su puntero al nodo A, que está liberado. Lo que lea puede ser cualquier cosa, y desde aquí C++ no promete nada.',
    ]);
    const roto = mover(liberado, 1);
    const porque =
      'El hilo 1 ha seguido un puntero al nodo A, que estaba liberado. Desde ahí el programa puede hacer cualquier cosa.';
    expect([rechazo(roto, avanzar(3)), rechazo(roto, RECOGER)]).toEqual([porque, porque]);
    expect([motor.alternativas?.(roto), motor.siguiente(roto)]).toEqual([[], null]);
  });
});

describe('lo que no se puede', () => {
  it('un hilo que no existe o que ha acabado, y recoger cuando no hay nada', () => {
    const estado = empezar({ hilos: [[]] });
    expect(rechazo(estado, avanzar(0))).toBe('No hay ningún hilo 0.');
    expect(rechazo(estado, avanzar(2))).toBe('No hay ningún hilo 2.');
    expect(rechazo(estado, avanzar(1))).toBe('El hilo 1 ya ha acabado.');
    expect(rechazo(estado, RECOGER)).toBe('No hay nada retirado que se pueda liberar.');
  });

  it('dice todos los que impiden liberar, una vez cada uno', () => {
    const estado = mover(
      empezar({
        estructura: 'publicado',
        recuperacion: 'rcu',
        hilos: [[LEER], [publicar(2), publicar(3)], [LEER]],
        inicial: [1],
      }),
      ...[3, 1, 2, 2, 2, 2, 2, 2],
    );
    expect(estado.retirados).toHaveLength(2);
    expect(rechazo(estado, RECOGER)).toBe('No se puede liberar nada todavía. Lo impiden los hilos 1 y 3.');
  });
});

describe('las piezas que señala', () => {
  const senaladas = (estado: Estado, accion: Accion): readonly (readonly string[] | undefined)[] =>
    motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).piezas);
  /** Las que están de otra manera después del paso, mirándolas todas una a una. */
  const distintas = (antes: Estado, accion: Accion): readonly string[] => {
    const { estado: ahora } = motor.reducir(antes, accion);
    const conPartes = (estado: Estado): readonly string[] =>
      motor.piezas(estado).flatMap((id) => [id, ...(motor.examinar(estado, id)?.partes ?? [])]);
    const como = (estado: Estado, id: string): string => JSON.stringify(motor.examinar(estado, id));
    return [...new Set([...conPartes(antes), ...conPartes(ahora)])].filter(
      (id) => como(antes, id) !== como(ahora, id),
    );
  };

  it('al empezar a meter, el nodo nuevo, los registros y la operación', () => {
    const inicio = empezar({ hilos: [[meter(2), SACAR]], inicial: [1] });
    expect(senaladas(inicio, avanzar(1))).toEqual([
      ['hilo-1', 'nodo-b', 'hilo-1/operacion-1', 'hilo-1/registro-nuevo', 'hilo-1/registro-viejo', 'nodo-a'],
      ['hilo-1', 'cabeza', 'nodo-a'],
    ]);
  });

  it('un puntero que se lee se señala aunque no cambie', () => {
    const inicio = mover(empezar({ hilos: [[meter(2)], [meter(3)]], inicial: [1] }), 1, 2, 2);
    // El CAS falla: la cabeza sigue igual, pero es de lo que se habla.
    expect(senaladas(inicio, avanzar(1))[0]?.slice(0, 3)).toEqual(['hilo-1', 'cabeza', 'nodo-c']);
    expect(distintas(inicio, avanzar(1))).not.toContain('cabeza');
  });

  it('en la cola, el final y el nodo en el que se enlaza', () => {
    const inicio = empezar({ estructura: 'cola', hilos: [[meter(2)]] });
    expect(senaladas(mover(inicio, 1), avanzar(1))[0]?.slice(0, 3)).toEqual(['hilo-1', 'final', 'nodo-a']);
    const enlace = senaladas(mover(inicio, 1, 1, 1, 1), avanzar(1))[0];
    expect(enlace?.slice(0, 3)).toEqual(['hilo-1', 'nodo-a', 'nodo-b']);
    // La cabeza dice qué hay guardado, y ahora hay uno más.
    expect(enlace).toContain('cabeza');
  });

  it('al liberar, quien tiene todavía su dirección', () => {
    const inicio = empezar({
      estructura: 'publicado',
      recuperacion: 'inmediata',
      hilos: [[LEER], [publicar(2)]],
      inicial: [1],
    });
    const liberacion = senaladas(mover(inicio, 1, 2, 2), avanzar(2))[0];
    expect(liberacion?.slice(0, 2)).toEqual(['nodo-a', 'hilo-1']);
    expect(liberacion).toContain('hilo-1/registro-viejo');
    expect(liberacion).toContain('hilo-2/cajon');
  });

  it('al pasar de época, la época, y si no se puede dar el paso, nada', () => {
    const inicio = empezar({ recuperacion: 'epocas', hilos: [[SACAR]], inicial: [1] });
    expect(senaladas(mover(inicio, 1, 1, 1, 1, 1), RECOGER)).toEqual([['epoca']]);
    expect(senaladas(inicio, avanzar(9))).toEqual([undefined]);
  });

  it.each([
    [
      'la pila',
      {
        hilos: [
          [meter(2), SACAR],
          [SACAR, meter(3)],
        ],
        inicial: [1],
      },
    ],
    [
      'la cola',
      {
        estructura: 'cola',
        hilos: [
          [meter(2), SACAR],
          [SACAR, meter(3)],
        ],
        inicial: [1],
      },
    ],
    ['lo publicado', { estructura: 'publicado', hilos: [[publicar(2)], [LEER, LEER]], inicial: [1] }],
  ] as const)('en %s no cambia ninguna que no se señale', (_, configuracion) => {
    for (const recuperacion of ['nunca', 'inmediata', 'contador', 'peligro', 'epocas', 'rcu'] as const) {
      for (let semilla = 1; semilla <= 12; semilla += 1) {
        let estado = empezar({ ...configuracion, recuperacion });
        for (let paso = semilla; ; paso = (paso * 75 + 74) % 65_537) {
          const pueden = motor.alternativas?.(estado) ?? [];
          const accion = pueden[paso % pueden.length];
          if (accion === undefined) break;
          const citadas = senaladas(estado, accion).flat();
          const calladas = distintas(estado, accion).filter((id) => !citadas.includes(id));
          expect(calladas, `${recuperacion}, ${motor.describir(accion, estado)}`).toEqual([]);
          estado = motor.reducir(estado, accion).estado;
        }
      }
    }
  });
});

describe('lo que se puede hacer', () => {
  it('avanzar cualquier hilo al que le quede algo, y recoger si sirve', () => {
    const inicio = empezar({ recuperacion: 'peligro', hilos: [[SACAR], [], [SACAR]], inicial: [1, 2] });
    expect(motor.alternativas?.(inicio)).toEqual([avanzar(1), avanzar(3)]);
    expect(motor.alternativas?.(mover(inicio, 1, 1, 1, 1, 1, 1))).toEqual([avanzar(3), RECOGER]);
  });

  it('dice lo que va a hacer, con el código del paso', () => {
    const inicio = empezar({ hilos: [[SACAR], []], inicial: [1] });
    expect(motor.describir(avanzar(1), mover(inicio, 1))).toBe(
      'El hilo 1, en `sacar()`: `sig = viejo->sig.load();`',
    );
    expect(motor.describir(avanzar(2), inicio)).toBe('Avanzar el hilo 2, que no tiene nada que hacer');
    expect(motor.describir(RECOGER, inicio)).toBe('Liberar lo que ya no puede mirar nadie');
    expect(motor.describir(RECOGER, empezar({ recuperacion: 'epocas' }))).toBe(
      'Pasar de época si se puede, y liberar lo que ya no puede mirar nadie',
    );
  });
});

describe('el piloto', () => {
  const orden = (configuracion: Partial<Configuracion>): string => {
    let estado = empezar(configuracion);
    const dados: string[] = [];
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      dados.push(accion.tipo === 'recoger' ? 'r' : String(accion.hilo));
      estado = motor.reducir(estado, accion).estado;
    }
    return dados.join('');
  };

  it('sin turnos, acaba cada hilo antes de pasar al siguiente', () => {
    expect(orden({ hilos: [[meter(1)], [meter(2)]] })).toBe('1122');
  });

  it('deja cada hilo donde dice su turno', () => {
    expect(
      orden({
        hilos: [[meter(1), meter(3)], [meter(2)]],
        turnos: [
          { hilo: 1, acabadas: 0, ante: 'cambiar' },
          { hilo: 2, acabadas: 1 },
          { hilo: 1, acabadas: 1, ante: 'cambiar' },
        ],
      }),
    ).toBe('12211' + '1' + '1');
  });

  it('sigue si un turno pide un hilo que no hay o un paso que ya ha pasado', () => {
    expect(
      orden({
        hilos: [[meter(1)], [meter(2)]],
        turnos: [
          { hilo: 7, acabadas: 3 },
          { hilo: 2, acabadas: 0, ante: 'crear' },
          { hilo: 2, acabadas: 5 },
        ],
      }),
    ).toBe('2211');
  });

  it('libera en cuanto puede', () => {
    expect(orden({ recuperacion: 'peligro', hilos: [[SACAR, meter(2)]], inicial: [1] })).toBe('111111r11');
  });

  it('deja a quien duerme llegar a su sitio, y no lo despierta hasta que han acabado los demás', () => {
    expect(
      orden({
        estructura: 'publicado',
        recuperacion: 'peligro',
        hilos: [[LEER], [publicar(2), publicar(3)]],
        inicial: [1],
        turnos: [{ hilo: 1, acabadas: 0, ante: 'leer-valor' }],
        dormido: 1,
      }),
    ).toBe('111222222r1r');
  });
});

describe('lo que se comprueba', () => {
  const inicio = empezar({ recuperacion: 'peligro', hilos: [[SACAR], [SACAR]], inicial: [1, 2] });
  const conA = (estado: Estado, como: 'libre' | 'en-uso' | 'retirado'): Estado => ({
    ...estado,
    nodos: estado.nodos.map((nodo) => (nodo.direccion === 'A' ? { ...nodo, estado: como } : nodo)),
  });

  it('en una historia buena se cumple todo, a mitad de una operación también', () => {
    expect(seRompen(inicio)).toEqual([]);
    expect(seRompen(mover(inicio, 1, 1, 1, 1, 1))).toEqual([]);
    expect(seRompen(mover(empezar({ hilos: [[meter(3)]] }), 1))).toEqual([]);
  });

  it('un puntero de peligro vale desde que se comprueba', () => {
    const anotado = mover(empezar({ recuperacion: 'peligro', hilos: [[SACAR]], inicial: [1] }), 1, 1);
    expect(seRompen(conA(anotado, 'libre'))).toEqual([]);
    expect(seRompen(conA(mover(anotado, 1), 'libre'))).toEqual([PROTEGIDOS]);
  });

  it('con dos punteros de peligro, el segundo vale desde su propia comprobación', () => {
    const cola = empezar({ estructura: 'cola', recuperacion: 'peligro', hilos: [[SACAR]], inicial: [1] });
    const conB = (estado: Estado): Estado => ({
      ...estado,
      nodos: estado.nodos.map((nodo) => (nodo.direccion === 'B' ? { ...nodo, estado: 'libre' } : nodo)),
    });
    const losDos = mover(cola, 1, 1, 1, 1, 1, 1);
    expect(seRompen(conB(losDos))).not.toContain(PROTEGIDOS);
    expect(seRompen(conB(mover(losDos, 1)))).toContain(PROTEGIDOS);
  });

  it('dentro de una región cuenta todo lo que se ha leído', () => {
    const conRcu = mover(empezar({ recuperacion: 'rcu', hilos: [[SACAR]], inicial: [1] }), 1, 1);
    expect(seRompen(conA(conRcu, 'libre'))).toEqual([PROTEGIDOS]);
  });

  it.each(['epocas', 'rcu'] as const)(
    'con %s, tener una dirección solo para compararla no protege el nodo',
    (recuperacion) => {
      const hilos = [[SACAR], [meter(3)]];
      const metiendo = mover(empezar({ recuperacion, hilos, inicial: [1] }), 2);
      const sacado = mover(metiendo, 1, 1, 1, 1, 1, 1);
      const liberado = [RECOGER, RECOGER].reduce((uno, accion) => motor.reducir(uno, accion).estado, sacado);
      expect(liberado.nodos[0]).toMatchObject({ direccion: 'A', estado: 'libre' });
      expect(liberado.marcha[1]?.registros.viejo?.a).toBe('A');
      expect(seRompen(liberado)).toEqual([]);
      // Su CAS se entera de que la cabeza ha cambiado, y acierta a la segunda.
      expect(mover(liberado, 2, 2).cabeza.a).toBe('B');
    },
  );

  it('una operación que devuelve lo que no toca', () => {
    const sacado = mover(empezar({ hilos: [[SACAR]], inicial: [1] }), 1, 1, 1, 1);
    const mentira: Estado = {
      ...sacado,
      marcha: sacado.marcha.map((hilo) => ({
        ...hilo,
        historia: hilo.historia.map((una) => ({ ...una, resultado: 9 })),
      })),
    };
    expect(seRompen(sacado)).toEqual([]);
    expect(seRompen(mentira)).toEqual([LINEALIZABLE]);
    expect(seRompen({ ...mentira, rotura: { hilo: 1, direccion: 'A' } })).toEqual([NO_SE_ROMPE]);
  });

  it('un nodo en uso al que no llega nadie', () => {
    expect(seRompen({ ...inicio, cabeza: { a: 'B', cuenta: 0, vida: 1 } })).toEqual([NADIE_SE_PIERDE]);
    // Entre el CAS y la retirada, el nodo es de quien lo ha sacado.
    const sacando = mover(inicio, 1, 1, 1, 1, 1);
    expect(sacando.cabeza.a).toBe('B');
    expect(seRompen(sacando)).toEqual([]);
  });

  it('un nodo que espera y no está retirado, o que está en un cajón y no está libre', () => {
    const retirado = mover(inicio, 1, 1, 1, 1, 1, 1);
    expect(seRompen(retirado)).toEqual([]);
    expect(seRompen(conA(retirado, 'libre'))).toEqual([CAJONES]);
    const { estado: libre } = motor.reducir(retirado, RECOGER);
    expect(seRompen(libre)).toEqual([]);
    expect(seRompen(conA(libre, 'retirado'))).toEqual([CAJONES]);
  });

  it('solo se perdona lo que la propia historia rompe', () => {
    const con = (cambios: Partial<Configuracion>): readonly string[] =>
      seExigen(empezar({ hilos: [[SACAR]], ...cambios }));
    expect(con({ recuperacion: 'peligro' })).toEqual([
      LINEALIZABLE,
      NADIE_SE_PIERDE,
      NO_SE_ROMPE,
      PROTEGIDOS,
      CAJONES,
    ]);
    expect(con({ recuperacion: 'contador' })).toEqual([LINEALIZABLE, NADIE_SE_PIERDE, NO_SE_ROMPE, CAJONES]);
    expect(con({ recuperacion: 'inmediata' })).toEqual([LINEALIZABLE, NADIE_SE_PIERDE, CAJONES]);
    expect(con({ recuperacion: 'inmediata', hilos: [[SACAR], [meter(1)]] })).toEqual([LINEALIZABLE, CAJONES]);
    expect(con({ sinMirar: true })).toEqual([NO_SE_ROMPE, PROTEGIDOS, CAJONES]);
  });
});
