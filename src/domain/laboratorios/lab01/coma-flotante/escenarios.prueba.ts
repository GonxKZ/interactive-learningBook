import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { FORMATOS, patronDeTexto, valorDe } from '../comun/flotante.ts';
import { CERO, compararRacionales } from '../comun/racional.ts';
import { escenariosDeFlotante, type EscenarioDeFlotante } from './escenarios.ts';
import type { ConfiguracionDeFlotante, EstadoDeFlotante } from './estado.ts';
import { motorDeFlotante as motor } from './motor.ts';
import { bitsDe, enterosVistos, formatoDe } from './programa.ts';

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
  it('son las del encargo, y tres más', () => {
    expect(escenariosDeFlotante.map(({ id }) => id)).toEqual([
      'un-decimo',
      'el-hueco',
      'cerca-del-cero',
      'la-resta-que-da-cero',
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
        : [[una.id, respuesta.clase === 'respondida' ? respuesta.opcion : respuesta]];
    });
    expect(Object.fromEntries(correctas)).toEqual({
      'un-decimo': 1,
      'el-hueco': 2,
      'cerca-del-cero': 1,
      'la-resta-que-da-cero': 1,
      'sin-resultado': 2,
      'restar-casi-iguales': 0,
      'sumar-en-otro-orden': 2,
      'el-contador-que-se-para': 1,
      'todos-los-de-ocho-bits': 1,
    });
  });

  it('los enteros que se dicen existir, contados de otra manera: al guardarlos no cambian', () => {
    const f = FORMATOS['ocho-bits'];
    const quedan = Array.from({ length: 241 }, (_, n) => BigInt(n)).filter((n) => {
      const patron = patronDeTexto(f, String(n));
      return patron !== null && compararRacionales(valorDe(f, patron) ?? CERO, { num: n, den: 1n }) === 0;
    });
    expect(quedan).toHaveLength(48);
    expect(enterosVistos(f, 255n)).toBe(48);
    expect(quedan.slice(0, 18)).toEqual([...Array.from({ length: 17 }, (_, n) => BigInt(n)), 18n]);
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

  it('cerca del cero: distingue el resultado exacto, el redondeado y el cero', () => {
    const { fin, responder } = escena('cerca-del-cero');
    // Seis divisiones de 13/128: tendría que quedar 13/8192, que está entre 1/512 y 0.
    const exacto = (estado: EstadoDeFlotante): EstadoDeFlotante => ({
      ...con(estado, 'x', '1/512'),
      variables: con(estado, 'x', '1/512').variables.map((una) =>
        una.nombre === 'x' ? { ...una, exacto: { num: 1n, den: 512n } } : una,
      ),
    });
    const cero = con(fin[0], 'x', '0');
    expect(responder(...fin)).toBe(1);
    expect(responder(exacto(fin[0]), exacto(fin[1]))).toBe(0);
    expect(responder(cero, fin[1])).toBe(2);
    expect(responder(con(fin[0], 'x', '-0'), con(fin[1], 'x', '-0'))).toBe(2);
    expect(responder(fin[0], fin[0])).toBe(-1);
    expect(responder(exacto(fin[0]), fin[1])).toBe(-1);
    expect(responder(cero, fin[0])).toBe(-1);
    expect(responder(con(fin[0], 'x', 'NaN'), fin[1])).toBe(-1);
  });

  it('cerca del cero: los subnormales van perdiendo cifras y sin ellos se acaba de golpe', () => {
    const { configuracion, comparar } = buscar('cerca-del-cero');
    const pasos = (una: ConfiguracionDeFlotante): string[] => {
      const vistos: string[] = [];
      let estado = motor.iniciar(una);
      for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
        estado = motor.reducir(estado, accion).estado;
        vistos.push(
          bitsDe(estado, 'x')
            .toString(2)
            .padStart(8, '0')
            .replace(/^.(....)/u, '$1 '),
        );
      }
      return vistos;
    };
    expect(pasos(configuracion)).toEqual([
      '0010 101',
      '0001 101',
      '0000 110',
      '0000 011',
      '0000 010',
      '0000 001',
    ]);
    expect(comparar === undefined ? [] : pasos(comparar.configuracion)).toEqual([
      '0010 101',
      '0001 101',
      ...Array.from({ length: 4 }, () => '0000 000'),
    ]);
  });

  it('la resta que da cero: solo pregunta por la resta si los dos números son distintos', () => {
    const { fin, responder } = escena('la-resta-que-da-cero');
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

  it('sin resultado: mira de qué clase es lo que queda en `t`', () => {
    const { fin, responder } = escena('sin-resultado');
    const respuesta = (una: string, otra: string): number =>
      responder(con(fin[0], 't', una), con(fin[1], 't', otra));
    expect(respuesta('NaN', 'NaN')).toBe(0);
    expect([respuesta('NaN', 'inf'), respuesta('NaN', '-inf')]).toEqual([1, 1]);
    expect(['-0', '0', '1.5', '1e-45'].map((otra) => respuesta('NaN', otra))).toEqual([2, 2, 2, 2]);
    expect([respuesta('0', 'NaN'), respuesta('inf', '-0'), respuesta('1', '1')]).toEqual([-1, -1, -1]);
    const sinNada = (estado: EstadoDeFlotante): EstadoDeFlotante => ({
      ...estado,
      variables: estado.variables.map((una) => (una.nombre === 't' ? { ...una, patron: null } : una)),
    });
    expect(responder(sinNada(fin[0]), sinNada(fin[1]))).toBe(3);
    expect([responder(sinNada(fin[0]), fin[1]), responder(fin[0], sinNada(fin[1]))]).toEqual([-1, -1]);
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

  it('todos los de ocho bits: cuenta los enteros que ya se han visto', () => {
    const { responder, fin } = escena('todos-los-de-ocho-bits');
    const hasta = (patron: string): number => responder(con(fin[0], 'x', patron));
    expect(hasta('0xFF')).toBe(1);
    // El 0x58 es el 16, el 0x59 es el 18 y el 0x77, el 240.
    expect([hasta('0x57'), hasta('0x58'), hasta('0x59')]).toEqual([-1, 2, -1]);
    expect([hasta('0x76'), hasta('0x77'), hasta('0x78')]).toEqual([-1, 1, 1]);
    expect(hasta('0x00')).toBe(-1);
  });
});
