/** Lo que se escribe al nacer y al apagarse: un número que pasa de `libre` a la casilla, o al revés. */
import type { mesaDeLaReserva } from '#dominio/instrumentos/ins-pool-de-particulas/instrumento.ts';
import { idDeCasilla } from '#dominio/instrumentos/ins-pool-de-particulas/piezas.ts';
import type { Suceso } from '#dominio/instrumentos/ins-pool-de-particulas/simulacion.ts';
import type { Dibujo, PropsDeVista, Viaje } from '../../laboratorio/vista.ts';

type Props = PropsDeVista<typeof mesaDeLaReserva>;
type DeUnPaso = NonNullable<Dibujo<Props['configuracion'], Props['estado'], unknown, Suceso>['viajes']>;

/** Lo que cabe en el papelito que viaja. */
const escrito = (numero: number, caben: number): string => (numero > caben ? '¿?' : String(numero));

/** Al apagarse, primero se guarda la que era la primera, y después se pone ella. */
const alApagarse = (casilla: number, siguiente: number, caben: number): readonly Viaje[] => [
  { desde: 'libre', hacia: idDeCasilla(casilla), que: escrito(siguiente, caben), tramo: [0, 0.5] },
  { desde: idDeCasilla(casilla), hacia: 'libre', que: String(casilla), tramo: [0.5, 1] },
];

export const viajes: DeUnPaso = ({ sucesos, anterior: { casillas } }) =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo === 'nace')
      return [
        { desde: idDeCasilla(suceso.casilla), hacia: 'libre', que: escrito(suceso.libre, casillas.length) },
      ];
    return suceso.tipo === 'se-apaga' || suceso.tipo === 'otra-vez'
      ? alApagarse(suceso.casilla, suceso.siguiente, casillas.length)
      : [];
  });
