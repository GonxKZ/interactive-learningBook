/** Las operaciones de la mesa, planeadas enteras sobre la estructura tal como está. */
import { mezclar } from '../comun/celdas.ts';
import { aplicarGrabados, crearGrabadora, ensayar } from '../comun/grabadora.ts';
import { b } from './b.ts';
import type { Hecho, Manera, Paso, Resultado } from './hechos.ts';
import { CLAVES_COMO_MUCHO, CLAVE_MAXIMA, iniciarArbol } from './modelo.ts';
import type { Cabecera, EstadoDelArbol, Estrategia, Forma, Operacion } from './modelo.ts';
import { ordenado } from './ordenado.ts';
import { rojinegro } from './rojinegro.ts';

const MANERAS: Readonly<Record<Estrategia, Manera>> = { rojinegro, b, ordenado };

export interface Plan {
  readonly pasos: readonly Paso[];
  readonly resultado: Resultado;
}

export type Motivo = 'clave-rara' | 'no-cabe-mas';

const esClave = (clave: number): boolean => Number.isInteger(clave) && clave >= 0 && clave <= CLAVE_MAXIMA;

export function motivoParaNoHacer(estado: EstadoDelArbol, { tipo, clave }: Operacion): Motivo | null {
  if (tipo === 'recorrer') return null;
  if (!esClave(clave)) return 'clave-rara';
  if (tipo !== 'poner' || estado.cabecera.n < CLAVES_COMO_MUCHO) return null;
  return dondeSeEncuentra(estado, clave) === null ? 'no-cabe-mas' : null;
}

export function planear(estado: EstadoDelArbol, { tipo, clave }: Operacion): Plan {
  const { forma } = estado;
  const g = crearGrabadora<Hecho, Cabecera>(estado);
  const manera = MANERAS[forma.estrategia];
  const resultado = ((): Resultado => {
    switch (tipo) {
      case 'buscar':
        return { tipo: manera.buscar(g, forma, clave) === null ? 'no-esta' : 'esta' };
      case 'poner':
        return { tipo: manera.poner(g, forma, clave) ? 'puesta' : 'ya-estaba' };
      case 'quitar':
        return { tipo: manera.quitar(g, forma, clave) ? 'quitada' : 'no-estaba' };
      case 'recorrer':
        return { tipo: 'recorrido', claves: manera.recorrer(g, forma) };
    }
  })();
  return { pasos: g.pasos(), resultado };
}

export const aplicarPaso = (estado: EstadoDelArbol, paso: Paso): EstadoDelArbol =>
  aplicarGrabados(estado, [paso]);

export const aplicarPlan = (estado: EstadoDelArbol, { pasos }: Plan): EstadoDelArbol =>
  aplicarGrabados(estado, pasos);

/** La dirección en la que está una clave, o `null` si buscarla no la encuentra. */
export const dondeSeEncuentra = (estado: EstadoDelArbol, clave: number): number | null =>
  MANERAS[estado.forma.estrategia].buscar(crearGrabadora<Hecho, Cabecera>(estado), estado.forma, clave);

/**
 * La estructura con sus claves de partida, puestas en ese orden. Si pide `recambios`, después quita claves
 * al azar y las vuelve a poner, siempre con una fuera: la que entra ocupa el hueco de la que acaba de salir.
 * Al final están las mismas claves, y sus nodos ya no siguen ningún orden.
 */
export function montar(forma: Forma, inicial: readonly number[]): EstadoDelArbol {
  const claves = [...new Set(inicial.filter(esClave))].slice(0, CLAVES_COMO_MUCHO);
  const manera = MANERAS[forma.estrategia];
  return ensayar<Hecho, Cabecera, EstadoDelArbol>(iniciarArbol(forma), (g) => {
    for (const clave of claves) manera.poner(g, forma, clave);
    if (claves.length < 2) return;
    let fuera: number | null = null;
    for (let vez = 0; vez < forma.recambios; vez += 1) {
      const clave = claves[mezclar(vez ^ forma.semilla) % claves.length];
      if (clave === undefined || clave === fuera) continue;
      manera.quitar(g, forma, clave);
      if (fuera !== null) manera.poner(g, forma, fuera);
      fuera = clave;
    }
    if (fuera !== null) manera.poner(g, forma, fuera);
  });
}
