/**
 * Un nombre técnico con guion se lee de una pieza: la línea no puede acabar en «x86-» y seguir con «64», ni en «RISC-»
 * y seguir con «V». Se reconoce porque lleva una cifra, una sigla o una letra sola, o porque el guion va delante, como
 * en «-O2». Las palabras compuestas, como «teórico-práctico», sí se parten.
 *
 * El guion no se cambia por el que no se parte (U+2011), porque entonces quien copia el nombre se llevaría otro.
 */

export interface Trozo {
  readonly texto: string;
  /** No puede acabar una línea en medio. */
  readonly deUnaPieza: boolean;
}

/** Más largo no cabría en una columna estrecha. */
const MAS_LARGO = 24;

const PARTE = String.raw`[\p{L}\p{N}+]+(?:[.,]\p{N}[\p{L}\p{N}+]*)*`;

/** Las direcciones y las rutas van delante: se saltan enteras, que por algún sitio se tienen que partir. */
const CON_GUION = new RegExp(
  [
    String.raw`\S*(?:://|www\.|@)\S*`,
    String.raw`(?<!\S)/\S*`,
    String.raw`(?<![\p{L}\p{N}_-])(?<nombre>-{0,2}${PARTE}(?:-${PARTE})+|(?<![^\s(«“])--?${PARTE})`,
  ].join('|'),
  'gu',
);

const SIGLA_O_LETRA = /^(?:\p{L}|\p{Lu}[\p{Lu}+]*)$/u;

function esTecnico(nombre: string): boolean {
  if (nombre.length > MAS_LARGO) return false;
  return (
    nombre.startsWith('-') ||
    /\p{N}/u.test(nombre) ||
    nombre.split('-').some((parte) => SIGLA_O_LETRA.test(parte))
  );
}

/** El mismo texto, repartido entre lo que se parte por donde haga falta y los nombres que no se parten. */
export function separarNombres(texto: string): readonly Trozo[] {
  const trozos: Trozo[] = [];
  let desde = 0;
  for (const { index, groups } of texto.matchAll(CON_GUION)) {
    const nombre = groups?.['nombre'];
    if (nombre === undefined || !esTecnico(nombre)) continue;
    if (index > desde) trozos.push({ texto: texto.slice(desde, index), deUnaPieza: false });
    trozos.push({ texto: nombre, deUnaPieza: true });
    desde = index + nombre.length;
  }
  if (desde < texto.length) trozos.push({ texto: texto.slice(desde), deUnaPieza: false });
  return trozos;
}
