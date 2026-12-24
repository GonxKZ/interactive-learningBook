/** Lo que se mueve en un paso: el número de cada capítulo que se pide va por su camino hasta él. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { CAPITULOS } from '#dominio/instrumentos/ins-ruta-hasta-un-capitulo/capitulos.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-ruta-hasta-un-capitulo/motor.ts';
import type { Viaje } from '../../laboratorio/vista.ts';

const numeros = new Map(CAPITULOS.map(({ id, volumen, numero }) => [id, `${volumen}·${numero}`]));

/** El número que lleva un capítulo en el libro, con el de su volumen delante. */
export const numeroDe = (capitulo: string): string => numeros.get(capitulo) ?? capitulo;

/** Lo que se toca de un capítulo. El destino tiene su propia pieza, y los demás son partes de la ruta. */
export const piezaDe = ({ destino }: Estado, capitulo: string): IdPieza =>
  capitulo === destino ? 'destino' : `ruta/${capitulo}`;

export const viajes = ({
  sucesos,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] =>
  sucesos.flatMap((uno) =>
    uno.tipo === 'pide'
      ? uno.nuevos.map((nuevo) => ({
          desde: piezaDe(estado, uno.capitulo),
          hacia: piezaDe(estado, nuevo),
          que: numeroDe(nuevo),
        }))
      : [],
  );
