import { describe, expect, test } from 'vitest';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import registrado, { camposDeBits } from './instrumento.ts';
import type { Accion, Configuracion, Estado, Suceso } from './instrumento.ts';
import { leer } from './palabra.ts';

const { motor, escenarios, ficha } = camposDeBits;

function escena(id: string): (typeof escenarios)[number] {
  const encontrada = escenarios.find((candidata) => candidata.id === id);
  if (encontrada === undefined) throw new Error(`no hay ninguna escena ${id}`);
  return encontrada;
}

interface Hecho {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}
const dar = (estado: Estado, ...acciones: readonly Accion[]): Hecho =>
  acciones.reduce<Hecho>((hecho, accion) => motor.reducir(hecho.estado, accion), { estado, sucesos: [] });
const hilos = (...orden: readonly number[]): readonly Accion[] =>
  orden.map((hilo) => ({ tipo: 'avanzar', hilo }));
const contar = ({ sucesos }: Hecho): string => sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');

function valor(estado: Estado, nombre: string): number {
  const campo = estado.campos.find((candidato) => candidato.nombre === nombre);
  if (campo === undefined) throw new Error(`no hay ningún campo ${nombre}`);
  return leer(estado.memoria[campo.palabra] ?? 0, campo);
}

function pieza(estado: Estado, id: string): PiezaViva {
  const encontrada = motor.examinar(estado, id);
  if (encontrada === null) throw new Error(`no existe ${id}`);
  return encontrada;
}

function sola(configuracion: Configuracion): Estado {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    estado = motor.reducir(estado, accion).estado;
  return estado;
}

const UNO = escena('cambiar-un-campo').configuracion;
const DOS = escena('dos-hilos').configuracion;

test('se registra con su ficha', () => {
  expect(registrado.ficha).toBe(ficha);
  expect(ficha.id).toBe('ins-campos-de-bits');
  expect(motor.id).toBe(ficha.id);
});

describe('cambiar un campo', () => {
  const inicial = motor.iniciar(UNO);

  test('empieza con los tres campos del capítulo en la memoria', () => {
    expect(inicial.memoria).toEqual([0x18d]);
    expect(inicial.accesos).toBe(0);
  });

  test('trae la palabra, vacía los bits del campo, coloca los nuevos y la guarda', () => {
    const registros = [1, 2, 3, 4].map(
      (pasos) => dar(inicial, ...hilos(...Array.from({ length: pasos }, () => 0))).estado.hilos[0]?.registro,
    );
    expect(registros).toEqual([0x18d, 0x105, 0x14d, 0x14d]);
  });

  test('la memoria no cambia hasta el último paso', () => {
    expect(dar(inicial, ...hilos(0, 0, 0)).estado.memoria).toEqual([0x18d]);
    expect(dar(inicial, ...hilos(0, 0, 0, 0)).estado.memoria).toEqual([0x14d]);
  });

  test('los otros dos campos quedan como estaban', () => {
    const estado = sola(UNO);
    expect(['x', 'y', 'z'].map((nombre) => valor(estado, nombre))).toEqual([5, 9, 1]);
  });

  test('son dos accesos a la memoria, una lectura y una escritura', () => {
    expect(sola(UNO).accesos).toBe(2);
  });

  test('cuando ha terminado, avanzar no hace nada y lo dice', () => {
    const estado = sola(UNO);
    const hecho = dar(estado, { tipo: 'avanzar', hilo: 0 });
    expect(hecho.estado).toBe(estado);
    expect(contar(hecho)).toMatch(/ya ha terminado/);
    expect(motor.siguiente(estado)).toBeNull();
    expect(motor.alternativas?.(estado)).toEqual([]);
  });

  test.each([-1, 1, 0.5])('el hilo %d no existe y lo dice', (hilo) => {
    const hecho = dar(inicial, { tipo: 'avanzar', hilo });
    expect(hecho.estado).toBe(inicial);
    expect(contar(hecho)).toMatch(/no hay ningún hilo/iu);
  });
});

describe('sumar hasta que no cabe', () => {
  test('da la vuelta y el vecino no se entera', () => {
    const estado = sola(escena('dar-la-vuelta').configuracion);
    expect(estado.campos.map(({ nombre }) => valor(estado, nombre))).toEqual([0, 17, 1]);
  });
});

describe('dos hilos con dos campos de la misma palabra', () => {
  const inicial = motor.iniciar(DOS);
  const acabar = (...orden: readonly number[]): readonly number[] => {
    const { estado } = dar(inicial, ...hilos(...orden));
    expect(motor.siguiente(estado)).toBeNull();
    return [valor(estado, 'par'), valor(estado, 'vueltas')];
  };

  test('uno detrás de otro, las dos escrituras quedan', () => {
    expect(acabar(0, 0, 0, 0, 1, 1, 1, 1)).toEqual([1, 42]);
    expect(acabar(1, 1, 1, 1, 0, 0, 0, 0)).toEqual([1, 42]);
  });

  test('si los dos traen la palabra antes de guardar, se pierde la del que guarda primero', () => {
    expect(acabar(0, 1, 0, 0, 0, 1, 1, 1)).toEqual([0, 42]);
    expect(acabar(0, 1, 1, 1, 1, 0, 0, 0)).toEqual([1, 41]);
  });

  test('la narración dice qué campo se ha llevado por delante', () => {
    const hecho = dar(inicial, ...hilos(0, 1, 0, 0, 0, 1, 1, 1));
    expect(contar(hecho)).toMatch(/`par`.+1.+0/u);
    expect(motor.narrar(hecho.sucesos[0] ?? { tipo: 'no-existe' }).piezas).toContain('memoria/palabra-0/par');
  });

  test('la simulación alterna los hilos y pierde una', () => {
    const estado = sola(DOS);
    expect([valor(estado, 'par'), valor(estado, 'vueltas')]).toEqual([0, 42]);
  });

  test('mientras quede algo, se puede elegir cualquiera de los que no han acabado', () => {
    expect(motor.alternativas?.(inicial)).toEqual(hilos(0, 1));
    expect(motor.alternativas?.(dar(inicial, ...hilos(0, 0, 0, 0)).estado)).toEqual(hilos(1));
  });

  test('con un campo de cero bits en medio no se pierde nada, en ningún orden', () => {
    const { comparar } = escena('separados');
    if (comparar === undefined) throw new Error('falta la otra mitad');
    const estado = sola(comparar.configuracion);
    expect(estado.memoria).toHaveLength(2);
    expect([valor(estado, 'par'), valor(estado, 'vueltas')]).toEqual([1, 42]);
  });
});

describe('poner un valor a mano', () => {
  const inicial = motor.iniciar(escena('libre').configuracion);

  test('cambia solo ese campo', () => {
    const { estado } = dar(inicial, { tipo: 'poner', campo: 'y', valor: 30 });
    expect(['x', 'y', 'z'].map((nombre) => valor(estado, nombre))).toEqual([5, 30, 1]);
  });

  test('si no cabe, guarda lo que queda al quitar los bits de más y lo dice', () => {
    const hecho = dar(inicial, { tipo: 'poner', campo: 'x', valor: 13 });
    expect(valor(hecho.estado, 'x')).toBe(5);
    expect(contar(hecho)).toMatch(/13 no cabe.+del 0 al 7.+queda un 5/u);
  });

  const poner = (campo: string, cuanto: number): Accion => ({ tipo: 'poner', campo, valor: cuanto });
  const exigidos = (estado: Estado): readonly string[] =>
    motor.invariantes.filter(({ exigible }) => exigible?.(estado) ?? true).map(({ nombre }) => nombre);

  test('da tiempo a poner los tres campos y a ver acabar al hilo', () => {
    const jugada = [poner('x', 1), poner('y', 2), poner('z', 0), ...hilos(0, 0, 0, 0)];
    expect(escena('libre').horizonte).toBeGreaterThan(jugada.length);
  });

  test('si el hilo ya tenía la palabra, al guardarla borra lo que has puesto, y no habla de otro hilo', () => {
    const hecho = dar(inicial, ...hilos(0), poner('x', 3), ...hilos(0, 0, 0));
    expect(valor(hecho.estado, 'x')).toBe(5);
    expect(contar(hecho)).toMatch(/`x` valía 3 y vuelve a valer 5\. Se ha perdido lo que se había escrito/u);
    expect(contar(hecho)).not.toMatch(/otro hilo/u);
  });

  test('si su campo ya valía lo que guarda, solo nombra el que se ha llevado por delante', () => {
    const hecho = dar(inicial, poner('z', 0), ...hilos(0, 0), poner('x', -1), ...hilos(0, 0));
    expect(contar(hecho)).toMatch(/`x` valía 7 y vuelve a valer 5/u);
    expect(motor.narrar(hecho.sucesos[0] ?? { tipo: 'no-existe' }).piezas).toEqual([
      'hilo-0',
      'memoria/palabra-0/x',
    ]);
  });

  test('si cambias tú el campo del hilo, ya no se le exige que encuentre lo que escribió', () => {
    const despues = dar(inicial, ...hilos(0, 0, 0, 0)).estado;
    expect(exigidos(despues)).toHaveLength(2);
    expect(exigidos(dar(despues, poner('z', 1)).estado)).toEqual(['ningún campo se sale de su palabra']);
  });

  // `d.x = -1` compila con GCC y con Clang, y deja un 7.
  test.each([
    [-1, 7],
    [-2, 6],
    [8, 0],
    [2 ** 40, 0],
    [2n ** 70n + 3n, 3],
  ])('como en C, un %s en tres bits se queda en %i', (pedido, queda) => {
    const { estado } = dar(inicial, { tipo: 'poner', campo: 'x', valor: pedido });
    expect(['x', 'y', 'z'].map((nombre) => valor(estado, nombre))).toEqual([queda, 17, 1]);
  });

  test('un número negativo tampoco cabe, y se dice igual', () => {
    const accion: Accion = { tipo: 'poner', campo: 'x', valor: -1 };
    expect(contar(dar(inicial, accion))).toMatch(/^El −1 no cabe en 3 bits.+del 0 al 7.+queda un 7\.$/u);
    expect(motor.describir(accion, inicial)).toBe('Poner `x` a −1');
  });

  test.each([1.5, Number.NaN, Infinity])('%d no se puede poner', (malo) => {
    const hecho = dar(inicial, { tipo: 'poner', campo: 'x', valor: malo });
    expect(hecho.estado).toBe(inicial);
    expect(contar(hecho)).toBe('Aquí solo van números enteros.');
  });

  test('un campo que no existe se dice', () => {
    const hecho = dar(inicial, { tipo: 'poner', campo: 'w', valor: 1 });
    expect(hecho.estado).toBe(inicial);
    expect(contar(hecho)).toMatch(/ningún campo/u);
  });
});

describe('las piezas', () => {
  test('la memoria contiene palabras, y las palabras, campos', () => {
    const estado = motor.iniciar(DOS);
    expect(motor.piezas(estado)).toEqual(['memoria', 'hilo-0', 'hilo-1']);
    expect(pieza(estado, 'memoria').partes).toEqual(['memoria/palabra-0']);
    expect(pieza(estado, 'memoria/palabra-0').partes).toEqual([
      'memoria/palabra-0/par',
      'memoria/palabra-0/vueltas',
    ]);
    expect(pieza(estado, 'memoria/palabra-0/par').padre).toBe('memoria/palabra-0');
  });

  test('la palabra enseña sus bytes en el orden en que están', () => {
    expect(pieza(motor.iniciar(UNO), 'memoria/palabra-0').valor).toMatch(/8d 01 00 00/u);
  });

  test('un campo dice sus bits, su valor y quién va a escribirlo', () => {
    const y = pieza(motor.iniciar(UNO), 'memoria/palabra-0/y');
    expect(y.valor).toMatch(/17/u);
    expect(y.explicacion).toMatch(/bits 3 a 7/u);
    expect(pieza(motor.iniciar(UNO), 'memoria/palabra-0/z').explicacion).toMatch(/bit 8/u);
    expect(pieza(motor.iniciar(UNO), 'hilo-0').relaciones.map(({ hacia }) => hacia)).toContain(
      'memoria/palabra-0/y',
    );
  });

  test('el registro aparece vacío y luego con la copia que se ha traído', () => {
    const inicial = motor.iniciar(UNO);
    expect(pieza(inicial, 'hilo-0/registro').valor).toMatch(/vacío/u);
    const { estado } = dar(inicial, ...hilos(0));
    expect(pieza(estado, 'hilo-0/registro').valor).toMatch(/8d 01 00 00/u);
    expect(pieza(estado, 'hilo-0/registro').relaciones[0]).toMatchObject({
      tipo: 'copia',
      hacia: 'memoria/palabra-0',
    });
  });

  test.each(['', 'hilo-7', 'hilo-0/otro', 'memoria/palabra-3', 'memoria/palabra-0/w'])(
    '«%s» no existe',
    (id) => {
      expect(motor.examinar(motor.iniciar(DOS), id)).toBeNull();
    },
  );
});

test('cada acción se describe antes de hacerla', () => {
  const inicial = motor.iniciar(DOS);
  const pasos = [0, 1, 2, 3, 4].map((hechos) => {
    const { estado } = dar(inicial, ...hilos(...Array.from({ length: hechos }, () => 1)));
    return motor.describir({ tipo: 'avanzar', hilo: 1 }, estado);
  });
  expect(pasos[0]).toMatch(/hilo 2 trae/u);
  expect(pasos[1]).toMatch(/hilo 2 vacía/u);
  expect(pasos[2]).toMatch(/hilo 2 coloca/u);
  expect(pasos[3]).toMatch(/hilo 2 guarda/u);
  expect(pasos[4]).toMatch(/ya ha terminado/u);
  expect(motor.describir({ tipo: 'poner', campo: 'par', valor: 1 }, inicial)).toMatch(/`par`.+1/u);
  expect(motor.describir({ tipo: 'avanzar', hilo: 9 }, inicial)).toMatch(/no hay ningún hilo/iu);
});
