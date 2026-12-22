/**
 * Lee el HTML que escribe React para saber qué ha dibujado una vista. No es un lector de HTML cualquiera:
 * cuenta con que las etiquetas estén bien cerradas y los atributos entre comillas dobles.
 */

export interface Elemento {
  readonly etiqueta: string;
  readonly atributos: ReadonlyMap<string, string>;
  /** Todo el texto que lleva dentro, también el que describe sus imágenes. */
  readonly texto: string;
  /** Si lo primero que lleva dentro es texto. */
  readonly empiezaPorTexto: boolean;
  /** La pieza que es o en la que está. */
  readonly pieza: string | null;
  /** La pieza en la que está, sin contar la que es. */
  readonly dentroDe: string | null;
  /**
   * De una pieza, cómo está dibujada: en qué sitio, con qué atributos y qué lleva dentro. De las piezas que tiene
   * dentro solo cuenta el nombre. Vacío si no es una pieza.
   */
  readonly suDibujo: string;
}

interface Abierto extends Elemento {
  texto: string;
  empiezaPorTexto: boolean;
  suDibujo: string;
  hijos: number;
  /** Los elementos en los que está, de fuera adentro, y qué lugar ocupa entre sus hermanos. */
  readonly sitio: string;
}

const TROZOS =
  /<!--.*?-->|<\/(?<cierra>[a-z][^\s>]*)>|<(?<abre>[a-z][^\s/>]*)(?<atributos>(?:[^">]|"[^"]*")*?)(?<sola>\/?)>|(?<texto>[^<]+)/gisu;
const ATRIBUTO = /([^\s="]+)(?:="([^"]*)")?/gu;
/** Las que no se cierran, por si el HTML no lo ha escrito React sino una fórmula ya hecha. */
const VACIAS = new Set(['br', 'col', 'hr', 'img', 'input', 'link', 'meta', 'source', 'wbr']);

const ENTIDADES: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', quot: '"', '#x27': "'" };

const sinEntidades = (texto: string): string =>
  texto.replace(/&(amp|lt|gt|quot|#x27);/gu, (entera, nombre: string) => ENTIDADES[nombre] ?? entera);

/** Los elementos del dibujo, en el orden en que aparecen. */
export function leerDibujo(html: string): readonly Elemento[] {
  const elementos: Abierto[] = [];
  const abiertos: Abierto[] = [];
  let sueltos = 0;
  for (const { groups: trozo = {} } of html.matchAll(TROZOS)) {
    const padre = abiertos.at(-1);
    const suPieza = abiertos.findLast(({ atributos }) => atributos.has('data-pieza'));
    if (trozo['texto'] !== undefined) {
      if (padre?.hijos === 0) padre.empiezaPorTexto = true;
      if (padre !== undefined) padre.hijos += 1;
      const texto = sinEntidades(trozo['texto']);
      for (const abierto of abiertos) abierto.texto += texto;
      if (suPieza !== undefined) suPieza.suDibujo += texto;
    } else if (trozo['abre'] !== undefined) {
      const lugar = padre === undefined ? (sueltos += 1) : (padre.hijos += 1);
      const atributos = new Map(
        [...(trozo['atributos'] ?? '').matchAll(ATRIBUTO)].map(
          ([, nombre = '', valor = '']) => [nombre, sinEntidades(valor)] as const,
        ),
      );
      for (const abierto of abiertos) abierto.texto += atributos.get('alt') ?? '';
      const pieza = atributos.get('data-pieza');
      const etiqueta = `<${trozo['abre']}${trozo['atributos'] ?? ''}>`;
      const sitio = `${padre?.sitio ?? ''}${lugar}${etiqueta}`;
      if (suPieza !== undefined) suPieza.suDibujo += pieza === undefined ? etiqueta : `«${pieza}»`;
      const elemento: Abierto = {
        etiqueta: trozo['abre'].toLowerCase(),
        atributos,
        texto: '',
        empiezaPorTexto: false,
        pieza: pieza ?? padre?.pieza ?? null,
        dentroDe: padre?.pieza ?? null,
        suDibujo: pieza === undefined ? '' : sitio,
        hijos: 0,
        sitio,
      };
      elementos.push(elemento);
      if (trozo['sola'] === '' && !VACIAS.has(elemento.etiqueta)) abiertos.push(elemento);
    } else if (trozo['cierra'] !== undefined) {
      const cierra = trozo['cierra'].toLowerCase();
      const lugar = abiertos.findLastIndex(({ etiqueta }) => etiqueta === cierra);
      if (lugar !== -1) abiertos.length = lugar;
    }
  }
  return elementos;
}
