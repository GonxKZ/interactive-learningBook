/** Lo que se cambia antes de empezar: a cuántos niveles está el fallo y cada cuánto falla. */
import { MAS_NIVELES } from '#dominio/instrumentos/ins-coste-de-lanzar/cuenta.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-coste-de-lanzar/instrumento.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const CADA_CUANTAS = [0, 100, 500, 1000, 2000] as const;

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'numero',
    id: 'niveles',
    rotulo: 'A cuántos niveles está el fallo',
    minimo: 1,
    maximo: MAS_NIVELES,
    escribir: (niveles) => (niveles === 1 ? 'un nivel' : `${niveles} niveles`),
    leer: ({ niveles }) => niveles,
    poner: (configuracion, niveles) => ({ ...configuracion, niveles }),
  },
  {
    clase: 'elegir',
    id: 'falla-cada',
    rotulo: 'Falla una de cada',
    opciones: CADA_CUANTAS.map((cuantas) => ({
      valor: String(cuantas),
      rotulo: cuantas === 0 ? 'ninguna' : numeroEscrito(cuantas),
    })),
    leer: ({ fallaCada }) => String(fallaCada),
    poner: (configuracion, valor) => ({
      ...configuracion,
      fallaCada: CADA_CUANTAS.find((cuantas) => String(cuantas) === valor) ?? configuracion.fallaCada,
    }),
  },
];
