/**
 * El HTML del índice abierto: la doble página del final del libro, sin ningún renglón. Lo usan la paleta,
 * que lo pone encima de lo que se está leyendo, y la página `/buscar/`, que lo trae puesto.
 *
 * No hay caja de texto dibujada como tal: se escribe en la cabecera, donde los diccionarios ponen la palabra
 * que abre la página. La cinta del libro marca dónde se estaba y tirando de ella se vuelve.
 */
import { LETRAS } from '#aplicacion/busqueda/alfabetico.ts';

export interface OpcionesDelMarco {
  /** `paleta`, encima de lo que se lee. `pagina`, en su propia página, sin sitio al que volver. */
  readonly modo: 'paleta' | 'pagina';
  /** El índice alfabético entero, que se ve mientras no se escribe nada. Solo en la página. */
  readonly general?: string;
  /** Las letras que tienen algún nombre en ese índice. A las demás no se puede saltar. */
  readonly conNombres?: ReadonlySet<string>;
}

const LAS_LETRAS = LETRAS.slice(1);

/** Los elementos que hacen falta para manejar el índice llevan `data-hoja` con su nombre. */
export function marcoDelIndice({ modo, general = '', conNombres = new Set() }: OpcionesDelMarco): string {
  const enPagina = modo === 'pagina';
  const letras = LAS_LETRAS.map(
    // En la página está el índice entero, y cada letra lleva a su sitio aunque no haya JavaScript.
    (letra) =>
      enPagina && conNombres.has(letra)
        ? `<a href="#letra-${letra}" tabindex="-1" data-letra="${letra}">${letra}</a>`
        : `<button type="button" tabindex="-1" data-letra="${letra}">${letra}</button>`,
  ).join('');
  const cinta = enPagina
    ? ''
    : '<button class="pliego__cinta" type="button" data-hoja="cerrar" title="Volver a la página en la que estabas (Esc)"><span class="pliego__oculto">Volver a la página en la que estabas</span></button>';
  return `
<div class="pliego" data-modo="${modo}" data-pagefind-ignore="all">
  <div class="pliego__tapas" aria-hidden="true"></div>
  <div class="pliego__papel">
    <div class="pliego__hojas" data-hojas="debajo" aria-hidden="true"></div>
    <div class="pliego__cabecera" aria-hidden="true">
      <p class="pliego__titulillo">Índice alfabético</p>
      <p class="pliego__cuenta"><span data-hoja="cuenta"></span> <b data-hoja="numero"></b></p>
    </div>
    <div class="pliego__caja">
    <div class="pliego__palabra">
      ${enPagina ? '<h1 class="indice-general__titulo">Índice alfabético</h1>' : ''}
      <label class="pliego__oculto" for="buscador-texto">Escribe una palabra para encontrar su página</label>
      <button class="pliego__filtro" type="button" data-hoja="filtro" hidden></button>
      <input id="buscador-texto" data-hoja="texto" type="text" role="combobox" aria-expanded="true"
        aria-controls="buscador-renglones" aria-autocomplete="list" placeholder="Escribe una palabra"
        autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go" maxlength="200">
    </div>
    <div class="pliego__columnas" id="buscador-renglones" data-hoja="fichero" role="listbox" aria-label="Lo que se encuentra"></div>
    ${general}
    <div class="pliego__nota" data-hoja="nota" hidden><p></p><button type="button" hidden>Volver a intentarlo</button></div>
    </div>
    <div class="pliego__lomo" aria-hidden="true"></div>
    <button class="pliego__esquina" type="button" tabindex="-1" data-hoja="atras" aria-label="Página anterior del índice" hidden></button>
    <button class="pliego__esquina pliego__esquina--sigue" type="button" tabindex="-1" data-hoja="sigue" aria-label="Página siguiente del índice" hidden></button>
  </div>
  <div class="pliego__letras" data-hoja="letras" aria-hidden="true">${letras}</div>
  ${cinta}
  <div class="pliego__hojas" data-hojas="encima" aria-hidden="true"></div>
  <div class="pliego__oculto" data-hoja="aviso" role="status"></div>
</div>`;
}
