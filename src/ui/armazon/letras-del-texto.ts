/**
 * Qué letras va a pedir el texto de una página además de las que se precargan siempre.
 *
 * Los exponentes, el griego y los apellidos de fuera están en archivos aparte, que el navegador no pide hasta que ha leído
 * el texto y encuentra uno. Cuando llegan hay que colocar otra vez el capítulo entero. Precargados, llegan con las demás.
 */
import { ARCHIVOS_DE_LETRA, LETRA_ESENCIAL } from '../estilo/letra.ts';

type Archivo = (typeof ARCHIVOS_DE_LETRA)[number];

/** Lo que va dentro se escribe con otra letra o no se ve. */
const APARTE = /<!--[\s\S]*?-->|<(script|style|template|pre|code|kbd|samp|svg|math)\b[\s\S]*?<\/\1>/giu;
const TROZO = /<(\/?)([a-z][\w-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>|[^<]+/giu;
const SIN_CIERRE = new Set('area base br col embed hr img input link meta source track wbr'.split(' '));
const FUERTES = new Set('h1 h2 h3 h4 h5 h6 strong b th output'.split(' '));
const CURSIVAS = new Set('em i cite'.split(' '));
/** Con un número en lugar del carácter, como `&#8310;`. */
const NUMERO = /&#(?:x([0-9a-f]+)|(\d+));/giu;

interface Estilo {
  readonly etiqueta: string;
  readonly aparte: boolean;
  readonly fuerte: boolean;
  readonly cursiva: boolean;
}

const rangos = new Map(
  ARCHIVOS_DE_LETRA.map(({ rango }) => [
    rango,
    rango.split(', ').map((trozo): readonly [number, number] => {
      const [desde = '', hasta = desde] = trozo.replace('U+', '').split('-');
      return [Number.parseInt(desde, 16), Number.parseInt(hasta, 16)];
    }),
  ]),
);
const trae = ({ rango }: Archivo, codigo: number): boolean =>
  rangos.get(rango)?.some(([desde, hasta]) => codigo >= desde && codigo <= hasta) === true;

const esenciales: ReadonlySet<string> = new Set(LETRA_ESENCIAL);
const enElNucleo = (codigo: number): boolean =>
  codigo < 0x20 || ARCHIVOS_DE_LETRA.some((uno) => esenciales.has(uno.ruta) && trae(uno, codigo));

/** Las rutas de los archivos, cada una una vez y en el orden en que se necesitan. */
export function letrasDelTexto(html: string): readonly string[] {
  const rutas = new Set<string>();
  const abiertas: Estilo[] = [];
  for (const [trozo, cierra, nombre, atributos = ''] of html.replace(APARTE, '').matchAll(TROZO)) {
    const dentroDe = abiertas.at(-1);
    if (nombre === undefined) {
      if (dentroDe?.aparte === true) continue;
      const texto = trozo.replace(NUMERO, (_, hex: string | undefined, decimal: string | undefined) =>
        String.fromCodePoint(hex === undefined ? Number(decimal) : Number.parseInt(hex, 16)),
      );
      for (const letra of texto) {
        const codigo = letra.codePointAt(0) ?? 0;
        if (enElNucleo(codigo)) continue;
        const peso = dentroDe?.fuerte === true ? 600 : 400;
        const estilo = dentroDe?.cursiva === true ? 'italic' : 'normal';
        const suyo = ARCHIVOS_DE_LETRA.find(
          (uno) => uno.familia === 'texto' && uno.peso === peso && uno.estilo === estilo && trae(uno, codigo),
        );
        if (suyo !== undefined) rutas.add(suyo.ruta);
      }
      continue;
    }
    const etiqueta = nombre.toLowerCase();
    if (cierra === '/') {
      const suya = abiertas.findLastIndex((una) => una.etiqueta === etiqueta);
      if (suya !== -1) abiertas.length = suya;
    } else if (!SIN_CIERRE.has(etiqueta) && !atributos.endsWith('/'))
      abiertas.push({
        etiqueta,
        aparte: dentroDe?.aparte === true || /\bclass="(?:[^"]* )?katex[ "]/u.test(atributos),
        fuerte: dentroDe?.fuerte === true || FUERTES.has(etiqueta),
        cursiva: dentroDe?.cursiva === true || CURSIVAS.has(etiqueta),
      });
  }
  return [...rutas];
}
