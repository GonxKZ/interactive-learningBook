/** Lo que se cambia en el ejercicio: cuántos bloques caben cerca, cuánto trae cada uno y cómo se recorre la tabla. */
import { motor } from '#dominio/instrumentos/ins-memoria-externa/motor.ts';
import type { Accion, Configuracion, Estado } from '#dominio/instrumentos/ins-memoria-externa/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const RECORRIDOS = {
  'por-filas': 'Por filas',
  'por-columnas': 'Por columnas',
  barajado: 'Barajados',
} as const satisfies Readonly<Record<Configuracion['recorrido'], string>>;

const esRecorrido = (valor: string): valor is Configuracion['recorrido'] => Object.hasOwn(RECORRIDOS, valor);

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'numero',
    id: 'caben',
    rotulo: 'Bloques que caben cerca',
    minimo: 1,
    maximo: 24,
    leer: ({ caben }) => caben,
    poner: (configuracion, caben) => ({ ...configuracion, caben }),
  },
  {
    clase: 'elegir',
    id: 'recorrido',
    rotulo: 'En qué orden se lee la tabla',
    opciones: Object.entries(RECORRIDOS).map(([valor, rotulo]) => ({ valor, rotulo })),
    leer: ({ recorrido }) => recorrido,
    poner: (configuracion, valor) =>
      esRecorrido(valor) ? { ...configuracion, recorrido: valor } : configuracion,
  },
  {
    clase: 'elegir',
    id: 'por-bloque',
    rotulo: 'Datos de cada bloque',
    opciones: ['4', '8', '16'].map((valor) => ({ valor, rotulo: valor })),
    leer: ({ porBloque }) => String(porBloque),
    poner: (configuracion, valor) => ({ ...configuracion, porBloque: Number(valor) }),
  },
];

export const ajustables = ['cuanta-memoria-hace-falta'];

/** Las otras dos maneras de avanzar, además de la que usa la escena cuando se cuenta sola. */
export function acciones(estado: Estado): readonly Accion[] {
  const sola = motor.siguiente(estado);
  if (sola === null) return [];
  return (['leer', 'hasta-el-viaje', 'linea'] as const)
    .filter((tipo) => tipo !== sola.tipo)
    .map((tipo) => ({ tipo }));
}
