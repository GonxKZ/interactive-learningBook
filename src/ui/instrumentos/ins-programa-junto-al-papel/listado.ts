/** El texto del programa preparado para imprimirse: sus renglones, sus colores y qué trozo toca ahora. */
import { loQueToca } from '#dominio/instrumentos/ins-programa-junto-al-papel/maquina.ts';
import { programaDe } from '#dominio/instrumentos/ins-programa-junto-al-papel/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-programa-junto-al-papel/motor.ts';
import { conCambios } from '#dominio/instrumentos/ins-programa-junto-al-papel/programa.ts';
import type { Orden } from '#dominio/instrumentos/ins-programa-junto-al-papel/sintaxis.ts';

export interface Renglon {
  readonly numero: number;
  /** Espacios que lleva delante. Si no cabe, lo que sigue se mete un poco más. */
  readonly sangria: number;
  readonly texto: string;
}

/** Desde qué carácter hasta cuál, sin contar el último. */
export type Tramo = readonly [desde: number, hasta: number];

export interface Trozo {
  readonly texto: string;
  readonly clase: 'clave' | 'comentario' | 'cadena' | null;
  /** Es parte de la sentencia que toca. */
  readonly toca: boolean;
  /** Es la variable que se está mirando. */
  readonly mirada: boolean;
}

const listados = new Map<string, readonly Renglon[]>();

/** Los renglones del programa de esa configuración. */
export function renglonesDe({ donde, preguntas }: Pick<Estado, 'donde' | 'preguntas'>): readonly Renglon[] {
  const fuente = conCambios({ donde, preguntas });
  const hechos =
    listados.get(fuente) ??
    fuente
      .trimEnd()
      .split('\n')
      .map((linea, lugar) => {
        const texto = linea.trimStart();
        return { numero: lugar + 1, sangria: linea.length - texto.length, texto };
      });
  listados.set(fuente, hechos);
  return hechos;
}

const CLAVES = 'int|char|unsigned|double|void|struct|const|for|if|else|while|return|sizeof|nullptr';
const PARTES = new RegExp(
  String.raw`(?<comentario>//.*$)|(?<cadena>"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(?<clave>^#\w+|\b(?:${CLAVES})\b)`,
  'gu',
);

/** Dónde se nombra una variable. La `x` de `p->x` es de la partícula, y no la variable `x`. */
const menciones = (texto: string, nombre: string): readonly Tramo[] =>
  Array.from(texto.matchAll(new RegExp(String.raw`(?<!\.|->)\b${nombre}\b`, 'gu')), ({ index }) => [
    index,
    index + nombre.length,
  ]);

/** Un renglón en trozos de un color cada uno, con lo que toca y la variable que se mira aparte. */
export function trocear(texto: string, toca: Tramo | null, nombre: string | null = null): readonly Trozo[] {
  const nombradas = nombre === null ? [] : menciones(texto, nombre);
  const colores: { readonly hasta: number; readonly clase: Trozo['clase'] }[] = [];
  let leido = 0;
  for (const encontrado of texto.matchAll(PARTES)) {
    const { index, groups = {} } = encontrado;
    if (index > leido) colores.push({ hasta: index, clase: null });
    leido = index + encontrado[0].length;
    const clase =
      groups['comentario'] === undefined
        ? groups['cadena'] === undefined
          ? 'clave'
          : 'cadena'
        : 'comentario';
    colores.push({ hasta: leido, clase });
  }
  if (leido < texto.length) colores.push({ hasta: texto.length, clase: null });
  const cortes = [...new Set([...colores.map(({ hasta }) => hasta), ...(toca ?? []), ...nombradas.flat()])]
    .filter((corte) => corte > 0 && corte <= texto.length)
    .sort((a, b) => a - b);
  return cortes.map((hasta, lugar) => {
    const desde = cortes[lugar - 1] ?? 0;
    const clase = colores.find((color) => color.hasta >= hasta)?.clase ?? null;
    return {
      texto: texto.slice(desde, hasta),
      clase,
      toca: toca !== null && desde >= toca[0] && hasta <= toca[1],
      // En un comentario o en lo que se imprime solo es una palabra.
      mirada: clase === null && nombradas.some(([inicio]) => inicio === desde),
    };
  });
}

/** Las líneas de una función en las que se nombra una de sus variables. */
export function dondeSeNombra(
  renglones: readonly Renglon[],
  funcion: string,
  nombre: string,
): readonly number[] {
  const suya = new RegExp(String.raw`\b${funcion}\(.*\{$`, 'u');
  const primera = renglones.findIndex(({ sangria, texto }) => sangria === 0 && suya.test(texto));
  const cuantas = renglones.slice(primera).findIndex(({ sangria, texto }) => sangria === 0 && texto === '}');
  return renglones
    .slice(primera, primera + cuantas)
    .filter(({ texto }) => trocear(texto, null, nombre).some(({ mirada }) => mirada))
    .map(({ numero }) => numero);
}

/** Qué parte de su renglón ocupa una sentencia. */
export function tramoDe(orden: Orden, texto: string): Tramo | null {
  const deEsteTexto = (parte: string): Tramo | null => {
    const desde = texto.indexOf(parte);
    return desde === -1 ? null : [desde, desde + parte.length];
  };
  switch (orden.clase) {
    case 'crea': {
      // Desde su tipo, que va detrás de la llave o del paréntesis, hasta el punto y coma.
      const nombre = texto.search(new RegExp(String.raw`\b${orden.nombre}\b`, 'u'));
      const fin = texto.indexOf(';', nombre);
      return nombre === -1 || fin === -1 ? null : [texto.lastIndexOf('(', nombre) + 1, fin];
    }
    case 'calcula':
      return deEsteTexto(orden.expresion.texto);
    case 'mira':
      return deEsteTexto(orden.condicion.texto);
    case 'llama':
      return deEsteTexto(orden.llamada.texto);
    case 'devuelve':
      return deEsteTexto(orden.expresion === null ? '}' : `return ${orden.expresion.texto}`);
    case 'salta':
    case 'olvida':
      return null;
  }
}

export interface Marca {
  readonly numero: number;
  readonly tramo: Tramo | null;
  readonly clase: 'toca' | 'parada' | 'fin';
}

/** Lo que cierra `main`: ahí se queda la marca cuando el programa acaba. */
const finalDeMain = (renglones: readonly Renglon[]): number => {
  const main = renglones.findIndex(({ texto }) => texto.startsWith('int main('));
  return (
    renglones.slice(main).find(({ texto, sangria }) => sangria === 0 && texto === '}')?.numero ??
    renglones.length
  );
};

/** Dónde va la marca y qué subraya. */
export function marcaDe(estado: Estado): Marca {
  const renglones = renglonesDe(estado);
  const { problema } = estado.maquina;
  if (problema !== null) return { numero: problema.linea, tramo: null, clase: 'parada' };
  const toca = loQueToca(programaDe(estado), estado.maquina);
  if (toca === null) return { numero: finalDeMain(renglones), tramo: null, clase: 'fin' };
  const { orden } = toca;
  const texto = renglones[orden.linea - 1]?.texto ?? '';
  return { numero: orden.linea, tramo: tramoDe(orden, texto), clase: 'toca' };
}

/** Las líneas donde espera cada función que ha llamado a otra. */
export function dondeEsperan(estado: Estado): readonly number[] {
  const programa = programaDe(estado);
  const { llamadas, codigo } = estado.maquina;
  if (codigo !== null) return [];
  return llamadas
    .slice(0, -1)
    .map(({ funcion, orden }) => programa.funciones[funcion]?.ordenes[orden - 1]?.linea ?? 0);
}

export interface Bloque {
  readonly desde: number;
  /** Donde empieza el código, detrás del comentario que tenga encima. */
  readonly codigo: number;
  readonly hasta: number;
}

/** El bloque de renglones seguidos, sin ninguno en blanco, en el que está ese. */
export function bloqueDe(renglones: readonly Renglon[], numero: number): Bloque {
  const texto = (cual: number): string => renglones[cual - 1]?.texto ?? '';
  let [desde, hasta] = [numero, numero];
  while (texto(desde - 1) !== '') desde -= 1;
  while (texto(hasta + 1) !== '') hasta += 1;
  let codigo = desde;
  while (codigo < numero && texto(codigo).startsWith('//')) codigo += 1;
  return { desde, codigo, hasta };
}
