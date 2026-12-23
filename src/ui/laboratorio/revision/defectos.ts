/** Qué puede estar mal en la vista de una mesa, y dónde se apunta. */

export type ReglaDeVista =
  /** Se dibuja en cualquier estado y siempre igual. */
  | 'dibujo'
  /** Cada pieza que existe se ve una vez, y no se ve ninguna que no exista. */
  | 'piezas'
  /** Cada flecha es una relación que declara el motor. */
  | 'relaciones'
  /** El texto que el banco cambia cuando llega un dato está señalado, una vez por pieza, y cambia con el dato. */
  | 'valores'
  /** Un dato que viaja sale de una pieza que se veía y llega a una que se ve. */
  | 'viajes'
  /** Lo que cambia en el motor cambia en el dibujo. */
  | 'cambios'
  /** Ningún `id` se repite cuando la misma vista está varias veces en la página. */
  | 'identificadores'
  /** En papel no queda nada que haya que pulsar. */
  | 'papel'
  /** Todo lo que se pulsa dice qué hace. */
  | 'controles'
  | 'ajustes'
  | 'acciones';

export interface DefectoDeVista {
  readonly regla: ReglaDeVista;
  /** «escena «sb», paso 3, en papel». */
  readonly donde: string;
  readonly mensaje: string;
}

export type Anotar = (regla: ReglaDeVista, donde: string, mensaje: string) => void;

/** Defectos de una misma regla que se cuentan: los demás suelen ser el mismo con otras palabras. */
const DEFECTOS_POR_REGLA = 3;

export function crearLibreta(): { readonly defectos: readonly DefectoDeVista[]; readonly anotar: Anotar } {
  const defectos: DefectoDeVista[] = [];
  return {
    defectos,
    anotar: (regla, donde, mensaje) => {
      const suyos = defectos.filter((defecto) => defecto.regla === regla);
      if (suyos.length >= DEFECTOS_POR_REGLA || suyos.some((defecto) => defecto.mensaje === mensaje)) return;
      defectos.push({ regla, donde, mensaje });
    },
  };
}

/** Uno por línea, para que una prueba que falla diga qué ha visto. */
export const explicarVista = (defectos: readonly DefectoDeVista[]): string =>
  defectos.map(({ regla, donde, mensaje }) => `[${regla}] ${donde}: ${mensaje}`).join('\n');
