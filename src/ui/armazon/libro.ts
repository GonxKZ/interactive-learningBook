/**
 * Pasar las páginas. El texto ya viene compuesto en columnas del tamaño de una página, así que aquí solo se
 * cuenta cuántas han salido, se lleva la tira a la que toca y se dobla la hoja entre una y otra.
 *
 * Avisos, en el elemento del libro:
 *   libro:antes-de-repartir  lo que mida según la página se acomoda ahora: después, cada cambio obliga a colocarlo otra vez
 *   libro:antes-de-pasar   con `detail.esperar(promesa)`: da hasta 300 ms para recoger lo que esté levantado
 *   libro:pagina-quieta    con `detail.paginas`, las que se ven, y `detail.bloques`, dónde ha caído cada uno
 * Entre uno y otro, el libro lleva `data-pasando`. Hasta que la hoja está en el aire, dice por qué lado sale.
 */
import {
  alSoltar,
  caer,
  cuantasPaginas,
  moverse,
  pliegoDe,
  pliegoFinal,
  reposa,
} from '#aplicacion/lectura/paginas.ts';
import type { Caida, Hojas, Paso } from '#aplicacion/lectura/paginas.ts';
import { escribirSitio, leerSitio } from '#aplicacion/lectura/sitio.ts';
import { escribirPie, repartirNotas } from './adornos.ts';
import { apuntarLoQueSeCorre, calcar, medirBloques } from './calco.ts';
import type { Bloque } from './calco.ts';
import { canal } from './canal.ts';
import { llevarElTabulador } from './foco.ts';
import { seguirElPuntero } from './gesto.ts';
import type { QueHacer } from './gesto.ts';
import { comoLosEscribio, ponerEnSuPliego } from '../libro/en-su-pliego.ts';
import { primeraMitadDe, segundaMitadDe } from '../libro/partir.ts';
import { levantarHoja } from './hoja.ts';
import type { HojaEnElAire } from './hoja.ts';
import { atenderMandos } from './mandos.ts';
import { vigilar } from './vigilar.ts';

/** Lo que se espera, como mucho, a quien tenga algo levantado de la página. */
const ESPERA = 300;
/** Lo que se mueve el dedo hasta que el borde de la hoja lo alcanza, en anchos de página. */
const ALCANZA = 0.3;
/** Lo que tiene que estar quieto el dedo, en milisegundos, para que la hoja se suelte sin impulso. */
const PARADA = 90;
/** Lo que hay que llevar el dedo para salir del capítulo, en anchos de página. */
const SALIR = 0.2;
/** Lo que se mueve con el dedo por su cuenta. Un enlace no: deslizar desde él también pasa la página. */
const AJENOS =
  '[data-pieza]:not(.relato), .tira, input, select, textarea, [role="slider"], [popover], [contenteditable]';

/**
 * El enlace, el botón o la lengüeta que se ve debajo de una esquina. En un teléfono la esquina pisa el final del texto, y
 * lo que se ve ahí se tiene que poder tocar. Para pasar la hoja del libro queda el resto de la esquina, y tirar de ella.
 */
function debajoDe(agarre: HTMLElement, { clientX, clientY }: MouseEvent): HTMLElement | null {
  const debajo = document.elementsFromPoint(clientX, clientY).find((uno) => !agarre.contains(uno));
  const suyo = debajo?.closest('a[href], button:not(:disabled), summary');
  return suyo instanceof HTMLElement ? suyo : null;
}

interface Vuelo {
  /** `avance` va de 0, en la página derecha, a 1, en la izquierda. La primera vez, además, monta la hoja. */
  readonly poner: (avance: number) => void;
  readonly acabar: (pasada: boolean) => void;
  readonly adelante: boolean;
  caida: Caida;
  /** Hacia dónde cae: 0, a la derecha; 1, a la izquierda. */
  meta: 0 | 1;
  cogida: boolean;
}

/** Un sitio del texto: una letra, o un elemento entero. */
interface Marca {
  readonly nodo: Node;
  readonly lugar: number;
  /** En la página no hay letras: es el principio de su bloque, que puede estar en una de antes. */
  readonly enBlanco?: true;
}

export interface DetalleAntesDePasar {
  readonly esperar: (promesa: Promise<unknown>) => void;
}
export interface DetallePaginaQuieta {
  readonly paginas: readonly number[];
  readonly bloques: readonly Bloque[];
}
declare global {
  interface HTMLElementEventMap {
    'libro:pagina-quieta': CustomEvent<DetallePaginaQuieta>;
  }
}

/** Lo hace cuando el navegador ya ha pintado lo que se acaba de cambiar. */
const trasPintar = (hacer: () => void): void => {
  requestAnimationFrame(() => setTimeout(hacer));
};

/** Una dirección escrita a mano, como `#100%`, puede no estar bien escapada: entonces se lee tal cual. */
function sinEscapar(trozo: string): string {
  try {
    return decodeURIComponent(trozo);
  } catch {
    return trozo;
  }
}

export function abrirLibro(libro: HTMLElement): void {
  const encontrar = (selector: string): HTMLElement => {
    const elemento = libro.querySelector<HTMLElement>(selector);
    if (elemento === null) throw new Error(`Al libro le falta «${selector}»`);
    return elemento;
  };
  const paginas = encontrar('.paginas');
  const hojasDelLibro = encontrar('.hojas');
  const adornos = [
    encontrar('.adorno[data-lado="izquierda"]'),
    encontrar('.adorno[data-lado="derecha"]'),
  ] as const;
  const agarres = [...libro.querySelectorAll<HTMLButtonElement>('.agarre')];
  const aviso = document.querySelector('[data-aviso]');
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
  const enPapel = window.matchMedia('print');
  const capitulo = document.body.dataset['capitulo'];

  let hojas: Hojas = 1;
  let ancho = 1;
  let alto = 1;
  let total = 1;
  let pagina = 1;
  let bloques: readonly Bloque[] = [];
  let notas: ReturnType<typeof repartirNotas> = new Map();
  let vuelo: Vuelo | null = null;
  /** El principio de la página que se lee, para volver a él cuando se recompone el libro. */
  let marca: Marca | null = null;
  let seccion: string | null = null;
  let pendiente = 0;

  // — Medir ————————————————————————————————————————————————————————————————
  const paginaEn = (x: number): number =>
    Math.min(
      total,
      Math.max(1, Math.floor((x - paginas.getBoundingClientRect().left + paginas.scrollLeft) / ancho) + 1),
    );
  /** El sitio de algo. Lo que no cabe en una lámina queda tapado a su derecha, a la altura de otra página: vale el de ella. */
  const suSitio = (algo: Element | Range): Element | Range =>
    algo instanceof Element ? (algo.closest('[data-caja]') ?? algo) : algo;
  const paginaDe = (algo: Element | Range): number | null => {
    const caja = [...suSitio(algo).getClientRects()].find(({ width, height }) => width + height > 0);
    return caja === undefined ? null : paginaEn(caja.left);
  };

  const vigia = vigilar(paginas, paginaDe, pedirRecomponer);
  /**
   * Lleva a su sitio el punto que marca dónde acaba el último pliego (`.paginas::after`). Con una propiedad suya, y no en
   * una hoja de estilo: al cambiar cualquiera, Chrome da por nuevas todas las letras y compone el capítulo desde cero.
   */
  const ponerTope = (pixeles: number): void => {
    paginas.style.setProperty('--tope-del-libro', `${String(pixeles)}px`);
  };

  /** Reparte el capítulo en páginas y devuelve cómo escribir las cifras de los índices, que se deja para el final. */
  function componer(): () => void {
    // Lo que mide la hoja se lee antes del aviso: quien lo oye cambia el texto, y leerlo después obligaría a colocarlo todo.
    hojas = getComputedStyle(libro).getPropertyValue('--hojas').trim() === '2' ? 2 : 1;
    ancho = paginas.clientWidth / hojas;
    alto = paginas.clientHeight;
    libro.dispatchEvent(new CustomEvent('libro:antes-de-repartir'));
    ponerTope(0);
    ponerEnSuPliego(paginas, ancho, hojas);
    total = cuantasPaginas(paginas.scrollWidth, ancho);
    const pliegos = Math.ceil(total / hojas);
    ponerTope(pliegos * ancho * hojas - 1);
    libro.dataset['pliegos'] = String(pliegos);
    bloques = medirBloques(paginas, ancho);
    notas = repartirNotas(paginas.querySelectorAll<HTMLElement>('.ed-f:not([data-caja] *)'), paginaDe);
    // Primero se miran todas. Se escriben cuando ya no hay nada más que medir, porque cada cifra escrita obliga a colocar
    // otra vez el capítulo para mirar lo siguiente.
    const cifras = [...paginas.querySelectorAll<HTMLElement>('[data-pagina-de]')].map((cifra) => {
      const destino = document.getElementById(cifra.dataset['paginaDe'] ?? '');
      const suya = destino === null ? null : paginaDe(destino);
      return { cifra, destino, texto: suya === null ? '' : folio(suya) };
    });
    vigia.repartido(cifras.flatMap(({ destino }) => destino ?? []));
    return () => {
      vigia.sinContar(() => {
        for (const { cifra, texto } of cifras) if (cifra.textContent !== texto) cifra.textContent = texto;
      });
    };
  }

  /** En un libro, las pares caen a la izquierda: la portadilla es la 2. */
  const folio = (cual: number): string => String(cual + 1);

  // — Vestir cada página ————————————————————————————————————————————————————
  /** Una página que ocupa entera una lámina, o la portadilla, no lleva cabecera ni número. */
  const aSangre = (cual: number): boolean =>
    bloques.some(
      ({ elemento, desde, hasta }) =>
        desde <= cual && cual <= hasta && elemento.matches('.portadilla, [data-a-sangre]'),
    );
  function vestir(adorno: HTMLElement, cual: number): void {
    const vacia = cual > total;
    const cabecera = adorno.querySelector<HTMLElement>('.adorno__cabecera');
    if (cabecera !== null) cabecera.hidden = vacia || aSangre(cual);
    const numero = adorno.querySelector('b');
    if (numero !== null) numero.textContent = folio(cual);
    escribirPie(adorno, notas.get(cual) ?? []);
  }

  const lados = (primera: number): readonly (readonly [HTMLElement, number])[] =>
    hojas === 2
      ? [
          [adornos[0], primera],
          [adornos[1], primera + 1],
        ]
      : [[adornos[1], primera]];

  function mostrar(primera: number): void {
    // También arriba: al ir a un apartado, el navegador puede haber bajado la página unos píxeles.
    paginas.scrollTo({ left: (primera - 1) * ancho, top: 0, behavior: 'instant' });
    for (const [adorno, cual] of lados(primera)) vestir(adorno, cual);
  }

  /** Una página entera, para doblarla: su texto y lo que la rodea. */
  function cara(cual: number, donde: HTMLElement): HTMLElement {
    const suya = calcar(paginas, bloques, cual, ancho, donde);
    const lado = hojas === 1 || cual % 2 === 0 ? 1 : 0;
    const adorno = adornos[lado].cloneNode(true);
    if (adorno instanceof HTMLElement) {
      suya.append(adorno);
      vestir(adorno, cual);
    }
    return suya;
  }

  // — Quedarse en una página ————————————————————————————————————————————————
  /** A dónde se ha llegado por un enlace o por la dirección. */
  let buscado: Element | null = null;

  function aLaVista(elemento: Element): boolean {
    const suya = paginaDe(elemento);
    return suya !== null && pliegoDe(suya, hojas) === pagina;
  }

  /** La primera letra de lo que está abierto, también si la tapa una solapa. */
  function primeraLetra(): Marca | null {
    const seVe = ({ left, width }: DOMRect): boolean =>
      width > 0 && pliegoDe(paginaEn(left), hojas) === pagina;
    const tramo = document.createRange();
    for (const { elemento } of bloques.filter(
      ({ desde, hasta }) => hasta >= pagina && desde < pagina + hojas,
    )) {
      const textos = document.createTreeWalker(elemento, NodeFilter.SHOW_TEXT);
      while (textos.nextNode() !== null) {
        const nodo = textos.currentNode;
        // Lo que no cabe en una lámina queda tapado a su derecha, a la altura de otra página: vale la lámina entera.
        const caja = nodo.parentElement?.closest('[data-caja]') ?? null;
        if (caja !== null) {
          if (aLaVista(caja)) return { nodo: caja, lugar: 0 };
          continue;
        }
        tramo.selectNodeContents(nodo);
        if (![...tramo.getClientRects()].some(seVe)) continue;
        for (let lugar = 0; lugar < (nodo.textContent?.length ?? 0); lugar += 1) {
          tramo.setStart(nodo, lugar);
          tramo.setEnd(nodo, lugar + 1);
          if ([...tramo.getClientRects()].some(seVe)) return { nodo, lugar };
        }
      }
    }
    return null;
  }

  /** Por dónde se sigue si cambia la letra o la ventana: por lo que se ha buscado o, si no, por la primera línea. */
  function recordar(): void {
    const aqui = [document.activeElement, buscado].find(
      (uno) => uno !== null && uno !== paginas && paginas.contains(uno) && aLaVista(uno),
    );
    if (aqui instanceof Element) {
      // De una lámina, ella entera: con otro ancho, el nombre que se ha tocado puede no salir.
      marca = { nodo: aqui.closest('[data-caja]') ?? aqui, lugar: 0 };
      return;
    }
    const bloque = bloques.find(({ hasta }) => hasta >= pagina);
    marca =
      primeraLetra() ?? (bloque === undefined ? null : { nodo: bloque.elemento, lugar: 0, enBlanco: true });
  }

  function paginaDeLaMarca({ nodo, lugar }: Marca): number | null {
    if (!paginas.contains(nodo)) return null;
    const tramo = document.createRange();
    const largo = nodo instanceof Element ? 0 : (nodo.textContent?.length ?? 0);
    // El espacio con el que acaba una línea no ocupa sitio: vale la letra siguiente.
    for (let letra = Math.min(lugar, largo - 1); letra >= 0 && letra < largo; letra += 1) {
      tramo.setStart(nodo, letra);
      tramo.setEnd(nodo, letra + 1);
      const suya = paginaDe(tramo);
      if (suya !== null) return suya;
    }
    // Lo que está dentro de algo cerrado, o no sale con este ancho, no tiene sitio: se va a lo que lo guarda.
    let donde = nodo instanceof Element ? nodo : nodo.parentElement;
    while (donde !== null && donde !== paginas && paginaDe(donde) === null) donde = donde.parentElement;
    return donde === null || donde === paginas ? null : paginaDe(donde);
  }

  function anunciar(): void {
    const vistas = Array.from({ length: hojas }, (_, i) => pagina + i).filter((cual) => cual <= total);
    delete libro.dataset['pasando'];
    for (const agarre of agarres) {
      const destino = moverse(agarre.dataset['paso'] === 'siguiente' ? 'siguiente' : 'anterior', {
        pagina,
        total,
        hojas,
      });
      agarre.hidden = typeof destino === 'string' && vecino(destino) === null;
    }
    if (aviso !== null) aviso.textContent = `Página ${folio(pagina)} de ${folio(total)}`;
    const delante = bloques.findLast(
      ({ elemento, desde }) =>
        /^H[23]$/u.test(elemento.tagName) && elemento.id !== '' && desde <= pagina + hojas - 1,
    )?.elemento.id;
    if (capitulo !== undefined && delante !== undefined && delante !== seccion) {
      seccion = delante;
      canal.enviar({ tipo: 'llegar', seccion: `${capitulo}#${delante}` });
    }
    const detail: DetallePaginaQuieta = { paginas: vistas, bloques };
    libro.dispatchEvent(new CustomEvent('libro:pagina-quieta', { detail }));
  }

  function quedarse(primera: number, { enDireccion = true, enMarca = false } = {}): void {
    pagina = primera;
    mostrar(pagina);
    if (!enMarca) recordar();
    if (enDireccion) apuntarDireccion();
    anunciar();
  }

  /** Cuántas letras de este bloque quedan antes de la primera línea de la página. */
  function letrasAntes(bloque: Element): number {
    if (marca === null || !bloque.contains(marca.nodo)) return 0;
    const antes = document.createRange();
    antes.setStart(bloque, 0);
    antes.setEnd(marca.nodo, marca.lugar);
    return antes.toString().length;
  }

  function marcaEn(bloque: Element, letra: number): Marca {
    const textos = document.createTreeWalker(bloque, NodeFilter.SHOW_TEXT);
    let quedan = letra;
    while (letra > 0 && textos.nextNode() !== null) {
      const nodo = textos.currentNode;
      const largo = nodo.textContent?.length ?? 0;
      if (quedan < largo) return { nodo, lugar: quedan };
      quedan -= largo;
    }
    const sigue = letra > 0 ? segundaMitadDe(bloque) : null;
    return sigue === null ? { nodo: bloque, lugar: 0 } : marcaEn(sigue, quedan);
  }

  /** Los bloques en el orden en que los escribió el autor: una lámina cambia de sitio con la ventana, y no cuenta. */
  const numerados = (): readonly HTMLElement[] =>
    comoLosEscribio(
      bloques.flatMap(({ elemento }) =>
        elemento.matches('.levantable, .otra-mitad, [data-sigue]') ? [] : [elemento],
      ),
    );

  function sitioDe(bloque: HTMLElement, letra: number): string {
    if (bloque.matches('.levantable')) return bloque.id;
    const primera = primeraMitadDe(bloque);
    const antes = primera?.textContent.length ?? 0;
    return escribirSitio({ bloque: numerados().indexOf(primera ?? bloque) + 1, letra: antes + letra });
  }

  /** La dirección lleva a esta página: al primer bloque que empieza en ella o, si no hay, a mitad del que sigue. */
  function apuntarDireccion(): void {
    const empieza = bloques.findIndex(({ desde }) => desde >= pagina && desde < pagina + hojas);
    const lugar = empieza === -1 ? bloques.findLastIndex(({ desde }) => desde < pagina) : empieza;
    const bloque = bloques[lugar];
    const almohadilla =
      pagina === 1 || bloque === undefined
        ? ''
        : `#${sitioDe(bloque.elemento, empieza === -1 ? letrasAntes(bloque.elemento) : 0)}`;
    if (almohadilla !== location.hash)
      history.replaceState(history.state, '', `${location.pathname}${location.search}${almohadilla}`);
  }

  /**
   * El navegador corre las páginas por su cuenta hasta que se ve entero aquello a lo que lleva la dirección. Si empieza a
   * la derecha y sigue en la página siguiente, dejaría el pliego a medias. Con este margen solo cuenta su principio.
   */
  function soloElPrincipio(cosa: HTMLElement): void {
    const { left, right } = cosa.getBoundingClientRect();
    cosa.style.scrollMarginInlineEnd = `${(paginaEn(left) - paginaEn(Math.max(left, right - 1))) * ancho}px`;
  }

  function paginaDeLaDireccion(): number | null {
    const nombre = sinEscapar(location.hash.slice(1));
    if (nombre === '') return null;
    if (nombre === 'final') return pliegoFinal(total, hojas);
    const pedido = document.getElementById(nombre);
    if (pedido !== null) soloElPrincipio(pedido);
    // La nota de una pieza está abierta encima de la ventana: la página es la de la pieza.
    const pieza = pedido?.dataset['nota'];
    const programa = pieza === undefined ? null : (pedido?.closest('.diseccion') ?? null);
    buscado =
      programa?.querySelector<HTMLElement>(`.trozo[data-pieza="${CSS.escape(pieza ?? '')}"]`) ?? pedido;
    if (buscado !== null) return paginaDe(buscado);
    const sitio = leerSitio(nombre);
    const bloque = numerados()[(sitio?.bloque ?? 0) - 1];
    return sitio === null || bloque === undefined ? null : paginaDeLaMarca(marcaEn(bloque, sitio.letra));
  }

  // — La hoja en el aire ————————————————————————————————————————————————————
  function levantar(destino: number, agarre: number): Vuelo {
    const adelante = destino > pagina;
    const salida = pagina;
    const elemento = document.createElement('div');
    elemento.className = 'vuelo';
    hojasDelLibro.append(elemento);
    libro.dataset['pasando'] = adelante ? 'siguiente' : 'anterior';
    const montar = (): HojaEnElAire => {
      // Lo que ya está debajo antes de que caiga la hoja: el pliego al que se va, menos la página que tapa.
      if (hojas === 2) {
        const quieta = cara(adelante ? salida : salida + 1, elemento);
        quieta.dataset['quieta'] = adelante ? 'izquierda' : 'derecha';
      }
      const montada = levantarHoja(elemento, { ancho, alto, agarre });
      const enBlanco = (): HTMLElement => {
        const papel = document.createElement('div');
        papel.className = 'cara';
        montada.primera.append(papel);
        return papel;
      };
      const de = (cual: number): HTMLElement => cara(cual, montada.primera);
      if (hojas === 1) montada.vestir({ anverso: de(adelante ? salida : destino), reverso: enBlanco() });
      else if (adelante) montada.vestir({ anverso: de(salida + 1), reverso: de(destino) });
      else montada.vestir({ anverso: de(destino + 1), reverso: de(salida) });
      if (hojas === 2 || adelante) mostrar(destino);
      libro.dataset['pasando'] = '';
      return montada;
    };
    let hoja: HojaEnElAire | null = null;
    return {
      poner: (avance) => {
        hoja ??= montar();
        hoja.poner(avance);
      },
      adelante,
      caida: { avance: adelante ? 0 : 1, velocidad: 0 },
      meta: adelante ? 1 : 0,
      cogida: false,
      acabar: (pasada) => {
        elemento.remove();
        vuelo = null;
        quedarse(pasada ? destino : salida);
      },
    };
  }

  const cumplida = ({ adelante, meta }: Vuelo): boolean => (meta === 1) === adelante;

  /** Deja caer la hoja que hay en el aire. Si antes de que llegue se pide otra, la otra lleva su propia caída. */
  function dejarCaer(): void {
    const suyo = vuelo;
    if (suyo === null) return;
    let antes = performance.now();
    const pintar = (ahora: number): void => {
      if (vuelo !== suyo || suyo.cogida) return;
      suyo.caida = caer(suyo.caida, suyo.meta, Math.max(0, ahora - antes) / 1000);
      antes = ahora;
      if (reposa(suyo.caida, suyo.meta)) {
        suyo.acabar(cumplida(suyo));
        return;
      }
      suyo.poner(Math.min(1, Math.max(0, suyo.caida.avance)));
      requestAnimationFrame(pintar);
    };
    requestAnimationFrame(pintar);
  }

  /** Lo que se está esperando a que se recoja, y cuántas veces se ha pedido pasar: solo vale la última. */
  let esperando: Promise<unknown> | null = null;
  let peticion = 0;

  /** Avisa de que se va a pasar y, si alguien tiene algo levantado, le da un momento para recogerlo. */
  function pedirPaso(): Promise<unknown> | null {
    const esperas: Promise<unknown>[] = [];
    const detail: DetalleAntesDePasar = { esperar: (promesa) => esperas.push(promesa) };
    libro.dispatchEvent(new CustomEvent('libro:antes-de-pasar', { detail }));
    if (esperas.length === 0) return null;
    const tope = new Promise((listo) => setTimeout(listo, ESPERA));
    return Promise.race([Promise.allSettled(esperas), tope]);
  }

  function vecino(cual: 'capitulo-anterior' | 'capitulo-siguiente'): string | null {
    if (cual === 'capitulo-siguiente') return libro.dataset['siguiente'] ?? null;
    const anterior = libro.dataset['anterior'];
    return anterior === undefined ? null : `${anterior}#final`;
  }

  function irA(primera: number, agarre = 0.92): void {
    vuelo?.acabar(cumplida(vuelo));
    peticion += 1;
    const esta = peticion;
    if (primera === pagina) return;
    const salir = (): void => {
      if (quieto.matches) {
        quedarse(primera);
        return;
      }
      const suyo = levantar(primera, agarre);
      vuelo = suyo;
      // Montar la hoja lleva unas centésimas. Antes se pinta la esquina, que ya se ha levantado: así se ve en el acto que
      // el libro ha hecho caso.
      trasPintar(() => {
        if (vuelo !== suyo) return;
        suyo.poner(suyo.caida.avance);
        dejarCaer();
      });
    };
    esperando ??= pedirPaso();
    if (esperando === null) {
      salir();
      return;
    }
    void esperando.then(() => {
      esperando = null;
      if (esta === peticion) salir();
    });
  }

  function pasar(paso: Paso, agarre?: number): void {
    vuelo?.acabar(cumplida(vuelo));
    const destino = moverse(paso, { pagina, total, hojas });
    if (typeof destino === 'number') {
      irA(destino, agarre);
      return;
    }
    const otro = vecino(destino);
    if (otro !== null) location.assign(otro);
  }

  // — Coger la hoja ————————————————————————————————————————————————————————
  /** Cuándo se movió por última vez la hoja que se lleva con el dedo. */
  let movida = 0;
  let cogidaEn = 0;
  /** En la última hoja, o en la primera hacia atrás: el capítulo al que se va y hasta dónde ha llegado el dedo. */
  let fuera: { readonly otro: string; readonly sentido: 1 | -1; x: number } | null = null;
  /** Hasta dónde tendría que llegar la hoja para que su borde esté bajo el dedo. Con una página, se va por la izquierda. */
  const hastaElDedo = (x: number): number => {
    const { right, width } = hojasDelLibro.getBoundingClientRect();
    return (right - x) / (hojas === 2 ? width : 1.15 * width);
  };
  const conElDedo: QueHacer = {
    coger: (paso, { x, y, cuando }) => {
      // Primero cae la que siga en el aire: hasta entonces, `pagina` es la de antes.
      vuelo?.acabar(cumplida(vuelo));
      const destino = moverse(paso, { pagina, total, hojas });
      cogidaEn = x;
      if (typeof destino === 'string') {
        const otro = vecino(destino);
        fuera = otro === null ? null : { otro, sentido: paso === 'siguiente' ? -1 : 1, x };
        return otro !== null;
      }
      // Lo que se hubiera pedido con las teclas y aún esperaba ya no vale.
      peticion += 1;
      void pedirPaso();
      if (quieto.matches) {
        quedarse(destino);
        return false;
      }
      vuelo = levantar(destino, (y - hojasDelLibro.getBoundingClientRect().top) / alto);
      vuelo.cogida = true;
      // Un golpe muy rápido puede llegar en un solo aviso: su velocidad se cuenta desde que se posó el dedo.
      movida = cuando;
      return true;
    },
    llevar: (x, cuando) => {
      if (fuera !== null) fuera.x = x;
      if (vuelo === null) return;
      // Cogida por mitad del texto, el borde de la hoja está lejos del dedo: lo alcanza en el primer tramo.
      const lejos = hastaElDedo(cogidaEn) - (vuelo.adelante ? 0 : 1);
      const falta = Math.max(0, 1 - Math.abs(x - cogidaEn) / (ALCANZA * ancho));
      const avance = Math.min(1, Math.max(0, hastaElDedo(x) - lejos * falta));
      const dt = (cuando - movida) / 1000;
      const ahora = dt <= 0 ? vuelo.caida.velocidad : (avance - vuelo.caida.avance) / dt;
      movida = cuando;
      vuelo.caida = { avance, velocidad: 0.6 * vuelo.caida.velocidad + 0.4 * ahora };
      vuelo.poner(avance);
    },
    dejar: () => {
      fuera = null;
      if (vuelo === null) return;
      vuelo.cogida = false;
      vuelo.meta = vuelo.adelante ? 0 : 1;
      dejarCaer();
    },
    soltar: (cuando) => {
      const salida = fuera;
      fuera = null;
      if (salida !== null && (salida.x - cogidaEn) * salida.sentido > SALIR * ancho)
        location.assign(salida.otro);
      if (vuelo === null) return;
      const { avance } = vuelo.caida;
      // Si el dedo se ha parado antes de levantarse, no hay impulso.
      const velocidad = cuando - movida > PARADA ? 0 : vuelo.caida.velocidad;
      vuelo.cogida = false;
      vuelo.meta = alSoltar(avance, velocidad) ? 1 : 0;
      vuelo.caida = { avance, velocidad: Math.min(6, Math.max(-6, velocidad)) };
      dejarCaer();
    },
  };
  for (const agarre of agarres) {
    const paso = agarre.dataset['paso'] === 'siguiente' ? 'siguiente' : 'anterior';
    seguirElPuntero(agarre, { umbral: 4, paso }, conElDedo);
    // Tirar de la esquina con el ratón no va eligiendo el texto por el que pasa.
    agarre.addEventListener('mousedown', (evento) => {
      evento.preventDefault();
    });
    // Al tocar cerca, Chrome lleva el clic al botón más próximo: solo cuenta si el dedo se posó en él.
    let posado = false;
    document.addEventListener(
      'pointerdown',
      ({ target }) => {
        posado = target instanceof Node && agarre.contains(target);
      },
      { capture: true },
    );
    agarre.addEventListener('click', (evento) => {
      if (evento.detail !== 0 && !posado) return;
      const suyo = evento.detail === 0 ? null : debajoDe(agarre, evento);
      if (suyo !== null && paginas.contains(suyo)) {
        // Como al tocarlo sin nada encima, también se lleva el foco. Si se quedara en algo de más atrás, al girar el
        // teléfono se volvería allí.
        suyo.focus({ preventScroll: true });
        suyo.click();
        return;
      }
      const { top } = hojasDelLibro.getBoundingClientRect();
      // Con el teclado no hay altura: se pasa por la esquina de abajo.
      pasar(paso, evento.detail === 0 ? undefined : (evento.clientY - top) / alto);
    });
  }
  // Con el dedo vale cualquier parte de la página que no sea de otro. Con el ratón, no: ahí se selecciona.
  /** Con la página ampliada, el dedo sirve para moverse por ella. */
  const ampliada = (): boolean => (window.visualViewport?.scale ?? 1) > 1.01;
  window.visualViewport?.addEventListener('resize', () => {
    document.documentElement.toggleAttribute('data-ampliada', ampliada());
  });
  /** Una tabla más ancha que la página se lleva de lado con el dedo: ahí no se coge la hoja. */
  const seDesplaza = (elemento: Element): boolean => {
    const marco = elemento.closest('.tabla, .ed-comparativa-marco');
    return marco !== null && marco.scrollWidth > marco.clientWidth + 1;
  };
  const ajeno = ({ pointerType, target }: PointerEvent): boolean =>
    pointerType === 'mouse' ||
    ampliada() ||
    (target instanceof Element && (target.closest(AJENOS) !== null || seDesplaza(target)));
  seguirElPuntero(paginas, { umbral: 10, ajeno }, conElDedo);
  atenderMandos(libro, pasar);
  llevarElTabulador({
    paginas,
    siguiente: () => agarres.find((agarre) => agarre.dataset['paso'] === 'siguiente' && !agarre.hidden),
    pagina: () => pagina,
    paginaDe,
    aLaVista,
  });

  // — Lo que mueve el navegador por su cuenta: enlaces, búsqueda y foco ——————————————
  /** Mientras el foco lo pone el libro, que ya sabe a qué página va. */
  let enfocando = false;
  document.addEventListener('click', (evento) => {
    if (evento.defaultPrevented || evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey)
      return;
    const enlace = evento.target instanceof Element ? evento.target.closest('a[href^="#"]') : null;
    const destino = document.getElementById(sinEscapar(enlace?.getAttribute('href')?.slice(1) ?? ''));
    const suya = destino === null || !paginas.contains(destino) ? null : paginaDe(destino);
    if (destino === null || suya === null) return;
    evento.preventDefault();
    history.pushState(null, '', `#${destino.id}`);
    buscado = destino;
    irA(pliegoDe(suya, hojas));
    if (!destino.hasAttribute('tabindex')) destino.tabIndex = -1;
    enfocando = true;
    destino.focus({ preventScroll: true });
    enfocando = false;
  });
  window.addEventListener('popstate', () => {
    irA(pliegoDe(paginaDeLaDireccion() ?? 1, hojas));
  });
  paginas.addEventListener('focusin', ({ target }) => {
    if (vuelo !== null || enfocando || !(target instanceof HTMLElement) || target === paginas) return;
    // Lo que empieza en la hoja anterior y sigue en esta ya se ve: volver a su principio quitaría lo que se ha tocado.
    const asoma = [...suSitio(target).getClientRects()].some(
      ({ left, width, height }) => width + height > 0 && pliegoDe(paginaEn(left), hojas) === pagina,
    );
    if (asoma) {
      // Y si al tocarlo se va a otra página, como la tabla que se ordena y ya no cabe en esta, se va con ello.
      recordar();
      return;
    }
    const suya = paginaDe(target);
    if (suya !== null && pliegoDe(suya, hojas) !== pagina) quedarse(pliegoDe(suya, hojas));
  });
  apuntarLoQueSeCorre(paginas);
  paginas.addEventListener('scroll', () => {
    // Si ha cambiado el tamaño, esto lo mueve el navegador al recolocar el texto, y no quien lee.
    if (vuelo !== null || pendiente !== 0 || vigia.hayMovidos() || haCambiado()) return;
    if (Math.abs(paginas.scrollLeft - (pagina - 1) * ancho) < 1.5) {
      if (paginas.scrollTop !== 0) mostrar(pagina);
      return;
    }
    // Al buscar en la página, el navegador deja en el centro lo que ha encontrado.
    const { left, width } = paginas.getBoundingClientRect();
    quedarse(pliegoDe(paginaEn(left + width / 2), hojas));
  });

  // — Volver a componer ————————————————————————————————————————————————————
  function recomponer(): void {
    pendiente = 0;
    // Al imprimir no hay columnas que contar. Cuando acaba, el tamaño vuelve a cambiar y se pasa por aquí.
    if (enPapel.matches) return;
    vuelo?.acabar(cumplida(vuelo));
    const deOtroTamano = cambiaDeTamano || haCambiado();
    cambiaDeTamano = false;
    // Si una lámina cambia de sitio, aquí se le devuelve el foco, y las páginas ya son otras. A cuál se va lo dice la marca.
    enfocando = true;
    const escribirCifras = componer();
    enfocando = false;
    if (buscado instanceof HTMLElement) soloElPrincipio(buscado);
    // La marca se queda como está: si se moviera al principio de la página nueva, girar el teléfono y
    // volver a girarlo iría llevando la lectura hacia atrás. La de una página en blanco solo sirve si todo ha cambiado
    // de sitio. Si no, llevaría a una página de antes, y como esto pasa con cada letra que llega, no se podría pasar.
    const suya = marca === null || (marca.enBlanco === true && !deOtroTamano) ? null : paginaDeLaMarca(marca);
    quedarse(pliegoDe(suya ?? Math.min(pagina, total), hojas), {
      enDireccion: false,
      enMarca: suya !== null,
    });
    escribirCifras();
  }
  function pedirRecomponer(): void {
    pendiente ||= requestAnimationFrame(recomponer);
  }
  // La hoja mide lo mismo con cualquier letra: para saber si ha cambiado hay que medir una.
  const vara = document.createElement('i');
  vara.className = 'vara';
  hojasDelLibro.append(vara);
  let letra = vara.offsetWidth;
  /** Desde la última vez que se compuso. */
  let cambiaDeTamano = false;
  function haCambiado(): boolean {
    return (
      paginas.clientWidth !== ancho * hojas || paginas.clientHeight !== alto || vara.offsetWidth !== letra
    );
  }
  const medidor = new ResizeObserver(() => {
    if (!haCambiado()) return;
    letra = vara.offsetWidth;
    cambiaDeTamano = true;
    pedirRecomponer();
  });
  medidor.observe(paginas);
  medidor.observe(vara);

  const escribirCifras = componer();
  quedarse(pliegoDe(paginaDeLaDireccion() ?? 1, hojas), { enDireccion: false });
  escribirCifras();
  libro.dataset['abierto'] = '';
}
