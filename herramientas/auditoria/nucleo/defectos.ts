/**
 * Qué defectos sabe encontrar la auditoría visual. Cada clase tiene una explicación para quien escribe
 * el componente: qué ha visto la auditoría y cómo se arregla. La misma tabla alimenta el informe y la
 * guía (docs/guias/auditoria-visual.md).
 */
import type { Caja } from './caja.ts';

export const CLASES_DE_DEFECTO = [
  'solape',
  'tapado',
  'cruce',
  'fuera-de-caja',
  'recorte',
  'elipsis',
  'desborde',
  'fuera-de-ventana',
  'contraste',
  'invisible',
  'letra-pequena',
  'linea-larga',
  'blanco-pequeno',
  'blancos-juntos',
  'vacio',
  'imagen-rota',
  'svg-invalido',
  'referencia-rota',
  'salto',
  'consola',
  'peticion',
  'excepcion',
] as const;
export type ClaseDeDefecto = (typeof CLASES_DE_DEFECTO)[number];

export function esClaseDeDefecto(texto: string): texto is ClaseDeDefecto {
  return CLASES_DE_DEFECTO.some((clase) => clase === texto);
}

/** Un elemento que participa en el defecto: por dónde buscarlo y dónde estaba. */
export interface Implicado {
  /** Índice en `Instantanea.elementos`, para resolver sus excepciones. `null` si no viene de una medida. */
  readonly elemento: number | null;
  readonly selector: string;
  readonly descripcion: string;
  /** En coordenadas del documento. `null` si no ocupa un sitio en la página, como un error de consola. */
  readonly caja: Caja | null;
}

export interface Defecto {
  readonly clase: ClaseDeDefecto;
  /** Qué pasa, con sus cifras, en una frase que entienda quien no ha visto la página. */
  readonly mensaje: string;
  readonly implicados: readonly Implicado[];
}

export interface Explicacion {
  readonly titulo: string;
  readonly que: string;
  readonly arreglo: string;
}

export const EXPLICACIONES: Readonly<Record<ClaseDeDefecto, Explicacion>> = {
  solape: {
    titulo: 'Textos o controles que se pisan',
    que: 'La tinta de dos textos, o un texto y un control, ocupan el mismo sitio.',
    arreglo:
      'Deja sitio a los dos: cambia la disposición en ese ancho, parte el rótulo en dos líneas o muévelo. Encoger la letra no vale.',
  },
  tapado: {
    titulo: 'Algo tapa un texto o un control',
    que: 'Un elemento pintado encima oculta parte de un texto, o impide pulsar un control.',
    arreglo:
      'Lo que se superpone a la página va en `popover` o `<dialog>`. Si es un adorno, que no tenga fondo donde hay texto.',
  },
  cruce: {
    titulo: 'Una línea del dibujo atraviesa un rótulo',
    que: 'Un trazo, una flecha o el borde de una figura pasa por encima o por debajo de las letras.',
    arreglo:
      'Mueve el rótulo o desvía el trazo. Si el rótulo tiene que ir sobre una línea, ponle un fondo propio o un halo del color del papel.',
  },
  'fuera-de-caja': {
    titulo: 'Un texto se sale de su caja',
    que: 'El texto sobresale del recuadro, botón o etiqueta que lo contiene.',
    arreglo: 'Que la caja crezca con su texto (sin anchos ni altos fijos) o que el texto pueda partirse.',
  },
  recorte: {
    titulo: 'Texto cortado',
    que: 'Un contenedor que recorta (`overflow: hidden`, un SVG, un `clip-path`) deja ver solo una parte del texto.',
    arreglo: 'Da al contenedor el tamaño de su contenido, o deja que se desplace de forma visible.',
  },
  elipsis: {
    titulo: 'Puntos suspensivos que esconden texto',
    que: 'El texto no cabe y el navegador lo acorta con «…». El lector no puede saber qué falta.',
    arreglo:
      'Deja que el texto se parta. Si acortarlo es una decisión, declárala con `data-auditoria="permite-elipsis: motivo"` y ofrece el texto completo.',
  },
  desborde: {
    titulo: 'La página se desplaza en horizontal',
    que: 'Algún elemento es más ancho que la ventana y la página entera se puede mover de lado.',
    arreglo:
      'Busca el elemento señalado: una palabra que no se parte, una tabla, un código o un dibujo de ancho fijo. Que se adapte o que se desplace dentro de su propio contenedor.',
  },
  'fuera-de-ventana': {
    titulo: 'Fuera de la ventana',
    que: 'Una ficha, un menú, un panel o un texto queda, en parte, fuera de lo que se ve, y no hay forma de llegar a ello.',
    arreglo:
      'Coloca el panel dentro de la ventana en todos los anchos; si no cabe, que ocupe la ventana y se desplace dentro.',
  },
  contraste: {
    titulo: 'Contraste insuficiente',
    que: 'Medido en los píxeles de la pantalla, sobre el fondo que de verdad hay detrás de las letras, el texto no llega a 4,5:1 (3:1 si es grande).',
    arreglo:
      'Usa una pareja de colores de los tokens que esté comprobada para ese fondo. Si debajo hay una trama o un dibujo, dale al texto un fondo propio.',
  },
  invisible: {
    titulo: 'Texto que no se ve',
    que: 'El texto está en la página y debería verse, pero en la captura no deja ni un píxel: algo lo tapa o tiene el color del fondo.',
    arreglo:
      'Busca qué hay encima o qué color tiene detrás. Si debe ser solo para lectores de pantalla, usa el patrón de texto oculto.',
  },
  'letra-pequena': {
    titulo: 'Letra demasiado pequeña',
    que: 'El texto mide en pantalla menos de 11 px, contando las reducciones de los dibujos y las transformaciones.',
    arreglo:
      'Usa los tamaños de los tokens. En un dibujo que se reduce, el rótulo tiene que crecer en proporción o el dibujo dejar de reducirse.',
  },
  'linea-larga': {
    titulo: 'Líneas demasiado largas',
    que: 'Un párrafo tiene líneas de más de 80 caracteres y cuesta encontrar el principio de la siguiente.',
    arreglo: 'Limita el ancho de la columna con `--ancho-prosa`.',
  },
  'blanco-pequeno': {
    titulo: 'Zona táctil pequeña',
    que: 'El área que responde al dedo mide menos de 44 × 44 px (24 × 24 en las piezas de un dibujo).',
    arreglo:
      'Agranda la zona sensible con relleno o con un seudoelemento, sin cambiar el dibujo. Los enlaces dentro de una frase están exentos del tamaño.',
  },
  'blancos-juntos': {
    titulo: 'Zonas táctiles demasiado juntas',
    que: 'Dos controles pequeños están tan cerca que es fácil pulsar el que no se quería.',
    arreglo: 'Sepáralos al menos 24 px de centro a centro, o hazlos más grandes.',
  },
  vacio: {
    titulo: 'Contenedor vacío',
    que: 'Un título, un párrafo, una figura, un botón o un enlace no tiene nada visible dentro.',
    arreglo: 'Rellénalo o quítalo. Una figura vacía suele ser un componente que aún no dibuja nada.',
  },
  'imagen-rota': {
    titulo: 'Imagen que no carga',
    que: 'Una imagen no ha podido cargarse y el lector ve un hueco.',
    arreglo: 'Comprueba la ruta: tiene que salir de `direccionDe` o de un archivo que exista en `public/`.',
  },
  'svg-invalido': {
    titulo: 'Dibujo con valores imposibles',
    que: 'Un atributo de un SVG o un estilo vale `NaN`, `undefined`, `Infinity` o un número que no admite, como un ancho negativo.',
    arreglo: 'Algún cálculo del dibujo ha fallado: busca de dónde sale ese valor.',
  },
  'referencia-rota': {
    titulo: 'Referencia a algo que no existe',
    que: 'Un `url(#…)`, un `href="#…"`, un `<use>` o un atributo `aria-*` apunta a un identificador que no está en la página.',
    arreglo: 'Corrige el identificador o crea el elemento al que apunta.',
  },
  salto: {
    titulo: 'Salto de disposición',
    que: 'Algo se movió de sitio mientras la página cargaba o una isla se hidrataba, sin que el lector hiciera nada.',
    arreglo:
      'Reserva el espacio desde el HTML: tamaños declarados en imágenes y dibujos, y la isla con la misma altura antes y después.',
  },
  consola: {
    titulo: 'Errores en la consola',
    que: 'La página escribió un error o un aviso en la consola del navegador.',
    arreglo: 'Lee el mensaje: casi siempre señala el archivo y la línea.',
  },
  peticion: {
    titulo: 'Petición fallida o a otro sitio',
    que: 'Un recurso no se pudo cargar, o la página pidió algo a otro dominio.',
    arreglo:
      'Todo lo que usa el libro se sirve desde el propio sitio. Corrige la ruta o trae el recurso a `public/`.',
  },
  excepcion: {
    titulo: 'Excepción mal declarada',
    que: 'Una excepción no dice su motivo, nombra una clase de defecto que no existe o ya no hace falta.',
    arreglo: 'Escríbela como `permite-<clase>: motivo`, o bórrala si el defecto ya no aparece.',
  },
};
