import { describe, expect, it } from 'vitest';
import type { Banderas } from './maquina.ts';
import { avanzar, empezar, invarianteDeLaCuenta, type Cuenta, type Entrada, type Final } from './cuenta.ts';
import type { AccionDeEnteros, ConfiguracionDeEnteros, EstadoDeEnteros } from './estado.ts';
import { motorDeEnteros as motor } from './motor.ts';

/**
 * Un invariante que nunca falla no vigila nada. Aquí se estropea a propósito un estado bueno, un dato cada
 * vez, y se comprueba que el que tiene que avisar avisa.
 */
const hasta = (entrada: Omit<Entrada, 'anchura'>, pasos: number): Cuenta => {
  let cuenta = empezar({ ...entrada, anchura: 8 });
  for (let hechos = 0; hechos < pasos; hechos += 1) ({ cuenta } = avanzar(cuenta, 8));
  return cuenta;
};

describe('lo que tiene que ser cierto en mitad de una cuenta', () => {
  const vigila = (cuenta: Cuenta, a: bigint, b: bigint): boolean => invarianteDeLaCuenta(cuenta, 8, a, b);

  it('sumar: nota un bit de más, un acarreo cambiado y el 1 que falta al restar', () => {
    const cuenta = hasta({ operacion: 'sub', a: 9n, b: 4n }, 4);
    if (cuenta.clase !== 'sumar') throw new Error('no es una suma');
    expect(vigila(cuenta, 9n, 4n)).toBe(true);
    expect(vigila({ ...cuenta, suma: cuenta.suma ^ 1n }, 9n, 4n)).toBe(false);
    expect(vigila({ ...cuenta, acarreo: cuenta.acarreo === 0 ? 1 : 0 }, 9n, 4n)).toBe(false);
    expect(vigila({ ...cuenta, resta: false }, 9n, 4n)).toBe(false);
  });

  it('multiplicar: nota un producto cambiado, y con signo también en la última copia', () => {
    for (const pasos of [3, 8]) {
      const cuenta = hasta({ operacion: 'imul', a: 0xf0n, b: 0xfen }, pasos);
      if (cuenta.clase !== 'multiplicar') throw new Error('no es un producto');
      expect(vigila(cuenta, 0xf0n, 0xfen)).toBe(true);
      expect(vigila({ ...cuenta, producto: cuenta.producto + 1n }, 0xf0n, 0xfen)).toBe(false);
      expect(vigila({ ...cuenta, conSigno: false }, 0xf0n, 0xfen)).toBe(false);
    }
  });

  it('dividir: nota un cociente o un resto cambiados, y un resto que no es menor que el divisor', () => {
    const [a, b] = [0x31n, 5n];
    const cuenta = hasta({ operacion: 'div', a, b }, 6);
    if (cuenta.clase !== 'dividir') throw new Error('no es una división');
    expect(vigila(cuenta, a, b)).toBe(true);
    expect(vigila({ ...cuenta, resto: cuenta.resto + 1n }, a, b)).toBe(false);
    expect(vigila({ ...cuenta, cociente: cuenta.cociente - 1n, resto: cuenta.resto + b }, a, b)).toBe(false);
  });

  it('dividir: con el primer bit que cabe justo, el resto es 0 y no el divisor', () => {
    const cuenta = hasta({ operacion: 'div', a: 0xffn, b: 1n }, 1);
    if (cuenta.clase !== 'dividir') throw new Error('no es una división');
    expect(vigila(cuenta, 0xffn, 1n)).toBe(true);
    expect(vigila({ ...cuenta, cociente: 0n, resto: 1n }, 0xffn, 1n)).toBe(false);
  });

  it('dividir: antes de bajar ningún bit, y entre cero, no hay cociente ni resto', () => {
    for (const b of [0n, 5n]) {
      const cuenta = hasta({ operacion: 'div', a: 0x31n, b }, 0);
      if (cuenta.clase !== 'dividir') throw new Error('no es una división');
      expect(vigila(cuenta, 0x31n, b)).toBe(true);
      expect(vigila({ ...cuenta, cociente: 1n }, 0x31n, b)).toBe(false);
      expect(vigila({ ...cuenta, resto: 1n }, 0x31n, b)).toBe(false);
    }
    const entreCero = hasta({ operacion: 'div', a: 0x31n, b: 0n }, 0);
    if (entreCero.clase !== 'dividir') throw new Error('no es una división');
    expect(vigila({ ...entreCero, columna: 8, resto: 0x31n }, 0x31n, 0n)).toBe(false);
    expect(vigila({ ...entreCero, columna: 8 }, 0x31n, 0n)).toBe(true);
  });

  it('desplazar y las que se hacen de golpe: notan un patrón cambiado', () => {
    const giro = hasta({ operacion: 'rol', a: 0x93n, b: 3n }, 2);
    if (giro.clase !== 'desplazar') throw new Error('no es un desplazamiento');
    expect(vigila(giro, 0x93n, 3n)).toBe(true);
    expect(vigila({ ...giro, patron: giro.patron ^ 1n }, 0x93n, 3n)).toBe(false);
    const directa = hasta({ operacion: 'xor', a: 0x93n, b: 3n }, 0);
    if (directa.clase !== 'directa') throw new Error('no se hace de golpe');
    expect(vigila(directa, 0x93n, 3n)).toBe(true);
    expect(vigila({ ...directa, resultado: directa.resultado ^ 1n }, 0x93n, 3n)).toBe(false);
  });
});

describe('los invariantes del motor de `enteros`', () => {
  const inicio = (operacion: ConfiguracionDeEnteros['operacion'], a: bigint, b: bigint): EstadoDeEnteros =>
    motor.iniciar({ anchura: 8, operacion, a, b, signoA: 'con-signo', signoB: 'con-signo' });
  const acabar = (operacion: ConfiguracionDeEnteros['operacion'], a: bigint, b: bigint): EstadoDeEnteros =>
    motor.reducir(inicio(operacion, a, b), { tipo: 'completar' } satisfies AccionDeEnteros).estado;
  const LA_CUENTA =
    'lo que lleva hecho la cuenta es exacto: sumar, multiplicar o dividir a medias da siempre lo que toca';
  const LA_AGUJA = 'con signo o sin él, la aguja acaba en la misma marca';
  const EL_PROCESADOR = 'al terminar, los bits y las banderas son los que deja el procesador';
  const EL_SIGNO =
    'el bit de signo del resultado y la bandera de signo dicen lo mismo después de sumar o restar';
  /** Los nombres de los invariantes que no se cumplen. */
  const fallan = (estado: EstadoDeEnteros): readonly string[] =>
    motor.invariantes.flatMap(({ nombre, seCumple }) => (seCumple(estado) ? [] : [nombre]));

  it('con un estado bueno, a medias o terminado, se cumplen todos', () => {
    const estados = [inicio('add', 1n, 2n), acabar('add', 0x7fn, 1n), acabar('truncar', 0x7fn, 1n)];
    for (const estado of estados) expect(fallan(estado)).toEqual([]);
  });

  it('el de la cuenta avisa si la columna no es la que corresponde a lo sumado', () => {
    const estado = acabar('add', 3n, 0x80n);
    expect(fallan(estado)).toEqual([]);
    const { cuenta } = estado;
    if (cuenta.clase !== 'sumar') throw new Error('no es una suma');
    expect(fallan({ ...estado, cuenta: { ...cuenta, columna: 7 } })).toEqual([LA_CUENTA]);
  });

  // Este no se puede romper cambiando el estado: las dos lecturas de `giroDe` son la misma suma módulo 2ⁿ. Avisaría si
  // se estropeara `giroDe`, y de eso se ocupan sus pruebas en `cuenta.prueba.ts` y `cuenta.propiedades.ts`.
  it('el de la aguja no depende de lo que haya en el estado', () => {
    const deLaAguja = motor.invariantes.find(({ nombre }) => nombre === LA_AGUJA);
    const estado = acabar('add', 3n, 0x80n);
    const { cuenta } = estado;
    if (cuenta.clase !== 'sumar') throw new Error('no es una suma');
    for (const cambio of [{ columna: 7 }, { x: 0x1ffn }, { y: 0x180n }, { suma: 0n }])
      expect(deLaAguja?.seCumple({ ...estado, cuenta: { ...cuenta, ...cambio } })).toBe(true);
  });

  it('el del procesador avisa si cambia el resultado, la otra mitad, la excepción o una bandera', () => {
    const estado = acabar('mul', 0xf0n, 0xfen);
    const { final, banderas } = estado;
    if (final === null) throw new Error('la cuenta no ha terminado');
    const finales: readonly Partial<Final>[] = [{ resultado: 1n }, { otraMitad: 1n }, { excepcion: true }];
    for (const cambio of finales)
      expect(fallan({ ...estado, final: { ...final, ...cambio } })).toEqual([EL_PROCESADOR]);
    const contraria = (cual: 'cf' | 'of' | 'sf' | 'zf'): Banderas => ({
      ...banderas,
      [cual]: banderas[cual] === 1 ? 0 : 1,
    });
    for (const cual of ['cf', 'of', 'sf', 'zf'] as const)
      expect(fallan({ ...estado, banderas: contraria(cual) }), cual).toEqual([EL_PROCESADOR]);
  });

  it('el del bit de signo avisa si SF o ZF no dicen lo que hay en la suma, y solo mira sumas terminadas', () => {
    const estado = acabar('add', 0x7fn, 1n);
    const { banderas } = estado;
    expect(fallan({ ...estado, banderas: { ...banderas, sf: 0 } })).toEqual([EL_PROCESADOR, EL_SIGNO]);
    expect(fallan({ ...estado, banderas: { ...banderas, zf: 1 } })).toEqual([EL_PROCESADOR, EL_SIGNO]);
    expect(fallan({ ...estado, final: null, banderas: { ...banderas, sf: 0 } })).toEqual([]);
    expect(fallan(acabar('add', 0xffn, 1n))).toEqual([]);
  });
});
