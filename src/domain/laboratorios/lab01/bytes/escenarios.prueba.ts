import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeBytes } from './escenarios.ts';
import type { ConfiguracionDeBytes, EstadoDeBytes } from './estado.ts';
import { motorDeBytes as motor } from './motor.ts';
import type { Regla } from './norma.ts';

function acabar(configuracion: ConfiguracionDeBytes): EstadoDeBytes {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    estado = motor.reducir(estado, accion).estado;
  return estado;
}

/** Los finales de verdad de una escena, y lo que contesta su pregunta si se le dan otros. */
function escena(id: string): {
  readonly fin: readonly [EstadoDeBytes, EstadoDeBytes];
  readonly responder: (una: EstadoDeBytes, otra: EstadoDeBytes) => number;
} {
  const suya = escenariosDeBytes.find((una) => una.id === id);
  if (suya?.comparar === undefined || suya.prediccion?.segun !== 'las-dos-historias')
    throw new Error(`«${id}» no compara dos historias`);
  const { correcta } = suya.prediccion;
  const final = (estado: EstadoDeBytes): Final<EstadoDeBytes> => ({ estado, terminada: true });
  return {
    fin: [acabar(suya.configuracion), acabar(suya.comparar.configuracion)],
    responder: (una, otra) => correcta([final(una), final(otra)]),
  };
}

const conVariable = (estado: EstadoDeBytes, nombre: string, patron: bigint): EstadoDeBytes => ({
  ...estado,
  variables: estado.variables.map((una) => (una.nombre === nombre ? { ...una, patron } : una)),
});
const conPrimero = (estado: EstadoDeBytes, valor: number): EstadoDeBytes => ({
  ...estado,
  memoria: estado.memoria.with(0, { valor, escrito: valor, huella: null }),
});
const conRegla = (estado: EstadoDeBytes, regla: Regla): EstadoDeBytes => ({
  ...estado,
  reglas: [null, regla],
});

describe('las escenas de `bytes`', () => {
  it('cada pregunta tiene la respuesta que se espera, y sale antes de que se acabe el horizonte', () => {
    const respuestas = escenariosDeBytes.map((una) => {
      const respuesta = responderEscena(motor, una);
      return [una.id, respuesta?.clase === 'respondida' ? respuesta.opcion : respuesta];
    });
    expect(Object.fromEntries(respuestas)).toEqual({
      'el-menos-importante-primero': 1,
      'el-paquete-que-llego-al-reves': 1,
      'sin-mirar-la-maquina': 2,
      'leer-con-otros-ojos': 1,
      'una-direccion-impar': 1,
      libre: null,
    });
  });

  it('sin `htons`, el paquete llega bien si la máquina es big-endian, como dice la explicación', () => {
    const suya = escenariosDeBytes.find(({ id }) => id === 'el-paquete-que-llego-al-reves');
    if (suya === undefined) throw new Error('falta la escena');
    const recibido = acabar({ ...suya.configuracion, orden: 'big' }).variables.at(-1);
    expect(recibido).toMatchObject({ nombre: 'recibido', patron: 80n });
  });
});

/** Cada opción lleva escrita la condición que la haría cierta: aquí se prueban todas, y lo que no es ninguna. */
describe('la respuesta de cada pregunta sale de lo que ha pasado', () => {
  it('el menos importante, primero: mira la primera dirección', () => {
    const { fin, responder } = escena('el-menos-importante-primero');
    const respuesta = (una: number, otra: number): number =>
      responder(conPrimero(fin[0], una), conPrimero(fin[1], otra));
    expect([respuesta(0x01, 0x01), respuesta(0x67, 0x01), respuesta(0x76, 0x01)]).toEqual([0, 1, 2]);
    expect([respuesta(0x01, 0x67), respuesta(0x67, 0x67), respuesta(0x76, 0x67), respuesta(0, 0x01)]).toEqual(
      [-1, -1, -1, -1],
    );
  });

  it('el paquete: mira a qué puerto llega cada uno', () => {
    const { fin, responder } = escena('el-paquete-que-llego-al-reves');
    const respuesta = (una: bigint, otra: bigint): number =>
      responder(conVariable(fin[0], 'recibido', una), conVariable(fin[1], 'recibido', otra));
    expect([respuesta(80n, 80n), respuesta(20_480n, 80n), respuesta(8n, 80n)]).toEqual([0, 1, 2]);
    expect([respuesta(80n, 8n), respuesta(20_480n, 8n), respuesta(8n, 8n), respuesta(1n, 80n)]).toEqual([
      -1, -1, -1, -1,
    ]);
  });

  it('sin mirar la máquina: cada variable tiene que valer 443 en las dos', () => {
    const { fin, responder } = escena('sin-mirar-la-maquina');
    const con = (estado: EstadoDeBytes, copiado: bigint, armado: bigint): EstadoDeBytes =>
      conVariable(conVariable(estado, 'copiado', copiado), 'armado', armado);
    expect(responder(con(fin[0], 443n, 443n), con(fin[1], 443n, 443n))).toBe(0);
    expect(responder(con(fin[0], 443n, 443n), con(fin[1], 443n, 1n))).toBe(1);
    expect(responder(con(fin[0], 1n, 443n), con(fin[1], 443n, 443n))).toBe(2);
    expect(responder(con(fin[0], 443n, 1n), con(fin[1], 1n, 443n))).toBe(3);
  });

  it('con otros ojos: mira si C define cada programa entero', () => {
    const { fin, responder } = escena('leer-con-otros-ojos');
    const respuesta = (una: Regla, otra: Regla): number =>
      responder(conRegla(fin[0], una), conRegla(fin[1], otra));
    expect(respuesta('otro-tipo', 'desalineado')).toBe(0);
    expect(respuesta('copia', 'otro-tipo')).toBe(1);
    expect(respuesta('copia', 'su-tipo')).toBe(2);
    expect(respuesta('otro-tipo', 'copia')).toBe(-1);
  });

  it('una dirección impar: además de C, mira que las dos lean el mismo número', () => {
    const { fin, responder } = escena('una-direccion-impar');
    const respuesta = (una: Regla, otra: Regla, y = 0x1122_3344n): number =>
      responder(conVariable(conRegla(fin[0], una), 'y', y), conRegla(fin[1], otra));
    expect(respuesta('copia', 'copia')).toBe(0);
    expect(respuesta('desalineado', 'copia')).toBe(1);
    expect(respuesta('desalineado', 'desalineado')).toBe(2);
    expect(respuesta('desalineado', 'copia', 5n)).toBe(-1);
    expect(respuesta('copia', 'desalineado')).toBe(-1);
  });
});
