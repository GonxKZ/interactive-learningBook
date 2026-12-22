/**
 * Lo que `<Editorial>` arregla en el HTML ya dibujado de su contenido, cuando todos los componentes han
 * terminado: lo que un componente no puede hacer solo porque depende de lo que tiene al lado.
 *
 * Trabaja sobre las marcas que dejan nuestros propios componentes, con una forma fija, así que bastan
 * expresiones regulares: no hace falta analizar HTML arbitrario.
 */

const LLAMADA = '<a class="ed-f"';
const ESPACIO_ANTES = new RegExp(`\\s+(?=${LLAMADA})`, 'gu');
/** Hasta su propio cierre: si no, un grupo podría llevarse lo que hay entre dos llamadas que no van seguidas. */
const ENTERA = `${LLAMADA}[^>]*>(?:(?!</a>)[\\s\\S])*</a>`;
const UNA = new RegExp(ENTERA, 'gu');
const SEGUIDAS = new RegExp(`(?:${ENTERA}){2,}`, 'gu');
const COMA = '<span class="ed-f-coma" aria-hidden="true">,</span>';
const numeroDe = (llamada: string): number => Number(/<sup\b[^>]*>(\d+)</u.exec(llamada)?.[1]);

/**
 * Pega cada llamada a una fuente a la palabra que la precede, como una nota. Las que van seguidas se ponen
 * de menor a mayor y se separan con una coma, para que «1» y «2» no se lean «12».
 */
export function pegarLlamadas(html: string): string {
  return html
    .replace(ESPACIO_ANTES, '')
    .replace(SEGUIDAS, (seguidas) =>
      (seguidas.match(UNA) ?? []).toSorted((una, otra) => numeroDe(una) - numeroDe(otra)).join(COMA),
    );
}

const MARCA_DE_TEMA = /<span hidden data-tema="([^"]*)"><\/span>/gu;

/** Los temas reclamados en un sitio que no es justo debajo de un titular, en orden. */
export function temasFueraDeSitio(html: string): readonly string[] {
  return [...html.matchAll(MARCA_DE_TEMA)]
    .filter((marca) => !/<\/h[1-6]>\s*$/u.test(html.slice(0, marca.index)))
    .map(([, tema = '']) => tema);
}

/** Elementos que no se cierran. */
const VACIOS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'source',
  'track',
  'wbr',
]);
/**
 * Lo más largo que puede ser la última palabra para ir en la misma línea que una etiqueta: en un teléfono
 * de 320 píxeles, catorce letras y la etiqueta más larga, «implementación», caben en una línea.
 */
const FINAL_MAXIMO = 14;

/**
 * Separa la última palabra de un trozo de HTML para pegarle una etiqueta detrás y que no se quede sola al
 * principio de una línea. Solo corta en un espacio que no esté dentro de ningún elemento. Si lo que queda
 * es demasiado largo para no partirlo, devuelve `null`: mejor una etiqueta sola que una línea que se sale.
 */
export function partirFinal(html: string): { cuerpo: string; final: string } | null {
  const recortado = html.trimEnd();
  let profundidad = 0;
  let corte = 0;
  for (let lugar = 0; lugar < recortado.length; lugar += 1) {
    const caracter = recortado.charAt(lugar);
    if (caracter === '<') {
      const cierre = recortado.indexOf('>', lugar);
      if (cierre === -1) return null;
      const etiqueta = recortado.slice(lugar + 1, cierre);
      const nombre = /^\/?([a-z][\w-]*)/iu.exec(etiqueta)?.[1]?.toLowerCase() ?? '';
      if (etiqueta.startsWith('/')) profundidad -= 1;
      else if (nombre !== '' && !etiqueta.endsWith('/') && !VACIOS.has(nombre)) profundidad += 1;
      lugar = cierre;
    } else if (profundidad === 0 && /\s/u.test(caracter)) {
      corte = lugar + 1;
    }
  }
  const final = recortado.slice(corte);
  const letras = final.replace(/<[^>]*>/gu, '').length;
  if (letras === 0 || letras > FINAL_MAXIMO) return null;
  return { cuerpo: recortado.slice(0, corte), final };
}
