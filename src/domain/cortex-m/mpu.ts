/**
 * La MPU del Cortex-M4: hasta ocho regiones con permisos que se comparan con cada acceso.
 *
 * Fuente: ST PM0214 rev. 10, §4.2 (reglas), tabla 41 (permisos) y §4.2.6 (mapa de fondo), y ARM DUI 0553A,
 * §4.5. El modelo no lleva las ocho subregiones en que se puede partir cada región ni los atributos que
 * dicen si la memoria se guarda en caché.
 */
import { DIRECCION_MAXIMA, MAPA, regionDe } from './mapa.ts';

export const PERMISOS = [
  'nada',
  'privilegiado-escribe',
  'los-demas-leen',
  'todos-escriben',
  'privilegiado-lee',
  'todos-leen',
] as const;
/** Los seis repartos de permisos que se pueden pedir (tabla 41). */
export type Permiso = (typeof PERMISOS)[number];

export interface RegionDeMpu {
  /** Del 0 al 7. Si dos regiones se pisan, manda la de número más alto. */
  readonly numero: number;
  readonly base: number;
  /** En bytes: una potencia de dos, de 32 a 2³². */
  readonly tamano: number;
  readonly permiso: Permiso;
  readonly ejecutable: boolean;
}

export interface ConfiguracionDeMpu {
  readonly activa: boolean;
  /** Si el código con privilegios conserva el mapa del procesador allí donde no hay regiones. */
  readonly fondo: boolean;
  readonly regiones: readonly RegionDeMpu[];
}

export type ClaseDeAcceso = 'leer' | 'escribir' | 'ejecutar';

export interface Acceso {
  readonly clase: ClaseDeAcceso;
  readonly direccion: number;
  readonly privilegiado: boolean;
}

/** Quién ha decidido: una región, el mapa de fondo, el del procesador (MPU apagada) o nadie. */
export type QuienDecide =
  | { readonly quien: 'region'; readonly numero: number }
  | { readonly quien: 'fondo' | 'mapa' | 'nadie' };

export interface Juicio {
  readonly permitido: boolean;
  readonly decide: QuienDecide;
}

export const TAMANO_MINIMO = 32;
export const TAMANO_MAXIMO = 2 ** 32;
export const REGIONES = 8;

export type DefectoDeRegion = 'tamano' | 'alineacion' | 'numero';

export function defectosDeRegion({ numero, base, tamano }: RegionDeMpu): readonly DefectoDeRegion[] {
  const defectos: DefectoDeRegion[] = [];
  if (!Number.isInteger(numero) || numero < 0 || numero >= REGIONES) defectos.push('numero');
  if (tamano < TAMANO_MINIMO || tamano > TAMANO_MAXIMO || !Number.isInteger(Math.log2(tamano))) {
    defectos.push('tamano');
  } else if (base < 0 || base % tamano !== 0) {
    defectos.push('alineacion');
  }
  return defectos;
}

interface Permitidos {
  readonly leer: boolean;
  readonly escribir: boolean;
}

const LEE: Permitidos = { leer: true, escribir: false };
const ESCRIBE: Permitidos = { leer: true, escribir: true };
const NADA: Permitidos = { leer: false, escribir: false };

const REPARTO: Readonly<Record<Permiso, { readonly con: Permitidos; readonly sin: Permitidos }>> = {
  nada: { con: NADA, sin: NADA },
  'privilegiado-escribe': { con: ESCRIBE, sin: NADA },
  'los-demas-leen': { con: ESCRIBE, sin: LEE },
  'todos-escriben': { con: ESCRIBE, sin: ESCRIBE },
  'privilegiado-lee': { con: LEE, sin: NADA },
  'todos-leen': { con: LEE, sin: LEE },
};

const contiene = ({ base, tamano }: RegionDeMpu, direccion: number): boolean =>
  base <= direccion && direccion < base + tamano;

const admite = ({ clase, direccion }: Acceso): boolean =>
  clase !== 'ejecutar' || regionDe(direccion).ejecutable;

export function juzgar({ activa, fondo, regiones }: ConfiguracionDeMpu, acceso: Acceso): Juicio {
  const { clase, direccion, privilegiado } = acceso;
  if (!activa || regionDe(direccion).id === 'bus-privado') {
    return { permitido: admite(acceso), decide: { quien: 'mapa' } };
  }
  const suyas = regiones.filter(
    (region) => defectosDeRegion(region).length === 0 && contiene(region, direccion),
  );
  const [manda] = suyas.toSorted((una, otra) => otra.numero - una.numero);
  if (manda === undefined) {
    return fondo && privilegiado
      ? { permitido: admite(acceso), decide: { quien: 'fondo' } }
      : { permitido: false, decide: { quien: 'nadie' } };
  }
  const { leer, escribir } = REPARTO[manda.permiso][privilegiado ? 'con' : 'sin'];
  const permitido = clase === 'escribir' ? escribir : clase === 'leer' ? leer : leer && manda.ejecutable;
  return { permitido, decide: { quien: 'region', numero: manda.numero } };
}

/**
 * La dirección más baja de `cuantos` bytes seguidos en la que el código con privilegios no puede hacer lo que
 * pide; `null` si puede en todas. Lo que se decide solo cambia en los bordes de las regiones, las de la MPU y
 * las del mapa, así que basta con mirar ahí.
 */
export function primeraProhibida(
  configuracion: ConfiguracionDeMpu,
  clase: ClaseDeAcceso,
  desde: number,
  cuantos: number,
): number | null {
  const bordes = configuracion.regiones.flatMap(({ base, tamano }) => [base, base + tamano]);
  const mirar = [desde, ...bordes, ...MAPA.map((region) => region.desde)]
    .filter((direccion) => direccion >= desde && direccion < desde + cuantos && direccion <= DIRECCION_MAXIMA)
    .toSorted((una, otra) => una - otra);
  return (
    mirar.find((direccion) => !juzgar(configuracion, { clase, direccion, privilegiado: true }).permitido) ??
    null
  );
}
