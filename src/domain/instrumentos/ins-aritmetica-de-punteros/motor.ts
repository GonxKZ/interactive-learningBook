import type { Invariante, Motor } from '../../laboratorios/nucleo/motor.ts';
import { aplicar, bytesHasta, empezar } from './maquina.ts';
import type { Accion, Configuracion, Estado, Suceso } from './maquina.ts';
import { examinar, piezas } from './piezas.ts';
import { describir, narrar } from './textos.ts';

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'cada puntero está en un elemento de su array o una posición más allá del último',
    seCumple: ({ punteros }) =>
      punteros.every(({ indice, sobre }) => indice >= 0 && indice <= sobre.valores.length),
  },
  {
    nombre: 'la dirección es la del principio del array más el índice por lo que mide un elemento',
    seCumple: ({ punteros }) =>
      punteros.every(({ indice, sobre, direccion }) => direccion === sobre.base + bytesHasta(sobre, indice)),
  },
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-aritmetica-de-punteros',
  iniciar: empezar,
  reducir: aplicar,
  siguiente: ({ guion, parada }) => (parada === null ? (guion[0] ?? null) : null),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes,
};
