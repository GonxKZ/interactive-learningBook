/** Lo que mide cada barra de la tabla, y la lista que se dibuja al lado del algoritmo. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { contar, prepararLista } from '#dominio/instrumentos/ins-contador-de-pasos/contar.ts';
import type { Prueba } from '#dominio/instrumentos/ins-contador-de-pasos/contar.ts';
import { mesaDelContador } from '#dominio/instrumentos/ins-contador-de-pasos/instrumento.ts';
import { motor, proximo } from '#dominio/instrumentos/ins-contador-de-pasos/motor.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-contador-de-pasos/motor.ts';
import { veces } from '#dominio/instrumentos/ins-contador-de-pasos/relato.ts';

const contados = new Map<string, number>();

/** La misma cuenta que hace el motor, que no cambia si no cambian los datos. */
function pasosDe({ algoritmo, entrada, semilla }: Prueba, n: number): number {
  const clave = [algoritmo, entrada, semilla, n].join(' ');
  const pasos = contados.get(clave) ?? contar({ algoritmo, entrada, semilla }, n);
  contados.set(clave, pasos);
  return pasos;
}

/** Los algoritmos que se comparan en una escena: el que se dibuja y, si lo hay, el de al lado. */
const losDeLaEscena = (escena: string, suya: Prueba): readonly Prueba[] => {
  const esta = mesaDelContador.escenarios.find(({ id }) => id === escena);
  return esta === undefined ? [suya] : [suya, esta.configuracion, esta.comparar?.configuracion ?? suya];
};

export interface FilaDibujada {
  readonly id: IdPieza;
  readonly n: number;
  readonly pasos: number;
  /**
   * Lo que mide su barra, de 0 a 1. La barra entera es lo que cuesta el mayor `n` probado al algoritmo que más
   * trabaja de los que se comparan: así las barras de los dos lados se pueden comparar.
   */
  readonly parte: number;
  /** Cuántas veces la fila de encima, en número y escrito. `null` en la primera. */
  readonly salto: { readonly veces: number; readonly escrito: string } | null;
}

export function filasDe({ configuracion, filas }: Estado, escena: string): readonly FilaDibujada[] {
  const mayor = filas.at(-1);
  if (mayor === undefined) return [];
  const tope = Math.max(
    1,
    mayor.pasos,
    ...losDeLaEscena(escena, configuracion).map((prueba) => pasosDe(prueba, mayor.n)),
  );
  return filas.map((fila, lugar) => {
    const anterior = filas[lugar - 1] ?? null;
    const escrito = veces(configuracion.algoritmo, fila, anterior)?.cuantas;
    return {
      id: `tabla/${fila.n}`,
      ...fila,
      parte: fila.pasos / tope,
      salto:
        escrito === undefined || anterior === null ? null : { veces: fila.pasos / anterior.pasos, escrito },
    };
  });
}

const EN_LA_MUESTRA = 24;

/** Una lista corta, preparada igual que la que se cuenta. `null` si el algoritmo no trabaja con una lista. */
export function listaDeMuestra({ algoritmo, entrada, semilla }: Prueba): readonly number[] | null {
  if (algoritmo === 'fib-recursiva' || algoritmo === 'fib-con-tabla') return null;
  const ordena = algoritmo === 'insercion' || algoritmo === 'mezcla';
  return prepararLista(ordena ? entrada : 'en-orden', EN_LA_MUESTRA, semilla).map(
    (valor) => (valor + 1) / EN_LA_MUESTRA,
  );
}

/** Otros tamaños: uno entre los dos últimos y el mayor que admite la escena. */
export function acciones(estado: Estado): readonly Accion[] {
  const { filas, configuracion } = estado;
  const [penultima, ultima] = filas.slice(-2);
  const enMedio =
    penultima === undefined || ultima === undefined ? null : Math.floor((penultima.n + ultima.n) / 2);
  const mayor = proximo(estado) === null ? null : configuracion.hasta;
  return [...new Set([enMedio, mayor])]
    .flatMap((n) => (n === null ? [] : [{ tipo: 'probar-con', n } as const]))
    .filter((accion) => motor.reducir(estado, accion).estado !== estado);
}
