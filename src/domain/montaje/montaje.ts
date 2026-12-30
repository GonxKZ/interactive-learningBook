/**
 * Un montaje: lo que se levanta del papel, descrito con datos.
 *
 * Quien escribe una lámina no dibuja. Una función pura dice qué sólidos hay para un estado: cuánto miden, de qué
 * están hechos, qué pieza son y hacia dónde se apartan. El motor pinta los mismos sólidos en tinta y en materia,
 * lleva cada uno de un estado al siguiente siguiendo su `id`, y calcula sombras, secciones, despiece y rótulos.
 *
 * Ejes: x hacia la derecha, y hacia arriba, z hacia quien mira. Los sólidos se apoyan: `en` es el centro de su base.
 */
import type { IdPieza } from '../compartido/identificadores.ts';

export type V3 = readonly [x: number, y: number, z: number];

export const MATERIALES = [
  'papel',
  'carton',
  'resina',
  'laca',
  'cobre',
  'oro',
  'estaño',
  'silicio',
  'oxido',
  'tungsteno',
  'electrodo',
  'aluminio',
  'plastico',
  'ceramica',
  'vidrio',
  'dato',
] as const;
export type Material = (typeof MATERIALES)[number];

interface DeSolido {
  /** Quién es. El mismo `id` en dos estados es la misma cosa, que va de un sitio a otro. */
  readonly id: string;
  /** Pieza de la anatomía a la que pertenece. Varios sólidos pueden ser la misma pieza. */
  readonly pieza?: IdPieza;
  /** Cuál de ellas, si hay varias iguales: el chip 4 de ocho. Se señala como `chip#4`, y todo lo suyo, como `#4`. */
  readonly ejemplar?: string;
  readonly en: V3;
  readonly material: Material;
  /** Grados alrededor de x, de y y de z, en ese orden, sobre el centro de la base. */
  readonly giro?: V3;
  /** De −1 a 1: más oscuro o más claro que su material. Para distinguir vecinos iguales. */
  readonly tono?: number;
  /** Radio del canto. Sin él, un 4 % del lado menor: el canto es lo que recoge la luz. */
  readonly canto?: number;
  /** Píxeles que mide como poco, por lejos que esté. Para lo que no hay que perder de vista al bajar. */
  readonly minimo?: number;
  /** No es la cosa, sino una señal de dónde está. Con `minimo`: se apaga cuando la cosa ya se ve de su tamaño. */
  readonly senal?: boolean;
  /** De 0 a 1: cuánto dato lleva encima. Es la única luz propia del libro. */
  readonly luz?: number;
  /** Hacia dónde se aparta en el despiece. Sin él se queda en su sitio (véase `despiezar`). */
  readonly aparte?: V3;
  /** De 0 a 1: cuándo le toca apartarse. Los de turno 0 salen primero. */
  readonly turno?: number;
  /** Lo atraviesa el plano de corte del montaje. */
  readonly corta?: Corta;
  /** Muchos iguales en filas y columnas. No ocupan memoria, sean cien o cien millones. */
  readonly copias?: Copias;
  /** Letra impresa en su cara de arriba, en unidades del sólido y desde su centro. */
  readonly impresos?: readonly Impreso[];
}

export interface Impreso {
  readonly texto: string;
  /** Centro del texto. */
  readonly en: readonly [x: number, z: number];
  /** Alto de la letra. */
  readonly cuerpo: number;
  readonly tinta?: 'tinta' | 'acento' | 'claro';
  readonly letra?: 'interfaz' | 'codigo';
}

export type Solido = DeSolido &
  (
    | { readonly forma: 'caja' | 'cilindro' | 'esfera'; readonly mide: V3 }
    /** Hueco y abierto por arriba. `lleno`, de 0 a 1, es hasta dónde llega el dato que guarda. */
    | { readonly forma: 'vaso'; readonly mide: V3; readonly pared: number; readonly lleno?: number }
    /** Va de `en` a `hasta`; `arco` es cuánto se levanta en el centro. */
    | { readonly forma: 'hilo'; readonly hasta: V3; readonly radio: number; readonly arco?: number }
    /** Muchos puntos sueltos, cada uno con su sitio y su tamaño: x, y, z, veces el diámetro (0 no se ve). */
    | {
        readonly forma: 'nube';
        readonly puntos: Float32Array;
        readonly diametro: number;
        readonly edicion?: number;
      }
    /** Papel plegado. La malla la hace `src/ui/motor/hojas.ts`. */
    | { readonly forma: 'hoja'; readonly hoja: Hoja; readonly grosor?: number }
  );
export type Forma = Solido['forma'];

export interface Copias {
  /** Cuántas a lo largo de x, de y y de z. */
  readonly cuantas: V3;
  /** De una a la siguiente. Si el sólido está girado, cada copia gira en su sitio y la fila no gira con ellas. */
  readonly paso: V3;
  /**
   * La luz de cada copia (en un vaso, lo lleno que está), de 0 a 255, con x por dentro, luego z y luego y. El motor
   * la vuelve a leer cuando cambia `edicion`: se puede escribir siempre en la misma lista.
   */
  readonly luces?: Uint8Array;
  readonly edicion?: number;
  /** Una copia que no se dibuja, porque en su sitio está lo que se ha abierto. */
  readonly menos?: V3;
}

export interface Pliegue {
  /** Dos puntos distintos de la recta. Mirando de uno a otro, gira lo que queda a la izquierda. */
  readonly de: readonly [x: number, z: number];
  readonly a: readonly [x: number, z: number];
  /** De −180 a 180. Con más, el papel atravesaría la mesa. */
  readonly grados: number;
  /**
   * Lo que ocupa el doblez en el plano, en grosores del papel; 5 si no se dice. Al enrollar una hoja sobre sí misma, el
   * doblez de dentro tiene que ser más estrecho que el de fuera: en una carta en tres, 5 el primero y 2,5 el segundo.
   */
  readonly ancho?: number;
}

/** Un recorte de papel en su plano (x, z), con sus pliegues. */
export interface Hoja {
  /** Contorno cerrado, en el sentido de las agujas del reloj. */
  readonly contorno: readonly (readonly [x: number, z: number])[];
  /** Ventanas. No pueden tocarse entre ellas ni llegar al borde: dos con un lado común se escriben como una sola. */
  readonly huecos?: readonly (readonly (readonly [x: number, z: number])[])[];
  /**
   * Se escriben desde el paño que se queda en la mesa hacia fuera: cada uno levanta lo que tiene a su izquierda con los
   * pliegues que ya haya allí. Al revés, el papel se estira.
   *
   * Un pliegue es una recta entera, aunque se dé con dos puntos, y ocupa una franja de `ancho`. Donde dos franjas se
   * pisan el papel también se estira. Por eso en una caja se quita de cada esquina de la base un cuadradito de medio
   * `ancho` por cada lado, tanto de la base como de las paredes.
   *
   * `defectosDeHoja` dice si una hoja incumple algo de esto, y dónde.
   */
  readonly pliegues?: readonly Pliegue[];
  /** Cada texto va entero con el paño en el que cae su centro, así que no puede cruzar un pliegue. */
  readonly impresos?: readonly Impreso[];
}

/**
 * Cómo le afecta el corte. La `tapa` se quita del todo al bajar, para dejar ver lo de dentro; lo que `vuelve` se
 * cierra al bajar; lo que está `siempre` se queda como lo dejó el lector.
 */
export type Corta = 'tapa' | 'vuelve' | 'siempre';

/** Plano vertical que el lector mueve y gira. Se quita lo que queda del lado de su normal. */
export interface Corte {
  /** Grados desde +x hacia +z: 90 corta por delante. */
  readonly grados: number;
  /** Por dónde pasa el eje sobre el que gira. */
  readonly pasaPor: V3;
  /** Recorrido a un lado y a otro de ese eje. */
  readonly recorrido: number;
  /** Lo que hay del eje al borde de la pieza, si es más que el recorrido. Sin él, al empezar a cortar da un salto. */
  readonly borde?: number;
  /** Dónde está de partida: 0 no quita nada, 0,5 pasa por el eje, 1 lo quita todo. */
  readonly parte: number;
  /** Grados que ha tomado al llegar al interior. */
  readonly gradosAlBajar?: number;
}

/** Desde dónde se mira. Con 0 grados se está delante; la altura, de 0 (a ras) a 90 (desde arriba). */
export interface Pose {
  readonly mira: V3;
  readonly distancia: number;
  readonly grados: number;
  readonly altura: number;
}

export interface Montaje {
  /** Metros que mide una unidad. Con esto se encaja un nivel dentro de otro y se dibuja la escala. */
  readonly metros: number;
  readonly solidos: readonly Solido[];
  /** Los turnos del despiece, por orden, si no son los de sus sólidos: al quitar uno, los demás siguen saliendo igual. */
  readonly turnos?: readonly number[];
  /** La pose del grabado impreso, y a la que se vuelve. */
  readonly pose: Pose;
  readonly corte?: Corte;
  /** Lo que se encuentra al entrar en una pieza: otro montaje, a su escala. */
  readonly dentro?: Interior;
  /** Veces la distancia de la cámara entre las que el dibujo se disuelve en el papel. Para lo que no tiene fin. */
  readonly niebla?: readonly [number, number];
}

export interface Interior {
  readonly pieza: IdPieza;
  readonly ejemplar?: string;
  /** Dónde cae el origen del interior, en unidades de fuera. */
  readonly en: V3;
  /** El sólido de fuera al que releva: el motor deja de pintarlo, porque en su sitio está esto. */
  readonly releva?: string;
  /** Grados que hay que girarlo para encajarlo, como en `Solido.giro`. */
  readonly giro?: V3;
  readonly montaje: Montaje;
}

/** Los montajes por los que se pasa al bajar, del de fuera al más hondo. */
export function niveles(montaje: Montaje): readonly [Montaje, ...Montaje[]] {
  const camino: [Montaje, ...Montaje[]] = [montaje];
  for (let abajo = montaje.dentro; abajo !== undefined; abajo = abajo.montaje.dentro)
    camino.push(abajo.montaje);
  return camino;
}
