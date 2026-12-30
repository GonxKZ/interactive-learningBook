/**
 * Lo que el medidor recoge dentro de la página: el contrato entre lo que se mide en el navegador
 * (`navegador/medidor.ts`) y los análisis, que son funciones puras y se prueban sin navegador.
 *
 * Todas las cajas están en píxeles CSS y en coordenadas del documento, no de la ventana: así coinciden
 * con las capturas, que se toman de la página entera.
 */
import type { Caja } from './caja.ts';
import type { Rgba } from './color.ts';

export interface ElementoMedido {
  readonly selector: string;
  /** Cómo se lo nombra en el informe: «button «Siguiente»», «text «L1d»». */
  readonly descripcion: string;
  readonly caja: Caja;
  /** Declaraciones `data-auditoria` que le afectan: las suyas y las de sus antepasados (índices). */
  readonly declarantes: readonly number[];
  /** Excepciones del archivo `excepciones.ts` que le afectan (índices en la lista recibida). */
  readonly excepcionesDeArchivo: readonly number[];
}

export interface Declaracion {
  readonly elemento: number;
  /** El valor del atributo tal cual: «permite-solape: el rótulo cruza la flecha a propósito». */
  readonly valor: string;
}

/** Un contenedor que el lector puede desplazar (no la página), con la zona que deja ver ahora mismo. */
export interface Desplazable {
  readonly elemento: number;
  readonly caja: Caja;
}

/** La parte de un nodo de texto que cae en una línea. */
export interface TrozoDeTexto {
  readonly elemento: number;
  /**
   * Flujo al que pertenece. Las líneas de un mismo párrafo pueden tocarse si el interlineado es
   * apretado, y eso es una decisión tipográfica, no un choque: los trozos del mismo grupo no se comparan.
   */
  readonly grupo: string;
  /** Caja de la línea: de la parte alta a la baja de la letra, sin el interlineado. */
  readonly caja: Caja;
  /** Lo que ocupa la tinta: sin el aire que la letra deja encima y debajo. */
  readonly tinta: Caja;
  /**
   * La parte de la tinta que se ve ahora mismo, dentro de todo lo que recorta (también de los
   * contenedores que se desplazan). `null` si ahora no se ve nada. Es lo que se mira en los píxeles.
   */
  readonly visible: Caja | null;
  readonly texto: string;
  /** Tamaño real en pantalla, en píxeles CSS, contando reducciones del dibujo y transformaciones. */
  readonly tamano: number;
  readonly negrita: boolean;
  /**
   * Color de la letra con la opacidad acumulada ya aplicada a su alfa. `null` si no es un color
   * (un relleno con degradado o con trama): entonces el contraste se mide con el color que se ve.
   */
  readonly color: Rgba | null;
  readonly enSvg: boolean;
  /** Control al que pertenece el texto (es su etiqueta o está dentro), o `null`. */
  readonly control: number | null;
  /** Antepasado más cercano con fondo o borde visible: el recuadro que el lector ve como su caja. */
  readonly contenedor: number | null;
  /**
   * Antepasados que recortan lo que se sale de ellos, con la zona que dejan ver. Si dentro de uno hay algo que se
   * desliza y ya esconde parte del texto, a él solo le llega el resto: `llega`.
   */
  readonly recortes: readonly { readonly elemento: number; readonly caja: Caja; readonly llega?: Caja }[];
  /** Pertenece a un control deshabilitado: WCAG lo exime del contraste. */
  readonly deshabilitado: boolean;
  /**
   * Está dentro de un elemento con `position: fixed`, que se mueve con la ventana y no con el
   * documento. Lo pegajoso no cuenta: se puede llegar a él desplazando, como a todo lo demás.
   */
  readonly fijo: boolean;
  /** Está dentro de una ficha, un menú o un diálogo abiertos en la capa superior. */
  readonly enCapaSuperior: boolean;
  /**
   * Está dentro de un contenedor que el lector puede desplazar (no la página): su posición depende de
   * cuánto se haya desplazado y lo que no se ve ahora se puede ver después.
   */
  readonly enDesplazable: boolean;
  /** Esos contenedores, de fuera adentro. */
  readonly desplazables: readonly Desplazable[];
}

export interface Control {
  readonly elemento: number;
  readonly caja: Caja;
  /** Mismo sentido que en los textos: los controles de una misma línea de texto no se comparan. */
  readonly grupo: string;
  /** Control que lo contiene, si lo hay. */
  readonly dentroDe: number | null;
  /**
   * Zona que de verdad responde al puntero, medida preguntando al navegador qué hay en cada punto
   * alrededor del centro. `null` si en su centro manda otro elemento. Si ha quedado fuera de la vista en
   * algo que se desplaza, se mide después de traerlo, y la zona se da donde está ahora.
   */
  readonly alcance: Caja | null;
  /** Quién responde en su centro cuando no es él. */
  readonly tapadoPor: number | null;
  /** Enlace dentro de una frase: WCAG lo exime del tamaño mínimo. */
  readonly enLinea: boolean;
  /** Contenedores desplazables en los que está, de fuera adentro. */
  readonly desplazables: readonly Desplazable[];
  /** Pieza de un dibujo (`data-pieza`). */
  readonly pieza: boolean;
  readonly enSvg: boolean;
  readonly deshabilitado: boolean;
  readonly fijo: boolean;
  readonly enCapaSuperior: boolean;
}

/** Un texto sobre el que hay pintado otro elemento, según el navegador en varios puntos de su tinta. */
export interface Tapado {
  readonly trozo: number;
  readonly tapa: number;
  readonly puntos: number;
  readonly de: number;
}

/** Un trazo o un borde de un dibujo que pasa por donde hay letras. */
export interface Cruce {
  readonly trozo: number;
  readonly dibujo: number;
  /** El dibujo está pintado encima del texto, o debajo y se le ve atravesarlo. */
  readonly posicion: 'encima' | 'debajo';
  /** Qué parte del dibujo: su trazo, el borde de su relleno o la punta de una flecha. */
  readonly parte: 'trazo' | 'relleno' | 'marcador';
  readonly muestras: number;
}

/** Un elemento que sobresale de la ventana por los lados sin que su padre lo haga tanto: el culpable. */
export interface Desborda {
  readonly elemento: number;
  readonly izquierda: number;
  readonly derecha: number;
  /** Si dibuja algo propio (fondo, borde, imagen, dibujo) o solo contiene texto, que se mide aparte. */
  readonly pinta: boolean;
}

/**
 * Una línea que un contenedor que no se desplaza esconde del todo. Casi siempre es a propósito (un
 * cajón cerrado, el texto para lectores de pantalla), salvo si otra línea del mismo bloque asoma por el
 * mismo contenedor: entonces el párrafo está cortado.
 */
export interface TextoEscondido {
  readonly elemento: number;
  readonly grupo: string;
  readonly tinta: Caja;
  readonly texto: string;
  /** El contenedor que lo esconde, con su caja. */
  readonly por: { readonly elemento: number; readonly caja: Caja };
}

export interface LineasDeBloque {
  readonly elemento: number;
  readonly lineas: number;
  readonly maximo: number;
}

export interface Elipsis {
  readonly elemento: number;
  /** Píxeles de texto que no se ven. */
  readonly oculto: number;
}

/** Un elemento fijo o pegajoso: se queda en la ventana mientras el documento pasa por debajo. */
export interface Fijo {
  readonly elemento: number;
  /** Zonas en las que pinta algo opaco, en coordenadas de la ventana, mientras está fijo. */
  readonly zonas: readonly Caja[];
  /**
   * Desplazamientos verticales del documento entre los que está fijo. Uno pegajoso solo lo está
   * desde que su contenedor llega al borde hasta que se acaba; antes y después va con el texto.
   * `hasta` es `null` si sigue fijo hasta el final.
   */
  readonly desde: number;
  readonly hasta: number | null;
}

export interface AtributoInvalido {
  readonly elemento: number;
  readonly atributo: string;
  readonly valor: string;
}

export interface ReferenciaRota {
  readonly elemento: number;
  readonly atributo: string;
  readonly destino: string;
}

export interface Instantanea {
  readonly ventana: { readonly ancho: number; readonly alto: number };
  /**
   * Cuánto estaba desplazado el documento al medir. Lo fijo se mide en la ventana: su caja en el
   * documento es la de la ventana más este desplazamiento.
   */
  readonly desplazamiento: { readonly x: number; readonly y: number };
  /** Lo que mide el documento entero: si es más ancho que la ventana, la página se desplaza de lado. */
  readonly documento: { readonly ancho: number; readonly alto: number };
  readonly elementos: readonly ElementoMedido[];
  readonly declaraciones: readonly Declaracion[];
  readonly textos: readonly TrozoDeTexto[];
  readonly escondidos: readonly TextoEscondido[];
  readonly controles: readonly Control[];
  readonly tapados: readonly Tapado[];
  readonly cruces: readonly Cruce[];
  readonly desbordan: readonly Desborda[];
  /**
   * Fichas, menús y diálogos abiertos en la capa superior. `fijo` dice si van con la ventana; si no,
   * van con el documento, pero no lo agrandan: lo que se salga de él no se puede alcanzar.
   */
  readonly capaSuperior: readonly { readonly elemento: number; readonly fijo: boolean }[];
  readonly fijos: readonly Fijo[];
  readonly lineas: readonly LineasDeBloque[];
  readonly elipsis: readonly Elipsis[];
  readonly vacios: readonly number[];
  readonly imagenesRotas: readonly number[];
  readonly atributosInvalidos: readonly AtributoInvalido[];
  readonly referenciasRotas: readonly ReferenciaRota[];
}
