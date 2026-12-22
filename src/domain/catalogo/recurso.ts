/** Una obra que el libro puede citar, tal como la conoce: de la biblioteca primaria o añadida. */
import type {
  IdCapitulo,
  IdCarpeta,
  IdHiperarista,
  IdHito,
  IdRecurso,
  IdRuta,
} from '../compartido/identificadores.ts';

/** Qué clase de documento es y qué permite su licencia. La interfaz lo muestra siempre junto a la cita. */
export const ACCESOS = [
  'obra-abierta',
  'documentacion-oficial',
  'borrador-de-norma',
  'propuesta',
  'copia-autorizada',
  'parcialmente-gratuita',
  'referencia-comercial',
  'documento-de-origen',
] as const;
export type Acceso = (typeof ACCESOS)[number];

export interface FichaDeAcceso {
  readonly etiqueta: string;
  readonly explicacion: string;
}

export const FICHAS_DE_ACCESO: Readonly<Record<Acceso, FichaDeAcceso>> = {
  'obra-abierta': {
    etiqueta: 'Obra abierta',
    explicacion:
      'Su licencia, que se indica aquí, permite leerla y compartirla con las condiciones que fija.',
  },
  'documentacion-oficial': {
    etiqueta: 'Documentación oficial',
    explicacion:
      'La publica quien define o fabrica aquello de lo que habla. Es de lectura libre y manda sobre cualquier explicación, incluida la nuestra.',
  },
  'borrador-de-norma': {
    etiqueta: 'Borrador de norma',
    explicacion:
      'Texto de trabajo del comité que prepara una norma. Puede diferir de la publicada, que es la que obliga y se compra a ISO.',
  },
  propuesta: {
    etiqueta: 'Propuesta al comité',
    explicacion:
      'Alguien pidió este cambio al comité de normalización. Explica por qué se quería; que se aprobase, y en qué versión, es otra cosa.',
  },
  'copia-autorizada': {
    etiqueta: 'Copia autorizada',
    explicacion:
      'Su autor, su editorial o su institución la ofrecen gratis para leerla. Eso no da permiso para redistribuirla.',
  },
  'parcialmente-gratuita': {
    etiqueta: 'Gratuita en parte',
    explicacion:
      'Solo algunos capítulos, muestras o materiales son de lectura libre. El resto de la obra está a la venta.',
  },
  'referencia-comercial': {
    etiqueta: 'Referencia comercial',
    explicacion: 'Obra a la venta. Aquí solo hay su ficha y un enlace a la edición oficial, nunca una copia.',
  },
  'documento-de-origen': {
    etiqueta: 'Documento de origen',
    explicacion: 'Material de partida de este proyecto. No se publica.',
  },
};

export type TipoDeRecurso = 'libro' | 'articulo' | 'especificacion' | 'curso' | 'comercial';
export type Nivel = 'introductorio' | 'intermedio' | 'avanzado' | 'consulta';

export interface ArchivoLocal {
  /** Relativa a la raíz de la biblioteca. */
  readonly ruta: string;
  readonly sha256: string;
  readonly bytes: number;
  readonly formato: string;
  readonly paginas: number | null;
}

/**
 * Lo que conviene saber antes. El catálogo mezcla obras, carpetas enteras y saberes descritos con
 * palabras («C++ básico»); solo las obras y las carpetas son enlaces.
 */
export type Prerrequisito =
  | { readonly clase: 'obra'; readonly id: IdRecurso }
  | { readonly clase: 'carpeta'; readonly id: IdCarpeta }
  | { readonly clase: 'saber'; readonly texto: string };

/** Lo que se sabe de una obra que no está descargada y se consulta en su sitio (`datos/anadidas/`). */
export interface Anadida {
  /** La versión, la etiqueta o la fecha que fija su texto: «Python 3.15.3». */
  readonly edicion: string;
  /** El día en que se abrió: «2026-12-22». */
  readonly abierta: string;
  /** Los capítulos que la piden. */
  readonly capitulos: readonly IdCapitulo[];
}

export interface Recurso {
  readonly id: IdRecurso;
  readonly titulo: string;
  readonly autores: readonly string[];
  /** Año de la edición catalogada. */
  readonly anio: number;
  /** Año en que se publicó por primera vez. Coincide con `anio` si esta es la primera edición. */
  readonly anioOriginal: number;
  readonly tipo: TipoDeRecurso;
  readonly carpeta: IdCarpeta;
  readonly temas: readonly string[];
  readonly nivel: Nivel;
  readonly idioma: 'en' | 'es';
  readonly url: string;
  /** `null` en las referencias comerciales y en las añadidas. */
  readonly archivo: ArchivoLocal | null;
  /** La misma obra, archivada también en otra carpeta: esta ficha es una copia de aquella. */
  readonly copiaDe: IdRecurso | null;
  readonly acceso: Acceso;
  readonly licencia: string;
  readonly familiaDeLicencia: string;
  readonly porQueEsencial: string;
  readonly resumen: string;
  readonly prerrequisitos: readonly Prerrequisito[];
  readonly relacionados: readonly IdRecurso[];
  readonly hiperaristas: readonly IdHiperarista[];
  readonly hitos: readonly IdHito[];
  readonly rutas: readonly IdRuta[];
  /** Solo en las que no están en la biblioteca. Quien cuenta o recorre la biblioteca las deja fuera. */
  readonly anadida?: Anadida;
}
