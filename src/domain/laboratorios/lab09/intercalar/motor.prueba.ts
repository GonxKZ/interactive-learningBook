import { describe, expect, it } from 'vitest';
import type { Ejecucion, Evento, IdEvento } from './grafo.ts';
import { motor } from './motor.ts';
import type { Regla } from './ordenes.ts';
import type { Instruccion, Programa } from './programa.ts';
import {
  bandera,
  cadena,
  cruzados,
  dosCerrojos,
  dosMiradas,
  EN_FILA,
  enMedioDeDos,
  mensaje,
  RELAJADO,
  releyendoLoSuyo,
  SINCRONIZADO,
  sumarSinAtomicos,
} from './programas.ts';
import type { Accion, Estado, Suceso } from './tipos.ts';

const empezar = (programa: Programa, regla: Regla = 'cpp', metas: readonly string[] = []): Estado =>
  motor.iniciar({ programa, regla, metas });

const avanzar = (hilo: number, con: IdEvento | null = null): Accion => ({ tipo: 'avanzar', hilo, con });
const linea = (hilo: number, numero: number): IdEvento => `hilo-${hilo}/linea-${numero}`;
const inicial = (variable: string): IdEvento => `variable-${variable}/inicial`;

/** Hace unas acciones y comprueba que todas cambian algo. */
function hacer(estado: Estado, ...acciones: readonly Accion[]): Estado {
  return acciones.reduce((actual, accion) => {
    const { estado: despues } = motor.reducir(actual, accion);
    expect(despues, motor.describir(accion, actual)).not.toBe(actual);
    return despues;
  }, estado);
}

const contar = (sucesos: readonly Suceso[]): readonly string[] =>
  sucesos.map((suceso) => motor.narrar(suceso).texto);

/** Lo que se cuenta al hacer una acción. */
const loQueCuenta = (estado: Estado, accion: Accion): readonly string[] =>
  contar(motor.reducir(estado, accion).sucesos);

/** Comprueba que una acción no cambia nada y devuelve por qué. */
function rechazo(estado: Estado, accion: Accion): string {
  const { estado: despues, sucesos } = motor.reducir(estado, accion);
  expect(despues).toBe(estado);
  expect(sucesos).toHaveLength(1);
  return contar(sucesos).join();
}

const HA_ESCRITO_LOS_DOS = hacer(empezar(dosMiradas), avanzar(1), avanzar(1));

describe('avanzar', () => {
  it('hace la única elección posible aunque no se diga cuál es', () => {
    expect(loQueCuenta(empezar(dosMiradas), avanzar(1))).toEqual(['El hilo 1 escribe 1 en `x`.']);
    expect(loQueCuenta(empezar(dosMiradas), avanzar(2))).toEqual([
      'El hilo 2 lee 0 en `x`, su valor inicial.',
    ]);
  });

  it('pide que se elija si una lectura puede devolver varios valores', () => {
    expect(rechazo(HA_ESCRITO_LOS_DOS, avanzar(2))).toBe(
      'La línea 1 del hilo 2 puede ir de 3 maneras. Elige con qué escritura.',
    );
    expect(motor.reducir(HA_ESCRITO_LOS_DOS, avanzar(2)).sucesos).toEqual([
      { tipo: 'hay-que-elegir', hilo: 2, linea: 1, valores: [2, 1, 0] },
    ]);
  });

  it('lee el valor elegido, y avisa si ya hay otros posteriores', () => {
    expect(loQueCuenta(HA_ESCRITO_LOS_DOS, avanzar(2, linea(1, 2)))).toEqual([
      'El hilo 2 lee 2 en `x`, que viene de la línea 2 del hilo 1.',
    ]);
    expect(loQueCuenta(HA_ESCRITO_LOS_DOS, avanzar(2, linea(1, 1)))).toEqual([
      'El hilo 2 lee 1 en `x`, que viene de la línea 1 del hilo 1. Ya hay escrituras posteriores, pero nada obliga a este hilo a haberse enterado.',
    ]);
  });

  it('dice qué registro cambia al leer, y ninguno si ya valía eso', () => {
    expect(motor.describir(avanzar(2, linea(1, 2)), HA_ESCRITO_LOS_DOS)).toBe(
      'El hilo 2 lee 2 en `x`, que viene de la línea 2 del hilo 1',
    );
    expect(motor.reducir(HA_ESCRITO_LOS_DOS, avanzar(2, linea(1, 2))).sucesos).toEqual([
      {
        tipo: 'lee',
        hilo: 2,
        linea: 1,
        variable: 'x',
        valor: 2,
        fuente: linea(1, 2),
        registro: 'r1',
        atrasada: false,
        sale: false,
      },
    ]);
    const sinRegistro: Programa = {
      variables: [{ nombre: 'x', atomica: true }],
      hilos: [[{ tipo: 'sumar', variable: 'x', operando: 1, orden: 'relaxed' }]],
    };
    expect(motor.reducir(empezar(sinRegistro), avanzar(1)).sucesos[0]).toMatchObject({ registro: null });
  });

  it('dice en qué orden queda una escritura que no va la última', () => {
    const programa: Programa = {
      variables: [{ nombre: 'x', atomica: true }],
      hilos: [
        [{ tipo: 'guardar', variable: 'x', valor: 1, orden: 'relaxed' }],
        [{ tipo: 'guardar', variable: 'x', valor: 2, orden: 'relaxed' }],
      ],
    };
    const estado = hacer(empezar(programa), avanzar(1));
    expect(motor.describir(avanzar(2, inicial('x')), estado)).toBe(
      'El hilo 2 escribe 2 en `x`, justo antes que la línea 1 del hilo 1',
    );
    expect(loQueCuenta(estado, avanzar(2, inicial('x')))).toEqual([
      'El hilo 2 escribe 2 en `x`. En el orden de `x` queda antes que la línea 1 del hilo 1, que ya estaba: nadie ha dicho todavía cuál fue primero.',
      'Todos los hilos han terminado.',
    ]);
  });

  it('cuenta con quién se sincroniza la lectura y cómo acaba la historia', () => {
    const publicado = hacer(empezar(bandera(SINCRONIZADO)), avanzar(1), avanzar(1));
    const { estado, sucesos } = motor.reducir(publicado, avanzar(2, linea(1, 2)));
    expect(contar(sucesos)).toEqual([
      'El hilo 2 lee 1 en `listo`, que viene de la línea 2 del hilo 1.',
      'La línea 2 del hilo 1 se sincroniza con la línea 1 del hilo 2: lo que el hilo 1 había hecho hasta ahí ocurre antes que lo que haga el hilo 2 a partir de aquí.',
    ]);
    expect(motor.narrar({ tipo: 'se-sincroniza', hilo: 2, linea: 1, con: linea(1, 2) }).piezas).toEqual([
      linea(1, 2),
      linea(2, 1),
    ]);
    expect(loQueCuenta(estado, avanzar(2))).toEqual([
      'El hilo 2 lee 42 en `datos`, que viene de la línea 1 del hilo 1.',
      'Todos los hilos han terminado: `r1 = 1`, `r2 = 42`.',
    ]);
  });

  it('no dibuja una flecha de sincronización dentro del mismo hilo', () => {
    const estado = hacer(empezar(releyendoLoSuyo), avanzar(1));
    expect(motor.reducir(estado, avanzar(1)).sucesos.map(({ tipo }) => tipo)).toEqual(['lee']);
  });

  it('se salta las líneas cuya condición no se cumple y lo dice', () => {
    expect(loQueCuenta(empezar(bandera(SINCRONIZADO)), avanzar(2))).toEqual([
      'El hilo 2 lee 0 en `listo`, su valor inicial.',
      'Como `r1` vale 0 y no 1, el hilo 2 se salta la línea 2.',
    ]);
  });

  it('cuenta una operación que lee y escribe de una vez', () => {
    const estado = hacer(empezar(enMedioDeDos(true)), avanzar(1), avanzar(1));
    const accion = avanzar(2, linea(1, 2));
    expect(motor.describir(accion, estado)).toBe(
      'El hilo 2 lee 1 en `turno`, que viene de la línea 2 del hilo 1, y escribe 2',
    );
    expect(loQueCuenta(estado, accion)).toEqual([
      'El hilo 2 lee 1 en `turno`, que viene de la línea 2 del hilo 1, y escribe 2 de una vez.',
    ]);
  });

  it('cuenta que un hilo pasa una valla', () => {
    const estado = hacer(empezar(cruzados(RELAJADO, 'seq_cst')), avanzar(1));
    expect(motor.describir(avanzar(1), estado)).toBe('El hilo 1 pasa la valla `seq_cst`');
    expect(loQueCuenta(estado, avanzar(1))).toEqual([
      'El hilo 1 pasa la valla `seq_cst`. No toca ninguna variable: cambia lo que valen las líneas que tiene alrededor.',
    ]);
  });

  it('dice que un bucle de espera sale con el valor que esperaba', () => {
    const programa: Programa = {
      variables: [{ nombre: 'x', atomica: true }],
      hilos: [
        [{ tipo: 'guardar', variable: 'x', valor: 1, orden: 'release' }],
        [{ tipo: 'esperar', variable: 'x', valor: 1, orden: 'acquire' }],
      ],
    };
    const estado = empezar(programa);
    expect(rechazo(estado, avanzar(2))).toBe(
      'El hilo 2 sigue en la línea 1, esperando a que cambie `x`. Haz avanzar a otro.',
    );
    expect(loQueCuenta(hacer(estado, avanzar(1)), avanzar(2))[0]).toBe(
      'El hilo 2 lee 1 en `x`, que viene de la línea 1 del hilo 1. Es lo que esperaba, y sale del bucle.',
    );
  });
});

describe('los cerrojos', () => {
  const tomado = hacer(empezar(dosCerrojos), avanzar(1));

  it('se toman y se sueltan', () => {
    expect(motor.describir(avanzar(1), empezar(dosCerrojos))).toBe('El hilo 1 toma `a`');
    expect(loQueCuenta(empezar(dosCerrojos), avanzar(1))).toEqual(['El hilo 1 toma el cerrojo `a`.']);
    const dentro = hacer(tomado, avanzar(1), avanzar(1), avanzar(1));
    expect(motor.describir(avanzar(1), dentro)).toBe('El hilo 1 suelta `b`');
    expect(motor.reducir(dentro, avanzar(1)).sucesos).toEqual([
      { tipo: 'suelta', hilo: 1, linea: 5, cerrojo: 'b', fuente: null },
    ]);
  });

  it('pueden dejar a los dos hilos esperando para siempre', () => {
    const { estado, sucesos } = motor.reducir(tomado, avanzar(2));
    expect(contar(sucesos)).toEqual([
      'El hilo 2 toma el cerrojo `b`.',
      'Nadie puede seguir: el hilo 1 espera al 2 y el hilo 2 espera al 1. Es un interbloqueo.',
    ]);
    expect(motor.alternativas?.(estado)).toEqual([]);
    expect(motor.siguiente(estado)).toBeNull();
    expect(rechazo(estado, avanzar(1))).toBe(
      'El hilo 1 sigue en la línea 2, esperando a que cambie `b`. Haz avanzar a otro.',
    );
  });
});

describe('esperar para siempre', () => {
  const x = [{ nombre: 'x', atomica: true }] as const;
  const guardar = (valor: number): Instruccion => ({
    tipo: 'guardar',
    variable: 'x',
    valor,
    orden: 'relaxed',
  });
  const unoYDos: Programa = {
    variables: x,
    hilos: [[guardar(1), guardar(2)], [{ tipo: 'esperar', variable: 'x', valor: 1, orden: 'relaxed' }]],
    observar: ['x'],
  };
  const VUELTAS =
    'Ya nadie va a cambiar nada: el hilo 2 no sale con lo último que hay en `x`. Si no lee otra cosa, dará vueltas para siempre.';

  it('avisa cuando el hilo que espera puede no salir nunca', () => {
    const antes = hacer(empezar(unoYDos), avanzar(1));
    expect(loQueCuenta(antes, avanzar(1))).toEqual(['El hilo 1 escribe 2 en `x`.', VUELTAS]);
    // Intercalando línea a línea no hay otra cosa que leer, y ahí se acaba.
    const enFila = hacer(empezar(unoYDos, 'sc'), avanzar(1));
    expect(loQueCuenta(enFila, avanzar(1))).toEqual([
      'El hilo 1 escribe 2 en `x`.',
      'Nadie puede seguir y queda algún hilo esperando.',
    ]);
  });

  it('no avisa si lo último lo deja salir ni si alguien puede cambiarlo todavía', () => {
    expect(loQueCuenta(empezar(unoYDos), avanzar(1))).toHaveLength(1);
    const alReves: Programa = { ...unoYDos, hilos: [[guardar(2), guardar(1)], unoYDos.hilos[1] ?? []] };
    expect(loQueCuenta(hacer(empezar(alReves), avanzar(1)), avanzar(1))).toHaveLength(1);
  });

  it('el piloto se para ahí si es lo que busca', () => {
    const girando = hacer(empezar(unoYDos, 'cpp', ['se quedan esperando']), avanzar(1), avanzar(1));
    expect(motor.siguiente(girando)).toBeNull();
    expect(motor.siguiente({ ...girando, metas: [] })).toEqual(avanzar(2, linea(1, 1)));
  });

  it('esperar un cerrojo que se llevó quien ya ha terminado no es un interbloqueo', () => {
    const cerrar = { tipo: 'bloquear', cerrojo: 'm' } as const;
    const sinSoltar: Programa = { variables: [], cerrojos: ['m'], hilos: [[cerrar], [cerrar]] };
    expect(loQueCuenta(empezar(sinSoltar), avanzar(1))).toEqual([
      'El hilo 1 toma el cerrojo `m`.',
      'Nadie puede seguir y queda algún hilo esperando.',
    ]);
  });

  it('si solo dos de los tres se esperan entre sí, dice cuáles', () => {
    const tomar = (cerrojo: string): Instruccion => ({ tipo: 'bloquear', cerrojo });
    const tres: Programa = {
      variables: [],
      cerrojos: ['a', 'b'],
      hilos: [[tomar('b')], [tomar('a'), tomar('b')], [tomar('b'), tomar('a')]],
    };
    expect(loQueCuenta(hacer(empezar(tres), avanzar(2)), avanzar(3)).at(-1)).toBe(
      'Nadie puede seguir: el hilo 2 espera al 3 y el hilo 3 espera al 2. Es un interbloqueo.',
    );
  });
});

describe('lo que no se puede', () => {
  it('tomar un cerrojo cuando lo tenía otro, que no es leer un valor', () => {
    const soltado = hacer(empezar(sumarSinAtomicos(true)), ...[1, 1, 1, 1].map((hilo) => avanzar(hilo)));
    expect(rechazo(soltado, avanzar(2, linea(1, 1)))).toBe(
      'El hilo 2 no puede tomar `m` ahí: entonces lo tenía el hilo 1.',
    );
    expect(rechazo(soltado, avanzar(2, inicial('m')))).toBe(
      'El hilo 2 no puede tomar `m` ahí. La línea 1 del hilo 1 lee y escribe de una vez, y entre las dos mitades no cabe otra escritura.',
    );
  });

  it('un hilo que no existe o que ha terminado', () => {
    expect(rechazo(empezar(dosMiradas), avanzar(0))).toBe('Este programa no tiene hilo 0.');
    expect(rechazo(empezar(dosMiradas), avanzar(3))).toBe('Este programa no tiene hilo 3.');
    expect(rechazo(HA_ESCRITO_LOS_DOS, avanzar(1))).toBe('El hilo 1 ya ha hecho todas sus líneas.');
  });

  it('volver a un valor anterior al que ya se ha visto', () => {
    const visto = hacer(HA_ESCRITO_LOS_DOS, avanzar(2, linea(1, 2)));
    expect(rechazo(visto, avanzar(2, linea(1, 1)))).toBe(
      'El hilo 2 no puede leer ese 1 en `x`. La línea 1 del hilo 2 va delante en este mismo hilo y ya ha llegado más allá en esa variable. Nadie vuelve a un valor anterior al que ya le consta.',
    );
  });

  it('meterse entre las dos mitades de una operación indivisible', () => {
    const programa: Programa = {
      variables: [{ nombre: 'x', atomica: true }],
      hilos: [
        [{ tipo: 'sumar', variable: 'x', operando: 1, orden: 'relaxed' }],
        [{ tipo: 'guardar', variable: 'x', valor: 5, orden: 'relaxed' }],
      ],
    };
    expect(rechazo(hacer(empezar(programa), avanzar(1)), avanzar(2, inicial('x')))).toBe(
      'El hilo 2 no puede poner su 5 en ese sitio de `x`. La línea 1 del hilo 1 lee y escribe de una vez, y entre las dos mitades no cabe otra escritura.',
    );
  });

  it('cerrar un círculo en la fila de las seq_cst', () => {
    const casi = hacer(empezar(cruzados(EN_FILA)), avanzar(1), avanzar(1), avanzar(2));
    expect(rechazo(casi, avanzar(2, inicial('x')))).toBe(
      'El hilo 2 no puede leer ese 0 en `x`. Las operaciones `seq_cst` tienen que caber en una sola fila, y así se cierra en círculo: la línea 1 del hilo 1 va antes que la línea 2 del hilo 1 porque así está escrito en su hilo; la línea 2 del hilo 1 va antes que la línea 1 del hilo 2 porque lee un valor que la otra sustituye; la línea 1 del hilo 2 va antes que la línea 2 del hilo 2 porque así está escrito en su hilo; la línea 2 del hilo 2 va antes que la línea 1 del hilo 1 porque lee un valor que la otra sustituye.',
    );
  });

  it('cerrar un círculo en una máquina, que lo cuenta con su nombre', () => {
    const casi = hacer(empezar(mensaje(RELAJADO), 'x86'), avanzar(1), avanzar(1), avanzar(2, linea(1, 2)));
    expect(rechazo(casi, avanzar(2, inicial('dato')))).toMatch(
      /^El hilo 2 no puede leer ese 0 en `dato`\. En x86-64 esto tiene que caber en una sola fila, y así/u,
    );
  });

  it('leer algo atrasado si los hilos solo se turnan', () => {
    const estado = hacer(empezar(dosMiradas, 'sc'), avanzar(1));
    expect(rechazo(estado, avanzar(2, inicial('x')))).toBe(
      'El hilo 2 no puede leer ese 0 en `x`. Aquí los hilos se turnan y todos ven la memoria al día: lo último es la línea 1 del hilo 1.',
    );
  });

  it('seguir después de una carrera', () => {
    const chocado = hacer(empezar(sumarSinAtomicos(false)), avanzar(1), avanzar(1), avanzar(2));
    expect(rechazo(chocado, avanzar(2))).toBe(
      'El programa tiene una carrera de datos. Lo que venga después no significa nada, así que aquí se para.',
    );
    expect(motor.describir(avanzar(2), chocado)).toBe('El hilo 2 no puede hacer eso ahora');
  });
});

describe('una carrera de datos', () => {
  const casi = hacer(empezar(sumarSinAtomicos(false)), avanzar(1), avanzar(1));

  it('se anuncia, señala las dos líneas y no cuenta ningún valor', () => {
    expect(motor.describir(avanzar(2), casi)).toBe('El hilo 2 toca `n` y choca con la línea 2 del hilo 1');
    const { sucesos } = motor.reducir(casi, avanzar(2));
    expect(sucesos).toEqual([{ tipo: 'carrera', primera: linea(1, 2), segunda: linea(2, 1), variable: 'n' }]);
    const [narracion] = sucesos.map((suceso) => motor.narrar(suceso));
    expect(narracion).toEqual({
      texto:
        'La línea 2 del hilo 1 y la línea 1 del hilo 2 tocan `n`, al menos una escribe y ninguna ocurre antes que la otra. Es una carrera de datos: para C++ el programa entero deja de significar algo, y la mesa deja de enseñar valores.',
      categoria: 'norma',
      piezas: ['carrera', linea(1, 2), linea(2, 1)],
    });
  });
});

describe('terminar', () => {
  const terminar = (hilo: number): Accion => ({ tipo: 'terminar', hilo });

  it('hace todas las líneas del hilo leyendo lo más reciente', () => {
    expect(motor.describir(terminar(2), HA_ESCRITO_LOS_DOS)).toBe('El hilo 2 hace todo lo que le queda');
    expect(loQueCuenta(HA_ESCRITO_LOS_DOS, terminar(2))).toEqual([
      'El hilo 2 lee 2 en `x`, que viene de la línea 2 del hilo 1.',
      'El hilo 2 lee 2 en `x`, que viene de la línea 2 del hilo 1.',
      'Todos los hilos han terminado: `r1 = 2`, `r2 = 2`.',
    ]);
    expect(hacer(HA_ESCRITO_LOS_DOS, terminar(2)).ejecucion.hilos[1]?.siguiente).toBe(2);
  });

  it('se para donde tenga que esperar', () => {
    const estado = hacer(empezar(dosCerrojos), avanzar(2));
    const { estado: despues, sucesos } = motor.reducir(estado, terminar(1));
    expect(despues.ejecucion.hilos[0]?.siguiente).toBe(1);
    expect(sucesos.map(({ tipo }) => tipo)).toEqual(['toma', 'acaba']);
  });

  it('explica por qué no puede empezar', () => {
    expect(rechazo(HA_ESCRITO_LOS_DOS, terminar(1))).toBe('El hilo 1 ya ha hecho todas sus líneas.');
  });
});

describe('el piloto', () => {
  /** Los finales a los que llega el piloto con unas metas. */
  function llegar(programa: Programa, metas: readonly string[]): readonly Accion[] {
    let estado = empezar(programa, 'cpp', metas);
    const camino: Accion[] = [];
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      camino.push(accion);
      estado = hacer(estado, accion);
    }
    return camino;
  }

  it('va al final que se le pide leyendo un solo valor atrasado', () => {
    expect(llegar(cruzados(SINCRONIZADO), ['r1 = 0, r2 = 0'])).toEqual([
      avanzar(1, inicial('x')),
      avanzar(1, inicial('y')),
      avanzar(2, inicial('y')),
      avanzar(2, inicial('x')),
    ]);
  });

  it('va al siguiente de la lista si el primero no puede salir, y se aparta solo en un paso', () => {
    expect(llegar(cruzados(EN_FILA), ['r1 = 0, r2 = 0', 'r1 = 0, r2 = 1'])).toEqual([
      avanzar(1, inicial('x')),
      avanzar(1, inicial('y')),
      avanzar(2, inicial('y')),
      avanzar(2, linea(1, 1)),
    ]);
  });

  it('sin metas, le toca al que menos ha hecho y lee lo más reciente', () => {
    expect(llegar(cruzados(SINCRONIZADO), []).map((accion) => accion.hilo)).toEqual([1, 2, 1, 2]);
    expect(llegar(cruzados(SINCRONIZADO), []).at(-1)).toEqual(avanzar(2, linea(1, 1)));
  });

  it('ofrece cada elección de cada hilo una sola vez', () => {
    expect(motor.alternativas?.(HA_ESCRITO_LOS_DOS)).toEqual([
      avanzar(2, linea(1, 2)),
      avanzar(2, linea(1, 1)),
      avanzar(2, inicial('x')),
    ]);
  });
});

describe('lo que siempre se cumple', () => {
  const estado = hacer(
    empezar(enMedioDeDos(true)),
    avanzar(1),
    avanzar(1),
    avanzar(2, linea(1, 2)),
    avanzar(3, linea(2, 1)),
    avanzar(3),
  );
  const incumplidos = (otro: Estado): readonly string[] =>
    motor.invariantes.filter(({ seCumple }) => !seCumple(otro)).map(({ nombre }) => nombre);
  const cambiar = (cambios: Partial<Ejecucion>): Estado => ({
    ...estado,
    ejecucion: { ...estado.ejecucion, ...cambios },
  });
  const conEvento = (id: IdEvento, cambios: Partial<Evento>): Estado =>
    cambiar({
      hilos: estado.ejecucion.hilos.map((hilo) => ({
        ...hilo,
        eventos: hilo.eventos.map((evento) => (evento.id === id ? { ...evento, ...cambios } : evento)),
      })),
    });

  it('no falla nada en una historia buena', () => {
    expect(incumplidos(estado)).toEqual([]);
  });

  it('nota que «ocurre antes» da la vuelta', () => {
    expect(incumplidos(conEvento(linea(1, 1), { reloj: [1, 0, 2] }))).toContain(
      '«ocurre antes» no da nunca la vuelta',
    );
  });

  it('nota que alguien vuelve a un valor viejo, pero no lo mira tras una carrera', () => {
    const viejo = conEvento(linea(3, 2), { fuente: inicial('datos'), leido: 0 });
    expect(incumplidos(viejo)).toEqual([
      'nadie vuelve a ver en una variable un valor anterior al que ya le consta',
    ]);
    const carrera = { primera: linea(1, 1), segunda: linea(3, 2), variable: 'datos' };
    expect(incumplidos({ ...viejo, ejecucion: { ...viejo.ejecucion, carrera } })).toEqual([
      'no hay carreras de datos',
    ]);
  });

  it('nota que algo se ha metido en una operación indivisible', () => {
    const modificaciones = {
      ...estado.ejecucion.modificaciones,
      turno: [inicial('turno'), linea(2, 1), linea(1, 2)],
    };
    expect(incumplidos(cambiar({ modificaciones }))).toContain(
      'lo que lee y escribe de una vez va justo detrás de lo que ha leído',
    );
  });

  it('nota que la fila de las seq_cst da la vuelta', () => {
    const cruzado = hacer(empezar(cruzados(EN_FILA)), avanzar(1), avanzar(1), avanzar(2), avanzar(2));
    const [uno, dos] = cruzado.ejecucion.hilos;
    if (uno === undefined || dos === undefined) throw new Error('faltan hilos');
    const eventos = dos.eventos.map((evento) =>
      evento.linea === 2 ? { ...evento, fuente: inicial('x'), leido: 0, reloj: [0, 2] } : evento,
    );
    const roto = { ...cruzado, ejecucion: { ...cruzado.ejecucion, hilos: [uno, { ...dos, eventos }] } };
    expect(incumplidos(roto)).toEqual(['lo que tiene que ir en una sola fila cabe en una sola fila']);
  });

  it('solo exige que no haya carreras a los programas que no las tienen', () => {
    const exigible = motor.invariantes.at(-1)?.exigible;
    expect(exigible?.(empezar(sumarSinAtomicos(false)))).toBe(false);
    expect(exigible?.(empezar(sumarSinAtomicos(true)))).toBe(true);
    expect(exigible?.(empezar(cadena('relaxed')))).toBe(false);
    expect(exigible?.(empezar(cadena('acquire')))).toBe(true);
  });

  it('no exige nada a un programa demasiado grande para mirarlo entero', () => {
    const sumas = Array.from({ length: 9 }, (): Instruccion => ({
      tipo: 'cargar',
      variable: 'x',
      registro: 'r',
      orden: 'relaxed',
    }));
    const enorme: Programa = {
      variables: [{ nombre: 'x', atomica: true }],
      hilos: [sumas, sumas, sumas, sumas, sumas],
    };
    expect(motor.invariantes.at(-1)?.exigible?.(empezar(enorme))).toBe(false);
  });
});
