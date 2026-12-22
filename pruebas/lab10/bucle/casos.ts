/**
 * Las partidas del contraste y lo que dice de ellas el motor, escrito igual que lo que escribe
 * `bucle.cpp`. Lo usan el programa que graba y la prueba que compara.
 */
import { crearAzar, elegir, tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import { POLITICAS } from '#dominio/laboratorios/lab10/bucle/estado.ts';
import type { Configuracion, Estado } from '#dominio/laboratorios/lab10/bucle/estado.ts';
import { motor } from '#dominio/laboratorios/lab10/bucle/motor.ts';

const PANTALLAS = [24, 30, 50, 60, 72, 90, 120, 144, 165, 240] as const;
const PASOS = [1 / 240, 1 / 144, 0.01, 1 / 60, 0.02, 1 / 30, 0.05] as const;

/** Partidas al azar, siempre las mismas: máquinas holgadas y ahogadas, con tirones y con teclas. */
export function sortearPartidas(cuantas: number): readonly Configuracion[] {
  let azar: Azar = crearAzar(20_261_222);
  const entre = (minimo: number, maximo: number): number => {
    const tirada = tirarEntero(azar, minimo, maximo);
    azar = tirada.azar;
    return tirada.valor;
  };
  const uno = <Cosa>(cosas: readonly [Cosa, ...Cosa[]]): Cosa => {
    const tirada = elegir(azar, cosas);
    azar = tirada.azar;
    return tirada.valor;
  };
  const ordenados = (cuantos: number, hasta: number): readonly number[] =>
    Array.from({ length: cuantos }, () => entre(0, hasta)).sort((a, b) => a - b);
  return Array.from({ length: cuantas }, () => {
    const hasta = entre(100_000, 1_200_000);
    return {
      politica: uno(POLITICAS),
      nivel: uno(['cornisa', 'muro', 'llano']),
      paso: uno(PASOS),
      hercios: uno(PANTALLAS),
      costeDelPaso: entre(0, 3) === 0 ? entre(5_000, 30_000) : entre(0, 2_000),
      costeDeDibujar: entre(0, 20_000),
      tope: uno([null, 0.05, 0.1, 0.25]),
      tirones: ordenados(entre(0, 3), hasta).map((desde) => ({ desde, dura: entre(1_000, 300_000) })),
      teclas: ordenados(entre(0, 6), hasta),
      hasta,
    };
  });
}

const VISTA = new DataView(new ArrayBuffer(8));
const bits = (valor: number): string => {
  VISTA.setFloat64(0, valor);
  return VISTA.getBigUint64(0).toString(16).padStart(16, '0');
};

/** Una partida en una línea, como la lee el programa de C++. */
export function escribirPartida(una: Configuracion): string {
  const { politica, nivel, paso, tope, hercios, costeDelPaso, costeDeDibujar, hasta, tirones, teclas } = una;
  return [
    ...[politica, nivel, bits(paso), bits(tope ?? -1), hercios, costeDelPaso, costeDeDibujar, hasta],
    ...[tirones.length, ...tirones.flatMap(({ desde, dura }) => [desde, dura])],
    ...[teclas.length, ...teclas],
  ].join(' ');
}

function hastaElFinal(configuracion: Configuracion): Estado {
  let estado = motor.iniciar(configuracion);
  for (;;) {
    const accion = motor.siguiente(estado);
    if (accion === null) return estado;
    estado = motor.reducir(estado, accion).estado;
  }
}

/** Lo que pasa en una partida según el motor. */
export function contarPartida(configuracion: Configuracion): string {
  const { fotogramas, pasos: cuantos, tiempo, acumulador } = hastaElFinal(configuracion);
  const lineas = fotogramas.flatMap(({ leidoEn, lapso, pasos, dibujo }) => [
    `F ${leidoEn} ${bits(lapso)}`,
    ...pasos.map(
      ({ dt, cuerpo: { x, y, vy, apoyado } }) =>
        `P ${bits(dt)} ${bits(x)} ${bits(y)} ${bits(vy)} ${apoyado ? 1 : 0}`,
    ),
    ...(dibujo === null ? [] : [`D ${dibujo.visibleEn} ${bits(dibujo.x)} ${bits(dibujo.y)}`]),
  ]);
  return `${[...lineas, `fin ${cuantos} ${bits(tiempo)} ${bits(acumulador)}`].join('\n')}\n`;
}
