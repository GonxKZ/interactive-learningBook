/**
 * El índice abierto: lleva al estado lo que hace el lector, pregunta y compone los renglones que cambian.
 *
 * El foco no sale de la palabra que se escribe: el renglón elegido se dice con `aria-activedescendant`. Los
 * que ya están no se vuelven a crear, así que ni parpadean ni cambian debajo del ratón.
 */
import type { Avance, Buscador, BuscadorDeNombres, Hallazgo } from '#aplicacion/busqueda/buscador.ts';
import { letraDe } from '#aplicacion/busqueda/alfabetico.ts';
import { conArticulo } from '#aplicacion/busqueda/ordenes.ts';
import type { Orden } from '#aplicacion/busqueda/ordenes.ts';
import {
  abrirPaleta,
  SIN_RESULTADOS,
  anuncioDe,
  consultaDe,
  esperando,
  fichaElegida,
  seguirPaleta,
  separadoresDe,
} from '#aplicacion/busqueda/paleta.ts';
import type { Ficha, Paleta, Separador, SucesoDePaleta } from '#aplicacion/busqueda/paleta.ts';
import type { Reciente } from '#aplicacion/busqueda/recientes.ts';
import { Paginas } from './paginas.ts';
import { capasDeHojas } from './pasar-hojas.ts';
import { pintarRenglon } from './renglones.ts';

export interface Dependencias {
  readonly raiz: string;
  readonly nombres: BuscadorDeNombres;
  /** Lo que dicen las páginas. Llega después, y sin él se busca igual por los nombres. */
  readonly texto: Buscador;
  /** El lector ha elegido un resultado. `aparte` si lo quiere en otra pestaña. */
  readonly alElegir: (hallazgo: Hallazgo, aparte: boolean) => void;
  readonly alPedir: (orden: Orden) => void;
  /** Cada vez que cambia lo escrito, para guardarlo en la dirección o en un enlace. */
  readonly alEscribir?: (texto: string) => void;
  /** El lector quiere irse: ha pulsado Escape sin nada que deshacer, o ha tirado de la pestaña. */
  readonly alCerrar?: () => void;
}

/** Cuánto se espera a que el lector pare antes de buscar en el texto de las páginas. */
const PAUSA_DEL_TEXTO = 140;
/** Y antes de decirle a un lector de pantalla cuántos resultados hay: si no, hablaría en cada tecla. */
const PAUSA_DEL_AVISO = 600;
/** Con menos letras, en el texto sale medio libro. */
const LETRAS_DEL_TEXTO = 3;

function pieza<Clase extends HTMLElement>(raiz: HTMLElement, nombre: string, clase: new () => Clase): Clase {
  const encontrada = raiz.querySelector(`[data-hoja="${nombre}"]`);
  if (!(encontrada instanceof clase)) throw new Error(`A la hoja del buscador le falta «${nombre}»`);
  return encontrada;
}

const iguales = (unos: readonly Element[], otros: readonly Element[]): boolean =>
  unos.length === otros.length && unos.every((uno, cual) => uno === otros[cual]);

/** Pone dentro estos elementos, y no toca nada si ya son esos. */
function rellenar(padre: HTMLElement, hijos: readonly Element[]): void {
  if (!iguales([...padre.children], hijos)) padre.replaceChildren(...hijos);
}

interface Pintada {
  readonly elemento: HTMLElement;
  readonly html: string;
}

export class Hoja {
  readonly caja: HTMLInputElement;
  readonly #deps: Dependencias;
  readonly #fichero: HTMLElement;
  readonly #nota: HTMLElement;
  readonly #aviso: HTMLElement;
  readonly #filtro: HTMLButtonElement;
  readonly #cuenta: HTMLElement;
  readonly #letras: HTMLElement;
  /** El índice alfabético entero, si está: se ve mientras no se escribe nada. */
  readonly #general: HTMLElement | null;
  readonly #paginas: Paginas;
  readonly #fichas = new Map<string, Pintada>();
  readonly #grupos = new Map<string, HTMLElement>();
  #paleta: Paleta = abrirPaleta({ ordenes: [], recientes: [] });
  /** Lo que ha ido mal al traer el índice: sin nada con qué buscar, o con una parte. */
  #falta: Avance | null = null;
  /** Se ha pulsado Intro antes de que contestaran: se abre lo primero que llegue. */
  #abrirAlLlegar = false;
  #relojDelTexto = 0;
  #relojDelAviso = 0;
  #cuantasFichas = 0;

  constructor(raiz: HTMLElement, deps: Dependencias) {
    this.#deps = deps;
    this.caja = pieza(raiz, 'texto', HTMLInputElement);
    this.#fichero = pieza(raiz, 'fichero', HTMLElement);
    this.#nota = pieza(raiz, 'nota', HTMLElement);
    this.#aviso = pieza(raiz, 'aviso', HTMLElement);
    this.#filtro = pieza(raiz, 'filtro', HTMLButtonElement);
    this.#cuenta = pieza(raiz, 'cuenta', HTMLElement);
    this.#letras = pieza(raiz, 'letras', HTMLElement);
    this.#general = raiz.querySelector('[data-hoja="general"]');
    this.#paginas = new Paginas({
      atras: pieza(raiz, 'atras', HTMLButtonElement),
      sigue: pieza(raiz, 'sigue', HTMLButtonElement),
      numero: pieza(raiz, 'numero', HTMLElement),
      hojas: capasDeHojas(raiz),
    });
    this.#escuchar(raiz);
    deps.nombres.alAvanzar((avance) => {
      this.#falta = avance.falta === null ? null : avance;
      if (avance.falta === null && this.#paleta.contestado === this.#paleta.turno) this.#preguntarNombres();
      this.#anotar();
    });
  }

  /** Empieza de cero, con lo que se puede pedir en esta página y lo último que se buscó. */
  empezar(opciones: {
    readonly ordenes: readonly Orden[];
    readonly recientes: readonly Reciente[];
    readonly texto?: string;
  }): void {
    this.#paleta = abrirPaleta(opciones);
    this.#abrirAlLlegar = false;
    this.caja.value = opciones.texto ?? '';
    this.#pintar();
    this.#traerIndice();
    this.#hacer({ tipo: 'escribir', texto: this.caja.value });
  }

  /** Busca otra cosa, como si el lector la hubiera escrito. */
  escribir(texto: string): void {
    this.caja.value = texto;
    this.#hacer({ tipo: 'escribir', texto });
  }

  #traerIndice(): void {
    this.#falta = null;
    this.#deps.nombres.preparar().catch((error: unknown) => {
      this.#falta = { partes: 0, falta: error instanceof Error ? error.message : String(error) };
      this.#anotar();
    });
  }

  #escuchar(raiz: HTMLElement): void {
    this.caja.addEventListener('input', () => {
      this.#hacer({ tipo: 'escribir', texto: this.caja.value });
    });
    this.caja.addEventListener('keydown', (evento) => {
      if (!evento.isComposing && this.#teclear(evento)) evento.preventDefault();
    });
    this.#filtro.addEventListener('click', () => {
      this.#hacer({ tipo: 'filtrar', cajon: null });
      this.caja.focus();
    });
    // Como el uñero de un diccionario: por la letra se abre el índice en su sitio.
    this.#letras.addEventListener('click', (evento) => {
      const letra =
        evento.target instanceof Element ? evento.target.closest<HTMLElement>('[data-letra]') : null;
      if (letra === null) return;
      evento.preventDefault();
      const cual = letra.dataset['letra'] ?? '';
      if (this.#enGeneral()) this.#paginas.abrirPor(document.getElementById(`letra-${cual}`));
      else this.escribir(cual);
      this.caja.focus({ preventScroll: true });
    });
    raiz.querySelector('[data-hoja="cerrar"]')?.addEventListener('click', () => this.#deps.alCerrar?.());
    this.#nota.querySelector('button')?.addEventListener('click', () => {
      this.#traerIndice();
      this.#anotar();
      if (esperando(this.#paleta)) this.#preguntarNombres();
      this.caja.focus();
    });
    // Con `pointermove` y no al entrar: si la lista cambia debajo de un ratón quieto, manda el teclado.
    this.#fichero.addEventListener('pointermove', ({ target, pointerType }) => {
      const clave = pointerType === 'mouse' ? this.#claveDe(target) : null;
      if (clave !== null) this.#hacer({ tipo: 'elegir', clave });
    });
    // Para que el foco siga en la caja al pulsar una ficha.
    this.#fichero.addEventListener('mousedown', (evento) => {
      if (evento.button === 0) evento.preventDefault();
    });
    this.#fichero.addEventListener('click', (evento) => {
      const clave = this.#claveDe(evento.target);
      if (clave === null) return;
      evento.preventDefault();
      this.#hacer({ tipo: 'elegir', clave });
      this.#abrir(evento.ctrlKey || evento.metaKey || evento.shiftKey);
    });
  }

  #claveDe(donde: EventTarget | null): string | null {
    const ficha = donde instanceof Element ? donde.closest<HTMLElement>('[role="option"]') : null;
    return ficha?.dataset['clave'] ?? null;
  }

  /** Devuelve si la tecla era para el buscador. */
  #teclear({ key, ctrlKey, metaKey, altKey }: KeyboardEvent): boolean {
    const conMando = ctrlKey || metaKey;
    if (altKey) return false;
    switch (key) {
      case 'ArrowDown':
      case 'ArrowUp':
        this.#mover({ tipo: 'mover', pasos: key === 'ArrowDown' ? 1 : -1 });
        return true;
      case 'PageDown':
      case 'PageUp':
        this.#mover({ tipo: 'saltar', pasos: key === 'PageDown' ? 1 : -1 });
        return true;
      case 'Enter':
        if (esperando(this.#paleta) && this.#falta === null) this.#abrirAlLlegar = true;
        else this.#abrir(conMando);
        return true;
      case 'Backspace':
        if (this.caja.value !== '' || this.#paleta.cajon === null) return false;
        this.#hacer({ tipo: 'filtrar', cajon: null });
        return true;
      case 'Escape':
        return this.#deshacer();
      default:
        return false;
    }
  }

  /** Escape quita lo último que se puso: el cajón y, en la página, lo escrito. Si no hay nada, cierra. */
  #deshacer(): boolean {
    if (this.#paleta.cajon !== null) this.#hacer({ tipo: 'filtrar', cajon: null });
    else if (this.#deps.alCerrar !== undefined) this.#deps.alCerrar();
    else if (this.caja.value === '') return false;
    else this.escribir('');
    return true;
  }

  /** Sin nada escrito, en la página se ve el índice entero y no hay renglón que elegir. */
  #enGeneral(): boolean {
    return this.#general !== null && this.#paleta.texto.trim() === '' && this.#paleta.cajon === null;
  }

  #mover(suceso: SucesoDePaleta): void {
    if (this.#enGeneral()) {
      this.#paginas.pasar(suceso.tipo === 'mover' || suceso.tipo === 'saltar' ? Math.sign(suceso.pasos) : 0);
      return;
    }
    this.#hacer(suceso);
    this.#paginas.ensenar(this.#fichas.get(this.#paleta.elegida ?? '')?.elemento);
  }

  #abrir(aparte: boolean): void {
    const ficha = this.#enGeneral() ? null : fichaElegida(this.#paleta);
    if (ficha === null) return;
    if (ficha.tipo === 'hallazgo') {
      this.#deps.alElegir(ficha.hallazgo, aparte);
      return;
    }
    if (ficha.tipo === 'mas') {
      this.#hacer({ tipo: 'filtrar', cajon: ficha.cajon });
      return;
    }
    const { orden } = ficha;
    if (orden.cajon === undefined) {
      this.#deps.alPedir(orden);
      return;
    }
    // Lo escrito era el nombre de la orden, no lo que se busca.
    this.escribir('');
    this.#hacer({ tipo: 'filtrar', cajon: orden.cajon });
  }

  #hacer(suceso: SucesoDePaleta): void {
    const antes = this.#paleta;
    this.#paleta = seguirPaleta(antes, suceso);
    if (this.#paleta === antes) return;
    if (this.#paleta.turno !== antes.turno) {
      this.#paginas.volver();
      this.#abrirAlLlegar = false;
      this.#deps.alEscribir?.(this.#paleta.texto);
      this.#preguntarNombres();
      this.#preguntarTexto();
      if (suceso.tipo === 'escribir' && this.#sigueIgual(antes)) {
        this.#senalarLetra();
        return;
      }
    }
    this.#pintar();
    if (suceso.tipo === 'nombres' && this.#abrirAlLlegar && !esperando(this.#paleta)) {
      this.#abrirAlLlegar = false;
      this.#abrir(false);
    }
  }

  /**
   * Se cambia una búsqueda por otra y el índice ya ha contestado alguna vez: lo que se ve es lo de antes, y la
   * respuesta llega en unos milisegundos. Componer ahora la página sería hacerlo dos veces en cada tecla.
   */
  #sigueIgual(antes: Paleta): boolean {
    return (
      antes.contestado > 0 && consultaDe(antes) !== null && esperando(this.#paleta) && this.#fichas.size > 0
    );
  }

  #preguntarNombres(): void {
    const { turno } = this.#paleta;
    const consulta = consultaDe(this.#paleta);
    if (consulta === null) return;
    this.#deps.nombres.buscar(consulta).then(
      (hallazgos) => {
        this.#hacer({ tipo: 'nombres', turno, hallazgos });
      },
      () => {
        // Por qué no hay índice ya lo ha dicho quien lo traía.
        this.#anotar();
      },
    );
  }

  #preguntarTexto(): void {
    clearTimeout(this.#relojDelTexto);
    const { turno } = this.#paleta;
    const consulta = consultaDe(this.#paleta);
    if (consulta === null || consulta.texto.trim().length < LETRAS_DEL_TEXTO) return;
    this.#relojDelTexto = window.setTimeout(() => {
      this.#deps.texto.buscar(consulta).then(
        (hallazgos) => {
          this.#hacer({ tipo: 'texto-completo', turno, hallazgos });
        },
        // Sin conexión, el texto de las páginas no se puede traer. Los nombres siguen valiendo.
        () => undefined,
      );
    }, PAUSA_DEL_TEXTO);
  }

  #pintar(): void {
    const separadores = separadoresDe(this.#paleta);
    const elegida = this.#paleta.elegida;
    rellenar(
      this.#fichero,
      separadores.map((separador) => this.#pintarSeparador(separador, elegida)),
    );
    const vivas = new Set(separadores.flatMap(({ fichas }) => fichas.map(({ clave }) => clave)));
    for (const clave of this.#fichas.keys()) if (!vivas.has(clave)) this.#fichas.delete(clave);

    const activa = this.#fichas.get(elegida ?? '')?.elemento;
    if (activa === undefined) this.caja.removeAttribute('aria-activedescendant');
    else this.caja.setAttribute('aria-activedescendant', activa.id);

    const { cajon } = this.#paleta;
    this.#filtro.hidden = cajon === null;
    if (cajon !== null) {
      this.#filtro.textContent = `en ${conArticulo(cajon)}`;
      this.#filtro.setAttribute('aria-label', `Dejar de buscar solo en ${conArticulo(cajon)}`);
    }
    const enGeneral = this.#enGeneral();
    this.#fichero.hidden = enGeneral;
    if (this.#general !== null) this.#general.hidden = !enGeneral;
    this.#senalarLetra();
    this.#anotar();
    this.#anunciar();
    this.#paginas.mirar(enGeneral && this.#general !== null ? this.#general : this.#fichero);
  }

  /** La letra del uñero por la que está abierto el índice. */
  #senalarLetra(): void {
    const letra = letraDe(this.#paleta.texto);
    for (const una of this.#letras.children)
      una.toggleAttribute('data-abierta', una instanceof HTMLElement && una.dataset['letra'] === letra);
  }

  #pintarSeparador({ id, nombre, fichas }: Separador, elegida: string | null): HTMLElement {
    const grupo = this.#grupos.get(id) ?? this.#crearGrupo(id);
    const rotulo = grupo.firstElementChild;
    if (rotulo !== null && rotulo.textContent !== nombre) rotulo.textContent = nombre;
    const suyas = fichas.map((ficha) => this.#pintarFicha(ficha, ficha.clave === elegida));
    rellenar(grupo, rotulo === null ? suyas : [rotulo, ...suyas]);
    return grupo;
  }

  #crearGrupo(id: string): HTMLElement {
    const grupo = document.createElement('div');
    grupo.className = 'apartado';
    grupo.dataset['apartado'] = id;
    grupo.setAttribute('role', 'group');
    const rotulo = document.createElement('div');
    rotulo.className = 'apartado__rotulo';
    rotulo.id = `buscador-apartado-${id}`;
    rotulo.setAttribute('role', 'presentation');
    grupo.setAttribute('aria-labelledby', rotulo.id);
    grupo.append(rotulo);
    this.#grupos.set(id, grupo);
    return grupo;
  }

  #pintarFicha(ficha: Ficha, elegida: boolean): HTMLElement {
    const { clave } = ficha;
    const html = pintarRenglon(ficha, this.#deps.raiz);
    let pintada = this.#fichas.get(clave);
    if (pintada?.html !== html) {
      const molde = document.createElement('template');
      molde.innerHTML = html;
      const elemento = molde.content.firstElementChild;
      if (!(elemento instanceof HTMLElement)) throw new Error(`El renglón «${clave}» no tiene HTML`);
      this.#cuantasFichas += 1;
      elemento.id = pintada?.elemento.id ?? `buscador-renglon-${this.#cuantasFichas}`;
      elemento.dataset['clave'] = clave;
      pintada = { elemento, html };
      this.#fichas.set(clave, pintada);
    }
    pintada.elemento.setAttribute('aria-selected', String(elegida));
    return pintada.elemento;
  }

  /** Lo que se dice cuando no hay fichas que enseñar, o cuando faltan. */
  #anotar(): void {
    const { texto, cajon } = this.#paleta;
    const vacia = this.#fichas.size === 0 && !this.#enGeneral();
    const falta = this.#falta;
    // Puede haber ya órdenes a la vista, pero lo que se busca está por llegar.
    const abriendo = falta === null && esperando(this.#paleta) && this.#paleta.montones.length === 0;
    let nota = '';
    if (falta?.partes === 0) nota = texto.trim() === '' ? '' : 'No se ha podido abrir el índice del libro.';
    else if (falta !== null && texto.trim() !== '')
      nota =
        falta.partes === 1
          ? 'No han llegado los apartados ni las piezas.'
          : 'No han llegado las obras de la biblioteca.';
    else if (vacia && texto.trim() === '' && cajon !== null)
      nota = `Escribe qué buscas en ${conArticulo(cajon)}.`;
    else if (abriendo) nota = 'Abriendo el índice del libro.';
    else if (texto.trim() !== '' && anuncioDe(this.#paleta) === SIN_RESULTADOS)
      nota = 'Nada se llama así en el libro. Prueba con menos letras o con el nombre en inglés.';

    const [parrafo, boton] = this.#nota.children;
    if (parrafo !== undefined && parrafo.textContent !== nota) parrafo.textContent = nota;
    if (boton instanceof HTMLButtonElement) boton.hidden = falta === null || nota === '';
    this.#nota.hidden = nota === '';
    this.#nota.toggleAttribute('data-esperando', abriendo);
  }

  #anunciar(): void {
    // Mientras contestan se queda la cuenta anterior, como los renglones: si no, parpadearía en cada tecla.
    if (!esperando(this.#paleta)) this.#cuenta.textContent = anuncioDe(this.#paleta);
    clearTimeout(this.#relojDelAviso);
    this.#relojDelAviso = window.setTimeout(() => {
      const anuncio = anuncioDe(this.#paleta);
      if (this.#aviso.textContent !== anuncio) this.#aviso.textContent = anuncio;
    }, PAUSA_DEL_AVISO);
  }
}
