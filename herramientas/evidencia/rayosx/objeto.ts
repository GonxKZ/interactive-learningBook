/** Lo que dice `objdump -dr` de un objeto: cada instrucción con su sección, su dirección y sus bytes. */
export interface LineaDeObjeto {
  readonly clase: 'funcion' | 'instruccion' | 'reubicacion';
  readonly texto: string;
  readonly seccion: string;
  readonly direccion: number;
  /** El nombre de la función, en su cabecera. */
  readonly simbolo: string | null;
  /** Los bytes de la instrucción, en hexadecimal y seguidos. */
  readonly bytes: string;
  /** Relleno para alinear lo que viene después: no sale de ninguna línea del código. */
  readonly relleno: boolean;
}

const SECCION = /^Disassembly of section (.+):$/u;
const FUNCION = /^([0-9a-f]+) <(.+)>:$/u;
const INSTRUCCION = /^\s*([0-9a-f]+):\s+((?:[0-9a-f]{2,8} ?)+)(?:\s+(.*))?$/u;
const REUBICACION = /^\s*([0-9a-f]+):\s+(R_\S+)/u;
const NADA = /^(?:(?:data16|cs|ds|rex\S*)\s+)*(?:c\.)?(?:nop[wlq]?|xchg\s+%ax,\s*%ax|xchg\s+ax,\s*ax)\b/u;

export function leerObjeto(texto: string): readonly LineaDeObjeto[] {
  const lineas: LineaDeObjeto[] = [];
  let seccion = '';
  for (const cruda of texto.split('\n')) {
    const linea = cruda.trimEnd();
    const nueva = SECCION.exec(linea)?.[1];
    if (nueva !== undefined) {
      seccion = nueva;
      continue;
    }
    const comun = { texto: linea, seccion, simbolo: null, bytes: '', relleno: false };
    const funcion = FUNCION.exec(linea);
    if (funcion !== null) {
      const [, direccion = '', simbolo = ''] = funcion;
      lineas.push({ ...comun, clase: 'funcion', direccion: Number.parseInt(direccion, 16), simbolo });
      continue;
    }
    const reubicacion = REUBICACION.exec(linea);
    if (reubicacion !== null) {
      const direccion = Number.parseInt(reubicacion[1] ?? '', 16);
      lineas.push({ ...comun, clase: 'reubicacion', direccion });
      continue;
    }
    const instruccion = INSTRUCCION.exec(linea);
    if (instruccion === null) continue;
    const [, direccion = '', bytes = '', orden = ''] = instruccion;
    lineas.push({
      ...comun,
      clase: 'instruccion',
      direccion: Number.parseInt(direccion, 16),
      bytes: bytes.replaceAll(' ', ''),
      relleno: NADA.test(orden),
    });
  }
  return lineas;
}

/** Dónde está cada instrucción y qué bytes tiene, sin el relleno, que cada ensamblador escribe a su manera. */
export const contenidoDe = (lineas: readonly LineaDeObjeto[]): readonly string[] =>
  lineas
    .filter(({ clase, relleno }) => clase === 'instruccion' && !relleno)
    .map(({ seccion, direccion, bytes }) => `${seccion}+${direccion.toString(16)} ${bytes}`);
