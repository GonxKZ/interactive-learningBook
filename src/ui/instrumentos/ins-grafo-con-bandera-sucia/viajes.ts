/** Al calcular dónde está una pieza, el sitio de la que la lleva baja hasta ella. */
import type { mesaDelPuerto } from '#dominio/instrumentos/ins-grafo-con-bandera-sucia/instrumento.ts';
import type { Nodo } from '#dominio/instrumentos/ins-grafo-con-bandera-sucia/simulacion.ts';
import type { Dibujo, PropsDeVista, Viaje } from '../../laboratorio/vista.ts';

type Props = PropsDeVista<typeof mesaDelPuerto>;
type DeUnPaso = NonNullable<Dibujo<Props['configuracion'], Props['estado'], unknown, unknown>['viajes']>;

const hondura = (nodos: readonly Nodo[], { de }: Nodo): number => {
  const quien = de === null ? undefined : nodos[de];
  return quien === undefined ? 0 : 1 + hondura(nodos, quien);
};

/** Solo en las grúas y en la cadena: los contenedores sueltos se dibujan juntos. */
export const viajes: DeUnPaso = ({ anterior, estado: { nodos } }) => {
  const calculadas = nodos.filter(
    ({ clase, sucia, de }, lugar) =>
      de !== null && clase !== 'suelto' && !sucia && anterior.nodos[lugar]?.sucia === true,
  );
  const fondo = Math.max(1, ...calculadas.map((nodo) => hondura(nodos, nodo)));
  return calculadas.flatMap((nodo): readonly Viaje[] => {
    const quien = nodo.de === null ? undefined : nodos[nodo.de];
    const turno = hondura(nodos, nodo);
    return quien === undefined
      ? []
      : [{ desde: quien.id, hacia: nodo.id, que: '×', tramo: [(turno - 1) / fondo, turno / fondo] }];
  });
};
