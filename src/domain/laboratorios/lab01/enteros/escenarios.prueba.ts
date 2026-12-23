import { describe, expect, it } from 'vitest';
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { mascara } from '../comun/bits.ts';
import { escenariosDeEnteros, type EscenarioDeEnteros } from './escenarios.ts';
import type { EstadoDeEnteros } from './estado.ts';
import { motorDeEnteros as motor } from './motor.ts';

/** La escena, con cómo acaban de verdad sus dos historias (la misma dos veces si solo tiene una). */
function escena(id: string): {
  readonly fin: readonly [EstadoDeEnteros, EstadoDeEnteros];
  readonly responder: (una: EstadoDeEnteros, otra: EstadoDeEnteros) => number;
  readonly explicar: (una: EstadoDeEnteros, otra: EstadoDeEnteros) => string;
} {
  const suya = escenariosDeEnteros.find((una) => una.id === id);
  if (suya?.prediccion === undefined) throw new Error(`«${id}» no pregunta nada`);
  const { configuracion, comparar, prediccion } = suya;
  const acabar = (inicial: EscenarioDeEnteros['configuracion']): EstadoDeEnteros =>
    motor.reducir(motor.iniciar(inicial), { tipo: 'completar' }).estado;
  const final = (estado: EstadoDeEnteros): Final<EstadoDeEnteros> => ({ estado, terminada: true });
  return {
    fin: [acabar(configuracion), acabar(comparar?.configuracion ?? configuracion)],
    responder: (una, otra) =>
      prediccion.segun === 'esta-historia'
        ? prediccion.correcta([final(una)])
        : prediccion.correcta([final(una), final(otra)]),
    explicar: (una, otra) =>
      prediccion.segun === 'esta-historia'
        ? prediccion.explicacion([final(una)])
        : prediccion.explicacion([final(una), final(otra)]),
  };
}

const conFinal = (
  estado: EstadoDeEnteros,
  resultado: bigint,
  otraMitad: bigint | null = null,
): EstadoDeEnteros => ({
  ...estado,
  final: { resultado, otraMitad, excepcion: false },
});

/**
 * Cada opción tiene escrita la condición que la haría cierta. Aquí se le dan a la pregunta finales
 * inventados, los reales y los que no lo son, y se mira que conteste la opción que toca o ninguna (−1).
 */
describe('la respuesta de cada pregunta sale de lo que ha pasado', () => {
  it('uno más que el máximo: de las 16 combinaciones de banderas, solo tres son una opción', () => {
    const { fin, responder } = escena('uno-mas-que-el-maximo');
    const con = (estado: EstadoDeEnteros, cf: 0 | 1, of: 0 | 1): EstadoDeEnteros => ({
      ...estado,
      banderas: { ...estado.banderas, cf, of },
    });
    const opciones: Readonly<Record<string, number>> = { '1010': 0, '0110': 1, '1111': 2 };
    for (const p of [0, 1] as const)
      for (const q of [0, 1] as const)
        for (const r of [0, 1] as const)
          for (const s of [0, 1] as const) {
            const cuales = `${p}${q}${r}${s}`;
            expect(responder(con(fin[0], p, q), con(fin[1], r, s)), cuales).toBe(opciones[cuales] ?? -1);
          }
  });

  it('menos uno frente a cero: mira lo que contesta C', () => {
    const { fin, responder } = escena('menos-uno-frente-a-cero');
    const con = (estado: EstadoDeEnteros, valor: bigint | null): EstadoDeEnteros => ({
      ...estado,
      veredicto: { ...estado.veredicto, valor, veredicto: valor === null ? 'indefinida' : 'definida' },
    });
    const respuesta = (una: bigint | null, otra: bigint | null): number =>
      responder(con(fin[0], una), con(fin[1], otra));
    expect([respuesta(1n, 1n), respuesta(0n, 1n), respuesta(null, 1n)]).toEqual([0, 1, 2]);
    expect([respuesta(1n, 0n), respuesta(0n, 0n)]).toEqual([-1, -1]);
  });

  it('restar es girar: mira los bits que quedan', () => {
    const { fin, responder } = escena('restar-es-girar');
    const respuestas = [0n, 2n, 0xfen, 0xffn].map((queda) => responder(conFinal(fin[0], queda), fin[1]));
    expect(respuestas).toEqual([0, 1, 2, -1]);
  });

  it('al ensanchar: mira los 24 bits nuevos de los dos', () => {
    const { fin, responder } = escena('al-ensanchar');
    const respuesta = (una: bigint, otra: bigint): number =>
      responder(conFinal(fin[0], (una << 8n) | 0xfbn), conFinal(fin[1], (otra << 8n) | 0xfbn));
    const [ceros, unos] = [0n, mascara(24)];
    expect([respuesta(ceros, ceros), respuesta(unos, ceros), respuesta(unos, unos)]).toEqual([0, 1, 2]);
    expect([respuesta(ceros, unos), respuesta(1n, ceros), respuesta(1n, unos)]).toEqual([-1, -1, -1]);
  });

  it('multiplicar sin sitio: compara cada mitad por separado', () => {
    const { fin, responder } = escena('multiplicar-sin-sitio');
    const respuesta = (baja: bigint, alta: bigint): number =>
      responder(conFinal(fin[0], 0x20n, 0xeen), conFinal(fin[1], baja, alta));
    expect([respuesta(0x21n, 0n), respuesta(0x20n, 0n), respuesta(0x20n, 0xeen)]).toEqual([0, 1, 2]);
    expect(respuesta(0x21n, 0xeen)).toBe(-1);
  });

  it('dividir no es desplazar: mira los dos cocientes', () => {
    const { fin, responder } = escena('dividir-no-es-desplazar');
    const [tres, cuatro] = [0xfdn, 0xfcn];
    const respuesta = (una: bigint, otra: bigint): number =>
      responder(conFinal(fin[0], una), conFinal(fin[1], otra));
    expect([respuesta(tres, tres), respuesta(cuatro, cuatro), respuesta(tres, cuatro)]).toEqual([0, 1, 2]);
    expect([respuesta(cuatro, tres), respuesta(0n, cuatro), respuesta(tres, 0n)]).toEqual([-1, -1, -1]);
    expect([respuesta(0n, tres), respuesta(cuatro, 0n)]).toEqual([-1, -1]);
  });

  it('menos el mínimo: mira en cuál está definido el resultado', () => {
    const { fin, responder } = escena('menos-el-minimo');
    const con = (estado: EstadoDeEnteros, definida: boolean): EstadoDeEnteros => ({
      ...estado,
      veredicto: { ...estado.veredicto, veredicto: definida ? 'definida' : 'indefinida' },
    });
    const respuesta = (una: boolean, otra: boolean): number => responder(con(fin[0], una), con(fin[1], otra));
    expect([respuesta(false, false), respuesta(true, false), respuesta(false, true)]).toEqual([0, 1, 2]);
    expect(respuesta(true, true)).toBe(-1);
  });
});

it('si una cuenta se corta a medias, la explicación no se inventa el resultado', () => {
  const { explicar } = escena('uno-mas-que-el-maximo');
  const aMedias = motor.iniciar({
    anchura: 8,
    operacion: 'add',
    a: 0x7fn,
    b: 1n,
    signoA: 'con-signo',
    signoB: 'con-signo',
  });
  expect(explicar(aMedias, aMedias)).toMatch(
    /^Las .* 127 \+ 1 da nada, que sin signo es nada y .* con signo es nada,/u,
  );
});
