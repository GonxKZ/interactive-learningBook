/** Lo que se lee con cada copia. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Suceso } from './estado.ts';

export const idDeElemento = (lugar: number): IdPieza => `paquete/${lugar + 1}`;

const faltan = (quedan: number): string =>
  quedan === 0
    ? 'Era el último, y los puntos desaparecen.'
    : quedan === 1
      ? 'Falta uno.'
      : `Faltan ${quedan}.`;

function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'copia': {
      const { patron, con, copia, quedan, enPlegado, primera } = suceso;
      if (enPlegado) {
        return primera
          ? `Se empieza por \`${copia}\`, el que está del lado de los puntos. ${faltan(quedan)}`
          : `\`${copia}\` se junta con lo que ya había, y todo eso queda entre paréntesis. ${faltan(quedan)}`;
      }
      return copia === con
        ? `Se pone \`${con}\` en la lista. ${faltan(quedan)}`
        : `Se copia \`${patron}\` con \`${con}\`, y sale \`${copia}\`. ${faltan(quedan)}`;
    }
    case 'vacio':
      return suceso.enPlegado
        ? 'El paquete está vacío, y queda solo el valor inicial.'
        : `El paquete está vacío, y de \`${suceso.patron}...\` no queda nada.`;
    case 'no-compila':
      return 'El paquete está vacío y no hay valor inicial. Con este operador la norma no dice qué poner, y no compila.';
    case 'acabado':
      return 'Ya no quedan puntos.';
  }
}

export const narrar = (suceso: Suceso): Narracion => {
  const texto = contar(suceso);
  return suceso.tipo === 'acabado' ? { texto } : { texto, categoria: 'norma', piezas: ['paquete', 'queda'] };
};
