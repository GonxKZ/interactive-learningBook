import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeTexto } from './escenarios.ts';
import type { ConfiguracionDeTexto, EstadoDeTexto } from './estado.ts';
import { motorDeTexto as motor } from './motor.ts';
import { puntosDe, textoDe } from './programa.ts';

function acabar(configuracion: ConfiguracionDeTexto): EstadoDeTexto {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    estado = motor.reducir(estado, accion).estado;
  return estado;
}

/** Los finales de verdad de una escena, y lo que contesta su pregunta si se le dan otros. */
function escena(id: string): {
  readonly fin: readonly [EstadoDeTexto, EstadoDeTexto];
  readonly responder: (una: EstadoDeTexto, otra?: EstadoDeTexto) => number;
} {
  const suya = escenariosDeTexto.find((una) => una.id === id);
  if (suya?.prediccion === undefined) throw new Error(`«${id}» no pregunta nada`);
  const { configuracion, comparar, prediccion } = suya;
  const fin = [acabar(configuracion), acabar(comparar?.configuracion ?? configuracion)] as const;
  const final = (estado: EstadoDeTexto): Final<EstadoDeTexto> => ({ estado, terminada: true });
  return {
    fin,
    responder: (una, otra = fin[1]) =>
      prediccion.segun === 'esta-historia'
        ? prediccion.correcta([final(una)])
        : prediccion.correcta([final(una), final(otra)]),
  };
}

const conTexto = (estado: EstadoDeTexto, texto: string): EstadoDeTexto => ({
  ...estado,
  texto: puntosDe(texto),
});
const conBytes = (estado: EstadoDeTexto, cuantos: number): EstadoDeTexto => ({
  ...estado,
  bytes: Array.from({ length: cuantos }, () => 0),
});

describe('las escenas de `texto`', () => {
  it('cada pregunta tiene la respuesta que se espera, y sale antes de que se acabe el horizonte', () => {
    const respuestas = escenariosDeTexto.map((una) => {
      const respuesta = responderEscena(motor, una);
      return [una.id, respuesta?.clase === 'respondida' ? respuesta.opcion : respuesta];
    });
    expect(Object.fromEntries(respuestas)).toEqual({
      'una-enie': 1,
      'cuanto-mide-esto': 2,
      'dos-veces-la-misma-letra': 1,
      'bytes-que-no-son-texto': 1,
      'empezar-por-la-mitad': 1,
      'guardado-dos-veces': 3,
      libre: null,
    });
  });

  it('lo que cuentan las explicaciones es lo que pasa', () => {
    const textos = (id: string): readonly string[] => escena(id).fin.map(({ texto }) => textoDe(texto));
    expect(textos('una-enie')).toEqual(['año', 'aÃ±o']);
    expect(textos('bytes-que-no-son-texto')).toEqual(['/\uFFFD\uFFFD./', '/../']);
    expect(textos('empezar-por-la-mitad')).toEqual(['\uFFFD€😀', '가㴠Ø\uFFFD']);
    expect(textos('guardado-dos-veces')).toEqual(['cafÃ©', 'cafÃ\u0083Â©']);
    expect(escena('guardado-dos-veces').fin.map(({ bytes }) => bytes.length)).toEqual([7, 11]);
    expect(escena('dos-veces-la-misma-letra').fin.map(({ bytes }) => bytes.length)).toEqual([5, 4]);
  });

  it('lo guardado dos veces se arregla deshaciendo el camino, como dice la explicación', () => {
    const [, dos] = escena('guardado-dos-veces').fin;
    const deshacer = [
      { clase: 'lee', codificacion: 'utf-8', alFallar: 'parar' },
      { clase: 'escribe', codificacion: 'latin-1' },
    ] as const;
    const arreglado = acabar({
      entrada: { clase: 'bytes', bytes: dos.bytes },
      lineas: [...deshacer, ...deshacer, { clase: 'lee', codificacion: 'utf-8', alFallar: 'parar' }],
    });
    expect(arreglado.parada).toBeNull();
    expect(textoDe(arreglado.texto)).toBe('café');
  });
});

/** Cada opción lleva escrita la condición que la haría cierta: aquí se prueban todas, y lo que no es ninguna. */
describe('la respuesta de cada pregunta sale de lo que ha pasado', () => {
  it('una eñe: cuenta las letras de los dos', () => {
    const { fin, responder } = escena('una-enie');
    const respuesta = (una: string, otra: string): number =>
      responder(conTexto(fin[0], una), conTexto(fin[1], otra));
    expect([respuesta('año', 'año'), respuesta('año', 'años'), respuesta('años', 'años')]).toEqual([0, 1, 2]);
    expect([respuesta('años', 'año'), respuesta('a', 'año'), respuesta('año', 'a')]).toEqual([-1, -1, -1]);
    expect([respuesta('a', 'años'), respuesta('años', 'a')]).toEqual([-1, -1]);
  });

  it('cuánto mide esto: cuenta unidades de 16 bits', () => {
    const { fin, responder } = escena('cuanto-mide-esto');
    const respuestas = ['a', 'ab', 'abcd', 'abcdefgh', 'abc'].map((texto) =>
      responder(conTexto(fin[0], texto)),
    );
    expect(respuestas).toEqual([0, 1, 2, 3, -1]);
  });

  it('dos veces la misma letra: cuenta los bytes de las dos', () => {
    const { fin, responder } = escena('dos-veces-la-misma-letra');
    const respuesta = (una: number, otra: number): number =>
      responder(conBytes(fin[0], una), conBytes(fin[1], otra));
    expect([respuesta(4, 4), respuesta(5, 4), respuesta(6, 4), respuesta(5, 5)]).toEqual([0, 1, 2, 3]);
    expect([respuesta(6, 5), respuesta(4, 5), respuesta(5, 6), respuesta(7, 4)]).toEqual([-1, -1, -1, -1]);
  });

  it('bytes que no son texto: mira lo que lee quien no comprueba', () => {
    const { fin, responder } = escena('bytes-que-no-son-texto');
    const [uno, otro] = fin;
    expect(responder(uno, conTexto(otro, '/\uFFFD\uFFFD./'))).toBe(0);
    expect(responder(uno, otro)).toBe(1);
    const parada = {
      clase: 'no-se-puede-escribir',
      punto: 0,
      codificacion: 'utf-8',
      perdidos: 0,
      habia: true,
    } as const;
    expect(responder(uno, { ...conTexto(otro, '/'), parada })).toBe(2);
    expect(responder(uno, conTexto(otro, '/.'))).toBe(-1);
  });

  it('empezar por la mitad: mira si las dos letras acaban enteras', () => {
    const { fin, responder } = escena('empezar-por-la-mitad');
    const [bien, mal] = ['x€😀', 'x€'];
    const respuesta = (una: string, otra: string): number =>
      responder(conTexto(fin[0], una), conTexto(fin[1], otra));
    expect([respuesta(bien, bien), respuesta(bien, mal), respuesta(mal, bien), respuesta(mal, mal)]).toEqual([
      0, 1, 2, 3,
    ]);
  });

  it('guardado dos veces: cuenta los bytes de los dos finales', () => {
    const { fin, responder } = escena('guardado-dos-veces');
    const respuesta = (una: number, otra: number): number =>
      responder(conBytes(fin[0], una), conBytes(fin[1], otra));
    expect([respuesta(5, 5), respuesta(6, 7), respuesta(7, 9), respuesta(7, 11)]).toEqual([0, 1, 2, 3]);
    expect([respuesta(5, 7), respuesta(6, 5), respuesta(6, 9), respuesta(5, 11)]).toEqual([-1, -1, -1, -1]);
  });
});
