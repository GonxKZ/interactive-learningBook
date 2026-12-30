/** Una clase con sus miembros, y el sitio que le toca a cada uno dentro de un objeto. Las cuentas son las de `lab04/struct`. */
import {
  cerrar,
  colocarMiembro,
  disponerTipos,
  empezar,
} from '../../laboratorios/lab04/comun/disposicion.ts';
import type { Colocacion, Contexto } from '../../laboratorios/lab04/comun/disposicion.ts';
import type { Agregado, Miembro as MiembroDeStruct } from '../../laboratorios/lab04/comun/declaracion.ts';

export const TIPOS = ['bool', 'short', 'int', 'double', 'Vacia'] as const;
export type Tipo = (typeof TIPOS)[number];

export interface Miembro {
  readonly nombre: string;
  readonly tipo: Tipo;
  /** Hay uno para toda la clase, y no está en los objetos. */
  readonly estatico?: true;
  /** Lleva `[[no_unique_address]]`. Solo cambia algo si es una `Vacia`. */
  readonly sinSitio?: true;
}

export const NOMBRE = 'Particula';
const CON_VACIA: Contexto = {
  lenguaje: 'c++',
  entorno: disponerTipos([{ nombre: 'Vacia', clase: 'struct', miembros: [] }], 'c++'),
};

const enElObjeto = ({ nombre, tipo, sinSitio }: Miembro): MiembroDeStruct => ({
  nombre,
  tipo,
  ...(sinSitio === true && { solapable: true }),
});

export interface Objeto {
  readonly colocados: readonly Colocacion[];
  /** Hasta dónde llega lo colocado. */
  readonly ocupa: number;
  /** El tamaño ya redondeado, o `null` si no están todos. */
  readonly mide: number | null;
  readonly alineacion: number;
}

/** Los primeros `cuantos` miembros en su sitio. Con `entera`, se redondea también el tamaño. */
export function colocar(miembros: readonly Miembro[], cuantos: number, entera: boolean): Objeto {
  const suyos = miembros
    .slice(0, cuantos)
    .filter(({ estatico }) => estatico !== true)
    .map(enElObjeto);
  const agregado: Agregado = { nombre: NOMBRE, clase: 'struct', miembros: suyos };
  const parcial = suyos.reduce(
    (hasta, miembro) => colocarMiembro(hasta, miembro, agregado, CON_VACIA),
    empezar(agregado),
  );
  return {
    colocados: parcial.colocados,
    ocupa: parcial.bytes,
    mide: entera ? cerrar(parcial, agregado, CON_VACIA).bytes : null,
    alineacion: parcial.alineacion,
  };
}

/** Unos bytes seguidos en los que no hay nada. */
export interface Hueco {
  readonly desde: number;
  readonly bytes: number;
  /** El miembro que viene detrás y obliga a dejarlo, o `null` si es el del final. */
  readonly por: string | null;
}

/** Los bytes que llena un miembro. Una `Vacia` está en uno aunque no lo llene. */
const bytesDe = ({ desde, bits }: Colocacion): readonly number[] =>
  Array.from({ length: Math.max(1, bits / 8) }, (_, i) => desde / 8 + i);

export function huecosDe({ colocados, ocupa, mide }: Objeto): readonly Hueco[] {
  const llenos = new Set(colocados.flatMap(bytesDe));
  const hasta = mide ?? ocupa;
  const huecos: Hueco[] = [];
  for (let desde = 0; desde < hasta; desde++) {
    if (llenos.has(desde)) continue;
    let fin = desde;
    while (fin < hasta && !llenos.has(fin)) fin++;
    const detras = colocados.find((uno) => uno.desde / 8 === fin);
    huecos.push({ desde, bytes: fin - desde, por: detras?.componente ?? null });
    desde = fin;
  }
  return huecos;
}

export const sinUsar = (objeto: Objeto): number =>
  huecosDe(objeto).reduce((suma, { bytes }) => suma + bytes, 0);
