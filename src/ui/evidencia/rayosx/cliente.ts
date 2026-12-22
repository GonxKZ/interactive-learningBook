/**
 * Lo que hace el lector con la figura: tocar un trozo del código, o una línea de cualquier capa, enciende en todas
 * lo que sale de él, y tirar del hilo pasa las hojas hasta la capa que quiera leer entera.
 *
 * Todo lo que se ve depende del trozo elegido y de tres números: `t`, cuántas hojas se han pasado; `levanta`, cuánto
 * se han separado, y `luz`, hasta qué renglón ha bajado. Los renglones se copian de las capas que escribió el
 * servidor.
 */
import { evaluar, RESORTES } from '#dominio/fisica/resorte.ts';
import { transformacion } from '../ejecucion/camara.ts';
import { viajar } from '../ejecucion/movimiento.ts';
import { decirCapa, decirCorte, haciaAbajo, yMas } from './palabras.ts';
import { recortar, tender, TOPE } from './tira.ts';
import type { Renglon } from './tira.ts';

const calma = matchMedia('(prefers-reduced-motion: reduce)');
/** Milisegundos: por renglón que baja la luz, por hoja que se pasa. */
const [POR_RENGLON, LUZ_MAXIMA, POR_HOJA, PASO_MAXIMO] = [85, 1500, 620, 1700];
/** Hasta dónde se levanta una hoja al pasarla, en grados, y a cuántos píxeles está quien mira. */
const [VUELTA, LEJOS] = [104, 1500];

const AL_TIRAR: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  PageDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
  PageUp: -1,
};
const ENTRE_TROZOS: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

interface Linea {
  readonly nodo: HTMLElement;
  readonly enciende: readonly number[];
}
interface Capa {
  readonly nombre: string;
  readonly variante: string;
  readonly clase: string;
  readonly lineas: readonly Linea[];
  readonly nodo: HTMLElement;
}
/** Lo que se lee de una vez: una capa, varias que caben juntas, o un trozo de una larga. */
interface Pagina {
  readonly nodo: HTMLElement;
  readonly capas: readonly number[];
  /** Cuál es de las de su capa, desde 0. */
  readonly parte: number;
}

const numeros = (texto = ''): readonly number[] => (texto === '' ? [] : texto.split(' ').map(Number));
const limitar = (valor: number, minimo: number, maximo: number): number =>
  Math.min(maximo, Math.max(minimo, valor));
function crear(etiqueta: string, clase: string, texto = ''): HTMLElement {
  const nodo = document.createElement(etiqueta);
  nodo.className = clase;
  nodo.textContent = texto;
  return nodo;
}
function poner(nodo: HTMLElement, { orden, hilo }: Renglon): HTMLElement {
  nodo.dataset['hilo'] = hilo;
  nodo.style.setProperty('--orden', String(orden));
  return nodo;
}

/** Lo que ocupan de verdad los de dentro. `scrollHeight` cuenta también lo que asoma una hoja levantada. */
function ocupado(caja: HTMLElement): number {
  const ultima = caja.lastElementChild;
  return ultima instanceof HTMLElement ? ultima.offsetTop + ultima.offsetHeight : 0;
}

type Marcha = ((ms: number) => number | null) | null;

class RayosX extends HTMLElement {
  #capas: readonly Capa[] = [];
  #paginas: readonly Pagina[] = [];
  #elegido = 0;
  #inicial = 0;
  /** Líneas de cada capa que se imprimen, como mucho. */
  #tope = TOPE;
  #t = 0;
  #destino = 0;
  #levanta = 0;
  #hastaDonde: 0 | 1 = 0;
  /** Renglones a los que ha llegado la luz, y todos los que hay. */
  #luz = 0;
  #renglones = 0;
  #cuadro = 0;
  #ancho = 0;
  #alto = 0;
  readonly #marchas: Record<'paso' | 'alzado' | 'luz', { fn: Marcha; empezo: number }> = {
    paso: { fn: null, empezo: 0 },
    alzado: { fn: null, empezo: 0 },
    luz: { fn: null, empezo: 0 },
  };

  connectedCallback(): void {
    if (this.#capas.length > 0) return;
    const figura = this.querySelector<HTMLElement>('.rayosx');
    const tirador = this.#tirador;
    if (figura === null || tirador === null) return;
    this.#capas = [...this.querySelectorAll<HTMLElement>('.rx-capa')].map((nodo) => ({
      nodo,
      nombre: nodo.dataset['nombre'] ?? '',
      variante: nodo.dataset['variante'] ?? '',
      clase: nodo.dataset['clase'] ?? '',
      lineas: [...nodo.querySelectorAll<HTMLElement>('.rx-renglon')].map((linea) => ({
        nodo: linea,
        enciende: numeros(linea.dataset['enciende']),
      })),
    }));
    this.#inicial = Number(figura.dataset['inicial']);
    this.#tope = Number(figura.dataset['tope']);
    this.#elegido = this.#inicial;
    this.classList.add('con-vida');
    for (const trozo of this.querySelectorAll<HTMLElement>('.rx-simbolo[data-primero]')) {
      trozo.setAttribute('role', 'button');
      trozo.dataset['pieza'] = '';
      trozo.tabIndex = -1;
    }
    this.#senalar();
    if (this.#pagina > 0) this.#imprimir();

    tirador.disabled = false;
    tirador.addEventListener('pointerdown', () => {
      this.#preparar();
      tirador.step = 'any';
    });
    tirador.addEventListener('input', () => {
      this.#preparar();
      this.#marchas.paso.fn = null;
      this.#t = Number(tirador.value);
      const destino = Math.round(this.#t);
      if (destino !== this.#destino) {
        this.#destino = destino;
        this.#anunciar();
      }
      this.#pedir();
    });
    tirador.addEventListener('change', () => {
      tirador.step = '1';
      this.#ir(Math.round(this.#t));
    });
    tirador.addEventListener('keydown', (evento) => {
      const salto = AL_TIRAR[evento.key];
      if (salto === undefined) return;
      evento.preventDefault();
      this.#ir(this.#destino + salto);
    });
    this.addEventListener('click', this.#tocar);
    this.addEventListener('keydown', this.#teclear);
    document.addEventListener('pointerdown', ({ target }) => {
      if (this.#levanta > 0 && target instanceof Node && !this.contains(target)) this.#alzar(0);
    });
    // Impreso, la página del principio y sin nada levantado.
    matchMedia('print').addEventListener('change', ({ matches }) => {
      if (!matches) return;
      for (const marcha of Object.values(this.#marchas)) marcha.fn = null;
      [this.#t, this.#destino, this.#levanta, this.#luz] = [0, 0, 0, this.#renglones];
      this.#pintar(performance.now());
      this.#anunciar();
    });
    new ResizeObserver(() => {
      const ancho = this.#fondo?.clientWidth ?? 0;
      // Sin ancho, la página está oculta: al volver tendrá el suyo.
      if (ancho === 0 || ancho === this.#ancho) return;
      if (this.#ancho === 0) {
        if (this.#pagina > 0) this.#imprimir();
        return;
      }
      const [capa] = this.#paginas[this.#destino - 1]?.capas ?? [];
      this.#preparar();
      this.#t = this.#destino = capa === undefined ? 0 : this.#paginaDe(capa);
      this.#anunciar();
      this.#pedir();
    }).observe(this);
  }

  get #tirador(): HTMLInputElement | null {
    return this.querySelector('input[data-tirador]');
  }
  get #fondo(): HTMLElement | null {
    return this.querySelector('.rx-fondo');
  }
  get #tiras(): HTMLElement | null {
    return this.querySelector('.rx-tiras');
  }
  /** El alto de la página del libro en la que está, o cero si no está en ninguna. */
  get #pagina(): number {
    const tiras = this.#tiras;
    return tiras === null
      ? 0
      : Number.parseFloat(getComputedStyle(tiras).getPropertyValue('--caja-de-rayosx'));
  }
  /** Cuántas hay que pasar para llegar a la primera de una capa. */
  #paginaDe(capa: number): number {
    return this.#paginas.findIndex(({ capas }) => capas.includes(capa)) + 1;
  }

  // — Las hojas ——————————————————————————————————————————————————————————————————————

  /**
   * El corte de la página impresa, con las líneas de cada capa que quepan en una página del libro, si se lee en una.
   * Es el que pone el alto: elegir otro trozo no mueve lo de debajo.
   */
  #imprimir(): void {
    const [mesa, tiras] = [this.querySelector<HTMLElement>('.rx-mesa'), this.#tiras];
    if (mesa === null || tiras === null) return;
    const pagina = this.#pagina;
    tiras.style.height = '';
    for (let tope = this.#tope; tope > 0; tope--) {
      this.#componer(this.#inicial, tope);
      if (pagina === 0 || tiras.offsetHeight <= pagina) break;
    }
    mesa.toggleAttribute('data-partida', pagina > 0 && mesa.offsetHeight > pagina);
  }

  /** Mide el sitio que hay debajo del código y reparte en él cada capa entera. Solo cuando cambia el ancho. */
  #preparar(): void {
    const [fondo, tiras] = [this.#fondo, this.#tiras];
    const ancho = fondo?.clientWidth ?? 0;
    if (fondo === null || tiras === null || ancho === 0 || ancho === this.#ancho) return;
    this.#ancho = ancho;
    this.#imprimir();
    this.#alto = tiras.offsetHeight;
    tiras.style.height = `${this.#alto}px`;
    this.#encajar();
    fondo.querySelector('.rx-hojas')?.remove();
    const caja = crear('div', 'rx-hojas');
    caja.style.visibility = 'hidden';
    fondo.append(caja);
    this.#paginas = this.#repartir(caja);
    caja.style.visibility = '';
    const tirador = this.#tirador;
    if (tirador !== null) {
      tirador.max = String(this.#paginas.length);
      for (const raya of this.querySelectorAll('.rx-raya')) raya.remove();
      for (const [lugar, { parte }] of this.#paginas.entries()) {
        const raya = crear('span', 'rx-raya');
        raya.style.setProperty('--lugar', String((lugar + 1) / this.#paginas.length));
        raya.toggleAttribute('data-sigue', parte > 0);
        tirador.before(raya);
      }
    }
    this.#encender();
  }

  /** Reparte las capas en páginas: juntas las que caben, para compararlas, y en varias la que no cabe en una. */
  #repartir(caja: HTMLElement): readonly Pagina[] {
    const paginas: { readonly nodo: HTMLElement; readonly capas: number[]; readonly parte: number }[] = [];
    const abrir = (capa: number, parte: number): HTMLElement => {
      const nodo = crear('div', 'rx-pagina');
      caja.append(nodo);
      paginas.push({ nodo, capas: [capa], parte });
      return nodo;
    };
    const seSale = (pagina: HTMLElement): boolean => ocupado(pagina) > pagina.clientHeight;
    for (const [lugar, capa] of this.#capas.entries()) {
      const hoja = this.#abrirHoja(capa, true);
      hoja.append(...capa.lineas.map(({ nodo }) => this.#copiar(nodo)));
      const ultima = paginas.at(-1);
      if (ultima !== undefined) {
        ultima.nodo.append(hoja);
        if (!seSale(ultima.nodo)) {
          ultima.capas.push(lugar);
          continue;
        }
      }
      let pagina = abrir(lugar, 0);
      pagina.append(hoja);
      if (!seSale(pagina)) continue;
      // Ni sola cabe: sigue en otra página.
      const lineas = [...hoja.querySelectorAll('.rx-renglon')];
      for (const linea of lineas) linea.remove();
      let abierta = hoja;
      const partes = [hoja];
      for (const [cual, linea] of lineas.entries()) {
        abierta.append(linea);
        if (!seSale(pagina) || cual === 0) continue;
        linea.remove();
        abierta = this.#abrirHoja(capa, false);
        pagina = abrir(lugar, partes.length);
        pagina.append(abierta);
        abierta.append(linea);
        partes.push(abierta);
      }
      for (const [cual, parte] of partes.entries())
        parte
          .querySelector('.rx-lengueta')
          ?.append(crear('span', 'rx-parte', `${cual + 1} de ${partes.length}`));
    }
    return paginas;
  }

  /** Una hoja con el nombre de su capa. La primera dice además de dónde sale. */
  #abrirHoja(capa: Capa, primera: boolean): HTMLElement {
    const hoja = crear('section', 'rx-hoja');
    hoja.dataset['clase'] = capa.clase;
    const lengueta = crear('p', 'rx-lengueta');
    const titulo = capa.nodo.querySelector('summary');
    if (titulo !== null) lengueta.append(...[...titulo.childNodes].map((hijo) => hijo.cloneNode(true)));
    hoja.append(lengueta);
    const procedencia = capa.nodo.querySelector('.rx-procedencia');
    if (primera && procedencia !== null) hoja.append(procedencia.cloneNode(true));
    return hoja;
  }

  #copiar(linea: HTMLElement): HTMLElement {
    const copia = linea.cloneNode(true);
    if (!(copia instanceof HTMLElement)) return linea;
    if (copia.dataset['propio'] !== undefined) {
      copia.setAttribute('role', 'button');
      copia.dataset['pieza'] = '';
      copia.tabIndex = -1;
    }
    return copia;
  }

  // — El corte ———————————————————————————————————————————————————————————————————————

  /** De cada capa, las líneas que salen del trozo, y el hilo que las une. */
  #componer(simbolo: number, tope: number): void {
    const cortes = this.#capas.map(({ lineas }) => recortar(lineas, simbolo, tope));
    const tendidas = tender(cortes.map(({ lugares, quedan }) => ({ encendidos: lugares.length, quedan })));
    for (const [lugar, tira] of [...this.querySelectorAll<HTMLElement>('.rx-tira')].entries()) {
      const [corte, tendida, capa] = [cortes[lugar], tendidas[lugar], this.#capas[lugar]];
      const lengueta = tira.querySelector<HTMLElement>('.rx-lengueta');
      if (corte === undefined || tendida === undefined || capa === undefined || lengueta === null) continue;
      tira.style.setProperty('--puente', String(tendida.puente));
      poner(lengueta, tendida.lengueta);
      const nodos = corte.lugares.flatMap((cual, i) => {
        const [linea, renglon] = [capa.lineas[cual], tendida.renglones[i]];
        if (linea === undefined || renglon === undefined) return [];
        const copia = poner(this.#copiar(linea.nodo), renglon);
        copia.dataset['encendido'] = '';
        return [copia];
      });
      if (tendida.pie !== null) {
        const texto = corte.quedan > 0 ? yMas(corte.quedan) : 'De aquí no sale ninguna línea.';
        const mas = poner(crear('p', 'rx-mas', texto), tendida.pie);
        mas.toggleAttribute('data-quedan', corte.quedan > 0);
        nodos.push(mas);
      }
      tira.replaceChildren(lengueta, ...nodos);
    }
    this.#renglones = Math.max(
      0,
      ...tendidas.flatMap(({ lengueta, renglones, pie }) =>
        [lengueta, ...renglones, ...(pie === null ? [] : [pie])].map(({ orden }) => orden + 1),
      ),
    );
  }

  /** El corte del trozo elegido, con las líneas de cada capa que quepan sin cambiar el alto. */
  #encajar(): void {
    const tiras = this.#tiras;
    if (tiras === null) return;
    for (let tope = TOPE; tope > 0; tope--) {
      this.#componer(this.#elegido, tope);
      if (ocupado(tiras) <= this.#alto + 1) break;
    }
    // Lo que no cabe ni así empuja: es mejor que cortarlo.
    tiras.style.height = `${Math.max(this.#alto, ocupado(tiras))}px`;
  }

  /** El hilo dentro del código: nace en la línea del trozo y baja por las que quedan. */
  #tenderEnElCodigo(): void {
    const lineas = [...this.querySelectorAll<HTMLElement>('.rx-linea')];
    const nace = lineas.findIndex(
      (linea) => linea.querySelector(`[data-propio="${this.#elegido}"]`) !== null,
    );
    const veces = lineas.length - nace;
    for (const [lugar, linea] of lineas.entries()) {
      if (lugar < nace) linea.removeAttribute('data-hilo');
      else linea.dataset['hilo'] = lugar === nace ? 'nace' : 'pasa';
      linea.style.setProperty('--veces', String(veces));
      linea.style.setProperty('--orden', String(Math.max(0, (lugar - nace) / veces)));
    }
  }

  #encender(): void {
    for (const nodo of this.querySelectorAll<HTMLElement>(
      '.rx-simbolo, .rx-hoja .rx-renglon[data-enciende]',
    )) {
      nodo.toggleAttribute(
        'data-encendido',
        numeros(nodo.dataset['enciende']).includes(this.#elegido),
      );
    }
  }

  /** Una sola parada del tabulador en el código, en el trozo elegido, y otra en la hoja que se lee. */
  #senalar(): void {
    for (const trozo of this.querySelectorAll<HTMLElement>('.rx-simbolo[role]')) {
      const suyo = Number(trozo.dataset['propio']) === this.#elegido;
      trozo.tabIndex = suyo ? 0 : -1;
      trozo.setAttribute('aria-pressed', String(suyo));
    }
    const enHoja = this.#lineasQueSeTocan();
    for (const linea of enHoja) linea.tabIndex = -1;
    const parada = enHoja.find((linea) => linea.dataset['encendido'] !== undefined) ?? enHoja[0];
    if (parada !== undefined) parada.tabIndex = 0;
  }

  #lineasQueSeTocan(): readonly HTMLElement[] {
    const donde = this.#destino === 0 ? this.#tiras : this.#paginas[this.#destino - 1]?.nodo;
    return [...(donde?.querySelectorAll<HTMLElement>('.rx-renglon[role]') ?? [])];
  }

  // — Lo que toca el lector ——————————————————————————————————————————————————————————

  readonly #tocar = ({ target }: MouseEvent): void => {
    if (!(target instanceof Element) || target.closest('a') !== null) return;
    if (getSelection()?.isCollapsed === false) return;
    const suyo = target.closest<HTMLElement>('.rx-simbolo, .rx-renglon[data-propio]');
    const tira = target.closest<HTMLElement>('.rx-tira');
    if (target.closest('[data-baja]') !== null) this.#ir(this.#destino + 1);
    else if (target.closest('[data-sube]') !== null) this.#ir(this.#destino - 1);
    else if (suyo !== null) this.#elegir(Number(suyo.dataset['propio']));
    else if (tira !== null && target.closest('.rx-lengueta, .rx-mas[data-quedan]') !== null) {
      this.#preparar();
      this.#ir(this.#paginaDe(Number(tira.dataset['capa'])));
    }
  };

  readonly #teclear = (evento: KeyboardEvent): void => {
    if (evento.key === 'Escape') {
      if (this.#destino > 0) this.#ir(0);
      else if (this.#levanta > 0) this.#alzar(0);
      return;
    }
    const { target } = evento;
    if (!(target instanceof HTMLElement) || !target.matches('[role="button"][data-propio]')) return;
    if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      this.#elegir(Number(target.dataset['propio']));
      return;
    }
    const salto = ENTRE_TROZOS[evento.key];
    if (salto === undefined) return;
    evento.preventDefault();
    const todos = target.matches('.rx-simbolo')
      ? [...this.querySelectorAll<HTMLElement>('.rx-simbolo[role]')]
      : this.#lineasQueSeTocan();
    const otro = todos[todos.indexOf(target) + salto];
    if (otro === undefined) return;
    target.tabIndex = -1;
    otro.tabIndex = 0;
    otro.focus();
  };

  #elegir(simbolo: number): void {
    this.#preparar();
    const enElCodigo = document.activeElement?.matches('.rx-simbolo') === true;
    const enUnaLinea = !enElCodigo && this.contains(document.activeElement);
    this.#elegido = simbolo;
    this.#encender();
    this.#encajar();
    this.#tenderEnElCodigo();
    const pagina = this.#paginas[this.#destino - 1];
    const enciende = ({ nodo }: Pagina): boolean =>
      nodo.querySelector('.rx-renglon[data-encendido]') !== null;
    if (pagina === undefined) this.#alzar(1);
    else if (!enciende(pagina)) {
      const otra = this.#paginas.findIndex(
        (una) => una.capas.some((capa) => pagina.capas.includes(capa)) && enciende(una),
      );
      if (otra !== -1) this.#ir(otra + 1);
    }
    this.#bajarLuz();
    this.#anunciar();
    if (enUnaLinea) this.#lineasQueSeTocan().find((linea) => linea.tabIndex === 0)?.focus();
    this.#pedir();
  }

  // — El movimiento ——————————————————————————————————————————————————————————————————

  #poner(cual: 'paso' | 'alzado' | 'luz', fn: Marcha): void {
    this.#marchas[cual] = { fn, empezo: performance.now() };
    this.#pedir();
  }

  #bajarLuz(): void {
    if (calma.matches) {
      this.#luz = this.#renglones;
      this.#marchas.luz.fn = null;
      return;
    }
    this.#luz = 0;
    const hasta = this.#renglones;
    const dura = Math.min(LUZ_MAXIMA, hasta * POR_RENGLON);
    this.#poner('luz', (ms) => (ms >= dura ? null : (ms / dura) * hasta));
  }

  #alzar(hasta: 0 | 1): void {
    this.#hastaDonde = hasta;
    if (calma.matches) {
      // Sin movimiento, las hojas se quedan en la página: separadas solo sirven para verlas moverse.
      this.#levanta = 0;
      this.#pedir();
      return;
    }
    const desde = this.#levanta;
    if (desde === hasta && this.#marchas.alzado.fn === null) return;
    this.#poner('alzado', (ms) => {
      const { distancia, velocidad } = evaluar(
        RESORTES.desplazamiento,
        { distancia: desde - hasta, velocidad: 0 },
        ms / 1000,
      );
      return Math.abs(distancia) < 0.001 && Math.abs(velocidad) < 0.01 ? null : hasta + distancia;
    });
  }

  #ir(paso: number): void {
    this.#preparar();
    const hasta = limitar(paso, 0, this.#paginas.length);
    this.#destino = hasta;
    if (hasta > 0) this.#alzar(0);
    this.#anunciar();
    const desde = this.#t;
    const cuanto = Math.abs(hasta - desde);
    if (calma.matches || cuanto === 0) {
      this.#t = hasta;
      this.#marchas.paso.fn = null;
      this.#pedir();
      return;
    }
    const dura = Math.min(PASO_MAXIMO, POR_HOJA * Math.sqrt(cuanto));
    this.#poner('paso', (ms) => (ms >= dura ? null : desde + (hasta - desde) * viajar(ms / dura)));
  }

  #pedir(): void {
    if (this.#cuadro === 0) this.#cuadro = requestAnimationFrame(this.#pintar);
  }

  #avanzar(cual: 'paso' | 'alzado' | 'luz', ahora: number, ahi: number, final: number): number {
    const marcha = this.#marchas[cual];
    if (marcha.fn === null) return ahi;
    const valor = marcha.fn(Math.max(0, ahora - marcha.empezo));
    if (valor === null) marcha.fn = null;
    return valor ?? final;
  }

  readonly #pintar = (ahora: number): void => {
    cancelAnimationFrame(this.#cuadro);
    this.#cuadro = 0;
    this.#t = this.#avanzar('paso', ahora, this.#t, this.#destino);
    this.#levanta = this.#avanzar('alzado', ahora, this.#levanta, this.#hastaDonde);
    this.#luz = this.#avanzar('luz', ahora, this.#luz, this.#renglones);
    const plano = this.querySelector<HTMLElement>('.rx-plano');
    const tiras = this.#tiras;
    if (plano !== null && tiras !== null) {
      const { offsetWidth: ancho, offsetHeight: alto } = plano;
      plano.style.transform = transformacion({ levanta: this.#levanta, ancho, alto });
      plano.style.setProperty('--levanta', this.#levanta.toFixed(4));
      plano.style.setProperty('--escalon', String(Math.min(34, 150 / Math.max(1, this.#capas.length))));
      plano.style.setProperty('--luz', this.#marchas.luz.fn === null ? '9999' : this.#luz.toFixed(3));
      const hojas = [tiras, ...this.#paginas.map(({ nodo }) => nodo)];
      for (const [lugar, hoja] of hojas.entries()) this.#pasarHoja(hoja, lugar, hojas.length);
    }
    const tirador = this.#tirador;
    if (tirador?.step === '1') tirador.value = String(this.#destino);
    if (Object.values(this.#marchas).some(({ fn }) => fn !== null)) this.#pedir();
  };

  /** Una hoja se pasa como en un bloc: se levanta por el borde de abajo y gira en el de arriba. */
  #pasarHoja(hoja: HTMLElement, lugar: number, cuantas: number): void {
    const pasa = limitar(this.#t - lugar, 0, 1);
    const seVe = pasa < 1 && lugar <= Math.ceil(this.#t);
    hoja.style.visibility = seVe ? '' : 'hidden';
    hoja.inert = lugar !== this.#destino;
    if (!seVe) return;
    hoja.style.zIndex = String(cuantas - lugar);
    hoja.style.transform =
      pasa === 0 ? '' : `perspective(${LEJOS}px) rotateX(${(VUELTA * pasa).toFixed(2)}deg)`;
    hoja.style.opacity = pasa < 0.6 ? '' : String((1 - pasa) / 0.4);
  }

  // — Lo que se lee ——————————————————————————————————————————————————————————————————

  #anunciar(): void {
    this.#senalar();
    const frase = this.querySelector('[data-frase]');
    const trozo = this.querySelector(`.rx-simbolo[role][data-propio="${this.#elegido}"]`);
    const linea = trozo?.closest<HTMLElement>('.rx-texto')?.dataset['n'] ?? '';
    const pagina = this.#paginas[this.#destino - 1];
    const suyas = pagina === undefined ? this.#capas : pagina.capas.flatMap((lugar) => this.#capas[lugar] ?? []);
    const cuantas = suyas.map(
      ({ lineas }) => lineas.filter(({ enciende }) => enciende.includes(this.#elegido)).length,
    );
    const encendidas = cuantas.reduce((suma, una) => suma + una, 0);
    if (frase !== null) {
      const codigo = crear('code', '', this.#textoDe(this.#elegido));
      const dice =
        pagina === undefined
          ? decirCorte(encendidas, cuantas.filter((una) => una > 0).length, cuantas.length)
          : decirCapa(
              encendidas,
              suyas.reduce((suma, { lineas }) => suma + lineas.length, 0),
              suyas.length,
            );
      frase.replaceChildren('De ', codigo, `, en la línea ${linea}, ${dice}.`);
    }
    this.#tirador?.setAttribute(
      'aria-valuetext',
      pagina === undefined
        ? 'Todas las capas, cortadas por ese trozo'
        : `${suyas.map(({ nombre, variante }) => `${nombre}, ${variante}`).join('; ')}${pagina.parte > 0 ? `; hoja ${pagina.parte + 1}` : ''}`,
    );
    const [sube, baja] = [
      this.querySelector<HTMLElement>('[data-sube]'),
      this.querySelector<HTMLElement>('[data-baja]'),
    ];
    if (sube !== null) {
      sube.hidden = this.#destino === 0;
      const antes = this.#paginas[this.#destino - 2]?.capas.at(-1);
      sube.textContent =
        antes === undefined ? 'vuelve a todas las capas' : this.#decirPaso('sube', antes, pagina);
    }
    if (baja !== null) {
      // Al construirse no se sabe cuántas páginas hay, pero la primera capa es siempre la siguiente.
      const despues = this.#paginas.length === 0 ? 0 : this.#paginas[this.#destino]?.capas[0];
      baja.hidden = despues === undefined;
      if (despues !== undefined) baja.textContent = this.#decirPaso('baja', despues, pagina);
    }
  }

  #decirPaso(verbo: 'sube' | 'baja', lugar: number, desde?: Pagina): string {
    const capa = this.#capas[lugar];
    if (capa === undefined) return verbo;
    if (desde?.capas.includes(lugar) === true) return verbo === 'baja' ? 'sigue leyendo esta capa' : 'vuelve atrás en esta capa';
    const repetida = this.#capas.filter(({ nombre }) => nombre === capa.nombre).length > 1;
    return `${verbo} ${haciaAbajo(capa.nombre)}${repetida ? `, ${capa.variante}` : ''}`;
  }

  /** El trozo entero, aunque lleve otros dentro. */
  #textoDe(simbolo: number): string {
    return [...this.querySelectorAll<HTMLElement>('.rx-simbolo')]
      .filter(({ dataset }) => numeros(dataset['enciende']).includes(simbolo))
      .reduce((texto, trozo) => texto + trozo.textContent, '')
      .replace(/\s+/gu, ' ');
  }
}

if (customElements.get('es-rayosx') === undefined) customElements.define('es-rayosx', RayosX);
