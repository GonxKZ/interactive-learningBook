/** Una obra de la biblioteca primaria, tal como la conoce el libro. */
import type { IdCarpeta, IdHiperarista, IdHito, IdRecurso, IdRuta } from '../compartido/identificadores.ts';

/** Qué clase de documento es y qué permite su licencia. La interfaz lo muestra siempre junto a la cita. */
export const ESTATUTOS = [
  'libro-abierto',
  'especificacion-publica',
  'borrador-iso',
  'obra-de-autor',
  'referencia-comercial',
  'fuente-propia',
] as const;
export type Estatuto = (typeof ESTATUTOS)[number];

export interface FichaDeEstatuto {
  readonly etiqueta: string;
  readonly explicacion: string;
}

export const FICHAS_DE_ESTATUTO: Readonly<Record<Estatuto, FichaDeEstatuto>> = {
  'libro-abierto': {
    etiqueta: 'Obra abierta',
    explicacion: 'Su licencia permite leerla y compartirla en las condiciones que indica.',
  },
  'especificacion-publica': {
    etiqueta: 'Especificación pública',
    explicacion:
      'Documento oficial de acceso público: manda sobre cualquier explicación, incluida la nuestra.',
  },
  'borrador-iso': {
    etiqueta: 'Borrador ISO público',
    explicacion:
      'Borrador de trabajo o propuesta del comité. Casi idéntico a la norma publicada, pero el texto que obliga es el que vende ISO.',
  },
  'obra-de-autor': {
    etiqueta: 'Copia autorizada',
    explicacion:
      'Su autor o su institución la ofrecen gratis para leerla. No implica permiso para redistribuirla.',
  },
  'referencia-comercial': {
    etiqueta: 'Referencia comercial',
    explicacion: 'Obra a la venta. Aquí solo hay su ficha y un enlace a la edición oficial, nunca una copia.',
  },
  'fuente-propia': {
    etiqueta: 'Documento de origen',
    explicacion: 'Material de partida de este proyecto.',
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

export interface Recurso {
  readonly id: IdRecurso;
  readonly titulo: string;
  readonly autores: readonly string[];
  /** Año de la edición catalogada. */
  readonly anio: number;
  /** Año de la primera publicación, si es anterior. */
  readonly anioOriginal: number;
  readonly tipo: TipoDeRecurso;
  readonly carpeta: IdCarpeta;
  readonly temas: readonly string[];
  readonly nivel: Nivel;
  readonly idioma: 'en' | 'es';
  readonly url: string;
  /** `null` en las referencias comerciales. */
  readonly archivo: ArchivoLocal | null;
  readonly estatuto: Estatuto;
  readonly licencia: string;
  readonly familiaDeLicencia: string;
  readonly porQueEsencial: string;
  readonly resumen: string;
  readonly prerrequisitos: readonly IdRecurso[];
  readonly relacionados: readonly IdRecurso[];
  readonly hiperaristas: readonly IdHiperarista[];
  readonly hitos: readonly IdHito[];
  readonly rutas: readonly IdRuta[];
}
