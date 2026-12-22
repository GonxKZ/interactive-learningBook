/**
 * Una tabla comparativa que se puede explorar: cada cabecera ordena su columna (de menor a mayor, de mayor
 * a menor y vuelta al orden del autor) y «Solo las diferencias» quita las filas en las que todas las
 * columnas dicen lo mismo. El marco solo es una parada del tabulador cuando hay algo que desplazar.
 *
 * La ordenación sigue el ejemplo de tabla ordenable de la guía de prácticas de ARIA del W3C: el botón lleva
 * el nombre de la columna, `aria-sort` dice cómo está ordenada y la descripción de la tabla avisa a quien
 * no ve las flechas.
 */
import { montarPapeles } from './papeles.ts';

const comparar = new Intl.Collator('es', { numeric: true, sensitivity: 'base' }).compare;
const texto = (celda: Element | undefined): string => celda?.textContent.replace(/\s+/gu, ' ').trim() ?? '';

type Sentido = 'ascending' | 'descending';

function ordenar(filas: readonly HTMLTableRowElement[], columna: number, sentido: Sentido) {
  const signo = sentido === 'ascending' ? 1 : -1;
  return [...filas].sort((una, otra) => {
    const [a, b] = [texto(una.cells[columna]), texto(otra.cells[columna])];
    // Las celdas vacías, siempre al final.
    if (a === '' || b === '') return Number(a === '') - Number(b === '');
    return signo * comparar(a, b);
  });
}

/** Las filas en las que todas las columnas de datos dicen lo mismo. */
function filasIguales(filas: readonly HTMLTableRowElement[]): ReadonlySet<HTMLTableRowElement> {
  return new Set(
    filas.filter((fila) => {
      const datos = [...fila.cells].slice(1).map(texto);
      return datos.length > 1 && datos.every((dato) => dato === datos[0]);
    }),
  );
}

/** Para dar a cada aviso de «se puede ordenar» un identificador distinto. */
let avisos = 0;

/** Un marco que no desplaza nada no es una región ni una parada del tabulador. */
function ajustarMarco(marco: HTMLElement, nombre: string): void {
  if (marco.scrollWidth > marco.clientWidth + 1) {
    marco.setAttribute('role', 'region');
    marco.setAttribute('aria-label', nombre);
    marco.tabIndex = 0;
  } else {
    for (const atributo of ['role', 'aria-label', 'tabindex']) marco.removeAttribute(atributo);
  }
}

class Comparativa extends HTMLElement {
  /** El nombre del marco, leído una sola vez: el marco lo pierde cuando no desplaza nada. */
  #nombre: string | null = null;
  #observador: ResizeObserver | null = null;
  #orden: { columna: number; sentido: Sentido } | null = null;
  #soloDiferencias = false;
  #recogerPapeles: (() => void) | null = null;

  connectedCallback(): void {
    const marco = this.querySelector<HTMLElement>('.ed-comparativa-marco');
    const tabla = this.querySelector('table');
    const cuerpo = tabla?.tBodies[0];
    if (marco === null || tabla === null || cuerpo === undefined) return;
    if (this.#nombre === null) {
      // Para pasar la hoja, el libro copia la página. La copia ya trae puestos los botones y solo se mira:
      // prepararla otra vez metería un botón dentro de otro y pondría dos flechas.
      if (this.dataset['preparada'] !== undefined) return;
      this.#nombre = marco.getAttribute('aria-label') ?? '';
      this.#preparar(tabla, cuerpo);
      this.dataset['preparada'] = '';
    }
    const nombre = this.#nombre;
    this.#observador ??= new ResizeObserver(() => {
      ajustarMarco(marco, nombre);
    });
    this.#observador.observe(marco);
    this.#recogerPapeles ??= montarPapeles(this);
  }

  disconnectedCallback(): void {
    this.#observador?.disconnect();
    this.#recogerPapeles?.();
    this.#recogerPapeles = null;
  }

  #preparar(tabla: HTMLTableElement, cuerpo: HTMLTableSectionElement): void {
    const filas = [...cuerpo.rows];
    const iguales = filasIguales(filas);
    // Las filas se quitan y se ponen, no se esconden: así la última que se ve es siempre la última.
    const pintar = () => {
      const ordenadas =
        this.#orden === null ? filas : ordenar(filas, this.#orden.columna, this.#orden.sentido);
      cuerpo.replaceChildren(...ordenadas.filter((fila) => !this.#soloDiferencias || !iguales.has(fila)));
    };

    const cabeceras = [...(tabla.tHead?.rows[0]?.cells ?? [])];
    const ordenables = filas.length < 2 ? [] : cabeceras.filter((cabecera) => texto(cabecera) !== '');
    for (const cabecera of ordenables) {
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'ed-comparativa-orden';
      const flecha = document.createElement('span');
      flecha.className = 'ed-comparativa-flecha';
      flecha.setAttribute('aria-hidden', 'true');
      // El botón reparte a sus hijos en columnas. El rótulo va dentro de uno solo, o «Un `int` de C» serían tres.
      const rotulo = document.createElement('span');
      rotulo.append(...cabecera.childNodes);
      boton.append(rotulo, flecha);
      cabecera.append(boton);
      boton.addEventListener('click', () => {
        const ahora = cabecera.getAttribute('aria-sort');
        const sentido = ahora === 'ascending' ? 'descending' : ahora === 'descending' ? null : 'ascending';
        for (const otra of cabeceras) otra.removeAttribute('aria-sort');
        if (sentido !== null) cabecera.setAttribute('aria-sort', sentido);
        this.#orden = sentido === null ? null : { columna: cabecera.cellIndex, sentido };
        pintar();
      });
    }
    if (ordenables.length > 0) {
      const aviso = document.createElement('span');
      aviso.id = `ed-comparativa-aviso-${String((avisos += 1))}`;
      aviso.className = 'ed-oculto';
      aviso.textContent = 'Los botones de las cabeceras ordenan la tabla.';
      this.querySelector('figure')?.append(aviso);
      tabla.setAttribute('aria-describedby', aviso.id);
    }

    const diferencias = this.querySelector<HTMLButtonElement>('button[data-diferencias]');
    // Si no hay ninguna fila igual, o lo son todas, el botón no haría nada útil.
    if (diferencias !== null && iguales.size > 0 && iguales.size < filas.length) {
      diferencias.hidden = false;
      diferencias.addEventListener('click', () => {
        this.#soloDiferencias = !this.#soloDiferencias;
        diferencias.setAttribute('aria-pressed', String(this.#soloDiferencias));
        pintar();
      });
    }
  }
}

if (customElements.get('ed-comparativa') === undefined) customElements.define('ed-comparativa', Comparativa);
