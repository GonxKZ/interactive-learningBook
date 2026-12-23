/** El HTML de cada renglón del índice. Sin navegador, para poder probarlo sin él. */
import type { Coincidencia, Fragmento, Hallazgo } from '#aplicacion/busqueda/buscador.ts';
import { buscarSoloEn } from '#aplicacion/busqueda/ordenes.ts';
import type { Ficha } from '#aplicacion/busqueda/paleta.ts';
import { renglonDe } from '#aplicacion/busqueda/renglon.ts';
import { direccionDe } from '#aplicacion/direcciones.ts';

const ENTIDADES: Readonly<Record<string, string>> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapar = (texto: string): string => texto.replace(/[&<>"]/gu, (letra) => ENTIDADES[letra] ?? letra);

/** Un título puede llevar código entre acentos graves, como «Una línea de `/proc/buddyinfo`». */
export const conCodigo = (html: string): string =>
  html.replace(/`((?:[^`<]|<mark>[^`<]*<\/mark>)+)`/gu, '<code>$1</code>');
/** Un texto cualquiera, listo para ponerlo en la página. */
export const compuesto = (texto: string): string => conCodigo(escapar(texto));

const marcar = (extracto: readonly Fragmento[]): string =>
  extracto
    .map(({ texto, coincide }) => (coincide ? `<mark>${escapar(texto)}</mark>` : escapar(texto)))
    .join('');

const PORQUE: Readonly<Record<Coincidencia, string>> = {
  titulo: '',
  'otro-nombre': 'también, ',
  explica: 'explica ',
  datos: '',
  texto: '',
};

const trozo = (clase: string, html: string): string =>
  html === '' ? '' : ` <span class="renglon__${clase}">${conCodigo(html)}</span>`;

/** El nombre, los puntos y el lugar, y debajo lo que lo aclara. */
function componer(nombre: string, lugar: string, ...aclaraciones: readonly string[]): string {
  return [
    `<span class="renglon__nombre">${conCodigo(nombre)}</span>`,
    lugar === '' ? '' : `<span class="renglon__puntos" aria-hidden="true"></span>${trozo('lugar', lugar)}`,
    ...aclaraciones.map((aclaracion) => trozo('detalle', aclaracion)),
  ].join('');
}

function pintarHallazgo(hallazgo: Hallazgo, raiz: string): string {
  const { elemento, titulo, coincidencia, extracto } = hallazgo;
  const { detalle, lugar } = renglonDe(hallazgo);
  const encontrado = extracto.map(({ texto }) => texto).join('');
  const enElTitulo = coincidencia === 'titulo';
  // Lo encontrado puede estar ya a la vista: el nombre en inglés de un término, los autores de una obra.
  const donde = enElTitulo || encontrado === '' ? -1 : detalle.indexOf(encontrado);
  const seVe = donde !== -1 || encontrado === lugar;
  const aclaracion =
    donde === -1
      ? escapar(detalle)
      : `${escapar(detalle.slice(0, donde))}${marcar(extracto)}${escapar(detalle.slice(donde + encontrado.length))}`;
  return [
    `<a class="renglon" role="option" tabindex="-1" href="${escapar(direccionDe(elemento, raiz))}">`,
    componer(
      enElTitulo ? marcar(extracto) : escapar(titulo),
      escapar(lugar),
      aclaracion,
      enElTitulo || seVe ? '' : `${PORQUE[coincidencia]}${marcar(extracto)}`,
    ),
    '</a>',
  ].join('');
}

/** `raiz` es la carpeta en la que se publica el sitio, con sus barras. */
export function pintarRenglon(ficha: Ficha, raiz: string): string {
  switch (ficha.tipo) {
    case 'hallazgo':
      return pintarHallazgo(ficha.hallazgo, raiz);
    case 'orden': {
      const { titulo, detalle, tecla } = ficha.orden;
      const suya = tecla === null ? '' : `<kbd>${escapar(tecla)}</kbd>`;
      return `<div class="renglon renglon--orden" role="option">${componer(escapar(titulo), suya, escapar(detalle))}</div>`;
    }
    case 'mas':
      return `<div class="renglon renglon--orden" role="option">${componer(buscarSoloEn(ficha.cajon), '')}</div>`;
    default:
      throw new TypeError(`Ficha desconocida: ${JSON.stringify(ficha satisfies never)}`);
  }
}
