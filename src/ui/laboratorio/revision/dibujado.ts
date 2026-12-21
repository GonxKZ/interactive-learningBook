/**
 * Lee el HTML que escribe React para saber qué ha dibujado una vista. No es un lector de HTML cualquiera:
 * cuenta con que las etiquetas estén bien cerradas y los atributos entre comillas dobles.
 */

export interface Elemento {
  readonly etiqueta: string;
  readonly atributos: ReadonlyMap<string, string>;
  /** Todo el texto que lleva dentro. */
  readonly texto: string;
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
  const elementos: { etiqueta: string; atributos: Map<string, string>; texto: string }[] = [];
  const abiertos: (typeof elementos)[number][] = [];
  for (const { groups: trozo = {} } of html.matchAll(TROZOS)) {
    if (trozo['texto'] !== undefined) {
      const texto = sinEntidades(trozo['texto']);
      for (const abierto of abiertos) abierto.texto += texto;
    } else if (trozo['abre'] !== undefined) {
      const atributos = [...(trozo['atributos'] ?? '').matchAll(ATRIBUTO)].map(
        ([, nombre = '', valor = '']) => [nombre, sinEntidades(valor)] as const,
      );
      const elemento = { etiqueta: trozo['abre'].toLowerCase(), atributos: new Map(atributos), texto: '' };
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
