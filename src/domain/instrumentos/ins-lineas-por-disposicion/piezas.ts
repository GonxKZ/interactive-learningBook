import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { contenidoDe, LINEA, LINEAS } from './disposicion.ts';
import { cuentaDe, usadosDe } from './estado.ts';
import type { Estado } from './estado.ts';
import { COMO, idDeLinea } from './narracion.ts';

export const piezas = (): readonly IdPieza[] => ['memoria', 'cuenta'];

function examinarLinea(estado: Estado, id: string, linea: number): PiezaViva | null {
  if (linea >= LINEAS) return null;
  const traida = estado.traidas.includes(linea);
  return {
    id,
    padre: 'memoria',
    nombre: `Línea ${linea}`,
    valor: traida ? `traída, ${usadosDe(estado, linea)} de ${LINEA} bytes usados` : 'sin traer',
    explicacion: `Tiene ${contenidoDe(estado.disposicion, linea)}. O viene entera o no viene.`,
    partes: [],
    relaciones: [],
    termino: 'linea-de-cache',
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const { lineas, traidos, usados } = cuentaDe(estado);
  switch (id) {
    case 'memoria':
      return {
        id,
        padre: null,
        nombre: 'La memoria',
        valor: `${lineas} de ${LINEAS} líneas traídas`,
        explicacion: `Treinta y dos partículas de 64 bytes. Están guardadas así, ${COMO[estado.disposicion]}. De las cuatro maneras ocupan lo mismo.`,
        partes: Array.from({ length: LINEAS }, (_, linea) => idDeLinea(linea)),
        relaciones: [],
      };
    case 'cuenta':
      return {
        id,
        padre: null,
        nombre: 'Lo que se aprovecha',
        valor: `${usados} bytes usados de ${traidos} traídos, ${estado.accesos} accesos`,
        explicacion:
          'Los bytes que el programa ha leído o escrito, contados una vez, frente a los que han viajado para eso.',
        partes: [],
        relaciones: [],
      };
    default: {
      const linea = /^memoria\/linea-(\d+)$/u.exec(id)?.[1];
      return linea === undefined ? null : examinarLinea(estado, id, Number(linea));
    }
  }
}
