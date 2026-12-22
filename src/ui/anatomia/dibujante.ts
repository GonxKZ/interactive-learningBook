/**
 * Lo que el controlador de una lámina le pide a quien la dibuja.
 *
 * `<anatomia-viva>` lleva los gestos, el teclado, la ficha, los recorridos y «¿y si no estuviera?», y no
 * sabe con qué está hecho el dibujo. Un SVG, un código coloreado, una tabla o un lienzo con cámara valen
 * igual si contestan a estas preguntas. El dibujo, a cambio, no decide nada: enseña el aspecto que le
 * dan y dice dónde está cada pieza.
 *
 * Todas las cajas y los puntos de este archivo van en píxeles de la ventana, como los que devuelve
 * `getBoundingClientRect`.
 */
import type { Anatomia, IndiceDeAnatomia } from '#dominio/anatomia/anatomia.ts';
import type { Aspecto } from '#dominio/anatomia/aspecto.ts';
import type { Caja, Punto } from '#dominio/anatomia/geometria.ts';
import type { RotuloVisto } from '#dominio/anatomia/visto.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';

export interface Dibujante {
  /**
   * Elementos del documento que son esta pieza: el grupo de un SVG, los tramos de un código. El primero
   * recibe el foco del teclado. Un lienzo no tiene ninguno; el controlador pone entonces un botón
   * transparente encima de `cajaDe(pieza)`.
   */
  readonly elementosDe: (pieza: IdPieza) => readonly (HTMLElement | SVGElement)[];
  /** Lo que ocupa ahora mismo, aunque una parte quede fuera de la ventana. `null` si no está dibujada. */
  readonly cajaDe: (pieza: IdPieza) => Caja | null;
  /** Piezas dibujadas en un punto, de la más honda a la que contiene a todas. Se llama en cada fotograma. */
  readonly piezasEn: (punto: Punto) => readonly IdPieza[];
  /** Vínculo que pasa por un punto, con margen para un dedo, por su posición en `anatomia.relaciones`. */
  readonly relacionEn: (punto: Punto) => number | null;
  /** Si el nombre de la pieza se lee en este momento. Solo se puede tocar lo que se lee. */
  readonly seLee: (pieza: IdPieza) => boolean;
  /** Todos los textos que se ven ahora. Con ellos se comprueba que nada se pisa ni se sale. */
  readonly rotulos: () => readonly RotuloVisto[];
  /** Enseña qué está señalado, relacionado, quitado o caído, y los vínculos que tocan. No mueve la cámara. */
  readonly mostrar: (aspecto: Aspecto) => void;
  /**
   * Lleva la cámara hasta dentro de una pieza; con `null`, al dibujo entero. Se puede llamar otra vez a
   * mitad de camino, y entonces sigue desde donde está. La promesa se cumple al llegar o al cambiar de
   * destino, nunca falla.
   */
  readonly mirar: (vista: IdPieza | null, como: 'viajando' | 'de-golpe') => Promise<void>;
  /** Deja de dibujar, suelta lo que escuchaba y quita del documento lo que puso. */
  readonly retirar: () => void;
}

/** Lo que recibe un dibujo al nacer. */
export interface ContextoDeDibujo {
  /** Donde se dibuja. Dentro ya está el dibujo estático, que se ve mientras el nuevo no esté listo. */
  readonly sitio: HTMLElement;
  readonly anatomia: Anatomia;
  readonly indice: IndiceDeAnatomia;
  /** Se avisa cuando las piezas han cambiado de sitio o de tamaño por algo que no ha pedido el controlador. */
  readonly movido: () => void;
  /** Se avisa cuando el lector ha entrado en otra pieza, o ha salido, moviendo él la cámara. */
  readonly entrar: (vista: IdPieza | null) => void;
}

export type CrearDibujante = (contexto: ContextoDeDibujo) => Dibujante | Promise<Dibujante>;
