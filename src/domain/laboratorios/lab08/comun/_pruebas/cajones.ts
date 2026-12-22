/**
 * Una estructura de juguete para probar lo que comparten las mesas: cuatro cajones de 64 bytes, uno por
 * línea. Abrir uno son dos pasos: leer la etiqueta y seguirla hasta el fondo del cajón. La llave solo está
 * puesta entre uno y otro.
 */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Estructura } from '../marcha.ts';
import type { Acceso } from '../memoria.ts';
import { cifrasDeAcceso } from '../piezas.ts';
import { crearMotor } from '../taller.ts';

export interface ConfiguracionDeCajones {
  readonly programa: readonly number[];
  /** Líneas que caben en la caché, de una vía por conjunto. */
  readonly lineas: number;
}
/** Cuántas veces se ha abierto cada cajón. */
export type Cajones = readonly number[];
export interface PasoDeCajon {
  readonly tipo: 'etiqueta' | 'fondo';
  readonly cajon: number;
  readonly comparaciones: number;
}

const CAJONES = 4;
const BASE = 0x100;

const lectura = (direccion: number, salto: boolean): Acceso => ({
  tipo: 'lectura',
  direccion,
  bytes: 8,
  salto,
});

export const estructuraDeCajones: Estructura<ConfiguracionDeCajones, Cajones, number, PasoDeCajon, string> = {
  montar: ({ programa, lineas }) => ({
    datos: Array.from({ length: CAJONES }, () => 0),
    programa,
    geometria: { bytes: lineas * 64, vias: 1, bytesPorLinea: 64 },
  }),
  motivo: (_, cajon) => (cajon >= 0 && cajon < CAJONES ? null : `Solo hay ${CAJONES} cajones.`),
  // El cajón 3 está vacío: abrirlo no tiene ningún paso.
  planear: (_, cajon) => ({
    pasos:
      cajon === 3
        ? []
        : [
            { tipo: 'etiqueta', cajon, comparaciones: 1 },
            { tipo: 'fondo', cajon, comparaciones: 0 },
          ],
    resultado: cajon === 3 ? 'vacío' : 'abierto',
  }),
  accesos: (_, { tipo, cajon }) => [
    lectura(BASE + cajon * 64 + (tipo === 'etiqueta' ? 0 : 32), tipo === 'fondo'),
  ],
  aplicar: (datos, { tipo, cajon }) =>
    tipo === 'fondo' ? datos.map((veces, cual) => (cual === cajon ? veces + 1 : veces)) : datos,
};

export const motorDeCajones = crearMotor({
  id: 'lab08/cajones',
  estructura: estructuraDeCajones,
  relato: {
    nombrar: (cajon) => `abrir el cajón ${cajon}`,
    rotular: ({ tipo }) => (tipo === 'etiqueta' ? 'Lee la etiqueta' : 'Mira el fondo'),
    contar: ({ tipo, cajon }) => ({
      texto: tipo === 'etiqueta' ? 'La etiqueta dice dónde mirar.' : 'Está abierto.',
      piezas: [`cajon-${cajon}`, 'llave'],
    }),
    resolver: (cajon, resultado) => `El cajón ${cajon} está ${resultado}.`,
  },
  anatomia: {
    ocupa: () => [{ desde: BASE, bytes: CAJONES * 64 }],
    quienVive: (_, { desde }) => [`cajon-${(desde - BASE) / 64}`],
    piezas: ({ datos, enCurso }) => [
      ...datos.map((_, cajon) => `cajon-${cajon}`),
      ...(enCurso === null ? [] : ['llave']),
    ],
    examinar: (marcha, id): PiezaViva | null => {
      if (id === 'llave')
        return marcha.enCurso === null
          ? null
          : {
              id,
              padre: null,
              nombre: 'La llave',
              valor: 'puesta',
              explicacion: 'Se quita al acabar.',
              partes: [],
              relaciones: [],
            };
      const cajon = Number(id.replace('cajon-', ''));
      const veces = marcha.datos[cajon];
      if (veces === undefined) return null;
      return {
        id,
        padre: null,
        nombre: `Cajón ${cajon}`,
        valor: `abierto ${veces} veces`,
        explicacion: 'Un cajón.',
        cifras: cifrasDeAcceso(marcha, { desde: BASE + cajon * 64, bytes: 64 }),
        partes: [],
        relaciones: [],
      };
    },
  },
  invariantes: [],
});
