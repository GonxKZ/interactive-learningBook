/**
 * El mapa de la biblioteca, vivo. Señala la obra que hay bajo el puntero o bajo las flechas, cuenta a quién
 * respondió la que se elige, enciende las que deja el filtro y deja elegir años arrastrando.
 *
 * No filtra nada por su cuenta: avisa con `EleccionEnElMapa` y dibuja lo que le dice `mostrar`. Los datos
 * se piden al tocarlo por primera vez.
 */
import { alinear } from '#aplicacion/biblioteca/mapa/alinear.ts';
import {
  centroDe,
  lugarEnSuAnio,
  obraCercana,
  obraEn,
  trazarHojas,
  vecina,
} from '#aplicacion/biblioteca/mapa/disposicion.ts';
import type { Punto, Rumbo } from '#aplicacion/biblioteca/mapa/disposicion.ts';
import {
  fichaDeObra,
  fichaDePregunta,
  fichaDeSeleccion,
  nombrarObra,
  sinMarcas,
} from '#aplicacion/biblioteca/mapa/ficha.ts';
import { momentosDe } from '#aplicacion/biblioteca/mapa/hilo.ts';
import {
  aroEn,
  curvaDeSucesion,
  curvasDelHilo,
  repartirPorVolumen,
} from '#aplicacion/biblioteca/mapa/mapa.ts';
import type { Mapa } from '#aplicacion/biblioteca/mapa/mapa.ts';
import { sitioDeLaNota } from '#aplicacion/biblioteca/mapa/sitio-de-la-nota.ts';
import { cifra } from '#aplicacion/biblioteca/nombres.ts';
import type { IdCapitulo, IdRecurso } from '#dominio/compartido/identificadores.ts';
import type { Intervalo } from '#dominio/hipergrafo/hipergrafo.ts';
import { BuscadorDePreguntas, PreguntaElegida, PreguntaSenalada } from './buscador-de-preguntas.ts';
import { cargarMapa } from './carga.ts';
import { EleccionEnElMapa } from './eventos-del-mapa.ts';
import type { Eleccion } from './eventos-del-mapa.ts';
import { escribirFichaDeObra, escribirFichaDePregunta, escribirFichaDeSeleccion } from './ficha-viva.ts';
import { nodo } from './nodos.ts';

/** Un punto de la ventana. */
type Sitio = Pick<MouseEvent, 'clientX' | 'clientY'>;

export interface EstadoDelMapa {
  /** Las obras que deja el filtro, o `null` si no hay ninguno. */
  readonly encendidas: ArrayLike<number> | null;
  /** Cuántas deja de cada año, sin contar los años elegidos. */
  readonly porAnio: readonly number[];
  readonly anios: Intervalo | null;
  readonly carpetas: readonly string[];
  readonly pregunta: IdCapitulo | null;
  readonly obra: IdRecurso | null;
}

interface MarcaDibujada extends Punto {
  readonly enSuHoja?: boolean;
  readonly anio?: number;
  /** La de la obra que se está mirando. */
  readonly elegida?: boolean;
}

/** Lo que tiene que moverse el puntero, en píxeles, para que pulsar sea arrastrar. */
const ARRASTRE = 5;
/** Hasta dónde alcanza un dedo alrededor del punto que toca, en píxeles. */
const DEDO = 22;
/** Hasta dónde alcanzan alrededor de un aro el puntero y un dedo, en píxeles. En un teléfono hay cinco seguidos. */
const ARO = { puntero: 6, dedo: 10 } as const;
/** De la hoja de una obra a su nota, el menor ancho de la nota y cada cuánto se mira por dónde va el hilo, en píxeles. */
const NOTA = { aire: 14, minimo: 128, muestra: 4 } as const;
/** Aire entre dos pasos de la ficha, en píxeles. */
const ENTRE_PASOS = 14;
const RUMBOS: Readonly<Record<string, Rumbo>> = {
  ArrowLeft: 'izquierda',
  ArrowRight: 'derecha',
  ArrowUp: 'despues',
  ArrowDown: 'antes',
};

const esRumbo = (valor: string | undefined): valor is Rumbo =>
  Object.values(RUMBOS).some((rumbo) => rumbo === valor);

export class MapaDeLaBiblioteca extends HTMLElement {
  #mapa: Mapa | null = null;
  #estado: EstadoDelMapa | null = null;
  #anios: Intervalo = { desde: 0, hasta: 0 };
  #anchura = 1;
  /** Dónde están las flechas o el puntero. */
  #cursor: number | null = null;
  #ejemplo: readonly Node[] = [];
  #hiloDelEjemplo: readonly Node[] = [];
  #marcasDelEjemplo: readonly Node[] = [];
  #loQueSeCuenta: string | null = null;
  /** Al soltar llega también un clic, y no es para elegir la obra que hay debajo. */
  #acabaDeArrastrar = false;
  /** Dónde se posó el dedo que aún no se ha levantado. */
  #dedo: Sitio | null = null;
  #arrastre: {
    /** El extremo que se queda quieto. */
    readonly inicio: number;
    /** De la fila que se toca a la del extremo que se mueve: una lengüeta se coge por debajo o por encima. */
    readonly desfase: number;
    /** El año que había debajo al pulsar. */
    readonly tocado: number;
    readonly y: number;
    movido: boolean;
  } | null = null;
  #controlador: AbortController | null = null;

  connectedCallback(): void {
    this.#controlador = new AbortController();
    const { signal } = this.#controlador;
    this.#anios = { desde: Number(this.dataset['desde']), hasta: Number(this.dataset['hasta']) };
    this.#anchura = Number(this.dataset['anchura']);
    this.#ejemplo = [...(this.#uno('[data-ficha]')?.childNodes ?? [])];
    this.#hiloDelEjemplo = [...(this.#uno('.mapa__hilo')?.childNodes ?? [])];
    this.#marcasDelEjemplo = [...(this.#uno('.mapa__marcas')?.childNodes ?? [])];

    const lienzo = this.#uno('.mapa__lienzo');
    if (lienzo !== null) {
      lienzo.tabIndex = 0;
      lienzo.role = 'application';
      lienzo.ariaLabel =
        'Mapa de las obras. Las flechas pasan de una obra a otra: a los lados, las de su año; arriba y abajo, otros años. Con Intro se ve a quién respondió.';
      lienzo.addEventListener('pointerenter', () => void this.#pedir(), { signal });
      lienzo.addEventListener('focus', () => void this.#pedir(), { signal });
      lienzo.addEventListener('blur', () => this.#senalar(null), { signal });
      lienzo.addEventListener('pointermove', this.#alPasar, { signal });
      lienzo.addEventListener('pointerleave', this.#alSalir, { signal });
      lienzo.addEventListener('pointerdown', this.#alPosarElDedo, { signal });
      lienzo.addEventListener('pointercancel', this.#alSoltarElDedo, { signal });
      lienzo.addEventListener('touchend', this.#alLevantarElDedo, { signal });
      // La nota que dejó el dedo se va al tocar cualquier otra cosa.
      document.addEventListener(
        'pointerdown',
        ({ pointerType, target }) => {
          const dentro = target instanceof Node && lienzo.contains(target);
          if (pointerType === 'touch' && !dentro) this.#senalar(null);
        },
        { signal },
      );
      lienzo.addEventListener('click', this.#alPulsar, { signal });
      lienzo.addEventListener('keydown', this.#alTeclear, { signal });
      this.#escucharArrastre(lienzo, signal, (evento) => evento.pointerType === 'mouse');
    }
    this.#pintarAnios(null);
    const eje = this.#uno('.mapa__anios');
    if (eje !== null) this.#escucharArrastre(eje, signal, () => true, this.#elegirDecada);

    this.#uno('[data-ficha]')?.addEventListener('click', this.#alPulsarEnLaFicha, { signal });
    for (const rango of this.#rangos()) rango.addEventListener('input', this.#alMoverRango, { signal });
    for (const capa of this.querySelectorAll<HTMLButtonElement>('.capa')) {
      capa.disabled = false;
      const carpetas = capa.dataset['carpetas']?.split(' ') ?? [];
      capa.addEventListener('click', () => this.#avisar({ tipo: 'capa', carpetas }), { signal });
      // Con el dedo no hay «pasar por encima»: se quedaría realzada después de tocarla.
      const realzar = (evento: Event): void => {
        if (evento instanceof PointerEvent ? evento.pointerType === 'touch' : !capa.matches(':focus-visible'))
          return;
        this.#realzarCapa(capa.dataset['capa'] ?? null);
      };
      capa.addEventListener('pointerenter', realzar, { signal });
      capa.addEventListener('pointerleave', () => this.#realzarCapa(null), { signal });
      capa.addEventListener('focus', realzar, { signal });
      capa.addEventListener('blur', () => this.#realzarCapa(null), { signal });
    }

    const buscador = this.querySelector('buscador-de-preguntas');
    if (buscador instanceof BuscadorDePreguntas) buscador.pedirMapa = () => this.#pedir();
    this.addEventListener(
      PreguntaSenalada.tipo,
      (evento) => {
        if (evento instanceof PreguntaSenalada) this.#adelantar(evento.pregunta);
      },
      { signal },
    );
    this.addEventListener(
      PreguntaElegida.tipo,
      (evento) => {
        if (evento instanceof PreguntaElegida) this.#avisar({ tipo: 'pregunta', pregunta: evento.pregunta });
      },
      { signal },
    );

    const cuerpo = this.#uno('.mapa__cuerpo');
    const observador = new ResizeObserver(() => {
      this.#colocarPasos();
      this.#apartarLaNota();
      this.#apartarDecadas();
    });
    if (cuerpo !== null) observador.observe(cuerpo);
    signal.addEventListener('abort', () => observador.disconnect());
    void document.fonts.ready.then(() => {
      this.#colocarPasos();
      this.#apartarDecadas();
    });
  }

  disconnectedCallback(): void {
    this.#controlador?.abort();
  }

  /** Dibuja lo que ha decidido el explorador. */
  mostrar(estado: EstadoDelMapa): void {
    this.#estado = estado;
    this.#pintarAnios(estado.anios);
    for (const fila of this.querySelectorAll<HTMLElement>('tr[data-anio]')) {
      const celda = fila.querySelector('[data-filtradas]');
      const lugar = Number(fila.dataset['anio']) - this.#anios.desde;
      if (celda !== null) celda.textContent = cifra(estado.porAnio[lugar] ?? 0);
    }
    for (const capa of this.querySelectorAll<HTMLElement>('.capa')) {
      const suyas = capa.dataset['carpetas']?.split(' ') ?? [];
      const elegida = suyas.length > 0 && suyas.every((carpeta) => estado.carpetas.includes(carpeta));
      capa.ariaPressed = String(elegida);
    }
    // Sin nada elegido basta con lo que dibujó la construcción.
    if (estado.encendidas === null && estado.obra === null && this.#mapa === null) return;
    void this.#pedir().then((mapa) => {
      if (mapa === null || this.#estado !== estado) return;
      this.#encender(estado.encendidas);
      this.#contar(mapa, estado);
    });
  }

  #uno(selector: string): HTMLElement | SVGElement | null {
    return this.querySelector<HTMLElement | SVGElement>(selector);
  }

  #rangos(): readonly HTMLInputElement[] {
    return [...this.querySelectorAll<HTMLInputElement>('.mapa__mando input')];
  }

  #avisar(eleccion: Eleccion): void {
    this.dispatchEvent(new EleccionEnElMapa(eleccion));
  }

  async #pedir(): Promise<Mapa | null> {
    this.#mapa ??= await cargarMapa(this.dataset['datos'] ?? '');
    return this.#mapa;
  }

  // — Las hojas —

  #encender(obras: ArrayLike<number> | null): void {
    const mapa = this.#mapa;
    if (mapa === null) return;
    this.toggleAttribute('data-apagado', obras !== null);
    const partes = obras === null ? null : repartirPorVolumen(mapa, Array.from(obras));
    for (const capa of this.querySelectorAll<SVGPathElement>('.mapa__encendidas path')) {
      const suyas = partes?.get(Number(capa.dataset['capa'])) ?? [];
      capa.setAttribute('d', trazarHojas(mapa.disposicion, suyas));
    }
  }

  #realzarCapa(numero: string | null): void {
    this.toggleAttribute('data-capa-senalada', numero !== null);
    for (const hojas of this.querySelectorAll<SVGPathElement>('.mapa__hojas path')) {
      hojas.toggleAttribute('data-senalada', hojas.dataset['capa'] === numero);
    }
  }

  /** Enciende las obras de una pregunta antes de que se elija; sin pregunta, vuelve a lo que había. */
  #adelantar(pregunta: IdCapitulo | null): void {
    const { capitulo } = this.#mapa?.indice.catalogo.opciones ?? {};
    const lugar = capitulo?.findIndex(({ clave }) => clave === pregunta) ?? -1;
    const suyas = this.#mapa?.indice.catalogo.miembros.capitulo[lugar];
    this.toggleAttribute('data-adelanto', suyas !== undefined);
    this.#encender(suyas ?? this.#estado?.encendidas ?? null);
  }

  // — Lo que se cuenta al lado —

  #contar(mapa: Mapa, { obra, pregunta, encendidas, anios }: EstadoDelMapa): void {
    const seccion = this.#uno('[data-ficha]');
    const molde = this.querySelector<HTMLTemplateElement>('[data-molde-de-paso]');
    if (seccion === null || molde === null) return;
    const clave = [obra, pregunta, anios?.desde, anios?.hasta, encendidas?.length].join('\n');
    if (clave === this.#loQueSeCuenta) return;
    const teniaElFoco = seccion.contains(document.activeElement);
    const entorno = { base: this.dataset['base'] ?? '/', molde };
    const posicion = obra === null ? -1 : mapa.indice.catalogo.obras.ids.indexOf(obra);
    const deObra = fichaDeObra(mapa, posicion);
    const dePregunta = deObra === null && pregunta !== null ? fichaDePregunta(mapa, pregunta) : null;
    let respuestas: readonly number[] = [];
    let anuncio = 'El mapa, sin nada elegido';

    if (deObra !== null) {
      seccion.replaceChildren(
        ...escribirFichaDeObra(entorno, deObra, {
          ...lugarEnSuAnio(mapa.disposicion, posicion),
          cerrar: pregunta === null ? 'Dejar de mirarla' : 'Volver a la pregunta',
        }),
      );
      const suyos = momentosDe(mapa.datos, posicion);
      const detras = mapa.datos.sucesiones.filter(
        ({ desde, hacia }) => suyos.includes(desde) || suyos.includes(hacia),
      );
      this.#pintarHilo(
        curvasDelHilo(mapa, deObra.pasos),
        detras.map((sucesion) => curvaDeSucesion(mapa, sucesion)),
      );
      const suHoja = centroDe(mapa.disposicion, posicion);
      this.#pintarMarcas([
        ...deObra.pasos.map(({ marca, anio }) => ({ ...marca, anio })),
        ...(suHoja === null ? [] : [{ ...suHoja, elegida: true }]),
      ]);
      anuncio = deObra.obra.titulo;
    } else if (dePregunta !== null) {
      seccion.replaceChildren(...escribirFichaDePregunta(entorno, dePregunta));
      this.#pintarHilo([]);
      this.#pintarMarcas(dePregunta.fuentes.map(({ hoja }) => hoja));
      anuncio = sinMarcas(dePregunta.capitulo.pregunta);
    } else if (encendidas !== null) {
      const ficha = fichaDeSeleccion(mapa, new Set(Array.from(encendidas)), anios);
      seccion.replaceChildren(...escribirFichaDeSeleccion(entorno, ficha, encendidas.length, anios));
      this.#pintarHilo(curvasDelHilo(mapa, ficha.pasos));
      this.#pintarMarcas(ficha.pasos.map(({ marca, anio }) => ({ ...marca, anio })));
      ({ respuestas } = ficha);
      anuncio = '';
    } else {
      seccion.replaceChildren(...this.#ejemplo);
      this.#uno('.mapa__hilo')?.replaceChildren(...this.#hiloDelEjemplo);
      this.#uno('.mapa__marcas')?.replaceChildren(...this.#marcasDelEjemplo);
    }
    this.querySelectorAll('.mapa__curvas path').forEach((curva, k) => {
      curva.toggleAttribute('data-dentro', respuestas.includes(k));
    });
    // Cuántas obras deja el filtro ya lo anuncia el explorador.
    if (anuncio !== '') this.#decir(anuncio);
    this.#loQueSeCuenta = clave;
    if (teniaElFoco) seccion.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true });
    this.#colocarPasos();
    this.#apartarLaNota();
  }

  /** Las respuestas del hilo y, de puntos, las obras que solo van delante o detrás. */
  #pintarHilo(respuestas: readonly string[], sucesiones: readonly string[] = []): void {
    const hilo = this.#uno('.mapa__hilo');
    if (hilo === null) return;
    const dibujar = (trazo: string, clase = ''): SVGPathElement => {
      const curva = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      curva.setAttribute('d', trazo);
      if (clase !== '') curva.classList.add(clase);
      return curva;
    };
    hilo.replaceChildren(
      ...sucesiones.map((trazo) => dibujar(trazo, 'mapa__detras')),
      ...respuestas.map((trazo) => dibujar(trazo)),
    );
    // Se vuelve a dibujar desde abajo, en el orden en que ocurrió.
    hilo.removeAttribute('data-nuevo');
    void hilo.getBoundingClientRect();
    hilo.setAttribute('data-nuevo', '');
  }

  #pintarMarcas(marcas: readonly MarcaDibujada[]): void {
    this.#uno('.mapa__marcas')?.replaceChildren(
      ...marcas.map(({ x, y, anio, enSuHoja = true, elegida = false }) => {
        const etiqueta = anio === undefined ? [] : [nodo('span', 'marca__anio', String(anio))];
        const marca = nodo('span', 'marca', ...etiqueta);
        marca.style.setProperty('--lugar', String((x + this.#anchura / 2) / this.#anchura));
        marca.style.setProperty('--fila', String(y));
        marca.toggleAttribute('data-suelta', !enSuHoja);
        marca.toggleAttribute('data-elegida', elegida);
        return marca;
      }),
    );
  }

  /**
   * En una pantalla ancha, cada paso va a la altura de su año y una línea lo une con su hoja. En una
   * estrecha van uno debajo de otro, bajo el mapa.
   */
  #colocarPasos(): void {
    const lista = this.querySelector<HTMLElement>('[data-pasos]');
    const lienzo = this.#uno('.mapa__lienzo');
    const guias = this.#uno('.mapa__guias');
    if (lienzo === null || guias === null) return;
    guias.replaceChildren();
    if (lista === null) return;
    const pasos = [...lista.querySelectorAll<HTMLElement>('.paso')];
    // Lo decide la hoja de estilo, según lo que mide el mapa y el tamaño de la letra.
    const alLado = getComputedStyle(guias).getPropertyValue('--pasos-al-lado').trim() === '1';
    lista.toggleAttribute('data-colocados', alLado);
    this.toggleAttribute('data-con-guias', alLado);
    if (!alLado) {
      lista.style.blockSize = '';
      return;
    }
    const caja = lienzo.getBoundingClientRect();
    const origen = guias.getBoundingClientRect();
    const altoDeFila = caja.height / (this.#anios.hasta - this.#anios.desde + 1);
    const tope = lista.getBoundingClientRect().top - caja.top;
    const alturas = pasos.map((paso) => Number(paso.style.getPropertyValue('--fila')) * altoDeFila);
    const primeraLinea = (paso: HTMLElement): number =>
      (paso.querySelector<HTMLElement>('.paso__anio')?.offsetHeight ?? 0) / 2;
    const bloques = pasos.map((paso, k) => ({
      deseado: (alturas[k] ?? 0) - tope - primeraLinea(paso),
      alto: paso.offsetHeight,
    }));
    const sitios = alinear(bloques, ENTRE_PASOS, caja.height - tope);
    pasos.forEach((paso, k) => paso.style.setProperty('--sitio', `${String(sitios[k] ?? 0)}px`));
    lista.style.blockSize = `${String((sitios.at(-1) ?? 0) + (bloques.at(-1)?.alto ?? 0))}px`;

    const marcas = [...this.querySelectorAll<HTMLElement>('.marca')].map(
      (marca) => Number(marca.style.getPropertyValue('--lugar')) * caja.width + caja.left - origen.left,
    );
    const izquierda = caja.right - origen.left;
    const derecha = lista.getBoundingClientRect().left - origen.left;
    const medio = (izquierda + derecha) / 2;
    guias.replaceChildren(
      ...pasos.map((paso, k) => {
        const desde = (alturas[k] ?? 0) + caja.top - origen.top;
        const hasta = (sitios[k] ?? 0) + tope + primeraLinea(paso) + caja.top - origen.top;
        const guia = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        const n = (valor: number): string => valor.toFixed(1);
        guia.setAttribute(
          'd',
          `M${n(marcas[k] ?? izquierda)} ${n(desde)}H${n(izquierda)}C${n(medio)} ${n(desde)} ${n(medio)} ${n(hasta)} ${n(derecha)} ${n(hasta)}`,
        );
        return guia;
      }),
    );
  }

  // — Señalar una obra —

  /** De un punto de la pantalla a hojas y filas. */
  #enElMapa({ clientX, clientY }: Sitio): {
    readonly punto: Punto;
    readonly hoja: number;
    readonly fila: number;
  } {
    const caja = this.#uno('.mapa__lienzo')?.getBoundingClientRect() ?? new DOMRect();
    const hoja = caja.width / this.#anchura;
    const fila = caja.height / (this.#anios.hasta - this.#anios.desde + 1);
    return {
      punto: { x: (clientX - caja.left) / hoja - this.#anchura / 2, y: (clientY - caja.top) / fila },
      hoja,
      fila,
    };
  }

  #obraBajo(sitio: Sitio, conElDedo = false): number | null {
    if (this.#mapa === null) return null;
    const { punto, hoja, fila } = this.#enElMapa(sitio);
    return conElDedo
      ? obraCercana(this.#mapa.disposicion, punto, DEDO / hoja, Math.round(DEDO / fila))
      : obraEn(this.#mapa.disposicion, punto);
  }

  /** El momento del aro que hay en un sitio, si no hay ahí ninguna hoja. */
  #aroBajo(sitio: Sitio, conElDedo = false): number | null {
    if (this.#mapa === null || this.#obraBajo(sitio) !== null) return null;
    const { punto, hoja, fila } = this.#enElMapa(sitio);
    return aroEn(this.#mapa, punto, { hoja, fila, alcance: conElDedo ? ARO.dedo : ARO.puntero });
  }

  #senalar(obra: number | null): void {
    this.#cursor = obra;
    const nombrada = this.#mapa === null || obra === null ? null : nombrarObra(this.#mapa, obra);
    if (this.#mapa === null || obra === null || nombrada === null) {
      this.#anotar(null);
      return;
    }
    this.#anotar(centroDe(this.#mapa.disposicion, obra), nombrada.anio, nombrada.titulo, nombrada.autores);
  }

  /** Un aro no es de ninguna obra: su nota dice qué ocurrió ese año y con cuál se cuenta aquí. */
  #senalarAro(lugar: number): void {
    this.#cursor = null;
    const momento = this.#mapa?.datos.momentos[lugar];
    const obra = this.#mapa === null ? null : nombrarObra(this.#mapa, momento?.obras[0] ?? -1);
    if (momento === undefined || obra === null) return;
    const conCual = `Lo cuenta una obra de ${String(obra.anio)}: ${obra.titulo}`;
    this.#anotar(this.#mapa?.marcas[lugar] ?? null, momento.anio, momento.titulo, conCual);
  }

  /** Pone el cursor en una hoja o en un aro y, a su lado, la nota. Sin sitio, quita los dos. */
  #anotar(centro: Punto | null, anio = 0, titulo = '', debajo = ''): void {
    const cursor = this.querySelector<HTMLElement>('.mapa__cursor');
    const nota = this.querySelector<HTMLElement>('.mapa__nota');
    if (cursor === null || nota === null) return;
    cursor.hidden = centro === null;
    nota.hidden = centro === null;
    if (centro === null) return;
    const fila = centro.y - 0.5;
    for (const elemento of [cursor, nota]) {
      elemento.style.setProperty('--lugar', String((centro.x + this.#anchura / 2) / this.#anchura));
      elemento.style.setProperty('--fila', String(fila));
    }
    nota.toggleAttribute('data-debajo', fila < (this.#anios.hasta - this.#anios.desde + 1) / 3);
    nota.replaceChildren(
      nodo('strong', '', String(anio)),
      nodo('span', 'mapa__nota-titulo', titulo),
      ...(debajo === '' ? [] : [nodo('span', 'mapa__nota-autores', debajo)]),
    );
    this.#apartarLaNota();
  }

  /** Si la nota es de la obra elegida, la lleva a donde menos tapa su hilo. En las demás no hay hilo que tapar. */
  #apartarLaNota(): void {
    const nota = this.querySelector<HTMLElement>('.mapa__nota');
    const lienzo = this.#uno('.mapa__lienzo');
    if (nota === null || lienzo === null || nota.hidden || this.#mapa === null) return;
    nota.removeAttribute('data-puesta');
    nota.style.removeProperty('--ancho-de-nota');
    const { ids } = this.#mapa.indice.catalogo.obras;
    if (this.#cursor === null || ids[this.#cursor] !== this.#estado?.obra) return;
    const punto = centroDe(this.#mapa.disposicion, this.#cursor);
    if (punto === null) return;

    const filas = this.#mapa.disposicion.filas.length;
    const { left, top, width, height } = lienzo.getBoundingClientRect();
    const enPixeles = ({ x, y }: Punto): Punto => ({
      x: (x / this.#anchura + 0.5) * width,
      y: (y / filas) * height,
    });
    const hilo = [...this.querySelectorAll<SVGPathElement>('.mapa__hilo path')].flatMap((curva) => {
      const largo = curva.getTotalLength();
      const pasos = Math.max(1, Math.ceil((largo * height) / filas / NOTA.muestra));
      return Array.from({ length: pasos + 1 }, (_, k) =>
        enPixeles(curva.getPointAtLength((largo * k) / pasos)),
      );
    });
    const rotulos = [...this.querySelectorAll('.marca__anio')].flatMap((rotulo) => {
      const caja = rotulo.getBoundingClientRect();
      const [izquierda, derecha, medio] = [
        caja.left - left,
        caja.right - left,
        caja.top - top + caja.height / 2,
      ];
      return caja.width === 0
        ? []
        : [izquierda, (izquierda + derecha) / 2, derecha].map((x) => ({ x, y: medio }));
    });
    const ancho = nota.offsetWidth;
    nota.setAttribute('data-puesta', '');
    const sitio = sitioDeLaNota({
      punto: enPixeles(punto),
      evitar: [...hilo, ...rotulos],
      lienzo: {
        izquierda: 0,
        derecha: width,
        arriba: Math.max(0, -top),
        abajo: Math.min(height, window.innerHeight - top),
      },
      ancho,
      minimo: NOTA.minimo,
      aire: NOTA.aire,
      alto: (suyo) => {
        nota.style.setProperty('--ancho-de-nota', `${suyo}px`);
        return nota.offsetHeight;
      },
    });
    nota.style.setProperty('--ancho-de-nota', `${sitio.ancho}px`);
    nota.style.setProperty('--x', `${sitio.x}px`);
    nota.style.setProperty('--y', `${sitio.y}px`);
  }

  #decir(texto: string): void {
    const voz = this.querySelector<HTMLElement>('[data-voz]');
    if (voz !== null) voz.textContent = texto;
  }

  #elegirPosicion(posicion: number): void {
    const obra = this.#mapa?.indice.catalogo.obras.ids[posicion];
    if (obra !== undefined) this.#avisar({ tipo: 'obra', obra });
  }

  readonly #alPasar = (evento: Event): void => {
    if (!(evento instanceof PointerEvent) || this.#arrastre?.movido === true) return;
    if (evento.pointerType !== 'mouse') return;
    const aro = this.#aroBajo(evento);
    if (aro === null) this.#senalar(this.#obraBajo(evento));
    else this.#senalarAro(aro);
  };

  readonly #alPulsar = (evento: Event): void => {
    if (!(evento instanceof MouseEvent) || this.#acabaDeArrastrar) return;
    this.#elegirEn(evento);
  };

  #elegirEn(sitio: Sitio, conElDedo = false): void {
    void this.#pedir().then((mapa) => {
      const aro = this.#aroBajo(sitio, conElDedo);
      if (aro !== null) {
        this.#senalarAro(aro);
        this.#elegirPosicion(mapa?.datos.momentos[aro]?.obras[0] ?? -1);
        return;
      }
      const obra = this.#obraBajo(sitio, conElDedo);
      if (obra === null) return;
      this.#senalar(obra);
      this.#elegirPosicion(obra);
    });
  }

  // — Con el dedo. Al levantarlo, el navegador avisa de que «ha salido» y corrige la puntería del clic hacia
  // el botón más cercano. Por eso cuenta dónde se posó, el clic no llega a darse y la nota no se esconde. —

  readonly #alSalir = (evento: Event): void => {
    if (evento instanceof PointerEvent && evento.pointerType === 'touch') return;
    this.#senalar(null);
  };
  readonly #alPosarElDedo = (evento: Event): void => {
    const esUnDedo = evento instanceof PointerEvent && evento.pointerType === 'touch' && evento.isPrimary;
    this.#dedo = esUnDedo ? { clientX: evento.clientX, clientY: evento.clientY } : null;
  };
  /** La página se desplaza o se amplía: no era un toque. */
  readonly #alSoltarElDedo = (): void => {
    this.#dedo = null;
  };
  readonly #alLevantarElDedo = (evento: Event): void => {
    const dedo = this.#dedo;
    this.#dedo = null;
    if (dedo === null) return;
    evento.preventDefault();
    // Sin el clic, el navegador no quita el foco del buscador, y con él se quedaría abierto el teclado.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    this.#elegirEn(dedo, true);
  };

  readonly #alTeclear = (evento: Event): void => {
    if (!(evento instanceof KeyboardEvent)) return;
    const mapa = this.#mapa;
    if (mapa === null || evento.ctrlKey || evento.metaKey || evento.altKey) return;
    const { ids } = mapa.indice.catalogo.obras;
    const elegida = this.#estado?.obra ?? null;
    const actual = this.#cursor ?? (elegida === null ? null : ids.indexOf(elegida));
    const rumbo = RUMBOS[evento.key];
    if (rumbo !== undefined) {
      evento.preventDefault();
      // La primera flecha entra en el mapa por el centro del último año.
      const ultimas = mapa.disposicion.filas[0] ?? [];
      const destino =
        actual === null || actual === -1
          ? ultimas[Math.floor(ultimas.length / 2)]
          : (vecina(mapa.disposicion, actual, rumbo) ?? actual);
      if (destino === undefined) return;
      this.#senalar(destino);
      const obra = nombrarObra(mapa, destino);
      if (obra !== null)
        this.#decir([String(obra.anio), obra.titulo, obra.autores].filter(Boolean).join('. '));
    } else if ((evento.key === 'Enter' || evento.key === ' ') && this.#cursor !== null) {
      evento.preventDefault();
      this.#elegirPosicion(this.#cursor);
    } else if (evento.key === 'Escape' && elegida !== null) {
      evento.preventDefault();
      this.#avisar({ tipo: 'obra', obra: null });
    }
  };

  readonly #alPulsarEnLaFicha = (evento: Event): void => {
    const pulsado = evento.target instanceof Element ? evento.target.closest<HTMLElement>('button') : null;
    if (pulsado === null) return;
    const { obra, pregunta, rumbo, cerrar } = pulsado.dataset;
    const mirada = this.#estado?.obra ?? null;
    if (obra !== undefined) {
      this.#avisar({ tipo: 'obra', obra });
    } else if (pregunta !== undefined) {
      this.#avisar({ tipo: 'pregunta', pregunta });
    } else if (cerrar !== undefined) {
      this.#avisar(mirada === null ? { tipo: 'pregunta', pregunta: null } : { tipo: 'obra', obra: null });
    } else if (esRumbo(rumbo) && mirada !== null && this.#mapa !== null) {
      const posicion = this.#mapa.indice.catalogo.obras.ids.indexOf(mirada);
      const siguiente = vecina(this.#mapa.disposicion, posicion, rumbo);
      if (siguiente !== null) this.#elegirPosicion(siguiente);
    }
  };

  // — Elegir años —

  #pintarAnios(anios: Intervalo | null): void {
    this.toggleAttribute('data-con-anios', anios !== null);
    const { desde, hasta } = anios ?? this.#anios;
    for (const asa of this.querySelectorAll<HTMLElement>('.mapa__asa')) {
      const esDesde = asa.dataset['extremo'] === 'desde';
      const anio = esDesde ? desde : hasta;
      asa.hidden = false;
      asa.textContent = String(anio);
      asa.style.setProperty('--fila', String(this.#anios.hasta - anio + (esDesde ? 1 : 0)));
    }
    this.#apartarDecadas();
    for (const rango of this.#rangos()) {
      const anio = rango.dataset['extremo'] === 'desde' ? desde : hasta;
      rango.value = String(anio);
      rango.setAttribute('aria-valuetext', String(anio));
    }
  }

  /** Una década que cayera debajo de una de las dos lengüetas no se leería. Depende del tamaño de la letra. */
  #apartarDecadas(): void {
    const lenguetas = [...this.querySelectorAll('.mapa__asa')].map((asa) => asa.getBoundingClientRect());
    const decadas = [...this.querySelectorAll<HTMLElement>('.mapa__decada')];
    for (const decada of decadas) decada.hidden = false;
    const cajas = decadas.map((decada) => decada.getBoundingClientRect());
    decadas.forEach((decada, cual) => {
      const suya = cajas[cual];
      decada.hidden =
        suya !== undefined && lenguetas.some(({ top, bottom }) => suya.top < bottom && suya.bottom > top);
    });
  }

  #elegirAnios(anios: Intervalo): void {
    const todos = anios.desde <= this.#anios.desde && anios.hasta >= this.#anios.hasta;
    this.#avisar({ tipo: 'anios', anios: todos ? null : anios });
  }

  readonly #alMoverRango = (evento: Event): void => {
    const rango = evento.currentTarget;
    if (!(rango instanceof HTMLInputElement)) return;
    const anio = Number(rango.value);
    const actual = this.#estado?.anios ?? this.#anios;
    const elegidos =
      rango.dataset['extremo'] === 'desde'
        ? { desde: Math.min(anio, actual.hasta), hasta: actual.hasta }
        : { desde: actual.desde, hasta: Math.max(anio, actual.desde) };
    this.#pintarAnios(elegidos);
    this.#elegirAnios(elegidos);
  };

  /** El año que hay a esa altura, sumándole `desfase`. Más allá de los bordes, el del borde. */
  #anioEn(evento: MouseEvent, desfase = 0): number {
    const fila = Math.floor(this.#enElMapa(evento).punto.y);
    return Math.max(this.#anios.desde, Math.min(this.#anios.hasta, this.#anios.hasta - fila + desfase));
  }

  /** Coger una lengüeta mueve su extremo y deja quieto el otro. En el resto del eje se empieza de nuevo. */
  #cogerDe(evento: MouseEvent): { readonly inicio: number; readonly desfase: number } {
    const asa = evento.target instanceof Element ? evento.target.closest<HTMLElement>('.mapa__asa') : null;
    if (asa === null) return { inicio: this.#anioEn(evento), desfase: 0 };
    const { desde, hasta } = this.#estado?.anios ?? this.#anios;
    const [suyo, otro] = asa.dataset['extremo'] === 'desde' ? [desde, hasta] : [hasta, desde];
    const fila = Math.floor(this.#enElMapa(evento).punto.y);
    return { inicio: otro, desfase: suyo - (this.#anios.hasta - fila) };
  }

  /** Tocar un año del eje deja su década. Volver a tocarla la quita. */
  readonly #elegirDecada = (anio: number): void => {
    const primero = Math.floor(anio / 10) * 10;
    const desde = Math.max(primero, this.#anios.desde);
    const hasta = Math.min(primero + 9, this.#anios.hasta);
    const ahora = this.#estado?.anios;
    const yaEstaba = ahora?.desde === desde && ahora.hasta === hasta;
    this.#elegirAnios(yaEstaba ? this.#anios : { desde, hasta });
  };

  /** Arrastrar por `zona` elige años. `vale` dice con qué punteros: en el mapa, el dedo desplaza la página. */
  #escucharArrastre(
    zona: HTMLElement | SVGElement,
    signal: AbortSignal,
    vale: (evento: PointerEvent) => boolean,
    alTocar: (anio: number) => void = () => undefined,
  ): void {
    const elegidos = (evento: PointerEvent): Intervalo => {
      const ahora = this.#anioEn(evento, this.#arrastre?.desfase);
      const inicio = this.#arrastre?.inicio ?? ahora;
      return { desde: Math.min(inicio, ahora), hasta: Math.max(inicio, ahora) };
    };
    const alEmpezar = (evento: Event): void => {
      this.#acabaDeArrastrar = false;
      if (!(evento instanceof PointerEvent) || evento.button !== 0 || !vale(evento)) return;
      this.#arrastre = {
        ...this.#cogerDe(evento),
        tocado: this.#anioEn(evento),
        y: evento.clientY,
        movido: false,
      };
      zona.setPointerCapture(evento.pointerId);
    };
    const alMover = (evento: Event): void => {
      const arrastre = this.#arrastre;
      if (!(evento instanceof PointerEvent) || arrastre === null) return;
      if (Math.abs(evento.clientY - arrastre.y) >= ARRASTRE) arrastre.movido = true;
      if (!arrastre.movido) return;
      this.#senalar(null);
      this.#pintarAnios(elegidos(evento));
    };
    const alSoltar = (evento: Event): void => {
      if (!(evento instanceof PointerEvent) || this.#arrastre === null) return;
      const { movido, tocado } = this.#arrastre;
      const anios = elegidos(evento);
      this.#arrastre = null;
      if (!movido) {
        alTocar(tocado);
        return;
      }
      this.#elegirAnios(anios);
      this.#acabaDeArrastrar = true;
    };
    const alCancelar = (): void => {
      this.#arrastre = null;
      this.#pintarAnios(this.#estado?.anios ?? null);
    };
    zona.addEventListener('pointerdown', alEmpezar, { signal });
    zona.addEventListener('pointermove', alMover, { signal });
    zona.addEventListener('pointerup', alSoltar, { signal });
    zona.addEventListener('pointercancel', alCancelar, { signal });
  }
}

customElements.define('mapa-de-la-biblioteca', MapaDeLaBiblioteca);
