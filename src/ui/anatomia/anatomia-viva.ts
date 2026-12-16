/**
 * `<anatomia-viva>`: convierte una lámina pintada al construir en un instrumento.
 *
 * No trae datos propios: lee la anatomía de la leyenda que ya está en el HTML (fichas, vínculos y
 * recorridos) y las piezas del dibujo por su `data-pieza`, así que sirve igual sobre un SVG, sobre
 * código coloreado o sobre una tabla. Todo lo que decide está en `#dominio/anatomia/exploracion.ts`;
 * aquí solo se traducen gestos a ese estado y el estado a atributos que la hoja de estilos dibuja.
 */
import { indexarAnatomia } from '#dominio/anatomia/anatomia.ts';
import type {
  Anatomia,
  IndiceDeAnatomia,
  PasoDeRecorrido,
  Pieza,
  Recorrido,
} from '#dominio/anatomia/anatomia.ts';
import { EXPLORACION_INICIAL, explorar, legibles, vinculosALaVista } from '#dominio/anatomia/exploracion.ts';
import type { Exploracion, Gesto } from '#dominio/anatomia/exploracion.ts';
import type { Caja } from '#dominio/anatomia/geometria.ts';
import { vecinaEn } from '#dominio/anatomia/navegacion.ts';
import type { Rumbo } from '#dominio/anatomia/navegacion.ts';
import { caidasSin } from '#dominio/anatomia/quitar.ts';
import type { CausaDeCaida } from '#dominio/anatomia/quitar.ts';
import { LECTURAS, TIPOS_DE_RELACION } from '#dominio/anatomia/relacion.ts';
import type { Relacion, TipoDeRelacion } from '#dominio/anatomia/relacion.ts';
import { CATEGORIAS_EPISTEMICAS } from '#dominio/epistemologia/categoria.ts';
import type { CategoriaEpistemica } from '#dominio/epistemologia/categoria.ts';
import type { IdLamina } from '#dominio/compartido/identificadores.ts';
import { canal } from '../armazon/canal.ts';
import { Movil, prefiereMenosMovimiento } from '../movimiento/movil.ts';

/** Ningún rótulo se enseña si en pantalla mediría menos. */
const LETRA_MINIMA = 11;
/** Aire alrededor de una pieza abierta, en fracciones de su tamaño. */
const MARGEN_DE_CAMARA = 0.06;
/** Píxeles que se dejan a la izquierda de una pieza abierta más ancha que la pantalla. */
const AIRE_AL_DESLIZAR = 8;

const RUMBOS: Readonly<Record<string, Rumbo>> = {
  ArrowUp: 'arriba',
  ArrowDown: 'abajo',
  ArrowLeft: 'izquierda',
  ArrowRight: 'derecha',
};

const esTipo = (texto: string | undefined): texto is TipoDeRelacion =>
  TIPOS_DE_RELACION.some((tipo) => tipo === texto);
const esIdLamina = (texto: string | undefined): texto is IdLamina => texto?.startsWith('lam-') === true;
const esCategoria = (texto: string | undefined): texto is CategoriaEpistemica =>
  CATEGORIAS_EPISTEMICAS.some((categoria) => categoria === texto);
const textoDe = (raiz: Element, selector: string): string =>
  raiz.querySelector(selector)?.textContent.trim() ?? '';

/** La anatomía, tal como la escribió la leyenda. */
function leerAnatomia(raiz: Element): Anatomia {
  const piezas = [...raiz.querySelectorAll<HTMLElement>('.ficha[data-pieza]')].flatMap((ficha): Pieza[] => {
    const { pieza: id, padre = '' } = ficha.dataset;
    const categoria = ficha.querySelector<HTMLElement>('.ficha__clase')?.dataset['categoria'];
    if (id === undefined || !esCategoria(categoria)) return [];
    return [
      {
        id,
        padre: padre === '' ? null : padre,
        nombre: textoDe(ficha, '.ficha__nombre'),
        categoria,
        queEs: textoDe(ficha, '.ficha__que-es'),
        porQue: textoDe(ficha, '.ficha__por-que'),
      },
    ];
  });
  const relaciones = new Map<string, Relacion>();
  for (const elemento of raiz.querySelectorAll<HTMLElement>('.vinculo-en-ficha[data-relacion]')) {
    const { relacion: numero = '', tipo, desde, hacia, enLamina, matiz, grupo, minimo } = elemento.dataset;
    if (relaciones.has(numero) || !esTipo(tipo) || desde === undefined || hacia === undefined) continue;
    relaciones.set(numero, {
      tipo,
      desde,
      hacia,
      explicacion: textoDe(elemento, '.vinculo-en-ficha__explicacion'),
      ...(esIdLamina(enLamina) ? { enLamina } : {}),
      ...(matiz === undefined ? {} : { matiz }),
      ...(grupo === undefined ? {} : { quorum: { grupo, minimo: Number(minimo) } }),
    });
  }
  const recorridos = [...raiz.querySelectorAll<HTMLElement>('.recorrido[data-recorrido]')].flatMap(
    (recorrido): Recorrido[] => {
      const pasos = [...recorrido.querySelectorAll<HTMLElement>('li[data-pieza]')].map(
        (paso): PasoDeRecorrido => ({ pieza: paso.dataset['pieza'] ?? '', texto: paso.textContent.trim() }),
      );
      const [primero, segundo, ...resto] = pasos;
      const id = recorrido.dataset['recorrido'];
      if (id === undefined || primero === undefined || segundo === undefined) return [];
      return [{ id, titulo: textoDe(recorrido, '.recorrido__titulo'), pasos: [primero, segundo, ...resto] }];
    },
  );
  const ordenadas = [...relaciones.entries()].sort(([a], [b]) => Number(a) - Number(b)).map(([, r]) => r);
  return { piezas, relaciones: ordenadas, recorridos };
}

const cajaDeRect = ({ x, y, width, height }: DOMRect): Caja => ({ x, y, ancho: width, alto: height });

function cajaDeDatos(elemento: Element | undefined): Caja | null {
  const [x = NaN, y = NaN, ancho = NaN, alto = NaN] = (elemento?.getAttribute('data-caja') ?? '')
    .split(' ')
    .map(Number);
  return [x, y, ancho, alto].every(Number.isFinite) ? { x, y, ancho, alto } : null;
}

function alternar(elemento: Element, atributo: string, presente: boolean, valor = ''): void {
  if (presente) elemento.setAttribute(atributo, valor);
  else elemento.removeAttribute(atributo);
}

export class AnatomiaViva extends HTMLElement {
  #anatomia: Anatomia = { piezas: [], relaciones: [], recorridos: [] };
  #indice: IndiceDeAnatomia = indexarAnatomia(this.#anatomia);
  #estado: Exploracion = EXPLORACION_INICIAL;
  #lamina = '';
  #dibujo: HTMLElement | null = null;
  #figura: HTMLElement | null = null;
  #svg: SVGSVGElement | null = null;
  #camara: Movil | null = null;
  /** Vista que enseña la cámara; `undefined` hasta colocarla por primera vez. */
  #vistaDeLaCamara: string | null | undefined = undefined;
  readonly #piezas = new Map<string, Element[]>();
  readonly #fichas = new Map<string, HTMLElement>();
  #enviado: string | null = null;
  #moviendo = 0;
  #iniciada = false;

  connectedCallback(): void {
    if (this.#iniciada) return;
    this.#iniciada = true;
    const figura = this.querySelector<HTMLElement>('.lamina');
    const dibujo = this.querySelector<HTMLElement>('.lamina__dibujo');
    if (figura === null || dibujo === null) return;
    this.#figura = figura;
    this.#dibujo = dibujo;
    this.#lamina = this.dataset['lamina'] ?? '';
    this.#anatomia = leerAnatomia(figura);
    this.#indice = indexarAnatomia(this.#anatomia);
    for (const elemento of dibujo.querySelectorAll('[data-pieza]')) {
      const id = elemento.getAttribute('data-pieza') ?? '';
      this.#piezas.set(id, [...(this.#piezas.get(id) ?? []), elemento]);
    }
    for (const ficha of figura.querySelectorAll<HTMLElement>('.ficha[data-pieza]')) {
      this.#fichas.set(ficha.dataset['pieza'] ?? '', ficha);
    }
    this.#svg = dibujo.querySelector<SVGSVGElement>('svg.dibujo');
    const camara = this.#svg?.querySelector<SVGGElement>('.dibujo__camara');
    if (camara !== null && camara !== undefined) this.#camara = new Movil(camara);
    this.#svg?.setAttribute('role', 'group');
    figura.setAttribute('data-viva', '');
    this.#escuchar(figura, dibujo);

    const inicial = this.#piezaDelAncla() ?? this.dataset['piezaInicial'];
    if (inicial !== undefined && this.#indice.pieza(inicial) !== null)
      this.#hacer({ tipo: 'elegir', pieza: inicial });
    const recorrido = this.dataset['recorridoInicial'];
    if (recorrido !== undefined) this.#hacer({ tipo: 'recorrer', recorrido });
    this.#pintar();
    new ResizeObserver(() => {
      this.#legibilidad(this.#camara?.postura.escala ?? 1);
    }).observe(dibujo);
  }

  // — Gestos ———————————————————————————————————————————————————————————————————————————

  #hacer(gesto: Gesto): void {
    const antes = this.#estado;
    const focoEnDibujo = this.#dibujo?.contains(document.activeElement) === true;
    this.#estado = explorar(antes, gesto, this.#anatomia, this.#indice);
    if (this.#estado === antes) return;
    this.#pintar();
    if (this.#estado.vista !== antes.vista && focoEnDibujo) {
      const primera = legibles(this.#estado, this.#indice)[0];
      if (primera !== undefined) this.#enfocarPieza(primera);
    }
    const { senalada, elegida } = this.#estado;
    if (senalada !== antes.senalada) this.#enviar('senalar', senalada);
    if (elegida !== antes.elegida && elegida !== null) this.#enviar('abrir', elegida);
    if (elegida !== antes.elegida) {
      this.#anclar(elegida);
      this.#figura?.querySelector('.lamina__leyenda')?.scrollTo({ top: 0 });
      requestAnimationFrame(() => {
        this.#descubrirElegida();
      });
    }
  }

  #enviar(tipo: 'senalar' | 'abrir', pieza: string | null): void {
    const elemento = pieza === null ? null : (`pieza:${this.#lamina}#${pieza}` as const);
    this.#enviado = elemento;
    if (tipo === 'senalar') canal.enviar({ tipo, elemento });
    else if (elemento !== null) canal.enviar({ tipo, elemento });
  }

  /** La pieza que lleva al principio de una línea de lámina de otro sitio; o esta, de su propio sitio. */
  #piezaDeElemento(elemento: string | null): string | null {
    const prefijo = `pieza:${this.#lamina}#`;
    return elemento?.startsWith(prefijo) === true ? elemento.slice(prefijo.length) : null;
  }

  #piezaDelAncla(): string | undefined {
    if (this.dataset['modo'] !== 'pagina') return undefined;
    const ancla = decodeURIComponent(location.hash.slice(1));
    return ancla === '' ? undefined : ancla;
  }

  #anclar(pieza: string | null): void {
    if (this.dataset['modo'] !== 'pagina') return;
    const destino = pieza === null ? location.pathname + location.search : `#${pieza}`;
    history.replaceState(history.state, '', destino);
  }

  /**
   * La pieza más honda bajo el puntero que el lector puede leer: una de las que forman la vista, o una
   * de dentro de ellas cuyo nombre ya se lee en pantalla. Así, lo que se ve con su nombre se toca.
   */
  #piezaBajo(objetivo: EventTarget | null): string | null {
    const vistas = new Set(legibles(this.#estado, this.#indice));
    let actual = objetivo instanceof Element ? objetivo.closest('[data-pieza]') : null;
    while (actual !== null && this.#dibujo?.contains(actual) === true) {
      const id = actual.getAttribute('data-pieza') ?? '';
      if (vistas.has(id) || (this.#dentroDeLaVista(id) && this.#nombreLegible(id))) return id;
      actual = actual.parentElement?.closest('[data-pieza]') ?? null;
    }
    return null;
  }

  #dentroDeLaVista(id: string): boolean {
    const { vista } = this.#estado;
    return vista === null || this.#indice.ancestros(id).some((ancestro) => ancestro.id === vista);
  }

  #rotuloDe(id: string): Element | null {
    return this.#svg?.querySelector(`.rotulo--nombre[data-para="${CSS.escape(id)}"]`) ?? null;
  }

  #nombreLegible(id: string): boolean {
    const rotulo = this.#rotuloDe(id);
    return rotulo !== null && !rotulo.hasAttribute('data-ilegible');
  }

  #activar(pieza: string): void {
    const { elegida } = this.#estado;
    if (pieza === elegida) this.#abrir(pieza);
    else this.#hacer({ tipo: 'elegir', pieza });
  }

  #abrir(pieza: string): void {
    if (this.#indice.partes(pieza).length > 0) {
      this.#hacer({ tipo: 'abrir', pieza });
      return;
    }
    const otra = this.#fichas.get(pieza)?.dataset['abre'];
    if (otra !== undefined) location.assign(otra);
  }

  #escuchar(figura: HTMLElement, dibujo: HTMLElement): void {
    dibujo.addEventListener('pointerover', (evento) => {
      if (evento.pointerType === 'mouse')
        this.#hacer({ tipo: 'senalar', pieza: this.#piezaBajo(evento.target) });
    });
    dibujo.addEventListener('pointerleave', () => {
      if (!dibujo.contains(document.activeElement)) this.#hacer({ tipo: 'senalar', pieza: null });
    });
    dibujo.addEventListener('focusin', (evento) => {
      this.#hacer({ tipo: 'senalar', pieza: this.#piezaBajo(evento.target) });
    });
    dibujo.addEventListener('click', (evento) => {
      const pieza = this.#piezaBajo(evento.target);
      if (pieza !== null) this.#activar(pieza);
      else if (this.#estado.elegida !== null) this.#hacer({ tipo: 'elegir', pieza: null });
    });
    dibujo.addEventListener('keydown', (evento) => {
      const pieza = this.#piezaBajo(evento.target);
      const rumbo = RUMBOS[evento.key];
      if (rumbo !== undefined && pieza !== null) {
        evento.preventDefault();
        this.#moverFoco(pieza, rumbo);
      } else if ((evento.key === 'Enter' || evento.key === ' ') && pieza !== null) {
        evento.preventDefault();
        this.#activar(pieza);
      } else if (evento.key === 'Escape') this.#escapar(evento);
    });
    figura.addEventListener('keydown', (evento) => {
      if (evento.key === 'Escape' && !dibujo.contains(evento.target instanceof Node ? evento.target : null)) {
        this.#escapar(evento);
      }
    });
    figura.addEventListener('click', (evento) => {
      const objetivo = evento.target instanceof Element ? evento.target : null;
      const enlace = objetivo?.closest<HTMLElement>('[data-ir]');
      const ir = enlace?.dataset['ir'];
      if (ir !== undefined) {
        evento.preventDefault();
        this.#hacer({ tipo: 'elegir', pieza: ir });
        this.#enfocarPieza(ir);
        return;
      }
      const mando = objetivo?.closest<HTMLElement>('[data-mando]');
      if (mando !== null && mando !== undefined) {
        this.#mandar(mando);
        return;
      }
      const titulo = objetivo?.closest<HTMLElement>('.ficha__titulo');
      const ficha = titulo?.closest<HTMLElement>('.ficha');
      if (ficha !== null && ficha !== undefined && !figura.hasAttribute('data-con-ficha')) {
        this.#hacer({ tipo: 'elegir', pieza: ficha.dataset['pieza'] ?? '' });
      }
    });
    figura.addEventListener('change', (evento) => {
      const casilla = evento.target instanceof HTMLInputElement ? evento.target : null;
      const verbo = casilla?.dataset['verbo'];
      if (casilla !== null && esTipo(verbo))
        this.#hacer({ tipo: 'mostrar', verbo, visible: casilla.checked });
    });
    window.addEventListener('hashchange', () => {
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
    this.#arrastrarHoja(figura);
  }

  #escapar(evento: KeyboardEvent): void {
    if (this.#estado.elegida !== null) this.#hacer({ tipo: 'elegir', pieza: null });
    else if (this.#estado.vista !== null) this.#hacer({ tipo: 'salir' });
    else return;
    evento.preventDefault();
  }

  #mandar(mando: HTMLElement): void {
    const pieza = mando.dataset['piezaDelMando'];
    const { recorrido, quitadas } = this.#estado;
    switch (mando.dataset['mando'] ?? '') {
      case 'salir':
        this.#hacer({ tipo: 'salir' });
        break;
      case 'cerrar':
        this.#hacer({ tipo: 'elegir', pieza: null });
        break;
      case 'abrir':
        if (pieza !== undefined) this.#abrir(pieza);
        break;
      case 'quitar':
        if (pieza !== undefined) {
          this.#hacer(quitadas.includes(pieza) ? { tipo: 'reponer', pieza } : { tipo: 'quitar', pieza });
        }
        break;
      case 'reponer':
        this.#hacer({ tipo: 'reponer', pieza: null });
        break;
      case 'recorrer': {
        const id = mando.dataset['recorrido'] ?? null;
        this.#hacer({ tipo: 'recorrer', recorrido: recorrido?.id === id ? null : id });
        break;
      }
      case 'anterior':
      case 'siguiente':
        if (recorrido !== null) {
          this.#hacer({
            tipo: 'paso',
            paso: recorrido.paso + (mando.dataset['mando'] === 'anterior' ? -1 : 1),
          });
        }
        break;
      case 'terminar':
        this.#hacer({ tipo: 'recorrer', recorrido: null });
        break;
      default:
        break;
    }
  }

  #moverFoco(desde: string, rumbo: Rumbo): void {
    const caja = (id: string): Caja | null => {
      const elemento = this.#piezas.get(id)?.[0];
      return elemento === undefined ? null : cajaDeRect(elemento.getBoundingClientRect());
    };
    const origen = caja(desde);
    if (origen === null) return;
    const candidatas = legibles(this.#estado, this.#indice).flatMap((id) => {
      const suya = id === desde ? null : caja(id);
      return suya === null ? [] : [{ id, caja: suya }];
    });
    const destino = vecinaEn(rumbo, origen, candidatas);
    if (destino !== null) this.#enfocarPieza(destino);
  }

  #enfocarPieza(id: string): void {
    const elemento = this.#piezas.get(id)?.[0];
    if (elemento instanceof HTMLElement || elemento instanceof SVGElement)
      elemento.focus({ preventScroll: true });
  }

  // — Dibujo del estado ———————————————————————————————————————————————————————————————

  #nombre(id: string): string {
    return this.#indice.pieza(id)?.nombre ?? id;
  }

  #pintar(): void {
    const figura = this.#figura;
    if (figura === null) return;
    const { estado, indice } = { estado: this.#estado, indice: this.#indice };
    const visibles = new Set(legibles(estado, indice));
    const foco = estado.elegida ?? estado.senalada;
    // Una pieza honda se señala desde la vista de su contenedor: sus vínculos se trazaron para esa vista.
    const vistaDelFoco =
      foco === null || foco === estado.vista || visibles.has(foco)
        ? estado.vista
        : (indice.pieza(foco)?.padre ?? null);
    const aLaVista = vinculosALaVista({ ...estado, vista: vistaDelFoco }, indice);
    const relacionadas = new Set(
      aLaVista.flatMap(({ extremo }) =>
        extremo.tipo === 'pieza' || extremo.tipo === 'dentro' ? [extremo.id] : [],
      ),
    );
    const caidas = caidasSin(indice, estado.quitadas);
    const enfocable = foco !== null && visibles.has(foco) ? foco : ([...visibles][0] ?? null);

    for (const [id, elementos] of this.#piezas) {
      const visible = visibles.has(id);
      const marca = id === foco ? 'foco' : relacionadas.has(id) ? 'relacionada' : null;
      for (const elemento of elementos) {
        alternar(elemento, 'data-estado', marca !== null, marca ?? '');
        alternar(elemento, 'data-abierta', id === estado.vista);
        alternar(elemento, 'data-quitada', estado.quitadas.includes(id));
        alternar(elemento, 'data-caida', caidas.has(id));
        alternar(elemento, 'tabindex', visible, id === enfocable ? '0' : '-1');
        alternar(elemento, 'role', visible, 'button');
        const numero = this.#fichas.get(id)?.dataset['numero'] ?? '';
        alternar(elemento, 'aria-label', visible, `${numero}. ${this.#nombre(id)}`);
        alternar(elemento, 'aria-pressed', visible, String(id === estado.elegida));
      }
    }
    for (const [id, ficha] of this.#fichas) {
      alternar(ficha, 'data-elegida', id === estado.elegida);
      alternar(ficha, 'data-estado', id === foco, 'foco');
      alternar(ficha, 'data-quitada', estado.quitadas.includes(id));
      alternar(ficha, 'data-caida', caidas.has(id));
      ficha
        .querySelector('[data-mando="quitar"]')
        ?.setAttribute('aria-pressed', String(estado.quitadas.includes(id)));
      const abrir = ficha.querySelector<HTMLButtonElement>('[data-mando="abrir"]');
      if (abrir !== null) abrir.disabled = id === estado.vista;
    }
    alternar(figura, 'data-con-ficha', estado.elegida !== null);
    alternar(figura, 'data-en-recorrido', estado.recorrido !== null);
    if (this.#svg !== null) {
      alternar(this.#svg, 'data-foco', foco !== null);
      alternar(this.#svg, 'data-vista-abierta', estado.vista !== null);
      for (const vinculo of this.#svg.querySelectorAll<SVGGElement>('.vinculo')) {
        const { vista = '', focos = '', tipo } = vinculo.dataset;
        const ver =
          foco !== null &&
          vista === (vistaDelFoco ?? '') &&
          focos.split(' ').includes(foco) &&
          esTipo(tipo) &&
          !estado.ocultos.includes(tipo);
        alternar(vinculo, 'data-visible', ver);
      }
    }
    this.#pintarMandos(figura);
    this.#contar(figura, foco, caidas);
    this.#moverCamara();
  }

  #pintarMandos(figura: HTMLElement): void {
    const { vista, quitadas, recorrido } = this.#estado;
    const salir = figura.querySelector<HTMLButtonElement>('[data-mando="salir"]');
    if (salir !== null) {
      salir.hidden = vista === null;
      const padre = vista === null ? null : (this.#indice.pieza(vista)?.padre ?? null);
      salir.textContent = padre === null ? 'Volver al dibujo entero' : `Volver a «${this.#nombre(padre)}»`;
    }
    const reponer = figura.querySelector<HTMLButtonElement>('[data-mando="reponer"]');
    if (reponer !== null) reponer.hidden = quitadas.length === 0;
    for (const boton of figura.querySelectorAll<HTMLButtonElement>('[data-mando="recorrer"]')) {
      boton.setAttribute('aria-pressed', String(boton.dataset['recorrido'] === recorrido?.id));
    }
    const panel = figura.querySelector<HTMLElement>('.lamina__paso');
    if (panel === null) return;
    panel.hidden = recorrido === null;
    if (recorrido === null) return;
    const pasos = figura.querySelectorAll(
      `.recorrido[data-recorrido="${CSS.escape(recorrido.id)}"] li[data-pieza]`,
    );
    const texto = panel.querySelector('.lamina__paso-texto');
    if (texto !== null) texto.innerHTML = pasos[recorrido.paso]?.innerHTML ?? '';
    const numero = panel.querySelector('.lamina__paso-numero');
    if (numero !== null) numero.textContent = `Paso ${String(recorrido.paso + 1)} de ${String(pasos.length)}`;
    const [anterior, siguiente] = ['anterior', 'siguiente'].map((cual) =>
      panel.querySelector<HTMLButtonElement>(`[data-mando="${cual}"]`),
    );
    if (anterior !== null && anterior !== undefined) anterior.disabled = recorrido.paso === 0;
    if (siguiente !== null && siguiente !== undefined)
      siguiente.disabled = recorrido.paso >= pasos.length - 1;
  }

  /** Lo que el lector tiene delante, dicho con palabras: lo lee también quien no ve el dibujo. */
  #contar(figura: HTMLElement, foco: string | null, caidas: ReadonlyMap<string, CausaDeCaida>): void {
    const estado = figura.querySelector('.lamina__estado');
    if (estado === null) return;
    const frases: string[] = [];
    if (foco !== null) {
      const vinculos = this.#indice
        .vinculos(foco)
        .filter(({ lamina }) => lamina === null)
        .map(({ relacion, otra, sentido }) => {
          const lectura = LECTURAS[relacion.tipo];
          return `${sentido === 'sale' ? lectura.directa : lectura.inversa} «${this.#nombre(otra)}»`;
        });
      frases.push(
        vinculos.length === 0
          ? `«${this.#nombre(foco)}» no se relaciona con nada más en esta lámina.`
          : `«${this.#nombre(foco)}» ${vinculos.join('; ')}.`,
      );
    }
    if (this.#estado.quitadas.length > 0) frases.push(this.#consecuencias(caidas));
    estado.textContent = frases.join(' ');
    // Quien acaba de pulsar «¿Y si no estuviera?» mira la ficha: la respuesta se escribe también allí.
    for (const [id, ficha] of this.#fichas) {
      const consecuencia = ficha.querySelector<HTMLElement>('.ficha__consecuencia');
      if (consecuencia === null) continue;
      const quitada = this.#estado.quitadas.includes(id);
      consecuencia.hidden = !quitada;
      if (quitada) consecuencia.textContent = this.#consecuencias(caidas);
    }
  }

  #consecuencias(caidas: ReadonlyMap<string, CausaDeCaida>): string {
    const quitadas = this.#estado.quitadas.map((id) => `«${this.#nombre(id)}»`).join(', ');
    const motivos = [...caidas].map(([id, causa]) => `«${this.#nombre(id)}» ${this.#porQueCae(causa)}`);
    return motivos.length === 0
      ? `Sin ${quitadas} no cae nada más.`
      : `Sin ${quitadas} cae también: ${motivos.join('; ')}.`;
  }

  #porQueCae(causa: CausaDeCaida): string {
    switch (causa.tipo) {
      case 'parte':
        return `(es parte de «${this.#nombre(causa.de)}»)`;
      case 'necesita':
        return `(necesita a «${this.#nombre(causa.de)}»)`;
      case 'quorum':
        return `(de su grupo «${causa.grupo}» quedan ${String(causa.miembros - causa.perdidos.length)} de ${String(causa.miembros)}, y necesita ${String(causa.minimo)})`;
    }
  }

  // — Cámara —————————————————————————————————————————————————————————————————————————

  #moverCamara(): void {
    const { vista } = this.#estado;
    const svg = this.#svg;
    const camara = this.#camara;
    const dibujo = this.#dibujo;
    if (svg === null || camara === null || dibujo === null || vista === this.#vistaDeLaCamara) return;
    const ancho = Number(svg.dataset['ancho']);
    const alto = Number(svg.dataset['alto']);
    const caja = vista === null ? null : cajaDeDatos(this.#piezas.get(vista)?.[0]);
    // Abrir una pieza nunca aleja el dibujo: si ya cabe entera, solo se centra.
    const escala =
      caja === null
        ? 1
        : Math.max(
            1,
            Math.min(
              ancho / (caja.ancho * (1 + 2 * MARGEN_DE_CAMARA)),
              alto / (caja.alto * (1 + 2 * MARGEN_DE_CAMARA)),
            ),
          );
    // La pieza va al centro, pero el dibujo nunca deja ver lo que hay más allá de sus bordes.
    const encajar = (centrado: number, lado: number): number =>
      Math.min(0, Math.max(lado - escala * lado, centrado));
    const destino =
      caja === null
        ? { x: 0, y: 0, escala: 1 }
        : {
            x: encajar(ancho / 2 - escala * (caja.x + caja.ancho / 2), ancho),
            y: encajar(alto / 2 - escala * (caja.y + caja.alto / 2), alto),
            escala,
          };
    const primera = this.#vistaDeLaCamara === undefined;
    this.#vistaDeLaCamara = vista;
    this.#ensanchar(vista, escala, primera ? null : (caja?.ancho ?? ancho));
    if (primera) {
      // Al llegar, la cámara ya está donde debe: nada viaja.
      camara.fijar(destino);
      svg.style.setProperty('--zoom', String(escala));
      this.#legibilidad(escala);
      return;
    }
    this.#legibilidad(Math.min(camara.postura.escala, escala));
    const turno = ++this.#moviendo;
    const seguir = (): void => {
      if (turno !== this.#moviendo) return;
      svg.style.setProperty('--zoom', String(camara.postura.escala));
      requestAnimationFrame(seguir);
    };
    requestAnimationFrame(seguir);
    void camara.hacia(destino).then(() => {
      if (turno !== this.#moviendo) return;
      this.#moviendo += 1;
      svg.style.setProperty('--zoom', String(escala));
      this.#legibilidad(escala);
      this.#descubrirElegida();
    });
  }

  /**
   * En una pantalla estrecha, la pieza abierta se acerca ensanchando el dibujo, que se desliza de lado:
   * sus partes tienen que poder leerse. El cambio de anchura no se nota de golpe, porque la cámara lo
   * compensa al instante y luego viaja hasta su sitio.
   */
  #ensanchar(vista: string | null, escala: number, anchoDeLaPieza: number | null): void {
    const svg = this.#svg;
    const camara = this.#camara;
    const dibujo = this.#dibujo;
    if (svg === null || camara === null || dibujo === null) return;
    const ancho = Number(svg.dataset['ancho']);
    const antes = svg.getBoundingClientRect().width;
    const desplazado = dibujo.scrollLeft;
    dibujo.style.setProperty('--ancho-minimo', `${String(this.#anchoParaLeer(vista, escala))}px`);
    const despues = svg.getBoundingClientRect().width;
    if (antes > 0 && despues > 0 && Math.abs(despues - antes) > 0.5) {
      const factor = antes / despues;
      const { x, y, escala: actual } = camara.postura;
      camara.fijar({
        x: x * factor + (ancho / despues) * (dibujo.scrollLeft - desplazado),
        y: y * factor,
        escala: actual * factor,
      });
      svg.style.setProperty('--zoom', String(actual * factor));
    }
    if (anchoDeLaPieza === null) return;
    // La cámara deja la pieza en medio del dibujo. Si cabe, se centra; si no, se ve su comienzo, que es
    // donde está su nombre.
    const pieza = (despues / ancho) * escala * anchoDeLaPieza;
    const visible = dibujo.clientWidth;
    const izquierda =
      pieza + 2 * AIRE_AL_DESLIZAR <= visible
        ? (despues - visible) / 2
        : (despues - pieza) / 2 - AIRE_AL_DESLIZAR;
    dibujo.scrollTo({
      left: Math.max(0, izquierda),
      behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth',
    });
  }

  /**
   * Anchura a la que se leen, con la cámara a `escala`, los nombres de las piezas que forman la vista y
   * los verbos de sus vínculos.
   */
  #anchoParaLeer(vista: string | null, escala: number): number {
    const svg = this.#svg;
    if (svg === null) return 0;
    const ancho = Number(svg.dataset['ancho']);
    const rotulos = [
      ...this.#indice.partes(vista).flatMap(({ id }) => this.#rotuloDe(id) ?? []),
      ...svg.querySelectorAll(`.vinculo[data-vista="${CSS.escape(vista ?? '')}"] .rotulo`),
    ];
    const cuerpos = rotulos.flatMap((rotulo) => {
      const cuerpo = Number(rotulo.getAttribute('data-cuerpo'));
      return cuerpo > 0 ? [cuerpo] : [];
    });
    if (cuerpos.length === 0 || !(ancho > 0)) return 0;
    return Math.ceil((LETRA_MINIMA * ancho) / (Math.min(...cuerpos) * escala));
  }

  /** Esconde los rótulos que con este acercamiento medirían menos de `LETRA_MINIMA` píxeles. */
  #legibilidad(escala: number): void {
    const svg = this.#svg;
    if (svg === null) return;
    const porUnidad = (svg.getBoundingClientRect().width / Number(svg.dataset['ancho'])) * escala;
    for (const rotulo of svg.querySelectorAll('[data-cuerpo]')) {
      alternar(
        rotulo,
        'data-ilegible',
        Number(rotulo.getAttribute('data-cuerpo')) * porUnidad < LETRA_MINIMA - 0.005,
      );
    }
  }

  // — Hoja de las fichas en pantallas estrechas ————————————————————————————————————————

  #arrastrarHoja(figura: HTMLElement): void {
    const asa = figura.querySelector<HTMLElement>('[data-asa]');
    if (asa === null) return;
    asa.addEventListener('pointerdown', (inicio) => {
      if (inicio.target instanceof Element && inicio.target.closest('button') !== null) return;
      asa.setPointerCapture(inicio.pointerId);
      const mover = (evento: PointerEvent): void => {
        const alto = Math.min(0.85, Math.max(0.2, 1 - evento.clientY / innerHeight));
        figura.style.setProperty('--alto-hoja', `${String(Math.round(alto * 100))}dvh`);
      };
      const soltar = (evento: PointerEvent): void => {
        asa.removeEventListener('pointermove', mover);
        asa.removeEventListener('pointerup', soltar);
        if (1 - evento.clientY / innerHeight < 0.15) this.#hacer({ tipo: 'elegir', pieza: null });
        this.#descubrirElegida();
      };
      asa.addEventListener('pointermove', mover);
      asa.addEventListener('pointerup', soltar);
    });
  }

  /** Lo que sube desde abajo (la ficha o el paso de un recorrido) nunca tapa la pieza elegida. */
  #descubrirElegida(): void {
    const { elegida } = this.#estado;
    const pieza = elegida === null ? undefined : this.#piezas.get(elegida)?.[0];
    const tapas = [...(this.#figura?.querySelectorAll<HTMLElement>('.lamina__leyenda, .lamina__paso') ?? [])];
    const tapa = tapas.find((una) => !una.hidden && getComputedStyle(una).position === 'fixed');
    if (pieza === undefined || tapa === undefined) return;
    const libre = tapa.getBoundingClientRect().top;
    const { top, bottom } = pieza.getBoundingClientRect();
    const subir = bottom > libre - 8 ? Math.min(bottom - libre + 8, top - 8) : 0;
    if (subir > 0) window.scrollBy({ top: subir, behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth' });
  }
}

if (customElements.get('anatomia-viva') === undefined) customElements.define('anatomia-viva', AnatomiaViva);
