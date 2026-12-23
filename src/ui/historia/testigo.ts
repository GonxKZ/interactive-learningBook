/** La lupa del testigo: se arrastra, se mueve con las flechas y nombra lo que tiene delante. */
import { prefiereMenosMovimiento } from '#ui/movimiento/movil.ts';
import { alturaEn, centrosDe, colocar, hilo, masCercano, sinPisarse } from './lupa.ts';

interface Momento {
  readonly direccion: string;
  readonly anio: number;
  readonly titulo: string;
  readonly volumen: number;
  readonly x: number;
  readonly y: number;
}
interface Hilo {
  readonly desde: number;
  readonly hacia: number;
  readonly causa: boolean;
}
interface Nombre {
  readonly sitio: HTMLElement;
  readonly enlace: HTMLAnchorElement;
  readonly anio: Text;
  readonly titulo: Text;
  /** De qué momento es ahora. */
  lugar: number;
}

const PANZA = 1.2;
const VETAS = 8;
/** Entre dos nombres, en píxeles. */
const AIRE = 11;
/** Cuánto tarda la lupa en recorrer casi todo lo que le falta, en milisegundos. */
const TARDA = 90;
const SALTO: Readonly<Partial<Record<string, number>>> = {
  ArrowUp: 1,
  ArrowRight: 1,
  ArrowDown: -1,
  ArrowLeft: -1,
  PageUp: 10,
  PageDown: -10,
  Home: -Infinity,
  End: Infinity,
};

const esLista = (valor: unknown): valor is readonly unknown[] => Array.isArray(valor);

function leer(texto: string): { readonly momentos: readonly Momento[]; readonly hilos: readonly Hilo[] } {
  const datos: unknown = JSON.parse(texto);
  const lista = (cual: string): readonly (readonly unknown[])[] => {
    const valor: unknown = typeof datos === 'object' && datos !== null ? Reflect.get(datos, cual) : null;
    return esLista(valor) ? valor.filter(esLista) : [];
  };
  return {
    momentos: lista('puntos').map(([direccion, anio, titulo, volumen, x, y]) => ({
      direccion: String(direccion),
      anio: Number(anio),
      titulo: String(titulo),
      volumen: Number(volumen),
      x: Number(x),
      y: Number(y),
    })),
    hilos: lista('hilos').map(([desde, hacia, causa]) => ({
      desde: Number(desde),
      hacia: Number(hacia),
      causa: causa === 1,
    })),
  };
}

class TestigoDeLaHistoria extends HTMLElement {
  #momentos: readonly Momento[] = [];
  #hilos: readonly Hilo[] = [];
  #alturas: readonly number[] = [];
  readonly #nombres: Nombre[] = [];
  #vigia: ResizeObserver | null = null;
  /** Dónde está la lupa, entre dos momentos si va de camino, y a dónde va. */
  #donde = 0;
  #destino = 0;
  #antes = 0;
  #fotograma = 0;
  /** Lo que mide de alto el nombre de cada momento, y su centro si estuvieran todos en fila. */
  #altos: readonly number[] = [];
  #centros: readonly number[] = [];

  connectedCallback(): void {
    if (this.#vigia !== null) return;
    const { momentos, hilos } = leer(this.dataset['testigo'] ?? '');
    const columna = this.querySelector<HTMLElement>('[data-columna]');
    if (columna === null || momentos.length === 0) return;
    this.#momentos = momentos;
    this.#hilos = hilos;
    this.#alturas = momentos.map(({ y }) => y);
    this.#donde = this.#destino = Number(this.dataset['inicial']);
    for (const sitio of this.querySelectorAll<HTMLElement>('.his-testigo__nombres > li')) {
      const enlace = sitio.querySelector('a');
      const anio = sitio.querySelector('b')?.firstChild;
      const titulo = sitio.querySelector('span')?.firstChild;
      if (enlace !== null && anio instanceof Text && titulo instanceof Text)
        this.#nombres.push({ sitio, enlace, anio, titulo, lugar: -1 });
    }
    this.#escuchar(columna);
    this.dataset['vivo'] = '';
    const colocarTodo = (): void => {
      this.#medir();
      this.#pintar();
    };
    this.#vigia = new ResizeObserver(colocarTodo);
    this.#vigia.observe(this);
    // Con la letra del libro los nombres no ocupan lo mismo que con la del sistema.
    document.fonts.addEventListener('loadingdone', colocarTodo);
  }

  #escuchar(columna: HTMLElement): void {
    const llevar = ({ clientY }: PointerEvent): void => {
      const { top, height } = columna.getBoundingClientRect();
      this.#ir(masCercano(this.#alturas, ((clientY - top) / height) * this.#alto()));
    };
    columna.addEventListener('pointerdown', (evento) => {
      if (!evento.isPrimary || evento.button !== 0) return;
      columna.setPointerCapture(evento.pointerId);
      this.dataset['cogida'] = '';
      llevar(evento);
    });
    columna.addEventListener('pointermove', (evento) => {
      if (columna.hasPointerCapture(evento.pointerId)) llevar(evento);
    });
    columna.addEventListener('lostpointercapture', () => {
      delete this.dataset['cogida'];
    });
    columna.addEventListener('keydown', (evento) => {
      const salto = SALTO[evento.key];
      if (salto === undefined || evento.ctrlKey || evento.metaKey || evento.altKey) return;
      evento.preventDefault();
      this.#ir(this.#destino + salto);
    });
  }

  #alto(): number {
    return this.querySelector('svg')?.viewBox.baseVal.height ?? 1;
  }

  #ir(lugar: number): void {
    const destino = Math.min(this.#momentos.length - 1, Math.max(0, lugar));
    if (destino === this.#destino && this.#fotograma !== 0) return;
    this.#destino = destino;
    if (prefiereMenosMovimiento()) {
      this.#donde = destino;
      this.#pintar();
    } else if (this.#fotograma === 0) {
      this.#antes = performance.now();
      this.#fotograma = requestAnimationFrame(this.#andar);
    }
  }

  readonly #andar = (ahora: number): void => {
    const falta = this.#destino - this.#donde;
    const parado = Math.abs(falta) < 0.004;
    this.#donde = parado
      ? this.#destino
      : this.#donde + falta * (1 - Math.exp(-Math.max(0, ahora - this.#antes) / TARDA));
    this.#antes = ahora;
    this.#pintar();
    this.#fotograma = parado ? 0 : requestAnimationFrame(this.#andar);
  };

  /** Cada nombre se mide con la letra de cuando está elegido, que es la más ancha: así ninguno crece al llegar. */
  #medir(): void {
    if ((this.#nombres[0]?.sitio.parentElement?.clientHeight ?? 0) === 0) return;
    const altos: number[] = [];
    for (const { sitio } of this.#nombres) sitio.setAttribute('data-elegido', '');
    for (let desde = 0; desde < this.#momentos.length; desde += this.#nombres.length) {
      const tanda = this.#momentos.slice(desde, desde + this.#nombres.length);
      for (const [k, { anio, titulo }] of tanda.entries()) this.#escribir(this.#nombres[k], anio, titulo);
      for (const k of tanda.keys()) altos.push(this.#nombres[k]?.enlace.offsetHeight ?? 0);
    }
    for (const nombre of this.#nombres) nombre.lugar = -1;
    this.#altos = altos;
    this.#centros = centrosDe(altos, AIRE);
  }

  #escribir(nombre: Nombre | undefined, anio: number, titulo: string): void {
    if (nombre === undefined) return;
    nombre.anio.data = String(anio);
    nombre.titulo.data = titulo;
  }

  #pintar(): void {
    const lado = this.querySelector<HTMLElement>('.his-testigo__lado');
    const columna = this.querySelector<HTMLElement>('[data-columna]');
    if (lado === null || columna === null || this.#altos.length === 0) return;
    const elegido = Math.round(this.#donde);
    const alto = lado.clientHeight;
    const porAnio = alto / this.#alto();
    const deLaColumna = columna.offsetLeft - lado.offsetLeft;
    // Si hay más nombres que sitios preparados, se quedan los del centro.
    const visibles = colocar(this.#altos, this.#centros, this.#donde, alto)
      .toSorted((a, b) => Math.abs(a.y - alto / 2) - Math.abs(b.y - alto / 2))
      .slice(0, this.#nombres.length);
    // Van seguidos, así que a cada uno le toca siempre el mismo sitio mientras se ve.
    const enSuSitio = new Map(visibles.map((uno) => [uno.lugar % this.#nombres.length, uno]));
    const guias: string[] = [];
    for (const [k, nombre] of this.#nombres.entries()) {
      const visto = enSuSitio.get(k);
      const momento = visto === undefined ? undefined : this.#momentos[visto.lugar];
      nombre.sitio.style.visibility = momento === undefined ? 'hidden' : '';
      nombre.sitio.toggleAttribute('data-elegido', visto?.lugar === elegido);
      if (visto === undefined || momento === undefined) continue;
      nombre.sitio.style.transform = `translateY(${String(Math.round(10 * visto.y) / 10)}px)`;
      nombre.sitio.style.opacity = String(visto.seVe);
      if (nombre.lugar !== visto.lugar) {
        nombre.lugar = visto.lugar;
        this.#escribir(nombre, momento.anio, momento.titulo);
        nombre.enlace.href = momento.direccion;
        nombre.sitio.dataset['volumen'] = String(momento.volumen);
      }
      if (visto.seVe < 1) continue;
      const x = String(Math.round(deLaColumna + (momento.x / VETAS) * columna.offsetWidth));
      const y = String(Math.round(10 * momento.y * porAnio) / 10);
      guias.push(`M${x} ${y}L-12 ${y}L-3 ${String(Math.round(10 * visto.y) / 10)}`);
    }
    this.querySelector('.his-testigo__guias path')?.setAttribute('d', guias.join(''));

    const lupa = this.querySelector<HTMLElement>('[data-lupa]');
    if (lupa !== null) {
      const enteros = visibles.filter(({ seVe }) => seVe === 1).map(({ lugar }) => lugar);
      const techo = alturaEn(this.#alturas, Math.max(elegido, ...enteros)) * porAnio;
      const suelo = alturaEn(this.#alturas, Math.min(elegido, ...enteros)) * porAnio;
      lupa.style.top = `${String(Math.round(techo - 7))}px`;
      lupa.style.height = `${String(Math.round(suelo - techo + 14))}px`;
    }
    this.#encender(elegido, porAnio);
  }

  #encendido = -1;

  #encender(elegido: number, porAnio: number): void {
    const suyo = this.#momentos[elegido];
    if (suyo === undefined) return;
    const suyos = this.#hilos.filter(({ desde, hacia }) => desde === elegido || hacia === elegido);
    const otros = suyos.flatMap(
      ({ desde, hacia }) => this.#momentos[desde === elegido ? hacia : desde] ?? [],
    );
    const extremos = [...new Map([suyo, ...otros].map((uno) => [uno.anio, uno])).values()].sort(
      (a, b) => a.y - b.y,
    );
    const ALTO_DE_ANIO = 16;
    const sitios = sinPisarse(
      extremos.map(({ y }) => y * porAnio),
      ALTO_DE_ANIO,
      this.#alto() * porAnio - ALTO_DE_ANIO / 2,
    );
    for (const [k, sitio] of [...this.querySelectorAll<HTMLElement>('[data-extremo]')].entries()) {
      const extremo = extremos[k];
      const texto = sitio.firstChild;
      sitio.style.visibility = extremo === undefined ? 'hidden' : 'visible';
      if (extremo === undefined || !(texto instanceof Text)) continue;
      texto.data = String(extremo.anio);
      sitio.style.top = `${String(sitios[k] ?? 0)}px`;
      sitio.toggleAttribute('data-elegido', extremo.anio === suyo.anio);
    }
    for (const decada of this.querySelectorAll<HTMLElement>('[data-decada]')) {
      const centro = decada.offsetTop;
      decada.style.visibility = sitios.some((sitio) => Math.abs(sitio - centro) < ALTO_DE_ANIO)
        ? 'hidden'
        : '';
    }
    if (this.#encendido === elegido) return;
    this.#encendido = elegido;

    for (const camino of this.querySelectorAll<SVGPathElement>('.his-testigo__hilo')) {
      const causa = camino.hasAttribute('data-causa');
      const trazos = suyos.flatMap((uno) => {
        const [a, b] = [this.#momentos[uno.desde], this.#momentos[uno.hacia]];
        return uno.causa !== causa || a === undefined || b === undefined ? [] : [hilo(a, b, PANZA)];
      });
      camino.setAttribute('d', trazos.join(''));
    }
    const punto = ({ x, y }: Momento): string => `M${String(x)} ${String(y)}h0`;
    this.querySelector('.his-testigo__unidos')?.setAttribute('d', otros.map(punto).join(''));
    this.querySelector('.his-testigo__elegido')?.setAttribute('d', punto(suyo));
    const columna = this.querySelector('[data-columna]');
    columna?.setAttribute('aria-valuenow', String(elegido + 1));
    const unido =
      otros.length === 0
        ? ''
        : `. Unido con ${otros.map(({ anio, titulo }) => `${String(anio)}, ${titulo}`).join('; ')}`;
    columna?.setAttribute('aria-valuetext', `${String(suyo.anio)}, ${suyo.titulo}${unido}`);
  }
}

customElements.define('his-testigo', TestigoDeLaHistoria);
