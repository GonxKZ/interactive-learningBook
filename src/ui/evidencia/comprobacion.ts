/**
 * Cómo se comprobó un ejemplo, dicho para el lector: qué orden se ejecutó, con qué versión de cada
 * herramienta, qué se esperaba y cómo terminó. Es la letra pequeña que hace creíble lo que enseña el libro.
 */
import type {
  Detector,
  Expectativa,
  ManifiestoDeEjemplo,
  PasoDeEjemplo,
  ResultadoDeEjemplo,
  ResultadoDePaso,
} from '#dominio/evidencia/evidencia.ts';

const NOMBRE_DEL_DETECTOR: Readonly<Record<Detector, string>> = {
  address: 'AddressSanitizer',
  undefined: 'UndefinedBehaviorSanitizer',
  thread: 'ThreadSanitizer',
  memory: 'MemorySanitizer',
  leak: 'LeakSanitizer',
  valgrind: 'Valgrind',
  miri: 'Miri',
};

export function queSeEspera(espera: Expectativa): string {
  switch (espera.clase) {
    case 'exito':
      return 'funciona';
    case 'avisa':
      return 'funciona, con un aviso';
    case 'no-compila':
      return 'no compila, a propósito';
    case 'no-enlaza':
      return 'no enlaza, a propósito';
    case 'termina-con':
      return `termina con el código ${espera.codigo}`;
    case 'muere-por':
      return `muere por la señal ${espera.senal}`;
    case 'detectado-por':
      return `${NOMBRE_DEL_DETECTOR[espera.herramienta]} encuentra el fallo`;
  }
}

export function comoTermino(paso: Pick<ResultadoDePaso, 'codigoDeSalida' | 'senal'>): string {
  return paso.senal === null
    ? `terminó con el código ${paso.codigoDeSalida ?? '?'}`
    : `murió por la señal ${paso.senal}`;
}

/** «Ubuntu clang version 21.1.8 (6ubuntu1)» → «clang 21.1.8»: el número con más partes. */
export function versionCorta(herramienta: string, version: string): string {
  const numeros = version.match(/\d+(?:\.\d+)+/gu) ?? [];
  const masPreciso = numeros.reduce<string | null>(
    (mejor, numero) =>
      mejor === null || numero.split('.').length > mejor.split('.').length ? numero : mejor,
    null,
  );
  return masPreciso === null ? `${herramienta}: ${version}` : `${herramienta} ${masPreciso}`;
}

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

/** Fecha de una marca de tiempo ISO, en tiempo universal, como se escribe en castellano. */
export function fechaDe(iso: string): string {
  const fecha = new Date(iso);
  return `${fecha.getUTCDate()} de ${MESES[fecha.getUTCMonth()] ?? ''} de ${fecha.getUTCFullYear()}`;
}

export interface PasoComprobado {
  readonly id: string;
  readonly titulo: string;
  readonly orden: string;
  /** Lo que se esperaba, dicho para el lector. */
  readonly espera: string;
  readonly tipoDeEspera: Expectativa['clase'];
  readonly herramientas: readonly string[];
}

/** Si una orden nombra un archivo o una herramienta, entera y no dentro de otra palabra. */
export const aparece = (palabra: string, orden: string): boolean =>
  new RegExp(`(?:^|[\\s;&|(/])${palabra.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')}(?=$|[\\s;&|)])`, 'u').test(
    orden,
  );

/** Las versiones de las herramientas que nombra una orden. */
export function versionesEn(orden: string, resultado: ResultadoDeEjemplo): readonly string[] {
  return Object.entries(resultado.herramientas)
    .filter(([herramienta]) => aparece(herramienta, orden))
    .map(([herramienta, version]) => versionCorta(herramienta, version));
}

/** Un paso con lo que se esperaba de él y las versiones de las herramientas que nombra su orden. */
export function describirPaso(paso: PasoDeEjemplo, resultado: ResultadoDeEjemplo): PasoComprobado {
  return {
    id: paso.id,
    titulo: paso.titulo,
    orden: paso.orden,
    espera: queSeEspera(paso.espera),
    tipoDeEspera: paso.espera.clase,
    herramientas: versionesEn(paso.orden, resultado),
  };
}

/** Los pasos que nombran el archivo en su orden; si ninguno lo nombra, todos los del ejemplo. */
export function pasosQueComprueban(
  manifiesto: ManifiestoDeEjemplo,
  resultado: ResultadoDeEjemplo,
  archivo: string,
): readonly PasoComprobado[] {
  const suyos = manifiesto.pasos.filter(({ orden }) => aparece(archivo, orden));
  return (suyos.length > 0 ? suyos : manifiesto.pasos).map((paso) => describirPaso(paso, resultado));
}
