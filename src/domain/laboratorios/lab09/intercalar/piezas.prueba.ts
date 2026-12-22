import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../nucleo/motor.ts';
import { CARRERA } from './ejecucion.ts';
import { explorar } from './exploracion.ts';
import type { IdEvento } from './grafo.ts';
import { motor } from './motor.ts';
import type { Regla } from './ordenes.ts';
import { examinar, finalesALaVista, idDeFinal, piezas } from './piezas.ts';
import type { Instruccion, Orden, Programa } from './programa.ts';
import {
  adelantados,
  bandera,
  cruzados,
  dekker,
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
import type { Accion, Estado } from './tipos.ts';

const linea = (hilo: number, numero: number): IdEvento => `hilo-${hilo}/linea-${numero}`;
const inicial = (variable: string): IdEvento => `variable-${variable}/inicial`;

/** El estado tras una lista de pasos `[hilo, con]`. */
function jugar(
  programa: Programa,
  pasos: readonly (readonly [number, IdEvento | null])[],
  regla: Regla = 'cpp',
): Estado {
  return pasos.reduce(
    (estado, [hilo, con]) => {
      const accion: Accion = { tipo: 'avanzar', hilo, con };
      const { estado: despues } = motor.reducir(estado, accion);
      expect(despues, motor.describir(accion, estado)).not.toBe(estado);
      return despues;
    },
    motor.iniciar({ programa, regla, metas: [] }),
  );
}

function mirar(estado: Estado, id: string): PiezaViva {
  const pieza = examinar(estado, id);
  if (pieza === null) throw new Error(`no hay ninguna pieza «${id}»`);
  return pieza;
}

const valor = (estado: Estado, id: string): string => mirar(estado, id).valor;

/** Los vínculos de una pieza como «matiz hacia». */
const vinculos = (estado: Estado, id: string): readonly string[] =>
  mirar(estado, id).relaciones.map(({ tipo, matiz, hacia }) => `${matiz ?? tipo} ${hacia}`);

const cifra = (estado: Estado, id: string, nombre: string): string | undefined =>
  mirar(estado, id).cifras?.find((una) => una.nombre === nombre)?.valor;

const PUBLICADO = jugar(bandera(SINCRONIZADO), [
  [1, null],
  [1, null],
  [2, linea(1, 2)],
]);

const CHOCADO = jugar(sumarSinAtomicos(false), [
  [1, null],
  [1, null],
  [2, null],
]);

/** Al hilo 2 le falta leer `x`, y todo es `seq_cst`. */
const CASI = jugar(cruzados(EN_FILA), [
  [1, null],
  [1, null],
  [2, null],
]);

describe('las piezas que hay', () => {
  it('son los hilos, las variables, los cerrojos y los finales', () => {
    expect(piezas(jugar(sumarSinAtomicos(true), []))).toEqual([
      'hilo-1',
      'hilo-2',
      'variable-n',
      'variable-m',
      'finales',
    ]);
  });

  it('con dos operaciones seq_cst aparece la fila, pero no en una máquina', () => {
    expect(piezas(CASI)).toContain('fila-seq-cst');
    expect(piezas(jugar(cruzados(EN_FILA), [], 'x86'))).not.toContain('fila-seq-cst');
    expect(examinar(jugar(cruzados(EN_FILA), [], 'x86'), 'fila-seq-cst')).toBeNull();
    const suelta: Programa = {
      variables: [{ nombre: 'x', atomica: true }],
      hilos: [[{ tipo: 'guardar', variable: 'x', valor: 1, orden: 'seq_cst' }]],
    };
    expect(piezas(jugar(suelta, []))).not.toContain('fila-seq-cst');
  });

  it('tras una carrera aparece la carrera', () => {
    expect(piezas(PUBLICADO)).not.toContain('carrera');
    expect(examinar(PUBLICADO, 'carrera')).toBeNull();
    expect(piezas(CHOCADO).at(-1)).toBe('carrera');
  });

  it.each([
    'hilo-0',
    'hilo-3',
    'hilo-1/linea-3',
    'hilo-3/linea-1',
    'hilo-1/registro-r2',
    'hilo-3/registro-r1',
    'hilo-1/sabe-z',
    'hilo-3/sabe-datos',
    'variable-z',
    'variable-z/inicial',
    'finales/r9-9',
    'nada',
    'un-hilo-1',
    'hilo-1/linea-1/mas',
    'una-variable-datos',
    'variable-datos/inicial/mas',
  ])('no hay ninguna pieza «%s»', (id) => {
    expect(examinar(PUBLICADO, id)).toBeNull();
  });
});

describe('un hilo', () => {
  it('dice cuánto lleva y de qué se compone', () => {
    expect(mirar(PUBLICADO, 'hilo-2')).toMatchObject({
      padre: null,
      nombre: 'Hilo 2',
      valor: 'Lleva 1 de 2 líneas',
      partes: [
        'hilo-2/linea-1',
        'hilo-2/linea-2',
        'hilo-2/registro-r1',
        'hilo-2/registro-r2',
        'hilo-2/sabe-datos',
        'hilo-2/sabe-listo',
      ],
    });
    expect(valor(PUBLICADO, 'hilo-1')).toBe('Ha terminado: 2 de 2 líneas');
  });

  it('dice si espera, si se ha parado por una carrera y si solo tiene una línea', () => {
    const tomado = jugar(sumarSinAtomicos(true), [[1, null]]);
    expect(valor(tomado, 'hilo-2')).toBe('Espera: lleva 0 de 4 líneas');
    expect(valor(tomado, 'hilo-1')).toBe('Lleva 1 de 4 líneas');
    expect(valor(CHOCADO, 'hilo-2')).toBe('Parado en 1 de 2 líneas, por la carrera');
    expect(valor(jugar(enMedioDeDos(true), []), 'hilo-2')).toBe('Lleva 0 de 1 línea');
  });

  it('enseña sus registros, vacíos hasta que lee algo', () => {
    expect(mirar(PUBLICADO, 'hilo-2/registro-r1')).toMatchObject({
      padre: 'hilo-2',
      nombre: '`r1`',
      valor: '1',
      explicacion: 'Una variable local del hilo 2. Ningún otro la ve.',
    });
    expect(valor(PUBLICADO, 'hilo-2/registro-r2')).toBe('Vacío');
    expect(valor(CHOCADO, 'hilo-1/registro-r1')).toBe('Sin valor');
  });
});

describe('lo que sabe un hilo de cada variable', () => {
  it('es el valor inicial hasta que lee, escribe o se sincroniza', () => {
    const publicado = jugar(bandera(SINCRONIZADO), [
      [1, null],
      [1, null],
    ]);
    expect(mirar(publicado, 'hilo-2/sabe-datos')).toMatchObject({
      padre: 'hilo-2',
      nombre: 'Lo que sabe el hilo 2 de `datos`',
      valor: 'El 0 inicial',
    });
    expect(valor(publicado, 'hilo-1/sabe-datos')).toBe('El 42 de la línea 1 del hilo 1');
  });

  it('con acquire se entera también del dato, y con relaxed solo de la bandera', () => {
    const leer = [
      [1, null],
      [1, null],
      [2, linea(1, 2)],
    ] as const;
    expect(valor(PUBLICADO, 'hilo-2/sabe-listo')).toBe('El 1 de la línea 2 del hilo 1');
    expect(valor(PUBLICADO, 'hilo-2/sabe-datos')).toBe('El 42 de la línea 1 del hilo 1');
    const relajado = jugar(bandera(RELAJADO), leer);
    expect(valor(relajado, 'hilo-2/sabe-listo')).toBe('El 1 de la línea 2 del hilo 1');
    expect(valor(relajado, 'hilo-2/sabe-datos')).toBe('El 0 inicial');
    expect(valor(CHOCADO, 'hilo-1/sabe-n')).toBe('Sin valor');
  });

  it('viaja en las escrituras: una suma lo pasa de mano en mano y un store lo pierde', () => {
    const conSuma = jugar(enMedioDeDos(true), [
      [1, null],
      [1, null],
      [2, linea(1, 2)],
    ]);
    expect(cifra(conSuma, linea(1, 2), 'Lleva consigo')).toBe('hilo 1 hasta la línea 2');
    expect(cifra(conSuma, linea(2, 1), 'Lleva consigo')).toBe('hilo 1 hasta la línea 2');
    expect(cifra(conSuma, linea(1, 1), 'Lleva consigo')).toBeUndefined();
    const conStore = jugar(enMedioDeDos(false), [
      [1, null],
      [1, null],
      [2, linea(1, 2)],
    ]);
    expect(cifra(conStore, linea(2, 1), 'Lleva consigo')).toBe('nada');
    expect(cifra(PUBLICADO, linea(2, 1), 'Lleva consigo')).toBeUndefined();
    expect(
      cifra(jugar(enMedioDeDos(true), [[2, null]], 'x86'), linea(2, 1), 'Lleva consigo'),
    ).toBeUndefined();
  });
});

describe('una línea', () => {
  it('dice lo que ha hecho, o que le toca, o que está pendiente', () => {
    expect(mirar(PUBLICADO, linea(1, 1))).toMatchObject({
      padre: 'hilo-1',
      nombre: 'Línea 1 del hilo 1',
      valor: 'Escribe 42',
    });
    expect(valor(PUBLICADO, linea(2, 1))).toBe('Lee 1');
    expect(valor(PUBLICADO, linea(2, 2))).toBe('Le toca');
    const vacio = jugar(bandera(SINCRONIZADO), []);
    expect(valor(vacio, linea(2, 1))).toBe('Le toca');
    expect(valor(vacio, linea(2, 2))).toBe('Pendiente');
    const sinVerla = jugar(bandera(SINCRONIZADO), [[2, null]]);
    expect(valor(sinVerla, linea(2, 2))).toBe('Saltada');
  });

  it('dice las dos mitades de una suma, y si se ha pasado una valla o tomado un cerrojo', () => {
    const suma = jugar(enMedioDeDos(true), [[2, null]]);
    expect(valor(suma, linea(2, 1))).toBe('Lee 0 y escribe 1');
    const valla = jugar(cruzados(RELAJADO, 'seq_cst'), [
      [1, null],
      [1, null],
    ]);
    expect(valor(valla, linea(1, 2))).toBe('Pasada');
    const cerrojo = jugar(sumarSinAtomicos(true), [
      [1, null],
      [1, null],
      [1, null],
      [1, null],
    ]);
    expect(valor(cerrojo, linea(1, 1))).toBe('Tomado');
    expect(valor(cerrojo, linea(1, 4))).toBe('Soltado');
  });

  it('no enseña ningún valor tras una carrera', () => {
    expect(valor(CHOCADO, linea(1, 1))).toBe('Sin valor');
    expect(valor(CHOCADO, linea(2, 1))).toBe('Sin valor');
    expect(valor(CHOCADO, linea(2, 2))).toBe('No llega a hacerse');
  });

  it('enseña su código, lo que promete su orden y lo que puede leer', () => {
    const escrito = jugar(dosMiradas, [
      [1, null],
      [1, null],
    ]);
    expect(mirar(escrito, linea(2, 1)).explicacion).toBe(
      '`r1 = x.load(memory_order_relaxed);`. `relaxed` garantiza que la operación no se parte y que todos ven las escrituras de esta variable en el mismo orden. De las demás variables no dice nada. Puede leer el 2 de la línea 2 del hilo 1, el 1 de la línea 1 del hilo 1 o el 0 inicial.',
    );
    expect(mirar(escrito, linea(2, 2)).explicacion).not.toContain('Puede leer');
    expect(mirar(escrito, linea(1, 1)).explicacion).not.toContain('Puede');
  });

  it('explica por qué no puede leer lo demás', () => {
    expect(mirar(CASI, linea(2, 2)).explicacion).toContain(
      'Puede leer el 1 de la línea 1 del hilo 1. No puede leer el 0 inicial. Las operaciones `seq_cst` tienen que caber en una sola fila',
    );
  });

  it('avisa de que va a chocar', () => {
    const casi = jugar(sumarSinAtomicos(false), [
      [1, null],
      [1, null],
    ]);
    expect(mirar(casi, linea(2, 1)).explicacion).toMatch(
      / Si avanza ahora, choca con la línea 2 del hilo 1 y hay una carrera de datos\.$/u,
    );
  });

  it('dice dónde puede quedar una escritura solo si hay varios sitios', () => {
    const dosEscriben: Programa = {
      variables: [{ nombre: 'x', atomica: true }],
      hilos: [
        [{ tipo: 'sumar', variable: 'x', operando: 1, orden: 'relaxed' }],
        [{ tipo: 'guardar', variable: 'x', valor: 7, orden: 'relaxed' }],
        [{ tipo: 'guardar', variable: 'x', valor: 9, orden: 'relaxed' }],
      ],
    };
    expect(mirar(jugar(dosEscriben, []), linea(2, 1)).explicacion).not.toContain('Su escritura');
    const sumado = jugar(dosEscriben, [[1, null]]);
    expect(mirar(sumado, linea(2, 1)).explicacion).toMatch(
      /nada\. No puede quedar justo después que el valor inicial de `x`\. La línea 1 del hilo 1 lee y escribe de una vez, y entre las dos mitades no cabe otra escritura\.$/u,
    );
    const escrito = jugar(dosEscriben, [
      [1, null],
      [3, linea(1, 1)],
    ]);
    expect(mirar(escrito, linea(2, 1)).explicacion).toContain(
      'Su escritura puede quedar en 2 sitios del orden de `x`. No puede quedar',
    );
  });

  it('dice si un cerrojo se puede tomar o hay que esperar', () => {
    expect(mirar(jugar(sumarSinAtomicos(true), []), linea(2, 1)).explicacion).toBe(
      '`m.lock();`. Tomar un cerrojo es una operación `acquire`: detrás de ella se ve todo lo que hizo quien lo soltó. El cerrojo está libre y lo puede tomar.',
    );
    const tomado = jugar(sumarSinAtomicos(true), [
      [1, null],
      [1, null],
      [1, null],
    ]);
    expect(mirar(tomado, linea(2, 1)).explicacion).toMatch(/ Está esperando a que cambie `m`\.$/u);
    expect(mirar(tomado, linea(1, 4)).explicacion).toBe(
      '`m.unlock();`. Soltar un cerrojo es una operación `release`: quien lo tome después verá todo lo hecho hasta aquí.',
    );
  });

  it.each<[Orden, string]>([
    ['acquire', 'La valla no cubre lo que haya hecho entre la lectura y ella.'],
    ['release', 'La valla no cubre lo que haga entre ella y la escritura.'],
    ['acq_rel', 'La valla no cubre lo que haya hecho entre la lectura y ella.'],
    ['acq_rel', 'La valla no cubre lo que haga entre ella y la escritura.'],
    ['acq_rel', 'No impide que una lectura de después devuelva un valor viejo.'],
    ['seq_cst', 'es la que separa una escritura de la lectura que viene detrás.'],
  ])('explica lo que hace una valla `%s`', (orden, frase) => {
    expect(mirar(jugar(cruzados(RELAJADO, orden), []), linea(1, 2)).explicacion).toContain(frase);
  });

  it('lo que se hace entre la valla y la escritura queda fuera de lo que publica', () => {
    // La valla no es un `store(release)`: con el `42` detrás de ella, quien vea la bandera choca con él.
    const publicar = (primero: Instruccion, ...resto: readonly Instruccion[]): Programa => ({
      ...bandera(RELAJADO),
      hilos: [[primero, ...resto], bandera(SINCRONIZADO).hilos[1] ?? []],
    });
    const dato: Instruccion = { tipo: 'guardar', variable: 'datos', valor: 42 };
    const valla: Instruccion = { tipo: 'valla', orden: 'release' };
    const levantar: Instruccion = { tipo: 'guardar', variable: 'listo', valor: 1, orden: 'relaxed' };
    const finales = (programa: Programa) => explorar(programa, 'cpp')?.finales;
    expect(finales(publicar(valla, dato, levantar))).toContain(CARRERA);
    expect(finales(publicar(dato, valla, levantar))).not.toContain(CARRERA);
  });

  it.each<[Orden, string]>([
    ['relaxed', 'De las demás variables no dice nada.'],
    ['acquire', '`acquire`: si lee lo que dejó una operación `release`'],
    ['release', '`release`: quien lea este valor con `acquire`'],
    ['acq_rel', '`acq_rel`: es `acquire` al leer y `release` al escribir.'],
    ['seq_cst', 'entra en una fila única'],
  ])('explica lo que promete una operación `%s`', (orden, frase) => {
    const suma: Instruccion = { tipo: 'sumar', variable: 'x', operando: 1, orden };
    const programa: Programa = { variables: [{ nombre: 'x', atomica: true }], hilos: [[suma]] };
    expect(mirar(jugar(programa, []), linea(1, 1)).explicacion).toContain(frase);
  });

  it('dice qué ocurre antes que ella y en qué se traduce', () => {
    expect(cifra(PUBLICADO, linea(2, 1), 'De otros hilos, ocurre antes')).toBe('hilo 1 hasta la línea 2');
    expect(cifra(PUBLICADO, linea(1, 2), 'De otros hilos, ocurre antes')).toBe('nada');
    expect(cifra(PUBLICADO, linea(2, 2), 'De otros hilos, ocurre antes')).toBeUndefined();
    expect(cifra(PUBLICADO, linea(2, 1), 'En x86-64')).toBe('`mov`');
    expect(cifra(PUBLICADO, linea(2, 1), 'En ARMv8')).toBe('`ldar`');
    const conValla = jugar(cruzados(RELAJADO, 'acq_rel'), []);
    expect(cifra(conValla, linea(1, 2), 'En x86-64')).toBe('ninguna instrucción');
    const enX86 = jugar(cruzados(EN_FILA), [[1, null]], 'x86');
    expect(cifra(enX86, linea(1, 1), 'De otros hilos, ocurre antes')).toBeUndefined();
    const tres = jugar(enMedioDeDos(true), [
      [1, null],
      [1, null],
      [2, linea(1, 2)],
      [3, linea(2, 1)],
    ]);
    expect(cifra(tres, linea(3, 1), 'De otros hilos, ocurre antes')).toBe('hilo 1 hasta la línea 2');
  });
});

describe('las flechas del grafo', () => {
  it('unen lo que se escribe con lo que se lee, y lo que se sincroniza', () => {
    expect(vinculos(PUBLICADO, linea(1, 1))).toEqual([`antes-en-el-programa ${linea(1, 2)}`]);
    expect(vinculos(PUBLICADO, linea(1, 2))).toEqual([
      `se-sincroniza-con ${linea(2, 1)}`,
      `lee-de ${linea(2, 1)}`,
    ]);
    expect(mirar(PUBLICADO, linea(1, 2)).relaciones.map(({ explicacion }) => explicacion)).toEqual([
      'Lo que el hilo 1 había hecho hasta aquí ocurre antes que lo que hace después el hilo 2.',
      'Le entrega el 1 que hay en `listo`.',
    ]);
    expect(vinculos(PUBLICADO, linea(2, 2))).toEqual([]);
  });

  it('ponen en fila las escrituras de una variable y las lecturas que se quedan atrás', () => {
    expect(vinculos(CASI, inicial('y'))).toEqual([
      `lee-de ${linea(1, 2)}`,
      `antes-en-la-variable ${linea(2, 1)}`,
    ]);
    expect(vinculos(CASI, linea(1, 2))).toEqual([`lee-antes-que ${linea(2, 1)}`]);
    expect(mirar(CASI, linea(1, 2)).relaciones[0]?.explicacion).toBe(
      'Ha leído un valor de `y` que la otra sustituye.',
    );
    expect(mirar(CASI, inicial('y')).relaciones[1]?.explicacion).toBe(
      'Las dos escriben en `y`, y todos los hilos ven esta primero.',
    );
  });

  it('una valla no toca ninguna variable, y solo va detrás y delante en su hilo', () => {
    const estado = jugar(cruzados(RELAJADO, 'seq_cst'), [
      [1, null],
      [1, null],
      [1, null],
    ]);
    expect(vinculos(estado, linea(1, 2))).toEqual([`antes-en-el-programa ${linea(1, 3)}`]);
  });

  it('tras una carrera solo queda lo que la explica', () => {
    expect(vinculos(CHOCADO, linea(1, 1))).toEqual([`antes-en-el-programa ${linea(1, 2)}`]);
    expect(vinculos(CHOCADO, linea(1, 2))).toEqual([`en-carrera-con ${linea(2, 1)}`]);
    expect(vinculos(CHOCADO, linea(2, 1))).toEqual([`en-carrera-con ${linea(1, 2)}`]);
    expect(mirar(CHOCADO, linea(2, 1)).relaciones[0]).toMatchObject({
      tipo: 'compite',
      explicacion: 'Tocan `n`, una de las dos escribe y nada las ordena.',
    });
    expect(vinculos(CHOCADO, 'variable-n')).toEqual([]);
    expect(vinculos(CHOCADO, inicial('n'))).toEqual([]);
    expect(mirar(CHOCADO, 'carrera')).toMatchObject({
      padre: null,
      valor: 'Entre la línea 2 del hilo 1 y la línea 1 del hilo 2',
      categoria: 'norma',
    });
    expect(vinculos(CHOCADO, 'carrera')).toEqual([`describe ${linea(1, 2)}`, `describe ${linea(2, 1)}`]);
    expect(mirar(CHOCADO, 'carrera').relaciones[0]?.explicacion).toBe(
      'Es uno de los dos accesos a `n` que nada ordena.',
    );
  });
});

describe('una variable', () => {
  it('enseña su última escritura y todas las demás en orden', () => {
    expect(mirar(PUBLICADO, 'variable-listo')).toMatchObject({
      padre: null,
      nombre: 'Variable `listo`',
      valor: '1',
      explicacion:
        'Una variable atómica. Todos los hilos ven sus escrituras en el mismo orden, aunque no a la vez.',
      partes: [inicial('listo')],
    });
    expect(cifra(PUBLICADO, 'variable-listo', 'Orden de sus escrituras')).toBe('0 → 1');
    expect(vinculos(PUBLICADO, 'variable-listo')).toEqual([`apunta ${linea(1, 2)}`]);
    expect(mirar(PUBLICADO, 'variable-datos').explicacion).toMatch(/^Una variable normal\./u);
    expect(mirar(PUBLICADO, inicial('datos'))).toMatchObject({
      padre: 'variable-datos',
      nombre: 'Valor inicial de `datos`',
      valor: '0',
    });
  });

  it('de un cerrojo dice si está libre o echado', () => {
    const libre = jugar(dosCerrojos, []);
    expect(mirar(libre, 'variable-a')).toMatchObject({ nombre: 'Cerrojo `a`', valor: 'Libre' });
    expect(mirar(libre, 'variable-a').explicacion).toMatch(/^Un `mutex`\./u);
    const tomado = jugar(dosCerrojos, [[1, null]]);
    expect(valor(tomado, 'variable-a')).toBe('Echado');
    expect(cifra(tomado, 'variable-a', 'Orden de sus escrituras')).toBe('Libre → Echado');
    expect(valor(tomado, inicial('a'))).toBe('Libre');
  });

  it('no vale nada tras una carrera', () => {
    expect(valor(CHOCADO, 'variable-n')).toBe('Sin valor');
    expect(cifra(CHOCADO, 'variable-n', 'Orden de sus escrituras')).toBe('Sin valor');
    expect(valor(CHOCADO, inicial('n'))).toBe('Sin valor');
  });
});

describe('la fila de las seq_cst', () => {
  it('crece con la historia', () => {
    expect(valor(jugar(cruzados(EN_FILA), []), 'fila-seq-cst')).toBe('Vacía');
    expect(valor(CASI, 'fila-seq-cst')).toBe('Línea 1 del hilo 1 → Línea 2 del hilo 1 → Línea 1 del hilo 2');
  });

  it('dice qué respeta según la regla: RC11 no cuenta todo lo que se lee', () => {
    const conRegla = (regla: Regla) => mirar(jugar(releyendoLoSuyo, [], regla), 'fila-seq-cst').explicacion;
    expect(conRegla('norma')).toContain('respeta el orden de cada hilo y todo lo que se ha leído.');
    expect(conRegla('cpp')).not.toContain('todo lo que se ha leído');
    expect(conRegla('cpp')).toContain('solo cuenta si sincroniza a los dos hilos');
  });

  it('es la de la regla con la que se juega', () => {
    const pasos = [
      [1, null],
      [1, linea(1, 1)],
      [2, null],
      [2, linea(2, 1)],
      [2, inicial('x')],
      [1, linea(2, 1)],
    ] as const;
    expect(valor(jugar(releyendoLoSuyo, pasos, 'norma'), 'fila-seq-cst')).toMatch(/^Línea 2 del hilo 2 →/u);
    expect(valor(jugar(releyendoLoSuyo, pasos, 'cpp'), 'fila-seq-cst')).toMatch(/^Línea 2 del hilo 1 →/u);
  });

  it('se vacía tras una carrera', () => {
    const conCarrera: Programa = {
      variables: [
        { nombre: 'x', atomica: true },
        { nombre: 'n', atomica: false },
      ],
      hilos: [
        [
          { tipo: 'guardar', variable: 'x', valor: 1, orden: 'seq_cst' },
          { tipo: 'guardar', variable: 'n', valor: 1 },
        ],
        [
          { tipo: 'cargar', variable: 'x', registro: 'r1', orden: 'seq_cst' },
          { tipo: 'guardar', variable: 'n', valor: 2 },
        ],
      ],
    };
    const casi = jugar(conCarrera, [
      [1, null],
      [1, null],
      [2, inicial('x')],
    ]);
    expect(valor(casi, 'fila-seq-cst')).toBe('Línea 1 del hilo 2 → Línea 1 del hilo 1');
    const { estado } = motor.reducir(casi, { tipo: 'avanzar', hilo: 2, con: null });
    expect(valor(estado, 'fila-seq-cst')).toBe('Vacía');
  });
});

describe('los finales', () => {
  it('tienen un identificador que se puede citar', () => {
    expect(idDeFinal('r1 = 0, r2 = 42')).toBe('finales/r1-0-r2-42');
    expect(idDeFinal('se quedan esperando')).toBe('finales/se-quedan-esperando');
  });

  it('son los del programa y los que tendría con todo en relaxed', () => {
    expect(finalesALaVista({ programa: cruzados(EN_FILA), regla: 'cpp' })).toEqual([
      'r1 = 0, r2 = 0',
      'r1 = 0, r2 = 1',
      'r1 = 1, r2 = 0',
      'r1 = 1, r2 = 1',
    ]);
    expect(finalesALaVista({ programa: dekker(EN_FILA), regla: 'cpp' })).toContain('carrera de datos');
    // Lo que impide aquí los dos ceros es la valla, así que hay que quitarla para verlos.
    expect(finalesALaVista({ programa: cruzados(RELAJADO, 'seq_cst'), regla: 'cpp' })).toContain(
      'r1 = 0, r2 = 0',
    );
  });

  it('dicen cuántos quedan', () => {
    const vacio = jugar(cruzados(EN_FILA), []);
    expect(mirar(vacio, 'finales')).toMatchObject({
      padre: null,
      valor: 'Quedan 3 posibles de 4',
      partes: ['finales/r1-0-r2-0', 'finales/r1-0-r2-1', 'finales/r1-1-r2-0', 'finales/r1-1-r2-1'],
    });
    expect(valor(CASI, 'finales')).toBe('Solo queda uno posible');
  });

  it('dicen cómo ha acabado la historia', () => {
    const acabado = jugar(cruzados(EN_FILA), [
      [1, null],
      [1, null],
      [2, null],
      [2, null],
    ]);
    expect(valor(acabado, 'finales')).toBe('Ha salido `r1 = 0, r2 = 1`');
    expect(mirar(acabado, 'finales/r1-0-r2-1')).toMatchObject({
      valor: 'Es lo que ha salido',
      explicacion: 'Esta historia ha acabado así.',
    });
    expect(valor(CHOCADO, 'finales')).toBe('Ha salido una carrera de datos');
    expect(mirar(CHOCADO, 'finales/carrera-de-datos').explicacion).toBe(
      'La historia ha topado con una carrera de datos, y ahí se acaba.',
    );
    const parados = jugar(dosCerrojos, [
      [1, null],
      [2, null],
    ]);
    expect(valor(parados, 'finales')).toBe('Se han quedado esperando');
    const sinRegistros: Programa = {
      variables: [{ nombre: 'x', atomica: true }],
      hilos: [[{ tipo: 'guardar', variable: 'x', valor: 1, orden: 'relaxed' }]],
    };
    const hecho = jugar(sinRegistros, [[1, null]]);
    expect(valor(hecho, 'finales')).toBe('Han terminado todos');
    expect(mirar(hecho, 'finales/terminan').nombre).toBe('Todos terminan');
  });

  it('dicen cuál se puede alcanzar todavía, a qué distancia, y cuál no', () => {
    expect(mirar(CASI, 'finales/r1-0-r2-1')).toMatchObject({
      padre: 'finales',
      nombre: '`r1 = 0, r2 = 1`',
      valor: 'Puede salir todavía',
      explicacion: 'Desde aquí se llega en un paso, como poco.',
    });
    expect(mirar(jugar(cruzados(EN_FILA), []), 'finales/r1-0-r2-1').explicacion).toBe(
      'Desde aquí se llega en 4 pasos, como poco.',
    );
    expect(mirar(CASI, 'finales/r1-1-r2-1')).toMatchObject({
      valor: 'Ya no puede salir',
      explicacion: 'El programa puede acabar así, pero no después de lo que ya ha pasado en esta historia.',
    });
    expect(mirar(CASI, 'finales/r1-0-r2-0')).toMatchObject({
      valor: 'No puede salir nunca',
      explicacion:
        'Con los órdenes elegidos no puede salir. Con todas las operaciones en `relaxed`, C++ sí dejaría que saliera. Por el camino más corto, la línea 2 del hilo 2 tendría que leer el 0 inicial en `x`. Las operaciones `seq_cst` tienen que caber en una sola fila, y así se cierra en círculo: la línea 1 del hilo 1 va antes que la línea 2 del hilo 1 porque así está escrito en su hilo; la línea 2 del hilo 1 va antes que la línea 1 del hilo 2 porque lee un valor que la otra sustituye; la línea 1 del hilo 2 va antes que la línea 2 del hilo 2 porque así está escrito en su hilo; la línea 2 del hilo 2 va antes que la línea 1 del hilo 1 porque lee un valor que la otra sustituye.',
    });
  });

  it('dicen qué lo impide en una máquina, con su nombre', () => {
    const impedido = (programa: Programa, regla: Regla, id: string): string =>
      mirar(jugar(programa, [], regla), id).explicacion;
    const ceros = impedido(cruzados(SINCRONIZADO), 'armv8', 'finales/r1-0-r2-0');
    expect(ceros).toMatch(/^En ARMv8 no puede salir\./u);
    expect(ceros).toContain('ARMv8 no cambia de orden un `stlr` y un `ldar`');
    expect(impedido(mensaje(RELAJADO), 'x86', 'finales/r1-1-r2-0')).toMatch(/^En x86-64 no puede salir\./u);
    expect(impedido(cruzados(RELAJADO), 'sc', 'finales/r1-0-r2-0')).toMatch(
      /^Intercalando línea a línea no puede salir\. .* lo último es la línea 1 del hilo \d\.$/u,
    );
    expect(impedido(releyendoLoSuyo, 'norma', 'finales/r1-1-r2-0-r3-1-r4-0')).toMatch(
      /^Con la fila `seq_cst` de la norma no puede salir\. .* lee ya el 1 de la línea 1 del hilo \d, que es posterior/u,
    );
  });

  it('si lo que no puede salir es una carrera, dicen qué ordena los dos accesos', () => {
    const publicar = (regla: Regla): string =>
      mirar(jugar(bandera(SINCRONIZADO), [], regla), 'finales/carrera-de-datos').explicacion;
    expect(publicar('cpp')).toBe(
      'Con los órdenes elegidos no puede salir. Con todas las operaciones en `relaxed`, C++ sí dejaría que saliera. Por el camino más corto, la línea 2 del hilo 2 chocaría con la línea 1 del hilo 1, pero aquí esa ya ha ocurrido: va delante de la línea 2 del hilo 1, y con esa se ha sincronizado la línea 1 del hilo 2.',
    );
    expect(publicar('x86')).toBe(
      'Las carreras de datos son cosa del lenguaje. Con esta regla, cualquier acceso devuelve algún valor.',
    );
  });

  it('en ARMv8 avisan de que falta alguno si dos hilos leen y después escriben', () => {
    const avisa = (programa: Programa, regla: Regla): boolean =>
      mirar(jugar(programa, [], regla), 'finales').explicacion.includes(
        'ARMv8 puede dar además algún final en el que una lectura espera a una escritura posterior. Esta mesa no los enseña.',
      );
    expect(avisa(adelantados(RELAJADO), 'armv8')).toBe(true);
    expect(avisa(adelantados(SINCRONIZADO), 'armv8')).toBe(false);
    expect(avisa(adelantados(RELAJADO), 'cpp')).toBe(false);
    expect(avisa(cruzados(RELAJADO), 'armv8')).toBe(false);
    expect(avisa(enMedioDeDos(true), 'armv8')).toBe(false);
  });

  it('cuentan también quedarse dando vueltas, aunque todavía se pueda salir', () => {
    const programa: Programa = {
      variables: [{ nombre: 'x', atomica: true }],
      hilos: [
        [
          { tipo: 'guardar', variable: 'x', valor: 1, orden: 'relaxed' },
          { tipo: 'guardar', variable: 'x', valor: 2, orden: 'relaxed' },
        ],
        [{ tipo: 'esperar', variable: 'x', valor: 1, orden: 'relaxed' }],
      ],
      observar: ['x'],
    };
    const girando = jugar(programa, [
      [1, null],
      [1, null],
    ]);
    expect(mirar(girando, 'finales/se-quedan-esperando')).toMatchObject({
      valor: 'Puede salir todavía',
      explicacion:
        'Basta con no leer nunca otra cosa que lo último: con ese valor no se sale, y ya nadie lo va a cambiar.',
    });
    expect(valor(girando, 'finales')).toBe('Quedan 2 posibles de 2');
    const haSalido = jugar(programa, [
      [1, null],
      [1, null],
      [2, linea(1, 1)],
    ]);
    expect(valor(haSalido, 'finales/se-quedan-esperando')).toBe('Ya no puede salir');
  });

  it('dicen quién lo permite', () => {
    const { cifras } = mirar(jugar(cruzados(SINCRONIZADO), []), 'finales/r1-0-r2-0');
    expect(cifras?.map(({ nombre, valor: suyo, categoria }) => [nombre, suyo, categoria])).toEqual([
      ['En C++ (RC11)', 'puede salir', 'norma'],
      ['Con la fila `seq_cst` de la norma', 'puede salir', 'norma'],
      ['Intercalando línea a línea', 'no sale nunca', 'abi'],
      ['En x86-64', 'puede salir', 'abi'],
      ['En ARMv8', 'no sale nunca', 'abi'],
    ]);
  });

  it('se callan si el programa es demasiado grande para mirarlo entero', () => {
    const lecturas = Array.from({ length: 9 }, (): Instruccion => ({
      tipo: 'cargar',
      variable: 'x',
      registro: 'r',
      orden: 'relaxed',
    }));
    const enorme = jugar(
      { variables: [{ nombre: 'x', atomica: true }], hilos: Array.from({ length: 5 }, () => lecturas) },
      [],
    );
    expect(mirar(enorme, 'finales')).toMatchObject({
      valor: 'Son demasiadas historias para mirarlas todas',
      partes: [],
    });
  });
});
