/** Qué campo se pide y quién escribió el mensaje. Con dos historias, valen para las dos. */
import { CAMPOS } from '#dominio/instrumentos/ins-seguir-desplazamientos/mensajes.ts';
import type { Masa } from '#dominio/instrumentos/ins-seguir-desplazamientos/mensajes.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-seguir-desplazamientos/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const QUIEN: readonly { readonly valor: Masa; readonly rotulo: string }[] = [
  { valor: 'sin', rotulo: 'Un programa que no la conoce' },
  { valor: '1', rotulo: 'Uno que puso un 1' },
  { valor: '2.5', rotulo: 'Uno que puso un 2,5' },
];

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'campo',
    rotulo: 'El campo que se pide',
    opciones: CAMPOS.map(({ campo }) => ({ valor: campo, rotulo: campo })),
    leer: ({ campo }) => campo,
    poner: (configuracion, valor) => ({
      ...configuracion,
      campo: CAMPOS.find(({ campo }) => campo === valor)?.campo ?? configuracion.campo,
    }),
  },
  {
    clase: 'elegir',
    id: 'masa',
    rotulo: 'Quién escribió la masa',
    opciones: QUIEN,
    disponible: ({ campo }) => campo === 'masa',
    leer: ({ masa }) => masa,
    poner: (configuracion, valor) => ({
      ...configuracion,
      masa: QUIEN.find((uno) => uno.valor === valor)?.valor ?? configuracion.masa,
    }),
  },
];

export const ajustables = ['una-particula', 'un-campo-nuevo'];
