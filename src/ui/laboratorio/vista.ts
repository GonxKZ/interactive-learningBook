/**
 * Lo que pone cada simulación para que se la vea: una `Vista`, que dibuja un estado, y nada más. Los
 * controles, la línea de tiempo, las fichas, el teclado y el papel los pone el banco, igual para todas.
 *
 * El dibujo mide de alto lo mismo en todos los pasos y con cualquier ajuste. Si creciera o encogiera, movería lo que
 * viene detrás en el libro. Lo mide `pruebas/navegador/sitio-de-tu-historia.navegador.ts` en todas las vistas.
 *
 * Una vista es una función de sus propiedades: con el mismo estado dibuja lo mismo. Se ejecuta también al
 * construir el sitio, sin navegador, y de ahí salen los fotogramas del papel y lo que se ve sin JavaScript.
 */
import type { ComponentType } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { FichaDeMesa, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';

/** Lo que hace tocable un elemento del dibujo. Se reparte entero: `<g {...pieza('hilo-1')}>`. */
export interface AtributosDePieza {
  readonly 'data-pieza': IdPieza;
  /** Es la pieza cuya ficha está abierta. */
  readonly 'data-elegida': '' | undefined;
  /** El lector la está señalando, aquí, en su ficha o en el texto del capítulo. */
  readonly 'data-senalada': '' | undefined;
  /** El paso que se está viendo la ha dejado distinta. */
  readonly 'data-cambiada': '' | undefined;
  /** Está unida por una relación con la pieza elegida o con la señalada. */
  readonly 'data-vecina': '' | undefined;
  readonly role: 'button' | 'group' | undefined;
  readonly tabIndex: 0 | -1 | undefined;
  /** El nombre y el valor que da `examinar`: «Hilo 1: dentro». */
  readonly 'aria-label': string | undefined;
}

/** Lo que hace tocable una flecha del dibujo: `<path {...relacion('p', 'x')}>`. */
export interface AtributosDeRelacion {
  readonly 'data-relacion': string;
  readonly 'data-desde': IdPieza;
  readonly 'data-hacia': IdPieza;
  /** Uno de sus dos extremos es la pieza elegida o la señalada. */
  readonly 'data-encendida': '' | undefined;
}

export interface PropiedadesDeVista<Configuracion, Estado, Accion, Suceso> {
  /** Lo que hay que dibujar. */
  readonly estado: Estado;
  readonly configuracion: Configuracion;
  /** Lo que ha ocurrido en el paso que ha traído hasta aquí. Vacío en el paso 0. */
  readonly sucesos: readonly Suceso[];
  /** El estado de un paso antes. `null` en el paso 0. */
  readonly anterior: Estado | null;
  /** La escena que se está viendo, por si el dibujo cambia de una a otra. */
  readonly escena: string;
  /** Pasos dados desde que el lector tomó el control. */
  readonly paso: number;
  /**
   * Pasos que dura la historia. Con dos a la vez, los de la más larga: las dos se dibujan a la misma escala.
   * Mientras la pregunta está sin contestar es el horizonte de la escena, para no adelantar nada.
   */
  readonly pasos: number;
  /** En papel no hay dedo ni movimiento: todo lo que importa tiene que estar escrito. */
  readonly medio: 'pantalla' | 'papel';
  /** Lo que hace tocable una pieza. */
  readonly pieza: (id: IdPieza) => AtributosDePieza;
  /** Lo que hace tocable la flecha que va de una pieza a otra. */
  readonly relacion: (desde: IdPieza, hacia: IdPieza) => AtributosDeRelacion;
  /** Aplica una acción del lector. `null` si ahora no se puede: en papel o con la pregunta sin contestar. */
  readonly actuar: ((accion: Accion) => void) | null;
  /** Lleva la línea de tiempo a un paso, si el dibujo tiene su propio eje de tiempo. */
  readonly irA: ((paso: number) => void) | null;
}

/** Un dato que va de una pieza a otra en un paso. */
export interface Viaje {
  readonly desde: IdPieza;
  readonly hacia: IdPieza;
  /** Lo que se ve viajar: «42», «0x7f10», «libre». */
  readonly que: string;
  /** Qué parte del paso ocupa, si en el mismo van varios seguidos: primero `[0, 0.5]`, después `[0.5, 1]`. */
  readonly tramo?: readonly [number, number];
}

/** Las propiedades de la vista de una mesa, a partir de la propia mesa: `PropsDeVista<typeof mesaDelTurno>`. */
export type PropsDeVista<M> =
  M extends Mesa<infer Configuracion, infer Estado, infer Accion, infer Suceso>
    ? PropiedadesDeVista<Configuracion, Estado, Accion, Suceso>
    : never;

/**
 * Algo que el lector puede cambiar antes de empezar. El banco lo convierte en su control, y cada cambio
 * vuelve al paso 0 con la configuración nueva.
 */
export type Ajuste<Configuracion> = {
  readonly id: string;
  readonly rotulo: string;
  /** Qué cambia al moverlo, en una frase. */
  readonly ayuda?: string;
  /** Si con esta configuración tiene sentido. Por omisión, siempre. */
  readonly disponible?: (configuracion: Configuracion) => boolean;
} & (
  | {
      readonly clase: 'elegir';
      readonly opciones: readonly { readonly valor: string; readonly rotulo: string }[];
      readonly leer: (configuracion: Configuracion) => string;
      readonly poner: (configuracion: Configuracion, valor: string) => Configuracion;
    }
  | {
      readonly clase: 'numero';
      readonly minimo: number;
      readonly maximo: number;
      readonly salto?: number;
      /** Cómo se lee el valor: «32 KiB», «8 vías». */
      readonly escribir?: (valor: number) => string;
      readonly leer: (configuracion: Configuracion) => number;
      readonly poner: (configuracion: Configuracion, valor: number) => Configuracion;
    }
  | {
      readonly clase: 'activar';
      readonly leer: (configuracion: Configuracion) => boolean;
      readonly poner: (configuracion: Configuracion, valor: boolean) => Configuracion;
    }
  | {
      /** Un programa, una secuencia de accesos: lo que se escribe. */
      readonly clase: 'texto';
      readonly renglones: number;
      readonly leer: (configuracion: Configuracion) => string;
      /** La configuración nueva, o la frase que explica qué está mal escrito. */
      readonly poner: (
        configuracion: Configuracion,
        valor: string,
      ) => Configuracion | { readonly error: string };
    }
);

export interface Dibujo<Configuracion, Estado, Accion, Suceso> {
  readonly Vista: ComponentType<PropiedadesDeVista<Configuracion, Estado, Accion, Suceso>>;
  /**
   * Qué datos se mueven en un paso. El banco los lleva de una pieza a otra, por la flecha que las una si está
   * dibujada, y el valor de la que recibe no cambia hasta que llegan. Al rebobinar vuelven por donde fueron.
   */
  readonly viajes?: (paso: {
    readonly sucesos: readonly Suceso[];
    readonly anterior: Estado;
    readonly estado: Estado;
  }) => readonly Viaje[];
  /** Lo que se puede cambiar antes de empezar, en las escenas que diga `ajustables`. */
  readonly ajustes?: readonly Ajuste<Configuracion>[];
  /** Escenas que enseñan los ajustes. Por omisión, solo `libre`. */
  readonly ajustables?: readonly string[];
  /**
   * Acciones del lector que no tienen un sitio natural en el dibujo. El banco les pone un botón con lo que
   * dice `describir`. Las `alternativas` del motor ya tienen el suyo: aquí van solo las demás.
   */
  readonly acciones?: (estado: Estado) => readonly Accion[];
  /**
   * La pieza cerrada en la que está otra, si no se ve hasta abrirla, como los transistores de una puerta. `null` si
   * tiene que verse. La caja se dibuja siempre, o está a su vez en otra que sí. Lo que se enseña al abrirla lo prueba
   * la propia vista.
   */
  readonly guardadaEn?: (id: IdPieza, estado: Estado) => IdPieza | null;
  /**
   * El dibujo mide lo que mide, aunque haya menos sitio. Un título sin pregunta ni ajustes va en la página del dibujo, y
   * el dibujo le deja su parte de `--alto-de-dibujo`. Con esto se queda como estaba, y el título puede ir en la de
   * delante.
   */
  readonly altoFijo?: true;
}

/** Una mesa con su dibujo, sin que haga falta conocer sus tipos. */
export interface VistaRegistrada {
  readonly ficha: FichaDeMesa;
  readonly usar: <Resultado>(
    con: <Configuracion, Estado, Accion, Suceso>(
      mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
      dibujo: Dibujo<Configuracion, Estado, Accion, Suceso>,
    ) => Resultado,
  ) => Resultado;
}

/** Lo que exporta por defecto cada `Vista.tsx`. */
export function registrarVista<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
  dibujo: Dibujo<Configuracion, Estado, Accion, Suceso>,
): VistaRegistrada {
  return { ficha: mesa.ficha, usar: (con) => con(mesa, dibujo) };
}
