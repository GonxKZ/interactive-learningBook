/** Lo que se cambia antes de empezar: el tamaño, las tarjetas, el enlace y la manera de repartirse el trabajo. */
import { enBytes } from '#dominio/instrumentos/ins-coste-de-un-allreduce/cuenta.ts';
import { NVLINK, PCIE } from '#dominio/instrumentos/ins-coste-de-un-allreduce/instrumento.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-coste-de-un-allreduce/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const MENOR = 4096;
const TAMANOS = 10;

const MANERAS = [
  { valor: 'anillo', rotulo: 'En anillo' },
  { valor: 'arbol', rotulo: 'En árbol' },
  { valor: 'todas-a-la-0', rotulo: 'Todas a la 0' },
] as const;
const CUANTAS = [2, 4, 8] as const;
const ENLACES = [
  { valor: 'pcie', rotulo: 'PCIe, 13,4 GB/s', caudal: PCIE },
  { valor: 'nvlink', rotulo: 'NVLink, 450 GB/s', caudal: NVLINK },
] as const;

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'manera',
    rotulo: 'Cómo se suman',
    opciones: MANERAS,
    leer: ({ manera }) => manera,
    poner: (configuracion, valor) => ({
      ...configuracion,
      manera: MANERAS.find((una) => una.valor === valor)?.valor ?? configuracion.manera,
    }),
  },
  {
    clase: 'numero',
    id: 'tamano',
    rotulo: 'El vector',
    ayuda: 'Lo que pone cada tarjeta.',
    minimo: 0,
    maximo: TAMANOS - 1,
    escribir: (valor) => enBytes(MENOR * 4 ** valor),
    leer: ({ bytes }) => Math.round(Math.log2(bytes / MENOR) / 2),
    poner: (configuracion, valor) => ({ ...configuracion, bytes: MENOR * 4 ** valor }),
  },
  {
    clase: 'elegir',
    id: 'tarjetas',
    rotulo: 'Tarjetas',
    opciones: CUANTAS.map((cuantas) => ({ valor: String(cuantas), rotulo: String(cuantas) })),
    leer: ({ tarjetas }) => String(tarjetas),
    poner: (configuracion, valor) => ({
      ...configuracion,
      tarjetas: CUANTAS.find((cuantas) => String(cuantas) === valor) ?? configuracion.tarjetas,
    }),
  },
  {
    clase: 'elegir',
    id: 'enlace',
    rotulo: 'El enlace',
    opciones: ENLACES.map(({ valor, rotulo }) => ({ valor, rotulo })),
    leer: ({ caudal }) => (caudal === NVLINK ? 'nvlink' : 'pcie'),
    poner: (configuracion, valor) => ({
      ...configuracion,
      caudal: ENLACES.find((uno) => uno.valor === valor)?.caudal ?? configuracion.caudal,
    }),
  },
  {
    clase: 'numero',
    id: 'latencia',
    rotulo: 'Lo que cuesta un mensaje vacío',
    minimo: 0,
    maximo: 50,
    salto: 5,
    escribir: (valor) => `${String(valor)} µs`,
    leer: ({ latencia }) => latencia,
    poner: (configuracion, latencia) => ({ ...configuracion, latencia }),
  },
];
