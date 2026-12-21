/**
 * Cómo se llaman las fuentes del libro por dentro.
 *
 * La SIL Open Font License deja reservar nombres: una versión modificada (y un recorte lo es) no puede
 * presentarse con ellos. Las tres familias se renombran igual, aunque solo Charis lo exija, para que el
 * libro hable de su letra con un solo apellido. El aviso de copyright, el fabricante, los diseñadores y la
 * licencia se conservan tal cual: son la atribución que la licencia pide.
 */
import type { RegistroDeNombre } from './sfnt.ts';

/** Los nombres que la licencia reserva, tal como los escribe: `with Reserved Font Names "Charis" and "SIL"`. */
export function nombresReservados(licencia: string): readonly string[] {
  const clausula = /Reserved Font Names?\s+((?:"[^"]+"(?:\s*,\s*|\s+and\s+)?)+)/iu.exec(licencia);
  if (clausula === null) return [];
  return [...(clausula[1] ?? '').matchAll(/"([^"]+)"/gu)].map(([, nombre]) => nombre ?? '');
}

/**
 * Identificadores de la tabla `name` que pueden nombrar el origen porque son atribución, no el nombre con
 * que la fuente se presenta: copyright, fabricante, diseñadores, descripción, direcciones y licencia.
 */
const ATRIBUCION = new Set([0, 8, 9, 10, 11, 12, 13, 14]);

/** Registros que presentan la fuente con un nombre reservado. Compara palabras enteras. */
export function usosDeNombresReservados(
  registros: readonly RegistroDeNombre[],
  reservados: readonly string[],
): readonly RegistroDeNombre[] {
  // Los registros de 256 en adelante nombran rasgos y ejes, no la fuente, pero tampoco deben usar el nombre.
  const patrones = reservados.map(
    (nombre) =>
      new RegExp(
        `(?<![\\p{L}\\p{N}])${nombre.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')}(?![\\p{L}\\p{N}])`,
        'u',
      ),
  );
  return registros.filter(
    ({ id, texto }) => !ATRIBUCION.has(id) && patrones.some((patron) => patron.test(texto)),
  );
}

/** Nombre PostScript: ASCII imprimible, sin espacios ni `[](){}<>/%`, como mucho 63 caracteres. */
export function nombrePostScript(familia: string, estilo: string): string {
  const limpio = (texto: string): string => texto.normalize('NFD').replace(/[^!-~]|[[\](){}<>/%]/gu, '');
  const prefijo = limpio(familia);
  const sufijo = limpio(estilo);
  return (sufijo === '' ? prefijo : `${prefijo}-${sufijo}`).slice(0, 63);
}

export interface CaraDeLetra {
  /** Familia nueva, como la nombra el CSS: «Estratos Texto». */
  readonly familia: string;
  readonly peso: number;
  readonly estilo: 'normal' | 'italic';
  /** De dónde viene, para la descripción: «Charis 7.000 (SIL Global)». */
  readonly origen: string;
}

const NOMBRE_DEL_PESO = new Map([
  [100, 'Thin'],
  [200, 'ExtraLight'],
  [300, 'Light'],
  [400, 'Regular'],
  [500, 'Medium'],
  [600, 'SemiBold'],
  [700, 'Bold'],
  [800, 'ExtraBold'],
  [900, 'Black'],
]);

/**
 * Qué cambiar en la tabla `name` de una cara: los nombres de familia y de estilo siguen el modelo de
 * cuatro estilos (normal, cursiva, negrita y negrita cursiva); los demás pesos van en el apellido.
 * Devuelve `null` en los identificadores que hay que quitar.
 */
export function cambiosDeNombre(
  anteriores: readonly RegistroDeNombre[],
  { familia, peso, estilo, origen }: CaraDeLetra,
): ReadonlyMap<number, string | null> {
  const nombreDelPeso = NOMBRE_DEL_PESO.get(peso) ?? String(peso);
  const cursiva = estilo === 'italic';
  const clasico = peso === 400 || peso === 700;
  const estiloTipografico =
    peso === 400 ? (cursiva ? 'Italic' : 'Regular') : `${nombreDelPeso}${cursiva ? ' Italic' : ''}`;
  const estiloClasico =
    `${peso === 700 ? 'Bold' : ''}${cursiva ? (peso === 700 ? ' Italic' : 'Italic') : ''}` || 'Regular';
  const familiaClasica = clasico ? familia : `${familia} ${nombreDelPeso}`;
  const completo = estiloTipografico === 'Regular' ? familia : `${familia} ${estiloTipografico}`;
  const postScript = nombrePostScript(familia, estiloTipografico.replace(/ /gu, ''));
  const version = /\d+(?:\.\d+)*/u.exec(anteriores.find(({ id }) => id === 5)?.texto ?? '')?.[0] ?? '1.0';

  const cambios = new Map<number, string | null>([
    [1, familiaClasica],
    [2, estiloClasico],
    [3, `${version};${postScript}`],
    [4, completo],
    [6, postScript],
    [7, null],
    [10, `Recorte de ${origen} para el libro Estratos, con otro nombre porque la licencia lo pide.`],
    [16, familia],
    [17, estiloTipografico],
    [18, null],
    [20, null],
  ]);
  if (anteriores.some(({ id }) => id === 21)) cambios.set(21, familia);
  if (anteriores.some(({ id }) => id === 22)) cambios.set(22, estiloTipografico);
  if (anteriores.some(({ id }) => id === 25)) cambios.set(25, nombrePostScript(familia, ''));
  return cambios;
}
