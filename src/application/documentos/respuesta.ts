/** Lo que piden las cabeceras de una petición: un trozo, algo que ya se tiene o una compresión. */

export type Rango =
  | { readonly clase: 'entero' }
  | { readonly clase: 'imposible' }
  /** Los dos extremos entran. */
  | { readonly clase: 'parte'; readonly desde: number; readonly hasta: number };

const ENTERO: Rango = { clase: 'entero' };
const IMPOSIBLE: Rango = { clase: 'imposible' };

/** Un solo trozo (RFC 9110, 14.2). Lo que no se entiende, o pide varios, se contesta con todo. */
export function leerRango(cabecera: string | undefined, bytes: number): Rango {
  const partes = cabecera === undefined ? null : /^bytes\s*=\s*(\d*)-(\d*)$/iu.exec(cabecera);
  const [primero = '', ultimo = ''] = partes?.slice(1) ?? [];
  if (primero === '' && ultimo === '') return ENTERO;
  if (primero === '') {
    const cuantos = Math.min(Number(ultimo), bytes);
    return cuantos === 0 ? IMPOSIBLE : { clase: 'parte', desde: bytes - cuantos, hasta: bytes - 1 };
  }
  const desde = Number(primero);
  if (ultimo !== '' && Number(ultimo) < desde) return ENTERO;
  if (desde >= bytes) return IMPOSIBLE;
  return { clase: 'parte', desde, hasta: ultimo === '' ? bytes - 1 : Math.min(Number(ultimo), bytes - 1) };
}

const lista = (cabecera: string | undefined): readonly string[] =>
  (cabecera ?? '').split(',').map((parte) => parte.trim());

/** `If-None-Match`: si quien pide ya tiene esta versión. */
export function coincideLaEtiqueta(cabecera: string | undefined, etiqueta: string): boolean {
  return lista(cabecera).some((una) => una === '*' || una.replace(/^W\//u, '') === etiqueta);
}

export const CODIFICACIONES = ['br', 'gzip'] as const;
export type Codificacion = (typeof CODIFICACIONES)[number];

/** `br;q=0.5`: un nombre y, si acaso, su peso (RFC 9110, 12.4.2). Con peso cero no se quiere. */
const PREFERENCIA = /^([^\s;]+)(?:\s*;\s*q=([\d.]+))?$/iu;

/** `Accept-Encoding`: la primera de las nuestras que sirva, o `null` si hay que mandarlo sin comprimir. */
export function codificacionAceptada(cabecera: string | undefined): Codificacion | null {
  const admitidas = new Map(
    lista(cabecera).flatMap((parte): readonly [string, boolean][] => {
      const [nombre, peso] = PREFERENCIA.exec(parte)?.slice(1) ?? [];
      return nombre === undefined ? [] : [[nombre.toLowerCase(), Number(peso ?? 1) > 0]];
    }),
  );
  return CODIFICACIONES.find((una) => admitidas.get(una) ?? admitidas.get('*') ?? false) ?? null;
}
