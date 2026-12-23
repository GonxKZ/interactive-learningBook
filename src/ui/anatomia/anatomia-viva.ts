/**
 * `<anatomia-viva>`: convierte una lámina en un instrumento.
 *
 * Lleva los gestos del lector, la ficha, los recorridos, «¿y si no estuviera?» y el teclado. No sabe con
 * qué está hecho el dibujo: se lo pregunta a un `Dibujante` (`dibujante.ts`), que al empezar trabaja
 * sobre los elementos de la página y se puede relevar por un lienzo. Todo lo que decide está en
 * `#dominio/anatomia/exploracion.ts`; aquí los gestos se traducen a ese estado, y el estado, a un aspecto.
 */
import { indexarAnatomia } from '#dominio/anatomia/anatomia.ts';
import { aspectoDe } from '#dominio/anatomia/aspecto.ts';
import type { Aspecto } from '#dominio/anatomia/aspecto.ts';
import { EXPLORACION_INICIAL, explorar } from '#dominio/anatomia/exploracion.ts';
import type { Exploracion, Gesto } from '#dominio/anatomia/exploracion.ts';
import type { Punto } from '#dominio/anatomia/geometria.ts';
import { vecinaEn } from '#dominio/anatomia/navegacion.ts';
import type { Rumbo } from '#dominio/anatomia/navegacion.ts';
import type { LoQueSeVe } from '#dominio/anatomia/visto.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { canal } from '../armazon/canal.ts';
import { anclaDe } from './ancla.ts';
import { asomar, deslizar } from './asomar.ts';
import { cajaDeElemento } from './caja-de-elemento.ts';
import { CapaDeToque } from './capa-de-toque.ts';
import { decirConsecuencias, decirEstado } from './decir.ts';
import type { ContextoDeDibujo, CrearDibujante, Dibujante } from './dibujante.ts';
import { dibujarEnElDocumento } from './dibujo-del-documento.ts';
import { leerAnatomia } from './leer-anatomia.ts';
import { marcasDePieza, marcasDeRelacion, ponerAtributos } from './marcas.ts';

const RUMBOS: Readonly<Record<string, Rumbo>> = {
  ArrowUp: 'arriba',
  ArrowDown: 'abajo',
  ArrowLeft: 'izquierda',
  ArrowRight: 'derecha',
};

const SIN_BOTON = {
  role: undefined,
  tabindex: undefined,
  'aria-label': undefined,
  'aria-pressed': undefined,
};

/** La lámina ya leída y su dibujo. Existe desde que el elemento se conecta. */
interface Montaje {
  readonly figura: HTMLElement;
  readonly sitio: HTMLElement;
  readonly contexto: Omit<ContextoDeDibujo, 'movido' | 'entrar'>;
  readonly fichas: ReadonlyMap<IdPieza, HTMLElement>;
  readonly capa: CapaDeToque;
  dibujante: Dibujante;
  /** Cuál de los que se han creado es el que dibuja ahora. */
  turno: number;
}

export class AnatomiaViva extends HTMLElement {
  #montaje: Montaje | null = null;
  #estado: Exploracion = EXPLORACION_INICIAL;
  #enviado: string | null = null;
  /** Piezas que ahora mismo son botones, para retirarles lo que se les puso. */
  #botones = new Set<Element>();
  /** Cuántos dibujantes se han creado. */
  #turnos = 0;

  connectedCallback(): void {
    const figura = this.querySelector<HTMLElement>('.lamina');
    const sitio = this.querySelector<HTMLElement>('.lamina__dibujo');
    if (this.#montaje !== null || figura === null || sitio === null) return;
    const anatomia = leerAnatomia(figura);
    const contexto = { sitio, anatomia, indice: indexarAnatomia(anatomia) };
    const fichas = new Map(
      [...figura.querySelectorAll<HTMLElement>('.ficha[data-pieza]')].map((ficha) => [
        ficha.dataset['pieza'] ?? '',
        ficha,
      ]),
    );
    const turno = this.#turnos;
    const dibujante = dibujarEnElDocumento(this.#contextoPara(turno, contexto));
    this.#montaje = { figura, sitio, contexto, fichas, capa: new CapaDeToque(sitio), dibujante, turno };
    figura.setAttribute('data-viva', '');
    for (const ficha of fichas.values()) this.#alcanzable(ficha, false);
    this.#escuchar(figura, sitio);

    const pieza = this.#piezaDelAncla() ?? this.dataset['piezaInicial'];
    if (pieza !== undefined) this.#explorar({ tipo: 'elegir', pieza });
    const recorrido = this.dataset['recorridoInicial'];
    if (recorrido !== undefined) this.#explorar({ tipo: 'recorrer', recorrido });
    this.#pintar();
    void dibujante.mirar(this.#estado.vista, 'de-golpe').then(() => {
      // Quien llega con la dirección de una pieza la ve, y no solo su ficha.
      if (this.#piezaDelAncla() !== undefined) this.#presentarElegida();
      // Con un recorrido puesto de antemano, el dibujo enseña su primera pieza sin mover la página.
      else this.#deslizarHasta(this.#estado.elegida);
    });
  }

  /**
   * Cambia quién dibuja. El nuevo recibe lo que el lector tiene delante y, cuando ya lo enseña, se retira
   * el anterior. Si falla al nacer, la lámina sigue con el que tenía.
   */
  async usar(crear: CrearDibujante): Promise<void> {
    const montaje = this.#montaje;
    if (montaje === null) return;
    const turno = ++this.#turnos;
    try {
      const nuevo = await crear(this.#contextoPara(turno, montaje.contexto));
      nuevo.mostrar(this.#aspecto(montaje));
      await nuevo.mirar(this.#estado.vista, 'de-golpe');
      if (turno !== this.#turnos) {
        nuevo.retirar();
        return;
      }
      montaje.dibujante.retirar();
      montaje.dibujante = nuevo;
      montaje.turno = turno;
      montaje.figura.setAttribute('data-relevada', '');
      this.#pintar();
    } catch (error) {
      reportError(error);
    }
  }

  /** Lo que se ve ahora mismo, para comprobar que nada se pisa, se corta ni se tapa. */
  get visto(): LoQueSeVe | null {
    const montaje = this.#montaje;
    if (montaje === null) return null;
    const { sitio, contexto, dibujante } = montaje;
    const { left, top } = sitio.getBoundingClientRect();
    return {
      marco: {
        x: left + sitio.clientLeft - sitio.scrollLeft,
        y: top + sitio.clientTop - sitio.scrollTop,
        ancho: sitio.scrollWidth,
        alto: sitio.scrollHeight,
      },
      piezas: contexto.anatomia.piezas.flatMap(({ id }) => {
        const caja = dibujante.seLee(id) ? dibujante.cajaDe(id) : null;
        return caja === null ? [] : [{ id, caja }];
      }),
      rotulos: dibujante.rotulos(),
    };
  }

  /** La pieza que tocaría el lector en ese punto de la ventana. */
  tocaria(punto: Punto): IdPieza | null {
    return this.#elegible(this.#montaje?.dibujante.piezasEn(punto) ?? []);
  }

  /** Lo que recibe un dibujante al nacer. Lo que avise uno que ya no dibuja no cuenta. */
  #contextoPara(turno: number, contexto: Montaje['contexto']): ContextoDeDibujo {
    const vigente = (): boolean => this.#montaje?.turno === turno;
    let avisado = false;
    return {
      ...contexto,
      movido: () => {
        if (avisado) return;
        avisado = true;
        requestAnimationFrame(() => {
          avisado = false;
          if (vigente()) this.#ponerBotones();
        });
      },
      entrar: (pieza) => {
        if (vigente()) this.#hacer({ tipo: 'entrar', pieza });
      },
    };
  }

  #aspecto({ contexto: { anatomia, indice } }: Montaje): Aspecto {
    return aspectoDe(this.#estado, anatomia, indice);
  }

  // — Gestos ———————————————————————————————————————————————————————————————————————————

  /** Cambia el estado, sin dibujarlo. */
  #explorar(gesto: Gesto): void {
    if (this.#montaje === null) return;
    const { anatomia, indice } = this.#montaje.contexto;
    this.#estado = explorar(this.#estado, gesto, anatomia, indice);
  }

  /** Lo que se hace a la vez se dibuja una sola vez. */
  #hacer(...gestos: readonly Gesto[]): void {
    const montaje = this.#montaje;
    const antes = this.#estado;
    const conFoco = montaje?.sitio.contains(document.activeElement) === true;
    for (const gesto of gestos) this.#explorar(gesto);
    if (this.#estado === antes || montaje === null) return;
    const { vista, senalada, elegida, recorrido } = this.#estado;
    const viaja = vista !== antes.vista && gestos.every(({ tipo }) => tipo !== 'entrar');
    this.#pintar();
    if (vista !== antes.vista) {
      if (viaja) this.#viajar(montaje, vista);
      if (conFoco) this.#enfocar(this.#porDondeSeguir(montaje));
    }
    if (senalada !== antes.senalada) this.#enviar('senalar', senalada);
    if (elegida !== antes.elegida) {
      if (elegida !== null) this.#enviar('abrir', elegida);
      this.#anclar(elegida);
    }
    // Si la cámara viaja, a la pieza se la busca cuando llegue.
    if (!viaja && (elegida !== antes.elegida || recorrido !== antes.recorrido)) this.#presentarElegida();
  }

  /** Cuando se ha colocado todo, se ve la pieza y el principio de lo que se cuenta de ella. */
  #presentarElegida(): void {
    requestAnimationFrame(() => {
      const { elegida, recorrido } = this.#estado;
      if (this.#montaje === null || elegida === null) return;
      const { fichas, dibujante } = this.#montaje;
      const pieza = dibujante.cajaDe(elegida);
      // En un recorrido, lo que se lee es el paso, y está con sus números.
      const texto = recorrido === null ? fichas.get(elegida) : this.#hiloDe(recorrido.id);
      if (pieza !== null && texto !== undefined && texto !== null) asomar(pieza, cajaDeElemento(texto));
      this.#deslizarHasta(elegida);
    });
  }

  /** En una pantalla estrecha el dibujo no cabe a lo ancho y se desliza dentro de su marco. */
  #deslizarHasta(id: IdPieza | null): void {
    const pieza = id === null ? null : (this.#montaje?.dibujante.cajaDe(id) ?? null);
    if (this.#montaje !== null && pieza !== null) deslizar(pieza, this.#montaje.sitio);
  }

  #viajar({ dibujante }: Montaje, vista: IdPieza | null): void {
    void dibujante.mirar(vista, 'viajando').then(() => {
      if (vista !== this.#estado.vista) return;
      this.#ponerBotones();
      this.#presentarElegida();
    });
  }

  /** Al salir de una pieza, el foco se queda en ella; al entrar, va a su primera parte. */
  #porDondeSeguir(montaje: Montaje): IdPieza | undefined {
    const { tocables, elegida } = this.#aspecto(montaje);
    return tocables.find((id) => id === elegida) ?? tocables[0];
  }

  #enviar(tipo: 'senalar' | 'abrir', pieza: IdPieza | null): void {
    const elemento = pieza === null ? null : (`pieza:${this.dataset['lamina'] ?? ''}#${pieza}` as const);
    this.#enviado = elemento;
    if (tipo === 'senalar') canal.enviar({ tipo, elemento });
    else if (elemento !== null) canal.enviar({ tipo, elemento });
  }

  /** La pieza de esta lámina a la que se refiere un elemento del libro, si lo es. */
  #piezaDeElemento(elemento: string | null): IdPieza | null {
    const prefijo = `pieza:${this.dataset['lamina'] ?? ''}#`;
    return elemento?.startsWith(prefijo) === true ? elemento.slice(prefijo.length) : null;
  }

  #piezaDelAncla(): IdPieza | undefined {
    if (this.dataset['modo'] !== 'pagina' || location.hash.length < 2) return undefined;
    return anclaDe(location.hash);
  }

  #anclar(pieza: IdPieza | null): void {
    if (this.dataset['modo'] !== 'pagina') return;
    history.replaceState(
      history.state,
      '',
      pieza === null ? location.pathname + location.search : `#${pieza}`,
    );
  }

  /**
   * La pieza que el lector toca: la más honda de las que hay ahí que forma la vista, o que está dentro de
   * ella y ya se lee con su nombre. Lo que se lee, se toca.
   */
  #elegible(candidatas: readonly IdPieza[]): IdPieza | null {
    const montaje = this.#montaje;
    if (montaje === null) return null;
    const { indice } = montaje.contexto;
    const { vista } = this.#estado;
    const deLaVista = new Set(indice.partes(vista).map(({ id }) => id));
    const dentro = (id: IdPieza): boolean =>
      vista === null || indice.ancestros(id).some((ancestro) => ancestro.id === vista);
    return candidatas.find((id) => deLaVista.has(id) || (dentro(id) && montaje.dibujante.seLee(id))) ?? null;
  }

  /** La pieza de un suceso sin puntero: el foco, una tecla o el clic que da un lector de pantalla. */
  #piezaEnfocada({ target }: Event): IdPieza | null {
    const candidatas: IdPieza[] = [];
    let actual = target instanceof Element ? target.closest<HTMLElement>('[data-toca], [data-pieza]') : null;
    while (actual !== null && this.#montaje?.sitio.contains(actual) === true) {
      candidatas.push(actual.dataset['toca'] ?? actual.dataset['pieza'] ?? '');
      actual = actual.parentElement?.closest<HTMLElement>('[data-pieza]') ?? null;
    }
    return this.#elegible(candidatas);
  }

  /** Señala lo que hay bajo el puntero. Encima de un vínculo, la pieza de la que sale sigue señalada. */
  #apuntar(punto: Punto): void {
    const dibujante = this.#montaje?.dibujante;
    if (dibujante === undefined) return;
    const relacion = dibujante.relacionEn(punto);
    this.#hacer({ tipo: 'tocar-relacion', relacion });
    if (relacion === null) this.#hacer({ tipo: 'senalar', pieza: this.#elegible(dibujante.piezasEn(punto)) });
  }

  /** Tocar por primera vez elige; tocar lo que ya se miraba, entra en ello; tocar fuera, sale. */
  #activar(pieza: IdPieza | null): void {
    const { elegida } = this.#estado;
    if (pieza === null && elegida === null) this.#hacer({ tipo: 'salir' });
    else if (pieza !== null && pieza === elegida) this.#abrir(pieza);
    else this.#hacer({ tipo: 'elegir', pieza });
  }

  /** El primer toque en un vínculo cuenta qué une; el segundo lleva a la pieza del otro lado. */
  #seguirRelacion(numero: number): void {
    const { elegida, senalada, relacion } = this.#estado;
    if (relacion !== numero) {
      this.#hacer({ tipo: 'tocar-relacion', relacion: numero });
      return;
    }
    const una = this.#montaje?.contexto.anatomia.relaciones[numero];
    if (una !== undefined) this.#irA(una.desde === (elegida ?? senalada) ? una.hacia : una.desde);
  }

  #irA(pieza: IdPieza): void {
    this.#hacer({ tipo: 'elegir', pieza });
    this.#enfocar(pieza);
  }

  #abrir(pieza: IdPieza): void {
    const montaje = this.#montaje;
    if (montaje === null) return;
    if (montaje.contexto.indice.partes(pieza).length > 0) {
      this.#hacer({ tipo: 'abrir', pieza });
      return;
    }
    const otra = montaje.fichas.get(pieza)?.dataset['abre'];
    if (otra === undefined) return;
    void montaje.dibujante.mirar(pieza, 'viajando').then(() => {
      location.assign(otra);
    });
  }

  #escuchar(figura: HTMLElement, sitio: HTMLElement): void {
    let punto: Punto | null = null;
    let dedo: Punto | null = null;
    sitio.addEventListener('pointerdown', ({ pointerType, clientX, clientY }) => {
      dedo = pointerType === 'touch' ? { x: clientX, y: clientY } : null;
    });
    sitio.addEventListener('pointermove', ({ pointerType, buttons, clientX, clientY }) => {
      // Con un botón apretado se está arrastrando el dibujo, no señalando nada.
      if (pointerType !== 'mouse' || buttons !== 0) return;
      if (punto === null) {
        requestAnimationFrame(() => {
          if (punto !== null) this.#apuntar(punto);
          punto = null;
        });
      }
      punto = { x: clientX, y: clientY };
    });
    sitio.addEventListener('pointerleave', ({ pointerType }) => {
      // Un dedo «sale» del dibujo al levantarlo, justo antes del clic.
      if (pointerType !== 'mouse') return;
      punto = null;
      this.#hacer({ tipo: 'tocar-relacion', relacion: null });
      if (!sitio.contains(document.activeElement)) this.#hacer({ tipo: 'senalar', pieza: null });
    });
    sitio.addEventListener('focusin', (evento) => {
      this.#hacer({ tipo: 'senalar', pieza: this.#piezaEnfocada(evento) });
    });
    sitio.addEventListener('click', (evento) => {
      if (evento.detail === 0) {
        this.#activar(this.#piezaEnfocada(evento));
        return;
      }
      const aqui = { x: evento.clientX, y: evento.clientY };
      // El navegador corrige la puntería del dedo hacia el botón más cercano, y una línea no lo es. Un vínculo se
      // busca donde se tocó de verdad.
      const relacion = this.#montaje?.dibujante.relacionEn(dedo ?? aqui) ?? null;
      if (relacion !== null) this.#seguirRelacion(relacion);
      else this.#activar(this.#elegible(this.#montaje?.dibujante.piezasEn(aqui) ?? []));
    });
    sitio.addEventListener('keydown', (evento) => {
      const pieza = this.#piezaEnfocada(evento);
      const rumbo = RUMBOS[evento.key];
      if (pieza === null || evento.ctrlKey || evento.altKey || evento.metaKey) return;
      if (rumbo !== undefined) this.#moverFoco(pieza, rumbo);
      else if (evento.key === 'Enter' || evento.key === ' ') this.#activar(pieza);
      else return;
      evento.preventDefault();
    });
    figura.addEventListener('keydown', (evento) => {
      if (this.#seguirElHilo(evento)) evento.preventDefault();
      if (evento.key !== 'Escape') return;
      if (this.#estado.elegida !== null) {
        this.#hacer({ tipo: 'recorrer', recorrido: null }, { tipo: 'elegir', pieza: null });
      } else if (this.#estado.vista !== null) this.#hacer({ tipo: 'salir' });
      else return;
      evento.preventDefault();
    });
    figura.addEventListener('click', ({ target }) => {
      const objetivo = target instanceof Element ? target : null;
      const mando = objetivo?.closest<HTMLElement>('[data-mando]') ?? null;
      const ficha = objetivo?.closest('.ficha__titulo')?.closest<HTMLElement>('.ficha') ?? null;
      if (mando !== null) this.#mandar(mando);
      else if (ficha !== null) this.#hacer({ tipo: 'elegir', pieza: ficha.dataset['pieza'] ?? '' });
    });
    figura.addEventListener('click', (evento) => {
      const enlace =
        evento.target instanceof Element ? evento.target.closest<HTMLElement>('[data-ir]') : null;
      const pieza = enlace?.dataset['ir'];
      if (pieza === undefined) return;
      evento.preventDefault();
      this.#irA(pieza);
    });
    figura.addEventListener('pointerover', ({ target, pointerType }) => {
      if (pointerType !== 'mouse' || !(target instanceof Element) || sitio.contains(target)) return;
      const numero = target.closest<HTMLElement>('.vinculo-en-ficha')?.dataset['relacion'];
      this.#hacer({ tipo: 'tocar-relacion', relacion: numero === undefined ? null : Number(numero) });
    });
    addEventListener('hashchange', () => {
      const pieza = this.#piezaDelAncla();
      if (pieza !== undefined) this.#hacer({ tipo: 'elegir', pieza });
    });
    canal.escuchar((_, suceso) => {
      if (suceso.tipo !== 'senalar' && suceso.tipo !== 'abrir') return;
      if (suceso.elemento === this.#enviado) return;
      const pieza = this.#piezaDeElemento(suceso.elemento);
      if (suceso.tipo === 'senalar') this.#hacer({ tipo: 'senalar', pieza });
      else if (pieza !== null) this.#hacer({ tipo: 'elegir', pieza });
    });
  }

  #mandar(mando: HTMLElement): void {
    const { recorrido, quitadas } = this.#estado;
    const { mando: orden = '', piezaDelMando: pieza = '', parada } = mando.dataset;
    switch (orden) {
      case 'todo':
        this.#hacer({ tipo: 'cerrar' });
        break;
      case 'abrir':
        this.#abrir(pieza);
        break;
      case 'quitar':
        this.#hacer({ tipo: quitadas.includes(pieza) ? 'reponer' : 'quitar', pieza });
        break;
      case 'reponer':
        this.#hacer({ tipo: 'reponer', pieza: null });
        break;
      case 'parada': {
        const id = mando.closest<HTMLElement>('.hilo')?.dataset['recorrido'] ?? null;
        const paso = Number(parada);
        // Tocar la parada en la que ya se está es dejar el hilo.
        if (recorrido?.id === id && recorrido.paso === paso)
          this.#hacer({ tipo: 'recorrer', recorrido: null });
        else this.#hacer({ tipo: 'recorrer', recorrido: id }, { tipo: 'paso', paso });
        break;
      }
      case 'caso': {
        const id = mando.dataset['recorrido'] ?? null;
        this.#hacer({ tipo: 'recorrer', recorrido: id });
        // El texto que se ha tocado deja de verse. Se sigue desde el primer número, también con las flechas.
        this.#hiloDe(id)?.querySelector<HTMLElement>('[data-mando="parada"]')?.focus({ preventScroll: true });
        break;
      }
      default:
        break;
    }
  }

  #hiloDe(recorrido: string | null): HTMLElement | null {
    if (recorrido === null) return null;
    return this.querySelector<HTMLElement>(`.hilo[data-recorrido="${CSS.escape(recorrido)}"]`);
  }

  // — Teclado ——————————————————————————————————————————————————————————————————————————

  /** Las flechas llevan de una parada a la siguiente. */
  #seguirElHilo({ key, target }: KeyboardEvent): boolean {
    const parada = target instanceof Element ? target.closest('[data-mando="parada"]')?.closest('li') : null;
    const otra = { ArrowRight: parada?.nextElementSibling, ArrowLeft: parada?.previousElementSibling }[key];
    const numero = otra?.querySelector<HTMLElement>('[data-mando="parada"]');
    if (numero === undefined || numero === null) return false;
    this.#mandar(numero);
    numero.focus({ preventScroll: true });
    return true;
  }

  /** Lo que no se ve no recibe el foco del tabulador, aunque un lector de pantalla pueda leerlo. */
  #alcanzable(ficha: HTMLElement, si: boolean): void {
    for (const uno of ficha.querySelectorAll<HTMLElement>('a, button')) uno.tabIndex = si ? 0 : -1;
  }

  #moverFoco(desde: IdPieza, rumbo: Rumbo): void {
    const montaje = this.#montaje;
    const origen = montaje?.dibujante.cajaDe(desde) ?? null;
    if (montaje === null || origen === null) return;
    const candidatas = this.#aspecto(montaje).tocables.flatMap((id) => {
      const caja = id === desde ? null : montaje.dibujante.cajaDe(id);
      return caja === null ? [] : [{ id, caja }];
    });
    this.#enfocar(vecinaEn(rumbo, origen, candidatas) ?? undefined);
  }

  /** El navegador no sabe por dónde anda la cámara: la página se desplaza aquí, y solo lo que haga falta. */
  #enfocar(id: IdPieza | undefined): void {
    if (id === undefined || this.#montaje === null) return;
    this.#enfocableDe(id)?.focus({ preventScroll: true });
    const caja = this.#montaje.dibujante.cajaDe(id);
    if (caja !== null) asomar(caja);
    this.#deslizarHasta(id);
  }

  #enfocableDe(id: IdPieza): HTMLElement | SVGElement | null {
    return this.#montaje?.dibujante.elementosDe(id)[0] ?? this.#montaje?.capa.elementoDe(id) ?? null;
  }

  /** Hace un botón de cada pieza de la vista. Solo una entra en el orden del tabulador; las flechas llevan al resto. */
  #ponerBotones(): void {
    const montaje = this.#montaje;
    if (montaje === null) return;
    const { dibujante, capa, contexto, fichas } = montaje;
    const { tocables, foco, elegida } = this.#aspecto(montaje);
    capa.colocar(
      tocables.flatMap((id) => {
        const caja = dibujante.elementosDe(id).length > 0 ? null : dibujante.cajaDe(id);
        return caja === null ? [] : [{ id, caja }];
      }),
    );
    const principal = tocables.find((id) => id === foco) ?? tocables[0];
    const puestos = new Set<Element>();
    for (const id of tocables) {
      const boton = this.#enfocableDe(id);
      if (boton === null) continue;
      puestos.add(boton);
      ponerAtributos(boton, {
        role: 'button',
        tabindex: id === principal ? '0' : '-1',
        'aria-label': `${fichas.get(id)?.dataset['numero'] ?? ''}. ${contexto.indice.pieza(id)?.nombre ?? id}`,
        'aria-pressed': String(id === elegida),
      });
    }
    for (const antiguo of this.#botones) if (!puestos.has(antiguo)) ponerAtributos(antiguo, SIN_BOTON);
    this.#botones = puestos;
  }

  // — Lo que rodea al dibujo ———————————————————————————————————————————————————————————

  #pintar(): void {
    const montaje = this.#montaje;
    if (montaje === null) return;
    const { figura, fichas, contexto, dibujante } = montaje;
    const aspecto = this.#aspecto(montaje);
    dibujante.mostrar(aspecto);
    this.#ponerBotones();
    figura.toggleAttribute('data-con-ficha', aspecto.elegida !== null);
    figura.toggleAttribute('data-en-recorrido', aspecto.paso !== null);
    for (const [id, ficha] of fichas) this.#pintarFicha(id, ficha, aspecto, contexto);
    this.#pintarMandos(figura, aspecto);
    const estado = figura.querySelector('.lamina__estado span');
    if (estado !== null) estado.textContent = this.#queSeVe(aspecto, contexto);
  }

  /** Al seguir un hilo, lo que pasa en la parada. Si no, con qué está unida la pieza que se mira. */
  #queSeVe(aspecto: Aspecto, { anatomia, indice }: Montaje['contexto']): string {
    const { paso } = aspecto;
    const recorrido = anatomia.recorridos.find(({ id }) => id === paso?.recorrido);
    return recorrido?.pasos[paso?.numero ?? 0]?.texto ?? decirEstado(aspecto, anatomia, indice);
  }

  #pintarFicha(id: IdPieza, ficha: HTMLElement, aspecto: Aspecto, { indice }: Montaje['contexto']): void {
    const quitada = aspecto.quitadas.has(id);
    const elegida = aspecto.elegida === id;
    if (ficha.hasAttribute('data-elegida') !== elegida) this.#alcanzable(ficha, elegida);
    ponerAtributos(ficha, marcasDePieza(aspecto, id));
    ficha.querySelector('[data-mando="quitar"]')?.setAttribute('aria-pressed', String(quitada));
    const abrir = ficha.querySelector<HTMLButtonElement>('[data-mando="abrir"]');
    if (abrir !== null) abrir.disabled = id === aspecto.vista;
    for (const vinculo of ficha.querySelectorAll<HTMLElement>('.vinculo-en-ficha[data-relacion]')) {
      ponerAtributos(vinculo, marcasDeRelacion(aspecto, Number(vinculo.dataset['relacion'])));
    }
    // Quien acaba de preguntar «¿y si no estuviera?» mira la ficha: la respuesta se escribe también allí.
    const consecuencia = ficha.querySelector<HTMLElement>('.ficha__consecuencia');
    if (consecuencia === null) return;
    consecuencia.hidden = !quitada;
    if (quitada) consecuencia.textContent = decirConsecuencias(aspecto, indice);
  }

  #pintarMandos(figura: HTMLElement, { quitadas, paso }: Aspecto): void {
    const reponer = figura.querySelector<HTMLElement>('[data-mando="reponer"]');
    if (reponer !== null) reponer.hidden = quitadas.size === 0;
    for (const hilo of figura.querySelectorAll<HTMLElement>('.hilo')) {
      const activo = hilo.dataset['recorrido'] === paso?.recorrido;
      hilo.querySelectorAll<HTMLElement>('[data-mando="parada"]').forEach((numero, i) => {
        const actual = activo && i === paso?.numero;
        ponerAtributos(numero, {
          'aria-current': actual ? 'step' : undefined,
          tabindex: actual || (!activo && i === 0) ? '0' : '-1',
        });
      });
    }
  }
}

if (customElements.get('anatomia-viva') === undefined) customElements.define('anatomia-viva', AnatomiaViva);

declare global {
  interface HTMLElementTagNameMap {
    'anatomia-viva': AnatomiaViva;
  }
}
