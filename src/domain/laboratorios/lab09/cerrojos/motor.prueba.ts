import { describe, expect, it } from 'vitest';
import { haCambiado } from '../../nucleo/motor.ts';
import {
  banderas,
  comprobar,
  conTurno,
  dosCerrojos,
  esperarAviso,
  filosofos,
  giratorio,
  mutexConFutex,
  panaderia,
  peterson,
} from './algoritmos.ts';
import { escenas } from './escenas.ts';
import { motor } from './motor.ts';
import type { Algoritmo } from './programa.ts';
import type { Accion, Estado, Memoria, Meta, Suceso } from './tipos.ts';

const empezar = (
  algoritmo: Algoritmo,
  memoria: Memoria = 'en-orden',
  busca: Meta | null = null,
  cuenta = false,
): Estado => motor.iniciar({ algoritmo, memoria, busca, cuenta });

const avanzar = (hilo: number): Accion => ({ tipo: 'avanzar', hilo });
const vaciar = (hilo: number): Accion => ({ tipo: 'vaciar', hilo });

const contar = (sucesos: readonly Suceso[]): readonly string[] =>
  sucesos.map((suceso) => motor.narrar(suceso).texto);

/** Hace unas acciones y comprueba que todas cambian algo. */
const hacer = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => {
    const { estado: despues } = motor.reducir(actual, accion);
    expect(despues, motor.describir(accion, actual)).not.toBe(actual);
    return despues;
  }, estado);

const loQueCuenta = (estado: Estado, accion: Accion): readonly string[] =>
  contar(motor.reducir(estado, accion).sucesos);

/** Comprueba que una acción no cambia nada y devuelve por qué. */
function rechazo(estado: Estado, accion: Accion): string {
  const { estado: despues, sucesos } = motor.reducir(estado, accion);
  expect(despues).toBe(estado);
  expect(sucesos).toHaveLength(1);
  expect(motor.narrar(sucesos[0] ?? { tipo: 'valla', hilo: 0 }).piezas).toBeUndefined();
  return contar(sucesos).join();
}

const seRompen = (estado: Estado): readonly string[] =>
  motor.invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);

/** Deja jugar al piloto hasta el final. */
function piloto(inicial: Estado): Estado {
  let estado = inicial;
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    estado = motor.reducir(estado, accion).estado;
  }
  return estado;
}

describe('entrar dos a la vez', () => {
  it('mirando antes de cerrar bastan cuatro pasos', () => {
    const antes = hacer(empezar(comprobar), avanzar(1), avanzar(2), avanzar(1));
    expect(seRompen(antes)).toEqual([]);
    expect(motor.reducir(antes, avanzar(2)).sucesos).toEqual([
      {
        tipo: 'escribe',
        hilo: 2,
        lugar: 'echado',
        valor: 1,
        antes: 1,
        enElBufer: null,
        releen: [],
        prueban: [],
      },
      { tipo: 'entra', hilo: 2, con: [1], choca: true },
    ]);
    expect(loQueCuenta(antes, avanzar(2))).toEqual([
      'El hilo 2 escribe 1 en `echado`.',
      'El hilo 2 entra, y el hilo 1 seguía dentro. Hay 2 a la vez.',
    ]);
    expect(seRompen(hacer(antes, avanzar(2)))).toEqual(['nunca hay dos dentro a la vez']);
  });

  it('con `exchange`, el que llega tarde se queda en el bucle', () => {
    const uno = hacer(empezar(giratorio(2)), avanzar(1));
    expect(rechazo(uno, avanzar(2))).toBe(
      'El hilo 2 da vueltas leyendo 1 en `echado`. Con eso no sale del bucle, y ningún valor cambia.',
    );
    expect(loQueCuenta(hacer(uno, avanzar(1)), avanzar(1))).toEqual([
      'El hilo 1 escribe 0 en `echado`. El hilo 2 daba vueltas con ella, escribiendo en cada una.',
      'El hilo 1 ha acabado.',
    ]);
  });

  it('los filósofos que no son vecinos sí pueden', () => {
    const uno = hacer(empezar(filosofos(4, false)), avanzar(1), avanzar(1), avanzar(3));
    expect(motor.reducir(uno, avanzar(3)).sucesos.at(-1)).toEqual({
      tipo: 'entra',
      hilo: 3,
      con: [1],
      choca: false,
    });
    expect(loQueCuenta(uno, avanzar(3)).at(-1)).toBe(
      'El hilo 3 entra. También el hilo 1 está dentro, y no comparten nada.',
    );
    expect(seRompen(hacer(uno, avanzar(3)))).toEqual([]);
  });
});

describe('el búfer de x86', () => {
  const suelto = peterson('acq_rel');
  const conDosEnElBufer = hacer(empezar(suelto, 'x86'), avanzar(1), avanzar(1));

  it('guarda lo que se escribe, y los demás no lo ven', () => {
    expect(loQueCuenta(empezar(suelto, 'x86'), avanzar(1))).toEqual([
      'El hilo 1 escribe 1 en `quiere[1]`, y se queda en su búfer. En la memoria sigue habiendo 0.',
    ]);
    expect(conDosEnElBufer.maquina.memoria).toEqual({ 'quiere[1]': 0, 'quiere[2]': 0, turno: 1 });
    expect(conDosEnElBufer.maquina.hilos[0]?.bufer).toEqual([
      { lugar: 'quiere[1]', valor: 1 },
      { lugar: 'turno', valor: 2 },
    ]);
    const chocan = hacer(conDosEnElBufer, avanzar(1), avanzar(2), avanzar(2));
    expect(loQueCuenta(chocan, avanzar(2))).toEqual([
      'El hilo 2 lee 0 en `quiere[1]` y sale del bucle. El hilo 1 ya ha escrito 1, pero sigue en su búfer.',
      'El hilo 2 entra, y el hilo 1 seguía dentro. Hay 2 a la vez.',
    ]);
  });

  it('se vacía por orden, y entonces lo ven los demás', () => {
    expect(loQueCuenta(conDosEnElBufer, vaciar(1))).toEqual([
      'El 1 que el hilo 1 escribió en `quiere[1]` llega a la memoria. Ahora lo leen todos.',
    ]);
    const vacio = hacer(conDosEnElBufer, vaciar(1), vaciar(1));
    expect(vacio.maquina.memoria).toEqual({ 'quiere[1]': 1, 'quiere[2]': 0, turno: 2 });
    expect(rechazo(vacio, vaciar(1))).toBe('El hilo 1 no tiene nada en su búfer.');
  });

  it('quien tiene otra cosa en el suyo sigue leyéndola', () => {
    const losDos = hacer(conDosEnElBufer, avanzar(2), avanzar(2), vaciar(1));
    expect(loQueCuenta(losDos, vaciar(1))).toEqual([
      'El 2 que el hilo 1 escribió en `turno` llega a la memoria. El hilo 2 todavía lee 1, de su propio búfer.',
    ]);
  });

  it('un hilo lee lo suyo antes que nadie', () => {
    const propio: Algoritmo = {
      id: 'propio',
      nombre: 'Leer lo propio',
      inicio: { x: 0 },
      hilos: [
        [
          { tipo: 'escribir', lugar: 'x', valor: 1, orden: 'relaxed' },
          { tipo: 'escribir', lugar: 'x', valor: 2, orden: 'relaxed' },
          { tipo: 'leer', lugar: 'x', en: 'r1', orden: 'relaxed' },
          { tipo: 'valla' },
        ],
        [{ tipo: 'leer', lugar: 'x', en: 'r1', orden: 'relaxed' }],
      ],
    };
    const escrito = hacer(empezar(propio, 'x86'), avanzar(1), avanzar(1));
    expect(loQueCuenta(escrito, avanzar(1))).toEqual([
      'El hilo 1 lee 2 en `x`, de su propio búfer, y lo guarda en `r1`.',
    ]);
    expect(loQueCuenta(escrito, avanzar(2))).toEqual([
      'El hilo 2 lee 0 en `x` y lo guarda en `r1`. El hilo 1 ya ha escrito 2, pero sigue en su búfer.',
      'El hilo 2 ha acabado.',
    ]);
    const enLaValla = hacer(escrito, avanzar(1));
    expect(rechazo(enLaValla, avanzar(1))).toBe('El hilo 1 espera a que salgan de su búfer 2 escrituras.');
    const conUna = hacer(enLaValla, vaciar(1));
    expect(rechazo(conUna, avanzar(1))).toBe('El hilo 1 espera a que salgan de su búfer 1 escritura.');
    expect(loQueCuenta(conUna, vaciar(1))).toEqual([
      'El 2 que el hilo 1 escribió en `x` llega a la memoria. Ahora lo leen todos.',
    ]);
    expect(loQueCuenta(hacer(conUna, vaciar(1)), avanzar(1))).toEqual([
      'El hilo 1 pasa la valla con el búfer vacío.',
      'El hilo 1 ha acabado.',
    ]);
  });

  it('no lo usa un `store` con `seq_cst`', () => {
    const { maquina } = hacer(empezar(peterson(), 'x86'), avanzar(1));
    expect(maquina.memoria['quiere[1]']).toBe(1);
    expect(maquina.hilos[0]?.bufer).toEqual([]);
  });
});

describe('quedarse esperando', () => {
  it('con las dos manos levantadas no entra nadie', () => {
    const una = hacer(empezar(banderas), avanzar(1));
    expect(loQueCuenta(una, avanzar(2))).toEqual([
      'El hilo 2 escribe 1 en `quiere[2]`.',
      'Nadie puede seguir. El hilo 1 da vueltas leyendo 1 en `quiere[2]`. El hilo 2 da vueltas leyendo 1 en `quiere[1]`.',
    ]);
    const parados = hacer(una, avanzar(2));
    expect(motor.siguiente(parados)).toBeNull();
    expect(motor.alternativas?.(parados)).toEqual([]);
    expect(seRompen(parados)).toEqual(['si alguien quiere entrar, alguien puede avanzar']);
  });

  it('cada uno tiene el cerrojo que quiere el otro', () => {
    const uno = hacer(empezar(dosCerrojos(false)), avanzar(1));
    expect(loQueCuenta(uno, avanzar(2))).toEqual([
      'El hilo 2 coge `b`.',
      'Nadie puede seguir. El hilo 1 espera `b`, que tiene el hilo 2. El hilo 2 espera `a`, que tiene el hilo 1.',
    ]);
    expect(motor.reducir(uno, avanzar(2)).sucesos.at(-1)).toMatchObject({
      frenos: [
        { hilo: 1, freno: { tipo: 'cerrojo-ocupado', cerrojo: 'b', dueno: 2 } },
        { hilo: 2, freno: { tipo: 'cerrojo-ocupado', cerrojo: 'a', dueno: 1 } },
      ],
    });
    expect(rechazo(hacer(uno, avanzar(2)), avanzar(1))).toBe('El hilo 1 espera `b`, que tiene el hilo 2.');
  });

  it('el aviso se pierde si no duerme nadie', () => {
    const mirado = hacer(empezar(esperarAviso(false)), avanzar(1), avanzar(1), avanzar(2));
    expect(loQueCuenta(mirado, avanzar(2))).toEqual([
      'El hilo 2 avisa en `cv` y no hay nadie dormido. El aviso se pierde.',
      'El hilo 2 ha acabado.',
    ]);
    const perdido = hacer(mirado, avanzar(2));
    expect(loQueCuenta(perdido, avanzar(1))).toEqual([
      'El hilo 1 suelta `m` y se duerme en `cv`, en un solo paso.',
      'Nadie puede seguir. El hilo 1 duerme en `cv`.',
    ]);
    expect(rechazo(hacer(perdido, avanzar(1)), avanzar(1))).toBe(
      'El hilo 1 duerme en `cv`. Tiene que despertarlo otro.',
    );
  });

  it('con el `mutex` cogido, el aviso encuentra a quien duerme', () => {
    const dormido = hacer(empezar(esperarAviso(true)), avanzar(1), avanzar(1), avanzar(1));
    expect(dormido.maquina.cerrojos).toEqual({ m: 0 });
    const avisado = hacer(dormido, avanzar(2), avanzar(2));
    expect(loQueCuenta(avisado, avanzar(2))).toEqual(['El hilo 2 avisa en `cv` y despierta al hilo 1.']);
    const despierto = hacer(avisado, avanzar(2));
    expect(rechazo(despierto, avanzar(1))).toBe('El hilo 1 espera `m`, que tiene el hilo 2.');
    const suelto = hacer(despierto, avanzar(2));
    expect(loQueCuenta(suelto, avanzar(1))).toEqual(['El hilo 1 vuelve a coger `m` antes de seguir.']);
    expect(hacer(suelto, avanzar(1)).maquina.hilos[0]?.linea).toBe(2);
    expect(piloto(suelto).maquina.memoria).toEqual({ listo: 1 });
  });
});

describe('dormir en el núcleo', () => {
  const dentro = hacer(empezar(mutexConFutex(2), 'en-orden', null, true), avanzar(1));

  it('solo si la variable sigue valiendo lo que se dijo', () => {
    const conDos = hacer(dentro, avanzar(2), avanzar(2));
    expect(loQueCuenta(conDos, avanzar(2))).toEqual(['`val` vale 2, y el núcleo duerme al hilo 2.']);
    const libre = hacer(conDos, avanzar(1), avanzar(1), avanzar(1));
    expect(loQueCuenta(libre, avanzar(2))).toEqual([
      'El hilo 2 pide dormirse si `val` vale 2. El núcleo mira, ve 0 y no lo duerme.',
    ]);
    expect(hacer(libre, avanzar(2)).maquina.dormidos).toEqual([]);
  });

  it('cuenta las llamadas, y sin competencia no hace ninguna', () => {
    expect(piloto(empezar(mutexConFutex(1), 'en-orden', null, true)).cuentas).toEqual({
      entradas: [1],
      relecturas: 0,
      llamadas: 0,
    });
    expect(piloto(dentro).cuentas).toEqual({ entradas: [1, 2], relecturas: 0, llamadas: 3 });
    expect(piloto(empezar(mutexConFutex(2))).cuentas).toEqual({ entradas: [], relecturas: 0, llamadas: 0 });
  });

  it('despierta por orden de llegada', () => {
    const tres = hacer(empezar(mutexConFutex(3)), avanzar(1), ...[3, 3, 3, 2, 2].map(avanzar));
    expect(tres.maquina.dormidos.map(({ hilo }) => hilo)).toEqual([3, 2]);
    const avisa = hacer(tres, avanzar(1), avanzar(1), avanzar(1));
    expect(motor.reducir(avisa, avanzar(1)).sucesos[0]).toEqual({ tipo: 'avisa', hilo: 1, en: 'val', a: 3 });
  });
});

describe('las operaciones indivisibles', () => {
  it('se cuentan con lo que había y lo que queda', () => {
    expect(loQueCuenta(empezar(conTurno(2)), avanzar(2))).toEqual([
      'El hilo 2 encuentra 0 en `siguiente` y deja 1. Lo que había va a `r1`.',
    ]);
    const dentro = hacer(empezar(mutexConFutex(2)), avanzar(1));
    expect(loQueCuenta(empezar(mutexConFutex(2)), avanzar(1))[0]).toBe(
      'El hilo 1 encuentra 0 en `val`, como esperaba, y deja 1. Lo que había va a `r1`.',
    );
    expect(loQueCuenta(dentro, avanzar(2))).toEqual([
      'El hilo 2 esperaba 0 en `val` y encuentra 1. No escribe nada y se guarda el 1 en `r1`.',
    ]);
    expect(hacer(dentro, avanzar(2)).maquina.memoria).toEqual({ val: 1 });
  });

  it('cada salida de un cerrojo con turno la releen todos los que esperan', () => {
    const cola = hacer(empezar(conTurno(4), 'en-orden', null, true), ...[1, 2, 3, 4, 1, 1].map(avanzar));
    expect(loQueCuenta(cola, avanzar(1))[0]).toBe(
      'El hilo 1 escribe 1 en `atendiendo`. Los hilos 2, 3 y 4 daban vueltas leyéndola y tienen que traerla otra vez.',
    );
    expect(hacer(cola, avanzar(1)).cuentas).toEqual({ entradas: [1], relecturas: 3, llamadas: 0 });
  });

  it('con `exchange`, quien espera no relee: escribe en cada vuelta', () => {
    const uno = hacer(empezar(giratorio(3), 'en-orden', null, true), avanzar(1), avanzar(1));
    expect(loQueCuenta(uno, avanzar(1))[0]).toBe(
      'El hilo 1 escribe 0 en `echado`. Los hilos 2 y 3 daban vueltas con ella, escribiendo en cada una.',
    );
    expect(hacer(uno, avanzar(1)).cuentas).toEqual({ entradas: [1], relecturas: 0, llamadas: 0 });
  });
});

describe('el piloto', () => {
  it('no busca nada donde se llevan cuentas', () => {
    const contando = empezar(conTurno(2), 'en-orden', null, true);
    const { estado, sucesos } = motor.reducir(contando, { tipo: 'buscar', meta: 'atasco' });
    expect(estado).toBe(contando);
    expect(contar(sucesos)).toEqual(['Aquí se cuentan cosas y no se busca nada.']);
  });

  it('va a lo que se busca por el camino más corto', () => {
    const inicial = empezar(comprobar, 'en-orden', 'dos-dentro');
    const [uno, dos, tres] = [1, 2, 3].map((pasos) => {
      let estado = inicial;
      for (let paso = 0; paso < pasos; paso += 1) {
        const accion = motor.siguiente(estado);
        if (accion !== null) estado = motor.reducir(estado, accion).estado;
      }
      return estado.maquina.hilos.map(({ linea }) => linea);
    });
    expect([uno, dos, tres]).toEqual([
      [2, 1],
      [2, 2],
      [3, 2],
    ]);
  });

  it('si no busca nada, avanza el más atrasado, y antes de vaciar un búfer', () => {
    const estado = hacer(empezar(peterson('acq_rel'), 'x86'), avanzar(1), avanzar(1));
    expect(motor.siguiente(estado)).toEqual(avanzar(2));
    expect(motor.alternativas?.(estado)).toEqual([avanzar(1), avanzar(2), vaciar(1)]);
  });

  it('acaba todos los hilos y todas las escrituras', () => {
    const { maquina } = piloto(empezar(peterson('acq_rel'), 'x86'));
    expect(maquina.hilos).toMatchObject([
      { linea: 6, bufer: [] },
      { linea: 6, bufer: [] },
    ]);
  });

  it('cambia de objetivo cuando lo pide el lector', () => {
    const inicial = empezar(dosCerrojos(false));
    expect(loQueCuenta(inicial, { tipo: 'buscar', meta: 'atasco' })).toEqual([
      'Desde ahora el piloto va por el camino más corto a que todos se queden esperando para siempre.',
    ]);
    const buscando = hacer(inicial, { tipo: 'buscar', meta: 'atasco' });
    expect(rechazo(buscando, { tipo: 'buscar', meta: 'atasco' })).toBe('Ya se estaba buscando eso.');
    expect(loQueCuenta(buscando, { tipo: 'buscar', meta: null })).toEqual([
      'El piloto deja de buscar y hace avanzar al hilo más atrasado.',
    ]);
    expect(motor.reducir(piloto(buscando), avanzar(1)).sucesos).toMatchObject([{ tipo: 'no-procede' }]);
  });
});

describe('lo que no se puede hacer', () => {
  it('avanzar un hilo que no existe o que ya ha acabado', () => {
    expect(rechazo(empezar(comprobar), avanzar(3))).toBe('No hay ningún hilo 3.');
    expect(rechazo(empezar(comprobar), vaciar(0))).toBe('No hay ningún hilo 0.');
    expect(rechazo(piloto(empezar(comprobar)), avanzar(1))).toBe('El hilo 1 ya ha acabado.');
  });
});

describe('cómo se describe cada acción', () => {
  it.each<[string, Estado, Accion, string]>([
    ['una línea', empezar(comprobar), avanzar(1), 'El hilo 1 ejecuta `while (echado.load() != 0) {}`'],
    [
      'una línea con `if`, sin repetirlo',
      hacer(empezar(mutexConFutex(2)), avanzar(1), avanzar(2)),
      avanzar(2),
      'El hilo 2 ejecuta `r1 = val.exchange(2);`',
    ],
    ['salir', hacer(empezar(giratorio(2)), avanzar(1)), avanzar(1), 'El hilo 1 acaba lo que hace dentro'],
    [
      'un hilo parado',
      hacer(empezar(giratorio(2)), avanzar(1)),
      avanzar(2),
      'El hilo 2 no puede seguir: da vueltas leyendo 1 en `echado`',
    ],
    ['un hilo que no hay', empezar(comprobar), avanzar(9), 'El hilo 9 no puede seguir: ya ha acabado'],
    [
      'un búfer',
      hacer(empezar(peterson('acq_rel'), 'x86'), avanzar(2)),
      vaciar(2),
      'Llega a la memoria `quiere[2] = 1`, del hilo 2',
    ],
    ['un búfer vacío', empezar(comprobar), vaciar(1), 'Vaciar el búfer del hilo 1, que no tiene nada'],
    [
      'una búsqueda',
      empezar(comprobar),
      { tipo: 'buscar', meta: 'dos-dentro' },
      'Buscar que haya dos dentro a la vez',
    ],
    ['dejarlo', empezar(comprobar), { tipo: 'buscar', meta: null }, 'Dejar de buscar'],
  ])('%s', (_, estado, accion, texto) => {
    expect(motor.describir(accion, estado)).toBe(texto);
  });
});

describe('las piezas que señala cada suceso', () => {
  const senala = (estado: Estado, accion: Accion): readonly (readonly string[] | undefined)[] =>
    motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).piezas);

  it('el hilo, la variable y los que la releen, si cambia lo que hay en ella', () => {
    const gira = hacer(empezar(giratorio(2)), avanzar(1), avanzar(1));
    expect(senala(gira, avanzar(1))).toEqual([['hilo-1', 'lugar-echado', 'hilo-2'], ['hilo-1']]);
    expect(senala(empezar(panaderia(2)), avanzar(2))).toEqual([['hilo-2', 'lugar-eligiendo-2']]);
    expect(senala(empezar(mutexConFutex(2)), avanzar(1))).toEqual([
      ['hilo-1', 'lugar-val'],
      ['hilo-1', 'dentro'],
    ]);
  });

  it('no la variable que solo se lee, ni la que se queda como estaba', () => {
    const eligiendo = hacer(empezar(panaderia(2)), avanzar(2));
    expect(senala(eligiendo, avanzar(2))).toEqual([['hilo-2']]);
    expect(senala(empezar(comprobar), avanzar(1))).toEqual([['hilo-1']]);
    const losDosHanMirado = hacer(empezar(comprobar), avanzar(1), avanzar(2), avanzar(1));
    expect(senala(losDosHanMirado, avanzar(2))).toEqual([['hilo-2'], ['hilo-2', 'dentro']]);
    const conElCerrojoCogido = hacer(empezar(mutexConFutex(2)), avanzar(1));
    expect(senala(conElCerrojoCogido, avanzar(2))).toEqual([['hilo-2']]);
  });

  it('el búfer que se llena o se vacía y, cuando llega algo nuevo, la variable', () => {
    expect(senala(empezar(peterson('acq_rel'), 'x86'), avanzar(1))).toEqual([['hilo-1', 'hilo-1/bufer']]);
    const pendiente = hacer(empezar(peterson('acq_rel'), 'x86'), avanzar(1), avanzar(1));
    expect(senala(pendiente, vaciar(1))).toEqual([['hilo-1/bufer', 'lugar-quiere-1']]);
    const elMismoTurno = hacer(empezar(peterson('acq_rel'), 'x86'), avanzar(2), avanzar(2), vaciar(2));
    expect(elMismoTurno.maquina.memoria['turno']).toBe(1);
    expect(senala(elMismoTurno, vaciar(2))).toEqual([['hilo-2/bufer']]);
  });

  it('los cerrojos, los que duermen, el que despierta y el atasco', () => {
    const uno = hacer(empezar(dosCerrojos(false)), avanzar(1));
    expect(senala(uno, avanzar(2))).toEqual([['hilo-2', 'cerrojo-b'], ['meta-atasco']]);
    const vaADormir = hacer(empezar(esperarAviso(true)), avanzar(1), avanzar(1));
    expect(senala(vaADormir, avanzar(1))).toEqual([['hilo-1', 'dormidos', 'cerrojo-m']]);
    const dormido = hacer(empezar(esperarAviso(true)), ...[1, 1, 1, 2, 2].map(avanzar));
    expect(senala(dormido, avanzar(2))).toEqual([['hilo-2', 'hilo-1']]);
    const sinDormir = hacer(empezar(esperarAviso(false)), avanzar(2));
    expect(senala(sinDormir, avanzar(2))).toEqual([['hilo-2'], ['hilo-2']]);
  });

  it('de lo que señalan, todo ha cambiado', () => {
    for (const { configuracion, comparar } of escenas) {
      for (const una of comparar === undefined ? [configuracion] : [configuracion, comparar.configuracion]) {
        let estado = motor.iniciar(una);
        for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
          const { estado: despues, sucesos } = motor.reducir(estado, accion);
          const antes = estado;
          const iguales = sucesos
            .flatMap((suceso) => motor.narrar(suceso).piezas ?? [])
            .filter((id) => !haCambiado(motor.examinar(antes, id), motor.examinar(despues, id)));
          expect(iguales, `${una.algoritmo.nombre}: ${motor.describir(accion, estado)}`).toEqual([]);
          estado = despues;
        }
      }
    }
  });
});

describe('las comprobaciones de la mesa', () => {
  const PROPIOS = 'quien está dentro tiene los cerrojos que ha cogido';
  const DORMIDOS = 'un hilo dormido no avanza y no tiene nada pendiente en su búfer';

  it('fallan si el estado es imposible', () => {
    const dentro = hacer(empezar(dosCerrojos(true)), avanzar(1), avanzar(1));
    expect(seRompen(dentro)).toEqual([]);
    const robado: Estado = { ...dentro, maquina: { ...dentro.maquina, cerrojos: { a: 1, b: 2 } } };
    expect(seRompen(robado)).toEqual([PROPIOS]);
    const inicial = empezar(peterson('acq_rel'), 'x86');
    const [, segundo] = inicial.maquina.hilos;
    if (segundo === undefined) throw new Error('falta un hilo');
    const dormidoConBufer: Estado = {
      ...inicial,
      maquina: {
        ...inicial.maquina,
        dormidos: [{ hilo: 1, en: 'cv' }],
        hilos: [{ linea: 1, registros: {}, bufer: [{ lugar: 'turno', valor: 1 }] }, segundo],
      },
    };
    expect(seRompen(dormidoConBufer)).toEqual([DORMIDOS]);
  });

  it('se exigen según lo que promete el algoritmo con esa memoria', () => {
    const exigidas = (algoritmo: Algoritmo, memoria: Memoria): readonly string[] =>
      motor.invariantes
        .filter(({ exigible }) => exigible?.(empezar(algoritmo, memoria)) ?? true)
        .map(({ nombre }) => nombre);
    const [exclusion = '', avance = ''] = motor.invariantes.map(({ nombre }) => nombre);
    expect(exigidas(peterson(), 'x86')).toEqual(motor.invariantes.map(({ nombre }) => nombre));
    expect(exigidas(peterson('acq_rel'), 'x86')).not.toContain(exclusion);
    expect(exigidas(peterson('acq_rel'), 'en-orden')).toContain(exclusion);
    expect(exigidas(banderas, 'en-orden')).not.toContain(avance);
  });
});
