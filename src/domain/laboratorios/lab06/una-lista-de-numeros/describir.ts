/** Cómo se llama cada acción antes de hacerla. */
import { parejaPendiente, quedanNumeros } from './estado.ts';
import type { Estado } from './estado.ts';
import { elemento, escribirDato } from './nombres.ts';
import type { Accion } from './sucesos.ts';

export function describir(accion: Accion, estado: Estado): string {
  const { leidos, configuracion } = estado;
  const hay = (puesto: number): boolean => puesto in configuracion.numeros;
  switch (accion.tipo) {
    case 'cambiar':
      return hay(accion.puesto)
        ? `Se crean otra vez las listas con ${escribirDato(accion.numero)} en ${elemento(accion.puesto)}`
        : 'Se cambia un puesto que no está en la lista';
    case 'comparar':
      return hay(accion.uno) && hay(accion.otro)
        ? `Se compara ${elemento(accion.uno)} con ${elemento(accion.otro)}`
        : 'Se compara un puesto que no está en la lista';
    case 'paso':
    case 'uno': {
      if (!quedanNumeros(estado)) {
        return parejaPendiente(estado) === null ? 'No queda nada que sumar' : 'La suma ya ha acabado';
      }
      const cuantos = accion.tipo === 'uno' ? 1 : configuracion.porPaso;
      const ultimo = Math.min(configuracion.numeros.length, leidos + cuantos) - 1;
      return ultimo === leidos
        ? `Se suma ${elemento(leidos)}`
        : `Se suman los números de ${elemento(leidos)} a ${elemento(ultimo)}`;
    }
  }
}
