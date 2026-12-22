/**
 * La gráfica de años, viva: dice qué hay bajo el puntero, deja elegir años arrastrando o con los dos
 * mandos y se redibuja cuando cambia el filtro. Avisa de lo que elige el lector con `CambioDeAnios`; no
 * filtra nada por su cuenta.
 */
import { anioEn, columnas, tramoDe } from '#aplicacion/biblioteca/grafica.ts';
import { cifra, cuantasObras } from '#aplicacion/biblioteca/nombres.ts';
import type { Intervalo } from '#dominio/hipergrafo/hipergrafo.ts';

/** Lo que el lector ha elegido: unos años, o `null` si son todos. */
export class CambioDeAnios extends Event {
  static readonly tipo = 'cambio-de-anios';
  readonly anios: Intervalo | null;

  constructor(anios: Intervalo | null) {
    super(CambioDeAnios.tipo, { bubbles: true });
    this.anios = anios;
  }
}

/** Lo que tiene que moverse el puntero para que pulsar sea arrastrar. */
const ARRASTRE = 4;

interface Serie {
  readonly elemento: HTMLElement;
  readonly grupo: number;
  readonly maximo: number;
  readonly columnas: readonly HTMLElement[];
  readonly grupos: readonly Intervalo[];
}

const numero = (elemento: Element, nombre: string): number => Number(elemento.getAttribute(nombre) ?? '0');

const rotulo = ({ desde, hasta }: Intervalo): string =>
  desde === hasta ? String(desde) : `${String(desde)}–${String(hasta)}`;

export class GraficaDeAnios extends HTMLElement {
  #anios: Intervalo = { desde: 0, hasta: 0 };
  #total: readonly number[] = [];
  #filtradas: readonly number[] = [];
  #series: readonly Serie[] = [];
  #seleccion: Intervalo | null = null;
  #arrastre: { readonly x: number; readonly inicio: Intervalo; movido: boolean } | null = null;

  connectedCallback(): void {
    this.#anios = { desde: numero(this, 'data-desde'), hasta: numero(this, 'data-hasta') };
    this.#series = [...this.querySelectorAll<HTMLElement>('.serie')].map((elemento) => {
      const suyas = [...elemento.querySelectorAll<HTMLElement>('.columna')];
      return {
        elemento,
        grupo: numero(elemento, 'data-grupo'),
        maximo: numero(elemento, 'data-maximo'),
        columnas: suyas,
        grupos: suyas.map((columna) => ({
          desde: numero(columna, 'data-desde'),
          hasta: numero(columna, 'data-hasta'),
        })),
      };
    });
    const anual = this.#series.find(({ grupo }) => grupo === 1);
    this.#total = anual?.columnas.map((columna) => numero(columna, 'data-total')) ?? [];
    this.#filtradas = anual?.columnas.map((columna) => numero(columna, 'data-filtradas')) ?? [];
    const rangos = [...this.querySelectorAll<HTMLInputElement>('.grafica__rango')];
    const desde = rangos.find((rango) => rango.dataset['extremo'] === 'desde');
    const hasta = rangos.find((rango) => rango.dataset['extremo'] === 'hasta');
    if (
      (desde !== undefined && Number(desde.value) !== this.#anios.desde) ||
      (hasta !== undefined && Number(hasta.value) !== this.#anios.hasta)
    ) {
      this.#seleccion = {
        desde: Number(desde?.value ?? this.#anios.desde),
        hasta: Number(hasta?.value ?? this.#anios.hasta),
      };
    }

    const mandos = this.querySelector<HTMLElement>('.grafica__mandos');
    if (mandos !== null) mandos.hidden = false;
    for (const rango of rangos) rango.addEventListener('input', this.#alMover);

    const lienzo = this.querySelector<HTMLElement>('.grafica__lienzo');
    lienzo?.addEventListener('pointerdown', this.#alPulsar);
    lienzo?.addEventListener('pointermove', this.#alPasar);
    lienzo?.addEventListener('pointerup', this.#alSoltar);
    lienzo?.addEventListener('pointercancel', this.#alCancelar);
    lienzo?.addEventListener('pointerleave', this.#ocultarNota);
  }

  /** Dibuja lo que deja el filtro, año a año desde el primero, y los años elegidos. */
  actualizar(filtradas: readonly number[], seleccion: Intervalo | null): void {
    this.#filtradas = filtradas;
    this.#seleccion = seleccion;
    for (const serie of this.#series) {
      const suyas = columnas(this.#total, filtradas, this.#anios, serie.grupo);
      suyas.forEach((columna, k) => {
        const elemento = serie.columnas[k];
        if (elemento === undefined) return;
        elemento.dataset['filtradas'] = String(columna.filtradas);
        elemento.style.setProperty('--filtradas', String(columna.filtradas / serie.maximo));
      });
    }
    for (const fila of this.querySelectorAll<HTMLTableRowElement>('tr[data-anio]')) {
      const celda = fila.querySelector('.grafica__filtradas');
      if (celda !== null)
        celda.textContent = cifra(filtradas[numero(fila, 'data-anio') - this.#anios.desde] ?? 0);
    }
    this.#pintarSeleccion(seleccion);
    for (const rango of this.querySelectorAll<HTMLInputElement>('.grafica__rango')) {
      const valor = rango.dataset['extremo'] === 'desde' ? seleccion?.desde : seleccion?.hasta;
      const anio = valor ?? (rango.dataset['extremo'] === 'desde' ? this.#anios.desde : this.#anios.hasta);
      rango.value = String(anio);
      rango.setAttribute('aria-valuetext', String(anio));
    }
  }

  #pintarSeleccion(seleccion: Intervalo | null): void {
    this.querySelector('.grafica__lienzo')?.toggleAttribute('data-seleccion', seleccion !== null);
    for (const serie of this.#series) {
      const tramo = seleccion === null ? { inicio: 0, fin: 1 } : tramoDe(seleccion, serie.grupos);
      serie.elemento.style.setProperty('--inicio', String(tramo.inicio));
      serie.elemento.style.setProperty('--fin', String(tramo.fin));
    }
  }

  /** Avisa de unos años, o de todos si los elegidos los cubren enteros. */
  #elegir(anios: Intervalo): void {
    const todos = anios.desde <= this.#anios.desde && anios.hasta >= this.#anios.hasta;
    this.dispatchEvent(new CambioDeAnios(todos ? null : anios));
  }

  readonly #alMover = (evento: Event): void => {
    const rango = evento.currentTarget;
    if (!(rango instanceof HTMLInputElement)) return;
    const anio = Number(rango.value);
    const actual = this.#seleccion ?? this.#anios;
    const elegidos =
      rango.dataset['extremo'] === 'desde'
        ? { desde: Math.min(anio, actual.hasta), hasta: actual.hasta }
        : { desde: actual.desde, hasta: Math.max(anio, actual.desde) };
    rango.value = String(rango.dataset['extremo'] === 'desde' ? elegidos.desde : elegidos.hasta);
    rango.setAttribute('aria-valuetext', rango.value);
    this.#elegir(elegidos);
  };

  /** La serie que se ve ahora y los años que hay en `x` dentro de ella. */
  #bajo(x: number): { readonly serie: Serie; readonly anios: Intervalo; readonly lugar: number } | null {
    const serie = this.#series.find(({ elemento }) => elemento.getClientRects().length > 0);
    const caja = serie?.elemento.querySelector('.serie__columnas')?.getBoundingClientRect();
    if (serie === undefined || caja === undefined || caja.width === 0) return null;
    const anios = anioEn(x - caja.left, caja.width, serie.grupos);
    if (anios === null) return null;
    const k = serie.grupos.findIndex(({ desde }) => desde === anios.desde);
    return { serie, anios, lugar: (k + 0.5) / serie.grupos.length };
  }

  readonly #alPulsar = (evento: PointerEvent): void => {
    if (evento.button !== 0) return;
    const bajo = this.#bajo(evento.clientX);
    if (bajo === null) return;
    this.#arrastre = { x: evento.clientX, inicio: bajo.anios, movido: false };
    if (evento.currentTarget instanceof HTMLElement) evento.currentTarget.setPointerCapture(evento.pointerId);
  };

  readonly #alPasar = (evento: PointerEvent): void => {
    const bajo = this.#bajo(evento.clientX);
    if (bajo === null) return;
    const arrastre = this.#arrastre;
    if (arrastre === null) {
      this.#enseñarNota(bajo.anios, bajo.lugar);
      return;
    }
    if (Math.abs(evento.clientX - arrastre.x) >= ARRASTRE) arrastre.movido = true;
    if (!arrastre.movido) return;
    const elegidos = {
      desde: Math.min(arrastre.inicio.desde, bajo.anios.desde),
      hasta: Math.max(arrastre.inicio.hasta, bajo.anios.hasta),
    };
    this.#pintarSeleccion(elegidos);
    this.#enseñarNota(elegidos, bajo.lugar);
  };

  readonly #alSoltar = (evento: PointerEvent): void => {
    const arrastre = this.#arrastre;
    this.#arrastre = null;
    if (arrastre === null) return;
    const bajo = this.#bajo(evento.clientX);
    const final = bajo?.anios ?? arrastre.inicio;
    this.#elegir(
      arrastre.movido
        ? {
            desde: Math.min(arrastre.inicio.desde, final.desde),
            hasta: Math.max(arrastre.inicio.hasta, final.hasta),
          }
        : arrastre.inicio,
    );
  };

  readonly #alCancelar = (): void => {
    this.#arrastre = null;
    this.#pintarSeleccion(this.#seleccion);
    this.#ocultarNota();
  };

  #enseñarNota(anios: Intervalo, lugar: number): void {
    const nota = this.querySelector<HTMLElement>('.grafica__nota');
    if (nota === null) return;
    let total = 0;
    let filtradas = 0;
    for (let anio = Math.max(anios.desde, this.#anios.desde); anio <= anios.hasta; anio += 1) {
      total += this.#total[anio - this.#anios.desde] ?? 0;
      filtradas += this.#filtradas[anio - this.#anios.desde] ?? 0;
    }
    const caja = document.createElement('span');
    const cuantas =
      filtradas === total ? cuantasObras(total) : `${cuantasObras(total)}, ${cifra(filtradas)} con el filtro`;
    caja.textContent = `${rotulo(anios)}: ${cuantas.charAt(0).toLowerCase()}${cuantas.slice(1)}`;
    nota.replaceChildren(caja);
    nota.style.setProperty('--lugar', String(lugar));
    nota.hidden = false;
  }

  readonly #ocultarNota = (): void => {
    const nota = this.querySelector<HTMLElement>('.grafica__nota');
    if (nota !== null && this.#arrastre === null) nota.hidden = true;
  };
}

customElements.define('grafica-de-anios', GraficaDeAnios);
