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
import { llevarA } from '../en-el-libro.ts';
import { decirCapa, decirCorte, haciaAbajo, yMas } from './palabras.ts';
import { partesDe, probar } from './probador.ts';
import { recortar, tender, TOPE } from './tira.ts';
import type { CapaTendida, Renglon } from './tira.ts';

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

/** Lo que se separan dos hojas cuando no sobra sitio en la página. */
const HUECO_JUSTO = '0.6rem';
/** Y si ni así caben: cada línea en un renglón, sin sus notas, y la frase en letra pequeña. */
const HUECO_APRETADO = '0.25rem';

/** Lo que mide con el hueco que deja encima. */
const altoCon = (nodo: HTMLElement): number =>
  nodo.offsetHeight + Number.parseFloat(getComputedStyle(nodo).marginTop);

/**
 * De un código que no cabe en una página, lo que ocupan sus últimos renglones en la de las hojas. Cada página se queda con
 * los renglones enteros que le caben, así que puede faltarle a cada una casi uno.
 */
function resto(fuente: HTMLElement, pagina: number): number {
  const llenas = pagina === 0 ? 0 : Math.floor(fuente.offsetHeight / pagina);
  if (llenas === 0) return 0;
  const linea = fuente.querySelector<HTMLElement>('.rx-linea');
  const renglon = linea === null ? 0 : Number.parseFloat(getComputedStyle(linea).lineHeight);
  return (fuente.offsetHeight % pagina) + llenas * renglon;
}

type Marcha = ((ms: number) => number | null) | null;

/** El corte que se imprime: cuántas líneas de cada capa, cuánto se separan las hojas y qué se va a otra página. */
interface Impreso {
  readonly tope: number;
  readonly hueco: string;
  readonly partida: boolean;
  /** Las hojas empiezan en otra página, aunque en la del código quede sitio. */
  readonly aparte: boolean;
  readonly suelta: boolean;
}

/** Lo que dice un enlace del pie. En una página estrecha no cabe entero, y quien la oye lo tiene entero igual. */
function decir(enlace: HTMLElement, verbo: string, adonde: string, variante = ''): void {
  enlace.setAttribute('aria-label', `${verbo}${adonde}${variante}`);
  enlace.replaceChildren(
    verbo,
    crear('span', 'rx-adonde', adonde),
    ...(variante === '' ? [] : [crear('span', 'rx-variante', variante)]),
  );
}

/** Una línea que tiene su trozo en el código también lo elige. */
function hacerBoton(linea: HTMLElement): void {
  if (linea.dataset['propio'] === undefined) return;
  linea.setAttribute('role', 'button');
  linea.dataset['pieza'] = '';
  linea.tabIndex = -1;
}

const cortar = (capas: readonly Capa[], simbolo: number, tope: number) =>
  capas.map(({ lineas }) => recortar(lineas, simbolo, tope));
const tenderCortes = (cortes: ReturnType<typeof cortar>): readonly CapaTendida[] =>
  tender(cortes.map(({ lugares }) => ({ encendidos: lugares.length })));
/** Hasta qué renglón baja la luz. */
const renglonesDe = (tendidas: readonly CapaTendida[]): number =>
  Math.max(
    0,
    ...tendidas.flatMap(({ lengueta, renglones, pie }) =>
      [lengueta, ...renglones, ...(pie === null ? [] : [pie])].map(({ orden }) => orden + 1),
    ),
  );

/** Las del capítulo. Un solo vigía para todas: el navegador le cuenta de una vez todo lo que ha cambiado. */
const figuras = new Set<RayosX>();
/** La que está en un libro sin abrir espera al aviso. */
const espera = (una: Element): boolean => una.closest('[data-libro]:not([data-abierto])') !== null;
const revisarTodas = (): void => {
  const listas = [...figuras].filter((una) => !espera(una));
  for (const escribir of listas.map((una) => una.revisar())) escribir?.();
};
const vigia = new ResizeObserver(revisarTodas);
// Mientras el libro se abre esperan todas a que avise, justo antes de repartirse. Miden y luego escriben, y el capítulo se
// coloca una vez. Si cada una se encendiera al llegar su código, tres.
document.addEventListener(
  'libro:antes-de-repartir',
  () => {
    const nuevas = [...figuras].filter((una) => una.leer());
    // También si miden lo mismo que antes: el libro se reparte otra vez cuando llega una letra, y con ella caben otras líneas.
    const cortes = [...figuras].map((una) => una.revisar(true));
    for (const una of nuevas) una.encender();
    for (const escribir of cortes) escribir?.();
  },
  { capture: true },
);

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
  /** El ancho del visor y el alto de la página con los que se han repartido las hojas. */
  #medida = '';
  /** Lo que medían cuando se probó qué corte se imprime. */
  #probada = '';
  /** El hueco entre hojas que trae la página. */
  #hueco = '';
  /** El trozo y las líneas por capa que hay ahora en el corte. */
  #corte = '';
  #alto = 0;
  /** Lo que miden juntos el código y las capas, hasta que cambie el alto de unas u otro. */
  #plano: { readonly ancho: number; readonly alto: number } | null = null;
  readonly #marchas: Record<'paso' | 'alzado' | 'luz', { fn: Marcha; empezo: number }> = {
    paso: { fn: null, empezo: 0 },
    alzado: { fn: null, empezo: 0 },
    luz: { fn: null, empezo: 0 },
  };

  connectedCallback(): void {
    figuras.add(this);
    if (espera(this)) return;
    if (this.leer()) this.encender();
    else this.#vigilar();
  }

  #vigilar(): void {
    vigia.observe(this);
    const paginas = this.closest('.paginas');
    if (paginas !== null) vigia.observe(paginas);
  }

  disconnectedCallback(): void {
    vigia.unobserve(this);
    figuras.delete(this);
  }

  /** Aprende lo que viene escrito en la página, sin cambiar nada. Dice si es la primera vez. */
  leer(): boolean {
    const figura = this.querySelector<HTMLElement>('.rayosx');
    if (this.#capas.length > 0 || figura === null || this.#tirador === null) return false;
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
    this.#hueco = this.querySelector<HTMLElement>('.rx-mesa')?.style.getPropertyValue('--hueco') ?? '';
    // El corte que viene escrito es el primero que se probaría: si cabe, no hay que tocarlo.
    this.#corte = `${this.#inicial} ${this.#tope}`;
    this.#renglones = renglonesDe(tenderCortes(cortar(this.#capas, this.#inicial, this.#tope)));
    return true;
  }

  /** Desde aquí, el lector puede tocarla. */
  encender(): void {
    const tirador = this.#tirador;
    if (tirador === null) return;
    this.classList.add('con-vida');
    for (const trozo of this.querySelectorAll<HTMLElement>('.rx-simbolo[data-primero]')) {
      trozo.setAttribute('role', 'button');
      trozo.dataset['pieza'] = '';
      trozo.tabIndex = -1;
    }
    for (const linea of this.querySelectorAll<HTMLElement>('.rx-tira .rx-renglon')) hacerBoton(linea);
    this.#senalar();
    this.#rotular();
    this.#vigilar();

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
  }

  /**
   * Ha podido cambiar el sitio que tiene. Si nadie la ha tocado, mira cómo se imprime ahora y devuelve cómo escribirlo: se
   * mira primero en todas las del capítulo, y luego se escribe en todas. Si hay hojas repartidas, se reparten otra vez.
   * Con las mismas medidas no se vuelve a probar, salvo que se pida.
   */
  revisar(otraVez = false): (() => void) | null {
    const medida = this.#medir();
    // Sin ancho, la página está oculta: al volver tendrá el suyo.
    if (medida === null || medida === this.#medida) return null;
    if (this.#medida === '') {
      if (this.#pagina === 0 || (medida === this.#probada && !otraVez)) return null;
      this.#probada = medida;
      const impreso = this.#probarImpreso();
      return () => {
        this.#imprimir(impreso);
      };
    }
    return () => {
      const [capa] = this.#paginas[this.#destino - 1]?.capas ?? [];
      this.#preparar();
      this.#t = this.#destino = capa === undefined ? 0 : this.#paginaDe(capa);
      this.#anunciar();
      this.#pedir();
    };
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
  #medir(): string | null {
    const ancho = this.#fondo?.clientWidth ?? 0;
    return ancho === 0 ? null : `${ancho} × ${this.#pagina}`;
  }
  /** Cuántas hay que pasar para llegar a la primera de una capa. */
  #paginaDe(capa: number): number {
    return this.#paginas.findIndex(({ capas }) => capas.includes(capa)) + 1;
  }

  // — Las hojas ——————————————————————————————————————————————————————————————————————

  /**
   * El corte de la página impresa. Es el que pone el alto: elegir otro trozo no mueve lo de debajo. En una página del
   * libro van las líneas de cada capa que dejan sitio al código, a la frase y al hilo; si ni con una caben, el código
   * va en la página de antes, y lo que se mueve sigue junto a lo que lo cuenta.
   */
  #probarImpreso(): Impreso | null {
    const pagina = this.#pagina;
    return probar(this, ({ mesa, fuente, fondo, tiras, pie }) => {
      tiras.style.height = '';
      // Con sus enlaces, que en la página aún no están si la figura no se ha encendido.
      this.#rotular(pie);
      const caben = (juntos: readonly HTMLElement[], hueco: string, ocupado: number): number => {
        mesa.style.setProperty('--hueco', hueco);
        mesa.toggleAttribute('data-apretada', hueco === HUECO_APRETADO);
        for (let tope = this.#tope; tope > 0; tope--) {
          this.#componer(tiras, this.#inicial, tope);
          const alto = juntos.reduce((suma, nodo) => suma + altoCon(nodo), ocupado);
          if (pagina === 0 || alto <= pagina) return tope;
        }
        return 0;
      };
      // Antes de separar el código, las hojas se arriman. Y antes de separar la frase, se aprietan.
      const [todo, sinCodigo] = [
        [fuente, fondo, pie],
        [fondo, pie],
      ];
      const maneras = [
        ...[todo, sinCodigo].flatMap((juntos) =>
          [this.#hueco, HUECO_JUSTO].map((hueco) => ({ juntos, hueco })),
        ),
        ...[todo, sinCodigo].map((juntos) => ({ juntos, hueco: HUECO_APRETADO })),
      ];
      // Los últimos renglones de un código muy largo están en la página de las hojas, y también ocupan. Si no dejan sitio
      // ni apretando, las hojas empiezan en otra.
      const quedan = resto(fuente, pagina);
      for (const ocupado of quedan === 0 ? [0] : [quedan, 0]) {
        const aparte = ocupado !== quedan;
        for (const { juntos, hueco } of maneras) {
          if (aparte && juntos === todo) continue;
          const tope = caben(juntos, hueco, juntos === todo ? 0 : ocupado);
          if (tope > 0) return { tope, hueco, partida: juntos !== todo, aparte, suelta: false };
        }
      }
      return { tope: 1, hueco: HUECO_APRETADO, partida: true, aparte: false, suelta: true };
    });
  }

  /** Deja en la figura el corte que se ha elegido. Lo que ya estaba así no se toca. */
  #imprimir(impreso: Impreso | null): void {
    const partes = partesDe(this);
    if (impreso === null || partes === null) return;
    const { mesa, tiras } = partes;
    if (tiras.style.height !== '') tiras.style.height = '';
    if (mesa.style.getPropertyValue('--hueco') !== impreso.hueco)
      mesa.style.setProperty('--hueco', impreso.hueco);
    mesa.toggleAttribute('data-apretada', impreso.hueco === HUECO_APRETADO);
    mesa.toggleAttribute('data-partida', impreso.partida);
    mesa.toggleAttribute('data-aparte', impreso.aparte);
    mesa.toggleAttribute('data-suelta', impreso.suelta);
    this.#cortar(this.#inicial, impreso.tope);
  }

  /** Mide el sitio que hay debajo del código y reparte en él cada capa entera. Solo cuando cambia. */
  #preparar(): void {
    const medida = this.#medir();
    if (this.#fondo === null || medida === null || medida === this.#medida) return;
    this.#medida = medida;
    this.#imprimir(this.#probarImpreso());
    const caja = crear('div', 'rx-hojas');
    const encaja = probar(this, ({ fondo, tiras }) => {
      // Con sus decimales: redondeado, lo de debajo se movería al tocar.
      this.#alto = Number.parseFloat(getComputedStyle(tiras).height);
      const suyo = this.#probarCorte(tiras);
      caja.style.visibility = 'hidden';
      fondo.append(caja);
      this.#paginas = this.#repartir(caja);
      caja.style.visibility = '';
      return suyo;
    });
    this.#fondo.querySelector('.rx-hojas')?.remove();
    this.#fondo.append(caja);
    if (encaja !== null) this.#encajar(encaja);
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
    hacerBoton(copia);
    return copia;
  }

  // — El corte ———————————————————————————————————————————————————————————————————————

  /** De cada capa, las líneas que salen del trozo, y el hilo que las une. Devuelve cuántos renglones baja la luz. */
  #componer(tiras: HTMLElement, simbolo: number, tope: number): number {
    const cortes = cortar(this.#capas, simbolo, tope);
    const tendidas = tenderCortes(cortes);
    for (const [lugar, tira] of [...tiras.querySelectorAll<HTMLElement>('.rx-tira')].entries()) {
      const [corte, tendida, capa] = [cortes[lugar], tendidas[lugar], this.#capas[lugar]];
      const lengueta = tira.querySelector<HTMLElement>('.rx-lengueta');
      if (corte === undefined || tendida === undefined || capa === undefined || lengueta === null) continue;
      tira.style.setProperty('--puente', String(tendida.puente));
      poner(lengueta, tendida.lengueta);
      lengueta.querySelector('.rx-parte')?.remove();
      if (corte.quedan > 0) lengueta.append(crear('span', 'rx-parte', yMas(corte.quedan)));
      const nodos = corte.lugares.flatMap((cual, i) => {
        const [linea, renglon] = [capa.lineas[cual], tendida.renglones[i]];
        if (linea === undefined || renglon === undefined) return [];
        const copia = poner(this.#copiar(linea.nodo), renglon);
        copia.dataset['encendido'] = '';
        return [copia];
      });
      if (tendida.pie !== null)
        nodos.push(poner(crear('p', 'rx-mas', 'De aquí no sale ninguna línea.'), tendida.pie));
      tira.replaceChildren(lengueta, ...nodos);
    }
    return renglonesDe(tendidas);
  }

  /** Pone un corte en la figura, si no es el que ya tiene. */
  #cortar(simbolo: number, tope: number): void {
    const [tiras, corte] = [this.#tiras, `${simbolo} ${tope}`];
    if (tiras === null || corte === this.#corte) return;
    this.#corte = corte;
    this.#renglones = this.#componer(tiras, simbolo, tope);
  }

  /** El corte del trozo elegido, con las líneas de cada capa que quepan sin cambiar el alto. */
  #probarCorte(tiras: HTMLElement): { readonly tope: number; readonly alto: number } {
    tiras.style.height = `${this.#alto}px`;
    let tope = TOPE;
    for (; tope > 1; tope--) {
      this.#componer(tiras, this.#elegido, tope);
      if (ocupado(tiras) <= this.#alto + 1) return { tope, alto: this.#alto };
    }
    this.#componer(tiras, this.#elegido, tope);
    // Lo que no cabe ni así empuja: es mejor que cortarlo.
    const ocupa = ocupado(tiras);
    return { tope, alto: ocupa <= this.#alto + 1 ? this.#alto : ocupa };
  }

  #encajar({ tope, alto }: { readonly tope: number; readonly alto: number }): void {
    const tiras = this.#tiras;
    if (tiras === null) return;
    this.#cortar(this.#elegido, tope);
    tiras.style.height = `${alto}px`;
    this.#plano = null;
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
      nodo.toggleAttribute('data-encendido', numeros(nodo.dataset['enciende']).includes(this.#elegido));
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
    else if (suyo !== null) this.#alasCapas(Number(suyo.dataset['propio']));
    else if (tira !== null && target.closest('.rx-lengueta') !== null) {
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
      this.#alasCapas(Number(target.dataset['propio']));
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

  /** Lo que sale de un trozo tiene que verse: si las capas están en otra página, el libro va a ella. */
  #alasCapas(simbolo: number): void {
    const fondo = this.#fondo;
    if (fondo === null) return;
    if (fondo.id === '') fondo.id = `capas-${[...document.querySelectorAll('es-rayosx')].indexOf(this) + 1}`;
    llevarA(fondo, () => {
      this.#elegir(simbolo);
    });
  }

  #elegir(simbolo: number): void {
    this.#preparar();
    const enElCodigo = document.activeElement?.matches('.rx-simbolo') === true;
    const enUnaLinea = !enElCodigo && this.contains(document.activeElement);
    this.#elegido = simbolo;
    // Se mira antes de escribir nada en la página.
    const encaja = probar(this, ({ tiras }) => this.#probarCorte(tiras));
    if (encaja !== null) this.#encajar(encaja);
    this.#encender();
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
    if (enUnaLinea)
      this.#lineasQueSeTocan()
        .find((linea) => linea.tabIndex === 0)
        ?.focus();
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
      // Se mide una vez: hacerlo en cada cuadro obligaría a componer la página en mitad del movimiento.
      this.#plano ??= { ancho: plano.offsetWidth, alto: plano.offsetHeight };
      const { ancho, alto } = this.#plano;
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
    const suyas =
      pagina === undefined ? this.#capas : pagina.capas.flatMap((lugar) => this.#capas[lugar] ?? []);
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
    this.#rotular();
  }

  /** A dónde lleva cada enlace del pie. Al empezar ya se puede bajar, sin haber tocado nada. */
  #rotular(pie: ParentNode = this): void {
    const pagina = this.#paginas[this.#destino - 1];
    const [sube, baja] = [
      pie.querySelector<HTMLElement>('[data-sube]'),
      pie.querySelector<HTMLElement>('[data-baja]'),
    ];
    if (sube !== null) {
      sube.hidden = this.#destino === 0;
      const antes = this.#paginas[this.#destino - 2]?.capas.at(-1);
      if (antes === undefined) decir(sube, 'vuelve', ' a todas las capas');
      else this.#decirPaso(sube, 'sube', antes, pagina);
    }
    if (baja !== null) {
      // Al construirse no se sabe cuántas páginas hay, pero la primera capa es siempre la siguiente.
      const despues = this.#paginas.length === 0 ? 0 : this.#paginas[this.#destino]?.capas[0];
      baja.hidden = despues === undefined;
      if (despues !== undefined) this.#decirPaso(baja, 'baja', despues, pagina);
    }
  }

  #decirPaso(enlace: HTMLElement, verbo: 'sube' | 'baja', lugar: number, desde?: Pagina): void {
    const capa = this.#capas[lugar];
    if (capa === undefined) decir(enlace, verbo, '');
    else if (desde?.capas.includes(lugar) === true) {
      if (verbo === 'baja') decir(enlace, 'sigue', ' leyendo esta capa');
      else decir(enlace, 'vuelve', ' atrás en esta capa');
    } else {
      const repetida = this.#capas.filter(({ nombre }) => nombre === capa.nombre).length > 1;
      decir(enlace, verbo, ` ${haciaAbajo(capa.nombre)}`, repetida ? `, ${capa.variante}` : '');
    }
  }

  /** El trozo entero, aunque lleve otros dentro. */
  #textoDe(simbolo: number): string {
    return [...this.querySelectorAll<HTMLElement>('.rx-simbolo')]
      .filter(({ dataset }) => numeros(dataset['enciende']).includes(simbolo))
      .reduce((texto, trozo) => texto + trozo.textContent, '')
      .replace(/\s+/gu, ' ');
  }
}

if (customElements.get('es-rayosx') === undefined) {
  customElements.define('es-rayosx', RayosX);
  // Fuera de un libro, o si ya estaba abierto, cada figura tiene desde el principio el alto con el que se va a quedar.
  revisarTodas();
}
