/**
 * Lo que hace el lector con un programa impreso: tocar una línea la ejecuta, tirar del hilo lleva el programa
 * adelante y atrás, y tocar una casilla o un trozo de la salida dice qué línea lo escribió.
 *
 * Todo lo que se ve es función de dos números: `t`, por qué instante va, y `levanta`, cuánto se ha despegado el
 * papel. Mover el uno o el otro es lo único que hace este módulo; el dibujo lo dan `movimiento.ts` y `pintar.ts`.
 */
import { evaluar, RESORTES } from '#dominio/fisica/resorte.ts';
import type { InstanteDeEjecucion } from '#dominio/evidencia/evidencia.ts';
import { escapar } from '../codigo/html.ts';
import { ajusteDe, crearProyeccion, SOMBRA, transformacion } from './camara.ts';
import type { Camara } from './camara.ts';
import { Historia } from './cambios.ts';
import { esCompartido, repartir } from './compartir.ts';
import { Disposicion } from './escena.ts';
import type { Hoja, Letrero } from './escena.ts';
import { hebraDe } from './hebra.ts';
import { hojas, nombrar } from './memoria.ts';
import { Pelicula, viajar } from './movimiento.ts';
import type { Fotograma, HojaEnEscena, Lugar } from './movimiento.ts';
import { atributosDeHoja, cajaEn, contenidoDeHoja, letreroHtml, plural } from './pintar.ts';
import { MESAS } from './mesas.ts';
import type { CualMesa } from './mesas.ts';

interface Paso {
  readonly linea: number | null;
  readonly archivo: string;
}
interface Datos {
  readonly instantes: readonly InstanteDeEjecucion[];
  readonly fuentes: Readonly<Record<string, string>>;
  readonly pasos: readonly Paso[];
}
const tiene = <C extends string>(valor: unknown, clave: C): valor is Readonly<Record<C, unknown>> =>
  typeof valor === 'object' && valor !== null && clave in valor;
/** Los escribe `VistaDeEjecucion.astro` en la misma página. */
const sonDatos = (valor: unknown): valor is Datos =>
  tiene(valor, 'instantes') && tiene(valor, 'fuentes') && tiene(valor, 'pasos');

const calma = matchMedia('(prefers-reduced-motion: reduce)');
/** Lo que tarda en recorrer muchos pasos seguidos: el papel pasa deprisa, pero se ve pasar. */
const SEGUIDOS = { fijo: 320, cada: 130, maximo: 2600 } as const;

const AL_TIRAR: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
  PageUp: 5,
  PageDown: -5,
};
const ENTRE_CASILLAS: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

interface HojaPuesta {
  readonly nodo: HTMLElement;
  hoja: Hoja | null;
  /** Su sitio en la mesa, ya escrito: mientras no cambie, solo se mueve con `transform`. */
  caja: string;
}

/** Una mesa en marcha: sabe pintar cualquier fotograma. */
class MesaViva {
  readonly pelicula: Pelicula;
  readonly #mesa: HTMLElement;
  readonly #plano: HTMLElement;
  readonly #hilos: SVGSVGElement;
  readonly #hojas = new Map<string, HojaPuesta>();
  readonly #trazos = new Map<string, SVGGElement>();
  #letreros = '';

  constructor(
    mesa: HTMLElement,
    plano: HTMLElement,
    hilos: SVGSVGElement,
    historia: Historia,
    cual: CualMesa,
  ) {
    this.#mesa = mesa;
    this.#plano = plano;
    this.#hilos = hilos;
    this.pelicula = new Pelicula(historia, new Disposicion(historia, MESAS[cual]));
    for (const nodo of plano.querySelectorAll<HTMLElement>('.ej-hoja')) {
      this.#hojas.set(nodo.dataset['hoja'] ?? '', { nodo, hoja: null, caja: '' });
    }
    for (const trazo of hilos.querySelectorAll<SVGGElement>('.ej-hilo')) {
      this.#trazos.set(trazo.dataset['hilo'] ?? '', trazo);
    }
  }

  get plano(): HTMLElement {
    return this.#plano;
  }

  /** Lo último del suelo: los letreros van encima, y encima de ellos las hojas. */
  get #suelo(): Element {
    return [...this.#plano.querySelectorAll('.ej-suelo')].at(-1) ?? this.#plano;
  }

  pintar(fotograma: Fotograma, levanta: number): void {
    const { disposicion, historia } = this.pelicula;
    const { width: ancho, height: alto } = this.#mesa.getBoundingClientRect();
    if (ancho === 0) return;
    const unidades = { byte: ancho / disposicion.ancho, cuarto: alto / disposicion.alto };
    this.#plano.style.transform = transformacion({ levanta, ancho, alto });
    const destino = Math.min(fotograma.indice + (fotograma.parte > 0 ? 1 : 0), this.pelicula.ultimo);
    // Parado, lo que ha escrito el último paso: es lo que hay que mirar.
    const paso = fotograma.parte > 0 ? fotograma.indice : fotograma.indice - 1;
    const cambiados = new Map(
      paso < 0 ? [] : historia.cambios(paso).escrituras.map(({ id, bytes }) => [id, bytes]),
    );

    const puestas = new Set<string>();
    for (const una of fotograma.hojas) {
      puestas.add(una.id);
      this.#pintarHoja(una, { levanta, destino, indice: fotograma.indice, cambiados, ...unidades });
    }
    for (const [id, { nodo }] of this.#hojas) {
      if (puestas.has(id)) continue;
      nodo.remove();
      this.#hojas.delete(id);
    }
    for (const casilla of this.#plano.querySelectorAll('[data-consultado]')) {
      casilla.removeAttribute('data-consultado');
    }
    for (const id of fotograma.consultados) this.casilla(id)?.setAttribute('data-consultado', '');

    const letreros = disposicion.escena(destino).letreros.map(letreroHtml).join('');
    if (letreros !== this.#letreros) {
      this.#letreros = letreros;
      for (const viejo of this.#plano.querySelectorAll('.ej-letrero')) viejo.remove();
      this.#suelo.insertAdjacentHTML('afterend', letreros);
    }
    this.#subirLetreros(disposicion.escena(destino).letreros, fotograma, { levanta, ancho, alto });
    this.#pintarHilos(fotograma, crearProyeccion({ levanta, ancho, alto }), { ...unidades, cambiados });
  }

  /**
   * Una hoja levantada se ve más arriba de donde está. Si llega a tapar el letrero de su zona, el letrero sube lo
   * justo para seguir encima: más, y taparía él a la zona de antes.
   */
  #subirLetreros(letreros: readonly Letrero[], { hojas: puestas }: Fotograma, camara: Camara): void {
    const cuarto = camara.alto / this.pelicula.disposicion.alto;
    const { inclina, crece } = ajusteDe(camara);
    const cae = Math.tan((inclina * Math.PI) / 180) / crece;
    for (const { id, caja } of letreros) {
      const siguiente = letreros
        .filter((otro) => otro.caja.x === caja.x && otro.caja.y > caja.y)
        .reduce((y, otro) => Math.min(y, otro.caja.y), Infinity);
      const pie = caja.y + caja.alto;
      const alturas = puestas.map(({ antes, despues, grueso, postura }) => {
        const hoja = despues ?? antes;
        if (hoja?.caja.x !== caja.x) return 0;
        if (hoja.caja.y < caja.y || hoja.caja.y >= siguiente) return 0;
        // La que llega volando cuenta por la altura a la que se va a quedar.
        const z = Math.min(postura.z, hoja.nivel * grueso) * camara.levanta;
        const y = antes === null ? hoja.caja.y : postura.y;
        return (z * cae - (y - pie)) * postura.opacidad;
      });
      const alza = cae === 0 ? 0 : (Math.max(0, ...alturas) / cae) * cuarto;
      const nodo = this.#plano.querySelector<HTMLElement>(`[data-letrero="${CSS.escape(id)}"]`);
      if (nodo !== null) nodo.style.transform = `translateZ(${alza.toFixed(2)}px)`;
    }
  }

  casilla(id: string, byte = 0): HTMLElement | null {
    const nombre = CSS.escape(id);
    return (
      this.#plano.querySelector<HTMLElement>(`[data-dato="${nombre}"][data-byte="${byte}"]`) ??
      this.#plano.querySelector<HTMLElement>(`[data-dato="${nombre}"]`)
    );
  }

  hoja(id: string): HTMLElement | null {
    return this.#hojas.get(id)?.nodo ?? null;
  }

  tocar(id: string | null): void {
    for (const trazo of this.#trazos.values())
      trazo.toggleAttribute('data-tocado', trazo.dataset['hilo'] === id);
    for (const casilla of this.#plano.querySelectorAll('[data-tocada]'))
      casilla.removeAttribute('data-tocada');
    if (id !== null) this.casilla(id)?.setAttribute('data-tocada', '');
  }

  #pintarHoja(
    { id, postura, antes, despues, tinta, grueso }: HojaEnEscena,
    marcha: {
      readonly levanta: number;
      readonly indice: number;
      readonly destino: number;
      readonly byte: number;
      readonly cuarto: number;
      /** De cada dato que cambia, qué bytes, si es un texto. */
      readonly cambiados: ReadonlyMap<string, readonly number[]>;
    },
  ): void {
    const { levanta, indice, destino, byte, cuarto, cambiados } = marcha;
    const deAntes = antes !== null && tinta < 0.5;
    const hoja = deAntes ? antes : (despues ?? antes);
    if (hoja === null) return;
    let puesta = this.#hojas.get(id);
    if (puesta === undefined) {
      const nodo = document.createElement('div');
      nodo.className = 'ej-hoja';
      nodo.dataset['hoja'] = id;
      nodo.setAttribute('role', 'group');
      this.#plano.append(nodo);
      puesta = { nodo, hoja: null, caja: '' };
      this.#hojas.set(id, puesta);
    }
    const { nodo } = puesta;
    if (puesta.hoja !== hoja) {
      puesta.hoja = hoja;
      // Una hoja que se va ya no está en la memoria de después: se lee con la de antes.
      const deEntonces =
        deAntes || this.pelicula.disposicion.escena(destino).hojas.get(id) !== hoja ? indice : destino;
      nodo.innerHTML = contenidoDeHoja(this.pelicula.historia.memoria(deEntonces), hoja);
      for (const viejo of ['data-activa', 'data-libre']) nodo.removeAttribute(viejo);
      for (const [nombre, valor] of Object.entries(atributosDeHoja(hoja))) nodo.setAttribute(nombre, valor);
    }
    for (const casilla of nodo.querySelectorAll<HTMLElement>('.ej-casilla')) {
      const bytes = cambiados.get(casilla.dataset['dato'] ?? '');
      casilla.toggleAttribute('data-cambia', bytes !== undefined);
      const desde = Number(casilla.dataset['byte']);
      for (const [i, letra] of casilla.querySelectorAll('.ej-letras > span').entries()) {
        letra.toggleAttribute('data-cambia', bytes?.includes(desde + i) === true);
      }
    }
    const { x, y, z, ancho, alto, cabecea, ladea, opacidad } = postura;
    const caja = cajaEn({ ...hoja.caja, ancho, alto });
    if (puesta.caja !== caja) {
      puesta.caja = caja;
      nodo.style.cssText = caja;
    }
    const [dx, dy] = [(x - hoja.caja.x) * byte, (y - hoja.caja.y) * cuarto];
    const alza = z * cuarto * levanta;
    nodo.style.transform = `translate3d(${dx.toFixed(2)}px,${dy.toFixed(2)}px,${alza.toFixed(2)}px) rotateX(${(cabecea * levanta).toFixed(2)}deg) rotateZ(${(ladea * levanta).toFixed(2)}deg)`;
    nodo.style.zIndex = String(hoja.nivel);
    nodo.style.opacity = String(opacidad);
    // La sombra cae en la hoja de debajo, no en la mesa: cuenta lo que se separa de ella.
    const reposo = z - Math.max(0, hoja.nivel - 1) * 3.2;
    const separa = Math.max(1.5, Math.min(reposo, 24)) * cuarto * levanta;
    nodo.style.setProperty('--sx', (SOMBRA.x * separa * 0.6).toFixed(2));
    nodo.style.setProperty('--sy', (SOMBRA.y * separa * 0.6).toFixed(2));
    nodo.style.setProperty('--sb', (separa * 0.9).toFixed(2));
    // El canto se ve por debajo y por el lado contrario a la luz, y nunca es más grueso que lo que hay debajo.
    nodo.style.setProperty('--canto', Math.min(5, grueso * cuarto * 0.3 * levanta).toFixed(2));
    nodo.style.setProperty('--tinta-nueva', antes === null ? '1' : Math.abs(tinta * 2 - 1).toFixed(3));
  }

  #pintarHilos(
    { hilos }: Fotograma,
    proyectar: ReturnType<typeof crearProyeccion>,
    {
      cambiados,
      ...unidades
    }: {
      readonly byte: number;
      readonly cuarto: number;
      readonly cambiados: ReadonlyMap<string, unknown>;
    },
  ): void {
    const puestos = new Set<string>();
    for (const hilo of hilos) {
      puestos.add(hilo.id);
      let trazo = this.#trazos.get(hilo.id);
      if (trazo === undefined) {
        trazo = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        trazo.setAttribute('class', 'ej-hilo');
        trazo.dataset['hilo'] = hilo.id;
        trazo.innerHTML = '<path class="ej-hebra"/><path class="ej-nudo"/><path class="ej-cabo"/>';
        this.#hilos.append(trazo);
        this.#trazos.set(hilo.id, trazo);
      }
      const { d, cabo, nudo } = hebraDe(hilo, proyectar, unidades);
      const [hebra, principio, final] = trazo.children;
      hebra?.setAttribute('d', d);
      principio?.setAttribute('d', `M${nudo[0].toFixed(3)} ${nudo[1].toFixed(3)}h0`);
      final?.setAttribute('d', `M${cabo[0].toFixed(3)} ${cabo[1].toFixed(3)}h0`);
      trazo.toggleAttribute('data-suelto', hilo.suelto);
      trazo.toggleAttribute('data-cerca', hilo.cerca);
      trazo.toggleAttribute('data-cambia', cambiados.has(hilo.id));
      trazo.style.opacity = String(hilo.opacidad);
    }
    for (const [id, trazo] of this.#trazos) {
      if (puestos.has(id)) continue;
      trazo.remove();
      this.#trazos.delete(id);
    }
  }
}

class Ejecucion extends HTMLElement {
  #datos: Datos | null = null;
  #historia: Historia | null = null;
  readonly #mesas = new Map<CualMesa, MesaViva>();
  #t = 0;
  #levanta = 0;
  /** El instante y la altura a los que se va. */
  #destino = 0;
  #hastaDonde: 0 | 1 = 0;
  #cuadro = 0;
  /** Lo que mueve `t` y lo que mueve `levanta`: dado el tiempo que ha pasado, su valor, o `null` al acabar. */
  #marcha: ((ms: number) => number | null) | null = null;
  #alzado: ((ms: number) => number | null) | null = null;
  readonly #empezo = { marcha: 0, alzado: 0 };
  #escrito = -1;

  connectedCallback(): void {
    if (this.#datos !== null) return;
    const crudo: unknown = JSON.parse(this.querySelector('script[data-ejecucion]')?.textContent ?? 'null');
    if (!esCompartido(crudo)) return;
    const datos = repartir(crudo);
    if (!sonDatos(datos)) return;
    this.#datos = datos;
    this.#historia = new Historia(datos.instantes, new Map(Object.entries(datos.fuentes)));
    this.classList.add('con-vida');
    const pisadas = new Set(datos.pasos.map(({ archivo, linea }) => `${archivo}:${linea ?? ''}`));
    for (const linea of this.querySelectorAll<HTMLElement>('.ej-linea')) {
      const archivo = linea.closest<HTMLElement>('.ej-listado')?.dataset['archivo'] ?? '';
      linea.toggleAttribute('data-pisada', pisadas.has(`${archivo}:${linea.dataset['linea'] ?? ''}`));
    }
    const pasos = this.querySelector<HTMLDetailsElement>('.ej-pasos');
    if (pasos !== null) pasos.open = false;
    const tirador = this.#tirador;
    if (tirador !== null) {
      tirador.disabled = false;
      tirador.addEventListener('input', () => {
        this.#levantar();
        this.#marcha = null;
        this.#t = Number(tirador.value);
        this.#destino = Math.round(this.#t);
        if (this.#escrito !== this.#destino) this.#anunciar(this.#destino);
        this.#pedir();
      });
      tirador.addEventListener('pointerdown', () => {
        tirador.step = 'any';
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
    }
    this.addEventListener('click', this.#tocar);
    this.addEventListener('keydown', this.#teclear);
    // Al tocar fuera, el papel vuelve a posarse en la página.
    document.addEventListener('pointerdown', ({ target }) => {
      if (this.#levanta > 0 && target instanceof Node && !this.contains(target)) this.#alzar(0);
    });
    // Impreso no hay nada levantado ni a medias.
    matchMedia('print').addEventListener('change', ({ matches }) => {
      if (!matches) return;
      [this.#marcha, this.#alzado, this.#t, this.#levanta] = [null, null, this.#destino, 0];
      this.#pintar(performance.now());
    });
    new ResizeObserver(() => {
      this.#pedir();
    }).observe(this);
    this.#anunciar(0);
  }

  get #tirador(): HTMLInputElement | null {
    return this.querySelector('input[data-tirador]');
  }
  get #ultimo(): number {
    return (this.#datos?.instantes.length ?? 1) - 1;
  }

  /** La mesa que se ve a este ancho. Se prepara la primera vez que hace falta. */
  get #mesa(): MesaViva | null {
    for (const cual of ['ancha', 'estrecha'] as const) {
      const nodo = this.querySelector<HTMLElement>(`.ej-mesa[data-mesa="${cual}"]`);
      if (nodo === null || nodo.offsetParent === null || this.#historia === null) continue;
      const lista = this.#mesas.get(cual);
      if (lista !== undefined) return lista;
      const [plano, hilos] = [nodo.querySelector<HTMLElement>('.ej-plano'), nodo.querySelector('svg')];
      if (plano === null || hilos === null) return null;
      const nueva = new MesaViva(nodo, plano, hilos, this.#historia, cual);
      this.#mesas.set(cual, nueva);
      return nueva;
    }
    return null;
  }

  // — Lo que toca el lector ——————————————————————————————————————————————————————————

  readonly #tocar = ({ target }: MouseEvent): void => {
    if (!(target instanceof Element)) return;
    const linea = target.closest<HTMLElement>('.ej-linea[data-pisada]');
    const casilla = target.closest<HTMLElement>('button.ej-casilla');
    const escrito = target.closest<HTMLElement>('[data-paso]');
    if (target.closest('[data-adelante]') !== null) this.#ir(this.#destino + 1);
    else if (target.closest('[data-atras]') !== null) this.#ir(this.#destino - 1);
    else if (escrito !== null) this.#ir(Number(escrito.dataset['paso']) + 1);
    else if (casilla !== null) this.#explicar(casilla.dataset['dato'] ?? '');
    else if (linea !== null && getSelection()?.isCollapsed !== false) this.#ejecutar(linea);
  };

  readonly #teclear = (evento: KeyboardEvent): void => {
    if (evento.key === 'Escape' && this.#levanta > 0) {
      this.#alzar(0);
      return;
    }
    // Las casillas son una sola parada del tabulador; dentro se va con las flechas.
    if (!(evento.target instanceof HTMLElement) || !evento.target.matches('button.ej-casilla')) return;
    const salto = ENTRE_CASILLAS[evento.key];
    if (salto === undefined) return;
    evento.preventDefault();
    const todas = [...(this.#mesa?.plano.querySelectorAll<HTMLElement>('button.ej-casilla') ?? [])];
    const otra = todas[todas.indexOf(evento.target) + salto];
    if (otra === undefined) return;
    evento.target.tabIndex = -1;
    otra.tabIndex = 0;
    otra.focus();
  };

  /** La próxima vez que el programa pasa por esa línea; si ya no vuelve a pasar, la primera. */
  #ejecutar(linea: HTMLElement): void {
    const archivo = linea.closest<HTMLElement>('.ej-listado')?.dataset['archivo'];
    const numero = Number(linea.dataset['linea']);
    const pasos = this.#datos?.pasos ?? [];
    const esEsa = (paso: Paso): boolean => paso.linea === numero && paso.archivo === archivo;
    const siguiente = pasos.findIndex((paso, i) => i >= this.#destino && esEsa(paso));
    const indice = siguiente === -1 ? pasos.findIndex(esEsa) : siguiente;
    if (indice !== -1) this.#ir(indice + 1);
  }

  /** Qué es una casilla y qué línea dejó ahí lo que tiene. */
  #explicar(id: string): void {
    const [historia, mesa, frase] = [this.#historia, this.#mesa, this.querySelector('[data-frase]')];
    if (historia === null || mesa === null || frase === null) return;
    const n = this.#destino;
    const memoria = historia.memoria(n);
    const dato = memoria.fichas.get(id)?.dato;
    if (dato === undefined) return;
    this.#levantar();
    mesa.tocar(id);
    let paso = n - 1;
    const suyos = new Set([id, ...hojas(dato).map((hoja) => hoja.id)]);
    while (paso >= 0 && !historia.cambios(paso).escrituras.some((una) => suyos.has(una.id))) paso--;
    const nombre = escapar(nombrar(memoria, id)).replace(/`([^`]*)`/gu, '<code>$1</code>');
    const que = `${nombre} es un <code>${escapar(dato.tipo)}</code> de ${plural(dato.bytes, 'byte', 'bytes')}.`;
    const linea = this.#datos?.pasos[paso]?.linea ?? null;
    const quien =
      paso >= 0 && linea !== null
        ? ` Lo que tiene lo escribió <button type="button" class="ej-cita" data-paso="${paso}">la línea ${linea}, en el paso ${paso + 1}</button>.`
        : dato.estado === 'sin-inicializar'
          ? ' Nadie ha escrito en él todavía: lo que hay es lo que quedaba de antes.'
          : ' Ya estaba así cuando empezó lo que ves aquí.';
    frase.innerHTML = que + quien;
    this.#escrito = -1;
  }

  // — El movimiento ——————————————————————————————————————————————————————————————————

  #levantar(): void {
    if (this.#levanta === 0 && this.#alzado === null) this.#alzar(1);
  }

  #alzar(hasta: 0 | 1): void {
    const desde = this.#levanta;
    if (calma.matches) {
      // Sin movimiento, el papel se queda en la página: levantado solo sirve para verlo moverse.
      this.#levanta = 0;
      this.#pedir();
      return;
    }
    this.#empezo.alzado = performance.now();
    this.#alzado = (ms) => {
      const { distancia, velocidad } = evaluar(
        RESORTES.desplazamiento,
        { distancia: desde - hasta, velocidad: 0 },
        ms / 1000,
      );
      return Math.abs(distancia) < 0.001 && Math.abs(velocidad) < 0.01 ? null : hasta + distancia;
    };
    this.#hastaDonde = hasta;
    this.#pedir();
  }

  #ir(paso: number): void {
    const hasta = Math.min(this.#ultimo, Math.max(0, paso));
    this.#destino = hasta;
    this.#mesa?.tocar(null);
    this.#anunciar(hasta);
    const desde = this.#t;
    const cuanto = Math.abs(hasta - desde);
    if (calma.matches || cuanto === 0) {
      this.#t = hasta;
      this.#marcha = null;
      this.#pedir();
      return;
    }
    this.#levantar();
    const pelicula = this.#mesa?.pelicula;
    const uno = cuanto <= 1 ? (pelicula?.duracionDe(Math.floor(Math.min(desde, hasta))) ?? 600) * cuanto : 0;
    const dura =
      uno > 0
        ? hasta < desde
          ? uno * 0.6
          : uno
        : Math.min(SEGUIDOS.maximo, SEGUIDOS.fijo + SEGUIDOS.cada * cuanto);
    this.#empezo.marcha = performance.now();
    this.#marcha = (ms) => {
      const parte = ms / dura;
      if (parte >= 1) return null;
      return desde + (hasta - desde) * (uno > 0 ? parte : viajar(parte));
    };
    this.#pedir();
  }

  #pedir(): void {
    if (this.#cuadro === 0) this.#cuadro = requestAnimationFrame(this.#pintar);
  }

  readonly #pintar = (ahora: number): void => {
    cancelAnimationFrame(this.#cuadro);
    this.#cuadro = 0;
    if (this.#marcha !== null) {
      const t = this.#marcha(ahora - this.#empezo.marcha);
      this.#t = t ?? this.#destino;
      if (t === null) this.#marcha = null;
    }
    if (this.#alzado !== null) {
      const levanta = this.#alzado(ahora - this.#empezo.alzado);
      this.#levanta = levanta ?? this.#hastaDonde;
      if (levanta === null) this.#alzado = null;
    }
    const mesa = this.#mesa;
    if (mesa !== null) {
      const fotograma = mesa.pelicula.fotograma(this.#t);
      mesa.pintar(fotograma, this.#levanta);
      this.#marcarLinea(fotograma);
      this.#pintarViajeros(fotograma, mesa);
      const tirador = this.#tirador;
      if (tirador?.step === '1') tirador.value = String(Math.round(this.#t));
      const casillas = mesa.plano.querySelectorAll<HTMLElement>('button.ej-casilla');
      if (![...casillas].some((casilla) => casilla.tabIndex === 0))
        casillas[0]?.setAttribute('tabindex', '0');
    }
    if (this.#marcha !== null || this.#alzado !== null) this.#pedir();
  };

  #lineaEn(archivo: string, numero: number | null): Element | null {
    return this.querySelector(
      `.ej-listado[data-archivo="${CSS.escape(archivo)}"] .ej-linea[data-linea="${numero ?? ''}"]`,
    );
  }

  /** La línea que se está ejecutando; parado, la que espera. */
  #marcarLinea({ indice, parte }: Fotograma): void {
    const instante = this.#datos?.instantes[indice];
    const hilo = instante?.hilos[0];
    if (hilo === undefined) return;
    const actual = this.querySelector('.ej-linea[data-actual]');
    for (const listado of this.querySelectorAll<HTMLElement>('.ej-listado')) {
      listado.hidden = listado.dataset['archivo'] !== hilo.archivo;
    }
    const nueva = this.#lineaEn(hilo.archivo, hilo.linea);
    if (actual !== nueva) {
      actual?.removeAttribute('data-actual');
      nueva?.setAttribute('data-actual', '');
    }
    nueva?.toggleAttribute('data-en-marcha', parte > 0);
  }

  #pintarViajeros({ viajeros }: Fotograma, mesa: MesaViva): void {
    const plana = this.querySelector<HTMLElement>('.ej-plana');
    if (plana === null) return;
    let capa = plana.querySelector<HTMLElement>('.ej-vuelo');
    if (capa === null) {
      capa = document.createElement('div');
      capa.className = 'ej-vuelo';
      capa.setAttribute('aria-hidden', 'true');
      plana.append(capa);
    }
    const origen = plana.getBoundingClientRect();
    const vivos = new Set<string>();
    for (const { id, texto, de, a, recorrido } of viajeros) {
      if (recorrido <= 0 || recorrido >= 1 || texto === '') continue;
      const [desde, hasta] = [this.#sitioDe(de, mesa), this.#sitioDe(a, mesa)];
      if (desde === null || hasta === null) continue;
      vivos.add(id);
      let nodo = capa.querySelector<HTMLElement>(`[data-viajero="${CSS.escape(id)}"]`);
      if (nodo === null) {
        nodo = document.createElement('span');
        nodo.className = 'ej-viajero';
        nodo.dataset['viajero'] = id;
        nodo.textContent = texto;
        capa.append(nodo);
      }
      const p = viajar(recorrido);
      const arco = Math.sin(Math.PI * p);
      const lejos = Math.hypot(hasta.x - desde.x, hasta.y - desde.y);
      const x = desde.x + (hasta.x - desde.x) * p - origen.x;
      const y = desde.y + (hasta.y - desde.y) * p - origen.y - arco * Math.min(56, lejos * 0.22);
      nodo.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${(1 + arco * 0.3).toFixed(3)})`;
      nodo.style.opacity = String(Math.min(1, recorrido * 8, (1 - recorrido) * 8));
    }
    for (const nodo of capa.querySelectorAll<HTMLElement>('.ej-viajero')) {
      if (!vivos.has(nodo.dataset['viajero'] ?? '')) nodo.remove();
    }
  }

  /** El centro de un sitio, en píxeles de la ventana. */
  #sitioDe(lugar: Lugar, mesa: MesaViva): { readonly x: number; readonly y: number } | null {
    const centro = (rect: DOMRect | undefined) =>
      rect === undefined || (rect.width === 0 && rect.height === 0)
        ? null
        : { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    switch (lugar.clase) {
      case 'casilla': {
        const casilla = mesa.casilla(lugar.id, lugar.byte);
        return centro((casilla?.querySelector('.ej-valor, .ej-letras') ?? casilla)?.getBoundingClientRect());
      }
      case 'hoja':
        return centro(mesa.hoja(lugar.id)?.getBoundingClientRect());
      case 'codigo': {
        const { archivo = '', linea: numero } = this.#datos?.instantes[Math.floor(this.#t)]?.hilos[0] ?? {};
        const linea = this.#lineaEn(archivo, numero ?? null)?.querySelector('.linea-codigo') ?? null;
        if (linea === null) return null;
        // El texto colorado puede venir sin los blancos de delante.
        const entera = this.#historia?.textoDeLinea(archivo, numero ?? 0) ?? '';
        const sangria = Math.max(0, entera.length - linea.textContent.replace(/\n$/u, '').length);
        return centro(trozoDe(linea, lugar.desde - sangria, lugar.hasta - sangria));
      }
      case 'salida': {
        const ultimo = [...this.querySelectorAll('[data-salida] [data-paso]')].at(-1);
        return centro(ultimo === undefined ? undefined : trozoDe(ultimo, lugar.lugar, lugar.lugar + 1));
      }
    }
  }

  // — Lo que se lee ——————————————————————————————————————————————————————————————————

  #anunciar(paso: number): void {
    const frase = this.querySelector('[data-frase]');
    const contado = this.querySelectorAll('.ej-pasos li')[paso - 1];
    if (frase !== null && this.#escrito !== paso && (paso > 0 || this.#escrito !== -1 || this.#t > 0)) {
      frase.innerHTML = contado?.innerHTML ?? 'El programa vuelve a estar al principio.';
    }
    this.#escrito = paso;
    const tirador = this.#tirador;
    if (tirador !== null) {
      tirador.setAttribute(
        'aria-valuetext',
        paso === 0 ? `Antes de empezar, de ${this.#ultimo} pasos` : `Paso ${paso} de ${this.#ultimo}`,
      );
    }
    const siguiente = this.#datos?.instantes[paso]?.hilos[0].linea ?? null;
    const [adelante, atras] = [
      this.querySelector<HTMLElement>('[data-adelante]'),
      this.querySelector<HTMLElement>('[data-atras]'),
    ];
    if (adelante !== null) {
      adelante.hidden = paso >= this.#ultimo;
      adelante.textContent = siguiente === null ? 'sigue' : `ejecuta la línea ${siguiente}`;
    }
    if (atras !== null) atras.hidden = paso === 0;
    this.#escribirSalida(paso);
  }

  #escribirSalida(paso: number): void {
    const caja = this.querySelector('[data-salida]');
    const historia = this.#historia;
    if (caja === null || historia === null) return;
    const trozos: string[] = [];
    for (let i = 0; i < paso; i++) {
      const texto = historia.cambios(i).impresion?.texto ?? '';
      if (texto === '') continue;
      const linea = this.#datos?.pasos[i]?.linea ?? '';
      // Un botón es una caja, y al final de una caja un salto de línea no salta: va fuera.
      const [saltos = ''] = /\n*$/u.exec(texto) ?? [];
      const letra = texto.slice(0, texto.length - saltos.length);
      const boton =
        letra === ''
          ? ''
          : `<button type="button" data-paso="${i}" aria-label="${escapar(letra.trim())}, escrito por la línea ${linea}">${escapar(letra)}</button>`;
      trozos.push(boton + saltos);
    }
    caja.innerHTML = trozos.join('');
    const rotulo = this.querySelector('[data-rotulo-de-salida]');
    if (rotulo !== null) {
      rotulo.textContent = trozos.length === 0 ? 'Todavía no ha escrito nada' : 'Ha escrito';
    }
  }
}

/** El rectángulo de unos caracteres dentro de un elemento, aunque los colores lo partan en trozos. */
function trozoDe(elemento: Element, desde: number, hasta: number): DOMRect | undefined {
  if (desde < 0 || hasta <= desde) return elemento.getBoundingClientRect();
  const rango = document.createRange();
  const textos = document.createTreeWalker(elemento, NodeFilter.SHOW_TEXT);
  let [recorrido, empezado] = [0, false];
  for (let nodo = textos.nextNode(); nodo !== null; nodo = textos.nextNode()) {
    const largo = nodo.nodeValue?.length ?? 0;
    if (!empezado && desde < recorrido + largo) {
      rango.setStart(nodo, Math.max(0, desde - recorrido));
      empezado = true;
    }
    if (empezado && hasta <= recorrido + largo) {
      rango.setEnd(nodo, hasta - recorrido);
      return rango.getBoundingClientRect();
    }
    recorrido += largo;
  }
  return undefined;
}

if (customElements.get('es-ejecucion') === undefined) customElements.define('es-ejecucion', Ejecucion);
