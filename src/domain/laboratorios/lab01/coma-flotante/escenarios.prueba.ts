import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { patronDeTexto } from '../comun/flotante.ts';
import { escenariosDeFlotante, type EscenarioDeFlotante } from './escenarios.ts';
import type { ConfiguracionDeFlotante, EstadoDeFlotante } from './estado.ts';
import { motorDeFlotante as motor } from './motor.ts';
import { formatoDe } from './programa.ts';

const buscar = (id: string): EscenarioDeFlotante => {
  const escena = escenariosDeFlotante.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`no hay ninguna escena «${id}»`);
  return escena;
};

function acabar(configuracion: ConfiguracionDeFlotante): EstadoDeFlotante {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    estado = motor.reducir(estado, accion).estado;
  return estado;
}

/** Los finales de verdad de una escena y lo que contesta su pregunta si se le dan otros. */
function escena(id: string): {
  readonly fin: readonly [EstadoDeFlotante, EstadoDeFlotante];
  readonly responder: (una: EstadoDeFlotante, otra?: EstadoDeFlotante) => number;
} {
  const { configuracion, comparar, prediccion } = buscar(id);
  if (prediccion === undefined) throw new Error(`«${id}» no pregunta nada`);
  const fin = [acabar(configuracion), acabar(comparar?.configuracion ?? configuracion)] as const;
  const final = (estado: EstadoDeFlotante): Final<EstadoDeFlotante> => ({ estado, terminada: true });
  return {
    fin,
    responder: (una, otra = fin[1]) =>
      prediccion.segun === 'esta-historia'
        ? prediccion.correcta([final(una)])
        : prediccion.correcta([final(una), final(otra)]),
  };
}

/** El mismo estado con otro número en una variable. */
function con(estado: EstadoDeFlotante, nombre: string, texto: string): EstadoDeFlotante {
  const patron = patronDeTexto(formatoDe(estado), texto);
  if (patron === null) throw new Error(`«${texto}» no es un número`);
  const variables = estado.variables.map((una) => (una.nombre === nombre ? { ...una, patron } : una));
  return { ...estado, variables };
}

/** El mismo estado con otras contestaciones en las comparaciones del programa, por orden. */
function contestando(estado: EstadoDeFlotante, ...nuevas: readonly (boolean | null)[]): EstadoDeFlotante {
  const restantes = [...nuevas];
  return {
    ...estado,
    respuestas: estado.respuestas.map((una) => (una === null ? null : (restantes.shift() ?? null))),
  };
}

describe('las escenas de `coma-flotante`', () => {
  it('son las del encargo, y dos más', () => {
    expect(escenariosDeFlotante.map(({ id }) => id)).toEqual([
      'un-decimo',
      'el-hueco',
      'cerca-del-cero',
      'sin-resultado',
      'restar-casi-iguales',
      'sumar-en-otro-orden',
      'el-contador-que-se-para',
      'todos-los-de-ocho-bits',
      'libre',
    ]);
  });

  it('cada pregunta tiene la respuesta que se espera, y sale antes de que se acabe el horizonte', () => {
    const correctas = escenariosDeFlotante.flatMap((una) => {
      const respuesta = responderEscena(motor, una);
      return respuesta === null
        ? []
        : [[una.id, respuesta.clase === 'respondida' ? respuesta.correcta : respuesta]];
    });
    expect(Object.fromEntries(correctas)).toEqual({
      'un-decimo': 1,
      'el-hueco': 2,
      'cerca-del-cero': 1,
      'sin-resultado': 1,
      'restar-casi-iguales': 0,
      'sumar-en-otro-orden': 2,
      'el-contador-que-se-para': 1,
      'todos-los-de-ocho-bits': 2,
    });
  });

  it('el ejemplo contrario que cita «un décimo» es cierto: 0,1 + 0,6 es 0,7 con `double` y no con `float`', () => {
    const contestacion = (formato: 'binary32' | 'binary64'): boolean | null | undefined =>
      acabar({
        ...buscar('un-decimo').configuracion,
        formato,
        datos: [
          { nombre: 'a', texto: '0.1' },
          { nombre: 'b', texto: '0.6' },
          { nombre: 'c', texto: '0.7' },
        ],
      }).respuestas[1];
    expect([contestacion('binary64'), contestacion('binary32')]).toEqual([true, false]);
  });
});

/**
 * Cada opción lleva escrita la condición que la haría cierta. Aquí se le dan a la pregunta finales
 * inventados y se mira que conteste la opción que toca, o ninguna (−1).
 */
describe('la respuesta de cada pregunta sale de lo que ha pasado', () => {
  it('un décimo: las cuatro combinaciones de contestaciones son las cuatro opciones', () => {
    const { fin, responder } = escena('un-decimo');
    const respuesta = (d: boolean | null, f: boolean | null): number =>
      responder(contestando(fin[0], d), contestando(fin[1], f));
    expect([
      respuesta(true, true),
      respuesta(false, true),
      respuesta(true, false),
      respuesta(false, false),
    ]).toEqual([0, 1, 2, 3]);
    expect([
      respuesta(null, true),
      respuesta(true, null),
      respuesta(false, null),
      respuesta(null, false),
    ]).toEqual([-1, -1, -1, -1]);
  });

  it('el hueco: mira cuánto crece cada número', () => {
    const { fin, responder } = escena('el-hueco');
    const [a, b] = [16_777_216, 16_777_218];
    // Los datos de prueba van de dos en dos, porque aquí no existe el que crece 1: se cambia el de partida.
    const crece = (uno: number, dos: number): number =>
      responder(
        con(con(fin[0], 'x', String(100)), 's', String(100 + uno)),
        con(con(fin[1], 'x', String(200)), 's', String(200 + dos)),
      );
    expect([crece(1, 1), crece(0, 0), crece(0, 2), crece(2, 2)]).toEqual([0, 1, 2, 3]);
    expect([crece(1, 0), crece(0, 1), crece(2, 0), crece(2, 1), crece(1, 2)]).toEqual([-1, -1, -1, -1, -1]);
    expect(responder(con(fin[0], 's', 'NaN'))).toBe(-1);
    expect(responder(con(con(fin[0], 'x', '1'), 's', '2.5'))).toBe(-1);
    expect([a, b].map((x) => Math.fround(x + 1) - x)).toEqual([0, 2]);
  });

  it('cerca del cero: solo pregunta por la resta si los dos números son distintos', () => {
    const { fin, responder } = escena('cerca-del-cero');
    const respuesta = (una: readonly [boolean, boolean], otra: readonly [boolean, boolean]): number =>
      responder(contestando(fin[0], ...una), contestando(fin[1], ...otra));
    expect(respuesta([false, false], [false, false])).toBe(0);
    expect(respuesta([false, false], [false, true])).toBe(1);
    expect(respuesta([false, true], [false, true])).toBe(2);
    expect(respuesta([false, true], [false, false])).toBe(-1);
    expect(respuesta([true, false], [false, false])).toBe(-1);
    expect(respuesta([false, false], [true, true])).toBe(-1);
    expect(respuesta([true, true], [true, true])).toBe(-1);
  });

  it('sin resultado: mira si cada uno es igual a sí mismo', () => {
    const { fin, responder } = escena('sin-resultado');
    const respuesta = (una: boolean | null, otra: boolean | null): number =>
      responder(contestando(fin[0], una), contestando(fin[1], otra));
    expect([respuesta(true, true), respuesta(false, true), respuesta(false, false)]).toEqual([0, 1, 2]);
    expect([
      respuesta(true, false),
      respuesta(null, true),
      respuesta(false, null),
      respuesta(true, null),
    ]).toEqual([-1, -1, -1, -1]);
  });

  it('restar casi iguales: distingue qué cuenta redondea', () => {
    const { responder, fin } = escena('restar-casi-iguales');
    const valores = (x: string, t: string, r: string): number =>
      responder(con(con(con(fin[0], 'x', x), 't', t), 'r', r));
    // Con números enteros se ve bien: 1 + x tendría que dar t, y t − 1, r.
    expect(valores('4', '6', '5')).toBe(0);
    expect(valores('4', '5', '3')).toBe(1);
    expect(valores('4', '6', '4')).toBe(2);
    expect(valores('4', '5', '4')).toBe(3);
    for (const nombre of ['t', 'r', 'x', '1']) expect(responder(con(fin[0], nombre, 'NaN')), nombre).toBe(-1);
  });

  it('sumar en otro orden: compara cada suma con la exacta', () => {
    const { fin, responder } = escena('sumar-en-otro-orden');
    const [bien, mal] = ['16777220', '16777216'];
    const respuesta = (s: string, z: string, k: string): number =>
      responder(con(con(fin[0], 's', s), 'z', z), con(fin[1], 's', k));
    expect(respuesta(bien, bien, bien)).toBe(0);
    expect(respuesta(mal, mal, bien)).toBe(1);
    expect(respuesta(mal, bien, bien)).toBe(2);
    expect(respuesta(mal, mal, mal)).toBe(3);
    const ninguna = [
      respuesta(bien, mal, bien),
      respuesta(bien, bien, mal),
      respuesta(mal, bien, mal),
      respuesta(bien, mal, mal),
    ];
    expect(ninguna).toEqual([-1, -1, -1, -1]);
    expect(respuesta('NaN', bien, bien)).toBe(2);
  });

  it('el contador que se para: mira dónde se ha quedado', () => {
    const { fin, responder } = escena('el-contador-que-se-para');
    const respuesta = (x: string): number => responder(con(fin[0], 'x', x));
    expect([respuesta('20'), respuesta('16'), respuesta('4'), respuesta('0')]).toEqual([0, 1, 2, 2]);
    expect([respuesta('18'), respuesta('NaN')]).toEqual([-1, -1]);
  });

  it('todos los de ocho bits: cuenta los que ya se han visto', () => {
    const { responder, fin } = escena('todos-los-de-ocho-bits');
    const hasta = (patron: string): number => responder(con(fin[0], 'x', patron));
    expect(hasta('0x00')).toBe(0);
    expect(hasta('0xFF')).toBe(2);
    // Con todos los que hay hasta 1 y ninguno mayor, son todos: no es ninguna de las tres.
    expect(hasta('0x37')).toBe(-1);
    // Con 55 de 110 son la mitad justa.
    expect([hasta('0x6D'), hasta('0x6E'), hasta('0x6F')]).toEqual([-1, -1, 2]);
  });
});
