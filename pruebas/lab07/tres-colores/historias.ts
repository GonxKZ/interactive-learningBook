/**
 * Historias al azar con semilla fija: un programa que crea objetos, cambia punteros y pide recolecciones.
 * Las mismas historias se ejecutan en el motor de la mesa y en una máquina virtual de Java.
 */
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import { ejecutarEnElGrafo, vivosDe } from '#dominio/laboratorios/lab07/tres-colores/_pruebas/referencia.ts';
import type { Grafo } from '#dominio/laboratorios/lab07/tres-colores/_pruebas/referencia.ts';
import type { Instruccion } from '#dominio/laboratorios/lab07/tres-colores/tipos.ts';

export const RAICES = ['x', 'y', 'z'] as const;
export const SEMILLA = 20261222;

export interface Historia {
  readonly programa: readonly Instruccion[];
}

/** Entre 8 y 40 instrucciones, con una recolección al final por lo menos. */
export function crearHistoria(numero: number): Historia {
  let azar: Azar = crearAzar(SEMILLA + numero);
  const tirar = (cuantos: number): number => {
    const tirada = tirarEntero(azar, 0, cuantos - 1);
    ({ azar } = tirada);
    return tirada.valor;
  };
  const uno = <T>(lista: readonly T[]): T | undefined =>
    lista.length === 0 ? undefined : lista[tirar(lista.length)];

  let grafo: Grafo = { campos: new Map(), raices: new Map(RAICES.map((nombre) => [nombre, null])) };
  const programa: Instruccion[] = [];
  const largo = 8 + tirar(32);
  let creados = 0;
  for (let paso = 0; paso < largo; paso += 1) {
    const vivos = vivosDe(grafo);
    const raiz = uno(RAICES) ?? 'x';
    const objeto = uno(vivos);
    const hacia = tirar(4) === 0 ? null : (uno(vivos) ?? null);
    const suerte = tirar(100);
    let instruccion: Instruccion;
    if (objeto === undefined || suerte < 35) {
      creados += 1;
      instruccion = { tipo: 'crear', raiz, tamano: 3, campos: 2, id: `n${creados}` };
    } else if (suerte < 70) instruccion = { tipo: 'enlazar', objeto, campo: tirar(2), hacia };
    else if (suerte < 90) instruccion = { tipo: 'apuntar', raiz, hacia };
    else instruccion = { tipo: 'recolectar' };
    grafo = ejecutarEnElGrafo(grafo, instruccion);
    programa.push(instruccion);
  }
  programa.push({ tipo: 'recolectar' });
  return { programa };
}

/** La historia en una línea que Java pueda leer sin analizar JSON. */
export function escribirHistoria({ programa }: Historia): string {
  const numeroDe = (id: string | null): string => (id === null ? '0' : id.slice(1));
  const raizDe = (nombre: string): string => String(RAICES.findIndex((una) => una === nombre));
  return programa
    .map((instruccion) => {
      switch (instruccion.tipo) {
        case 'crear':
          return `C,${raizDe(instruccion.raiz)},${numeroDe(instruccion.id ?? null)}`;
        case 'enlazar':
          return `E,${numeroDe(instruccion.objeto)},${instruccion.campo},${numeroDe(instruccion.hacia)}`;
        case 'apuntar':
          return `A,${raizDe(instruccion.raiz)},${numeroDe(instruccion.hacia)}`;
        case 'usar':
          return `U,${numeroDe(instruccion.objeto)}`;
        case 'recolectar':
          return 'R';
      }
    })
    .join(' ');
}
