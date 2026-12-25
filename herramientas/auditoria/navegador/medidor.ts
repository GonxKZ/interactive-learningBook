/**
 * El medidor: lo que la auditoría pregunta a la página desde dentro del navegador.
 *
 * `medir` se ejecuta en la página con `page.evaluate`, así que no puede usar nada de fuera de su propio
 * cuerpo: ni importaciones (salvo tipos, que desaparecen) ni constantes del módulo. Por eso todo, hasta
 * las ayudas pequeñas, está dentro. Devuelve datos planos (`Instantanea`) que analizan funciones puras
 * en Node, con sus pruebas.
 *
 * Mide sin cambiar la página: lo único que toca, y deja como estaba, es el desplazamiento de la ventana y
 * de lo que se desplaza dentro (para preguntar qué hay en cada punto hay que tenerlo a la vista), una hoja de estilo temporal que hace
 * que todo responda al puntero mientras se buscan textos tapados, y la posición de los elementos
 * pegajosos durante un instante, para saber dónde estarían si no se pegaran.
 */
import type { Caja } from '../nucleo/caja.ts';
import type { Rgba } from '../nucleo/color.ts';
import type {
  AtributoInvalido,
  Control,
  Cruce,
  Desborda,
  Desplazable,
  ElementoMedido,
  Elipsis,
  Fijo,
  Instantanea,
  LineasDeBloque,
  ReferenciaRota,
  Tapado,
  TextoEscondido,
  TrozoDeTexto,
} from '../nucleo/instantanea.ts';

export interface OpcionesDeMedida {
  /** Excepciones del archivo que valen en esta página y condición: su número y su selector. */
  readonly excepciones: readonly { readonly indice: number; readonly selector: string }[];
}

export function medir(opciones: OpcionesDeMedida): Instantanea {
  const raiz = document.documentElement;
  const cuerpo = document.body;
  const anchoVentana = raiz.clientWidth;
  const altoVentana = raiz.clientHeight;
  const xInicial = window.scrollX;
  const yInicial = window.scrollY;
  // La ventana toma el `overflow` de la raíz o, si la raíz lo deja en `visible`, el de `body`. Con
  // `hidden` o `clip` no se desplaza de lado aunque `scrollWidth` cuente lo que sobresale.
  const estiloRaiz = getComputedStyle(raiz);
  const delVisor =
    estiloRaiz.overflowX === 'visible' && estiloRaiz.overflowY === 'visible'
      ? getComputedStyle(cuerpo)
      : estiloRaiz;
  const desplazaDeLado = delVisor.overflowX !== 'hidden' && delVisor.overflowX !== 'clip';
  const anchoDocumento = desplazaDeLado ? raiz.scrollWidth : anchoVentana;
  const altoDocumento = raiz.scrollHeight;
  const SIN_LIMITE = 1e7;
  /** Un cajón cerrado puede tener cientos de líneas; con estas basta para saber si un bloque asoma. */
  const MAXIMO_DE_ESCONDIDOS = 2000;
  const VALOR_SIN_CALCULAR = /^(?:NaN|undefined|null|-?Infinity)$/u;

  // ---------------------------------------------------------------------------------------------
  // Estilo, familia y visibilidad

  const estilos = new Map<Element, CSSStyleDeclaration>();
  const estilo = (el: Element): CSSStyleDeclaration => {
    const guardado = estilos.get(el);
    if (guardado !== undefined) return guardado;
    const nuevo = getComputedStyle(el);
    estilos.set(el, nuevo);
    return nuevo;
  };

  /** El padre en el árbol que se pinta: al salir de una raíz de sombra, su anfitrión. */
  const padre = (el: Element): Element | null => {
    if (el.parentElement !== null) return el.parentElement;
    const raizDelNodo = el.getRootNode();
    return raizDelNodo instanceof ShadowRoot ? raizDelNodo.host : null;
  };

  const visible = (el: Element): boolean =>
    el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });

  /** Si algún antepasado (o él mismo) cumple la condición. Con caché, porque se pregunta mucho. */
  const enCadena = (cache: Map<Element, boolean>, propio: (el: Element) => boolean) => {
    const consultar = (el: Element): boolean => {
      const guardado = cache.get(el);
      if (guardado !== undefined) return guardado;
      const arriba = padre(el);
      const valor = propio(el) || (arriba !== null && consultar(arriba));
      cache.set(el, valor);
      return valor;
    };
    return consultar;
  };
  const esFijo = enCadena(new Map(), (el) => estilo(el).position === 'fixed');
  const esFijoOPegajoso = enCadena(new Map(), (el) => {
    const { position } = estilo(el);
    return position === 'fixed' || position === 'sticky';
  });
  const enCapaSuperior = enCadena(new Map(), (el) => el.matches(':popover-open, dialog:modal'));

  const numero = (texto: string, siNo = 0): number => {
    const valor = Number.parseFloat(texto);
    return Number.isFinite(valor) ? valor : siNo;
  };

  // ---------------------------------------------------------------------------------------------
  // Colores: lo que diga el CSS (oklch, light-dark, color-mix…) pasado a sRGB de 8 bits con un lienzo

  const lienzo = document.createElement('canvas');
  lienzo.width = 1;
  lienzo.height = 1;
  const pincel = lienzo.getContext('2d', { willReadFrequently: true });
  if (pincel === null) throw new Error('El navegador no ofrece un lienzo 2D para medir colores y letras');

  const colores = new Map<string, Rgba | null>();
  const aRgba = (color: string): Rgba | null => {
    const guardado = colores.get(color);
    if (guardado !== undefined || colores.has(color)) return guardado ?? null;
    if (!CSS.supports('color', color)) {
      colores.set(color, null);
      return null;
    }
    // Pintado sobre blanco y sobre negro: de la diferencia sale la opacidad sin perder precisión.
    const sobre = (fondo: string): Uint8ClampedArray => {
      pincel.globalCompositeOperation = 'copy';
      pincel.fillStyle = fondo;
      pincel.fillRect(0, 0, 1, 1);
      pincel.globalCompositeOperation = 'source-over';
      pincel.fillStyle = color;
      pincel.fillRect(0, 0, 1, 1);
      return pincel.getImageData(0, 0, 1, 1).data;
    };
    const blanco = sobre('#ffffff');
    const negro = sobre('#000000');
    const canal = (datos: Uint8ClampedArray, i: number): number => datos[i] ?? 0;
    const diferencia =
      [0, 1, 2].reduce((suma, i) => suma + canal(blanco, i) - canal(negro, i), 0) / (3 * 255);
    const alfa = Math.min(1, Math.max(0, 1 - diferencia));
    const valor =
      alfa < 0.002
        ? { r: 0, g: 0, b: 0, a: 0 }
        : {
            r: Math.min(255, Math.round(canal(negro, 0) / alfa)),
            g: Math.min(255, Math.round(canal(negro, 1) / alfa)),
            b: Math.min(255, Math.round(canal(negro, 2) / alfa)),
            a: alfa,
          };
    colores.set(color, valor);
    return valor;
  };

  const opacidadAcumulada = (el: Element): number => {
    let total = 1;
    for (let a: Element | null = el; a !== null; a = padre(a)) total *= numero(estilo(a).opacity, 1);
    return total;
  };

  /** Si el elemento pinta algo opaco en su caja: fondo, imagen de fondo o es una imagen. */
  const pintaFondo = (el: Element): boolean => {
    if (
      el instanceof HTMLImageElement ||
      el instanceof HTMLVideoElement ||
      el instanceof HTMLCanvasElement ||
      el instanceof HTMLIFrameElement ||
      el instanceof HTMLEmbedElement ||
      el instanceof HTMLObjectElement
    ) {
      return true;
    }
    const cs = estilo(el);
    if (el instanceof SVGGeometryElement) {
      const relleno = cs.fill.startsWith('url(') ? 1 : (aRgba(cs.fill)?.a ?? 0) * numero(cs.fillOpacity, 1);
      const trazo = cs.stroke.startsWith('url(')
        ? 1
        : (aRgba(cs.stroke)?.a ?? 0) * numero(cs.strokeOpacity, 1);
      return Math.max(relleno, trazo) * numero(cs.opacity, 1) >= 0.5;
    }
    return (aRgba(cs.backgroundColor)?.a ?? 0) >= 0.5 || cs.backgroundImage !== 'none';
  };

  /** Si un elemento dibuja algo suyo: fondo, imagen, dibujo, borde o sombra. */
  const pintaAlgo = (el: Element): boolean => {
    if (pintaFondo(el) || el instanceof SVGSVGElement) return true;
    const cs = estilo(el);
    const conBorde = ['top', 'right', 'bottom', 'left'].some(
      (lado) =>
        numero(cs.getPropertyValue(`border-${lado}-width`), 0) > 0 &&
        cs.getPropertyValue(`border-${lado}-style`) !== 'none' &&
        (aRgba(cs.getPropertyValue(`border-${lado}-color`))?.a ?? 0) > 0,
    );
    return conBorde || cs.boxShadow !== 'none';
  };

  // ---------------------------------------------------------------------------------------------
  // Registro de elementos: cada uno con su selector, su descripción y las excepciones que le tocan

  const elementos: ElementoMedido[] = [];
  const indices = new Map<Element, number>();
  const declarados = [...document.querySelectorAll('[data-auditoria]')];
  const declaracionDe = new Map(declarados.map((el, i) => [el, i]));
  const conjuntosDeExcepcion = opciones.excepciones.map(({ indice, selector }) => {
    try {
      return { indice, elementos: new Set(document.querySelectorAll(selector)) };
    } catch {
      throw new Error(`El selector «${selector}» de la excepción ${indice + 1} no es un selector CSS válido`);
    }
  });

  const unico = (selector: string): boolean => {
    try {
      return document.querySelectorAll(selector).length === 1;
    } catch {
      return false;
    }
  };

  const selectorDe = (el: Element): string => {
    const partes: string[] = [];
    for (let actual: Element | null = el; actual !== null && actual !== raiz; actual = actual.parentElement) {
      if (actual.id !== '' && unico(`#${CSS.escape(actual.id)}`)) {
        partes.unshift(`#${CSS.escape(actual.id)}`);
        break;
      }
      const nombre = actual.localName;
      const hermanos =
        actual.parentElement === null
          ? []
          : [...actual.parentElement.children].filter((h) => h.localName === nombre);
      partes.unshift(hermanos.length > 1 ? `${nombre}:nth-of-type(${hermanos.indexOf(actual) + 1})` : nombre);
      if (unico(partes.join(' > '))) break;
    }
    const raizDelNodo = el.getRootNode();
    const propio = partes.join(' > ');
    return raizDelNodo instanceof ShadowRoot ? `${selectorDe(raizDelNodo.host)} ${propio}` : propio;
  };

  const SELECTOR_DE_CONTROL = [
    'a[href]',
    'area[href]',
    'button',
    'input:not([type="hidden"])',
    'select',
    'textarea',
    'summary',
    '[role="button"]',
    '[role="link"]',
    '[role="tab"]',
    '[role="checkbox"]',
    '[role="radio"]',
    '[role="switch"]',
    '[role="menuitem"]',
    '[role="menuitemcheckbox"]',
    '[role="menuitemradio"]',
    '[role="option"]',
    '[role="slider"]',
    '[role="spinbutton"]',
    '[role="combobox"]',
    '[tabindex]:not([tabindex="-1"])',
    '[data-pieza]',
    '[popovertarget]',
    '[contenteditable=""]',
    '[contenteditable="true"]',
  ].join(', ');

  const descripcionDe = (el: Element): string => {
    const id = el.id === '' ? '' : `#${el.id}`;
    const primeraClase = el.classList.item(0);
    const clase = id === '' && primeraClase !== null ? `.${primeraClase}` : '';
    const rotulo =
      el.getAttribute('aria-label') ?? el.getAttribute('alt') ?? el.getAttribute('title') ?? el.textContent;
    const corto = rotulo.replace(/\s+/gu, ' ').trim();
    const breve =
      el.matches(`${SELECTOR_DE_CONTROL}, h1, h2, h3, h4, h5, h6, img, text`) || corto.length <= 60;
    const texto = corto === '' || !breve ? '' : ` «${corto.length > 30 ? `${corto.slice(0, 29)}…` : corto}»`;
    return `${el.localName}${id}${clase}${texto}`;
  };

  /** En coordenadas del documento. Lo fijo, con el desplazamiento del principio (ver `Instantanea`). */
  const enDocumento = (r: DOMRectReadOnly, fijo: boolean): Caja =>
    fijo
      ? { x: r.left + xInicial, y: r.top + yInicial, ancho: r.width, alto: r.height }
      : { x: r.left + window.scrollX, y: r.top + window.scrollY, ancho: r.width, alto: r.height };

  const registrar = (el: Element): number => {
    const ya = indices.get(el);
    if (ya !== undefined) return ya;
    const declarantes: number[] = [];
    const excepcionesDeArchivo: number[] = [];
    for (let a: Element | null = el; a !== null; a = padre(a)) {
      const declaracion = declaracionDe.get(a);
      if (declaracion !== undefined) declarantes.push(declaracion);
      for (const { indice, elementos: conjunto } of conjuntosDeExcepcion) {
        if (conjunto.has(a) && !excepcionesDeArchivo.includes(indice)) excepcionesDeArchivo.push(indice);
      }
    }
    const indice = elementos.length;
    indices.set(el, indice);
    elementos.push({
      selector: selectorDe(el),
      descripcion: descripcionDe(el),
      caja: enDocumento(el.getBoundingClientRect(), esFijo(el)),
      declarantes,
      excepcionesDeArchivo,
    });
    return indice;
  };

  // ---------------------------------------------------------------------------------------------
  // Recortes: qué antepasados dejan ver solo una parte de lo que tienen dentro

  interface Recorte {
    readonly elemento: Element;
    readonly caja: Caja;
    /** El lector puede desplazar este contenedor: lo que no se ve ahora se ve después. */
    readonly desplazable: boolean;
    /** Acorta su texto con «…»: recorta de verdad, pero eso se avisa como elipsis y no como corte. */
    readonly elipsis: boolean;
  }

  const interseccion = (a: Caja, b: Caja): Caja | null => {
    const x = Math.max(a.x, b.x);
    const y = Math.max(a.y, b.y);
    const ancho = Math.min(a.x + a.ancho, b.x + b.ancho) - x;
    const alto = Math.min(a.y + a.alto, b.y + b.alto) - y;
    return ancho > 0 && alto > 0 ? { x, y, ancho, alto } : null;
  };

  /** `inset(10px 20%)` o `rect(0px, 0px, 0px, 0px)` sobre la caja del elemento. */
  const recorteDeForma = (el: Element, caja: Caja): Caja | null => {
    const cs = estilo(el);
    const medida = (valor: string, base: number): number =>
      valor.endsWith('%') ? (numero(valor) / 100) * base : numero(valor);
    const inset = /^inset\(([^)]*)\)/u.exec(cs.clipPath);
    if (inset !== null) {
      const valores =
        (inset[1] ?? '')
          .split(/\s+round\s+/u)[0]
          ?.trim()
          .split(/\s+/u) ?? [];
      const [arriba = '0', derecha = arriba, abajo = arriba, izquierda = derecha] = valores;
      const x = caja.x + medida(izquierda, caja.ancho);
      const y = caja.y + medida(arriba, caja.alto);
      return {
        x,
        y,
        ancho: Math.max(0, caja.x + caja.ancho - medida(derecha, caja.ancho) - x),
        alto: Math.max(0, caja.y + caja.alto - medida(abajo, caja.alto) - y),
      };
    }
    const rect = /^rect\(([^)]*)\)/u.exec(cs.getPropertyValue('clip'));
    if (rect !== null) {
      const [arriba = 0, derecha = 0, abajo = 0, izquierda = 0] = (rect[1] ?? '')
        .split(/[\s,]+/u)
        .map((v) => numero(v));
      return {
        x: caja.x + izquierda,
        y: caja.y + arriba,
        ancho: Math.max(0, derecha - izquierda),
        alto: Math.max(0, abajo - arriba),
      };
    }
    return null;
  };

  const recortePropio = (el: Element): Recorte | null => {
    if (el === raiz || el === cuerpo) return null;
    const cs = estilo(el);
    const elipsis = cs.textOverflow === 'ellipsis' || cs.getPropertyValue('-webkit-line-clamp') !== 'none';
    const caja = enDocumento(el.getBoundingClientRect(), esFijo(el));
    const forma = recorteDeForma(el, caja);
    if (forma !== null) return { elemento: el, caja: forma, desplazable: false, elipsis };
    const recortaX = cs.overflowX !== 'visible';
    const recortaY = cs.overflowY !== 'visible';
    const pintura = /paint|strict|content/u.test(cs.contain);
    if (!recortaX && !recortaY && !pintura) return null;
    // La caja de relleno: sin bordes ni barra de desplazamiento, a la escala a la que se ve.
    const escalaX = el instanceof HTMLElement && el.offsetWidth > 0 ? caja.ancho / el.offsetWidth : 1;
    const escalaY = el instanceof HTMLElement && el.offsetHeight > 0 ? caja.alto / el.offsetHeight : 1;
    const relleno =
      el instanceof HTMLElement
        ? {
            x: caja.x + el.clientLeft * escalaX,
            y: caja.y + el.clientTop * escalaY,
            ancho: el.clientWidth * escalaX,
            alto: el.clientHeight * escalaY,
          }
        : caja;
    const enX = recortaX || pintura;
    const enY = recortaY || pintura;
    const desplazaX = cs.overflowX === 'auto' || cs.overflowX === 'scroll';
    const desplazaY = cs.overflowY === 'auto' || cs.overflowY === 'scroll';
    return {
      elemento: el,
      caja: {
        x: enX ? relleno.x : -SIN_LIMITE,
        y: enY ? relleno.y : -SIN_LIMITE,
        ancho: enX ? relleno.ancho : 2 * SIN_LIMITE,
        alto: enY ? relleno.alto : 2 * SIN_LIMITE,
      },
      desplazable:
        (desplazaX && el.scrollWidth > el.clientWidth + 1) ||
        (desplazaY && el.scrollHeight > el.clientHeight + 1),
      elipsis,
    };
  };

  const cadenas = new Map<Element, readonly Recorte[]>();
  const recortesDe = (el: Element): readonly Recorte[] => {
    const guardada = cadenas.get(el);
    if (guardada !== undefined) return guardada;
    const arriba = padre(el);
    const propio = recortePropio(el);
    const cadena = [...(arriba === null ? [] : recortesDe(arriba)), ...(propio === null ? [] : [propio])];
    cadenas.set(el, cadena);
    return cadena;
  };
  const desplazablesDe = (el: Element | null): readonly Desplazable[] =>
    (el === null ? [] : recortesDe(el))
      .filter(({ desplazable }) => desplazable)
      .map(({ elemento, caja }) => ({ elemento: registrar(elemento), caja }));
  /**
   * Por dónde se ven a la vez dos elementos: las cajas de lo que se desplaza con uno y no con el otro. Lo que va
   * dentro de lo mismo se desplaza junto, y se compara aunque ahora no se vea.
   */
  const dondeSeVenLosDos = (uno: Element, otro: Element): readonly Caja[] =>
    (
      [
        [uno, otro],
        [otro, uno],
      ] as const
    ).flatMap(([suyo, ajeno]) =>
      recortesDe(suyo)
        .filter(({ desplazable, elemento }) => desplazable && !elemento.contains(ajeno))
        .map(({ caja }) => caja),
    );

  // ---------------------------------------------------------------------------------------------
  // Letra: tamaño real en pantalla y tinta

  const escalaHtml = (el: Element): number => {
    let escala = 1;
    for (let a: Element | null = el; a !== null; a = padre(a)) {
      const cs = estilo(a);
      if (cs.transform !== 'none') {
        const m = new DOMMatrixReadOnly(cs.transform);
        escala *= Math.hypot(m.c, m.d);
      }
      if (cs.scale !== 'none') {
        const [x = 1, y = x] = cs.scale.split(/\s+/u).map((v) => numero(v, 1));
        escala *= y;
      }
      const zoom = numero(cs.getPropertyValue('zoom'), 1);
      if (zoom !== 1) escala *= zoom;
    }
    return escala;
  };

  /** En un SVG manda la matriz que lleva del dibujo a la pantalla, que ya incluye las transformaciones. */
  const escalaDe = (el: Element): number => {
    if (el instanceof SVGGraphicsElement) {
      const m = el.getScreenCTM();
      return m === null ? 1 : Math.hypot(m.c, m.d);
    }
    return escalaHtml(el);
  };

  const prepararPincel = (cs: CSSStyleDeclaration): void => {
    pincel.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    pincel.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
  };

  // ---------------------------------------------------------------------------------------------
  // Grupos: qué trozos de texto forman un mismo flujo y no deben compararse entre sí

  const idsDeGrupo = new Map<Element, string>();
  const idDeGrupo = (el: Element): string => {
    const guardado = idsDeGrupo.get(el);
    if (guardado !== undefined) return guardado;
    const nuevo = `g${idsDeGrupo.size}`;
    idsDeGrupo.set(el, nuevo);
    return nuevo;
  };
  const bloqueDe = (el: Element): Element => {
    for (let a: Element | null = el; a !== null; a = padre(a)) {
      const { display } = estilo(a);
      if (display !== 'inline' && display !== 'contents') return a;
    }
    return el;
  };
  const grupoDe = (el: Element, linea: number): string => {
    if (el instanceof SVGElement) return `${idDeGrupo(el.closest('text') ?? el)}:${Math.round(linea / 2)}`;
    const formula = el.closest('.katex');
    return idDeGrupo(formula ?? bloqueDe(el));
  };

  /** Antepasado con fondo o borde visible: el recuadro que el lector ve alrededor del texto. */
  const contenedorDe = (el: Element): Element | null => {
    for (let a: Element | null = el; a !== null && a !== cuerpo && a !== raiz; a = padre(a)) {
      if (a instanceof SVGElement && !(a instanceof SVGSVGElement)) continue;
      const cs = estilo(a);
      if (cs.display === 'inline' || cs.display === 'contents') continue;
      if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') return null;
      const fondo = (aRgba(cs.backgroundColor)?.a ?? 0) > 0.1 || cs.backgroundImage !== 'none';
      const borde = (['Top', 'Right', 'Bottom', 'Left'] as const).some(
        (lado) =>
          numero(cs.getPropertyValue(`border-${lado.toLowerCase()}-width`)) > 0 &&
          cs.getPropertyValue(`border-${lado.toLowerCase()}-style`) !== 'none' &&
          (aRgba(cs.getPropertyValue(`border-${lado.toLowerCase()}-color`))?.a ?? 0) > 0.1,
      );
      if (fondo || borde) return a;
    }
    return null;
  };

  // ---------------------------------------------------------------------------------------------
  // Textos

  const OMITIDOS = new Set([
    'script',
    'style',
    'noscript',
    'template',
    'title',
    'textarea',
    'option',
    'optgroup',
    'select',
    'datalist',
    'iframe',
    'object',
    'desc',
    'metadata',
    'defs',
    'clipPath',
    'mask',
    'pattern',
    'marker',
    'linearGradient',
    'radialGradient',
    'filter',
    'symbol',
  ]);

  // A mano y no con un TreeWalker con filtro: sin JavaScript en la página, Chrome no deja que el DOM
  // llame a una función nuestra.
  const nodosDeTexto: Text[] = [];
  const recorrer = (desde: Node): void => {
    for (const nodo of desde.childNodes) {
      if (nodo instanceof Text) {
        if (nodo.data.trim() !== '') nodosDeTexto.push(nodo);
      } else if (nodo instanceof Element && !OMITIDOS.has(nodo.localName)) {
        recorrer(nodo);
        if (nodo.shadowRoot !== null) recorrer(nodo.shadowRoot);
      }
    }
  };
  recorrer(cuerpo);

  const rango = document.createRange();
  const rectangulos = (nodo: Text, inicio: number, fin: number): DOMRect[] => {
    rango.setStart(nodo, inicio);
    rango.setEnd(nodo, fin);
    return [...rango.getClientRects()].filter((r) => r.width > 0.01 && r.height > 0.01);
  };
  const unir = (rs: readonly DOMRect[]): DOMRect => {
    const x = Math.min(...rs.map((r) => r.left));
    const y = Math.min(...rs.map((r) => r.top));
    return new DOMRect(
      x,
      y,
      Math.max(...rs.map((r) => r.right)) - x,
      Math.max(...rs.map((r) => r.bottom)) - y,
    );
  };

  interface Segmento {
    readonly inicio: number;
    readonly fin: number;
    readonly rect: DOMRect;
  }

  /** Corta un nodo de texto en sus líneas, buscando dónde salta cada una. */
  const lineasDe = (nodo: Text, todos: readonly DOMRect[]): readonly Segmento[] => {
    const alturas: number[] = [];
    for (const r of todos) if (!alturas.some((a) => Math.abs(a - r.top) < 1)) alturas.push(r.top);
    if (alturas.length === 1) return [{ inicio: 0, fin: nodo.data.length, rect: unir(todos) }];
    const segmentos: Segmento[] = [];
    let inicio = 0;
    for (const [k, altura] of alturas.entries()) {
      if (k === alturas.length - 1) {
        segmentos.push({
          inicio,
          fin: nodo.data.length,
          rect: unir(todos.filter((r) => Math.abs(r.top - altura) < 1)),
        });
        break;
      }
      let bajo = inicio + 1;
      let alto = nodo.data.length;
      while (bajo < alto) {
        const medio = Math.ceil((bajo + alto) / 2);
        const rs = rectangulos(nodo, inicio, medio);
        if (rs.every((r) => Math.abs(r.top - altura) < 1)) bajo = medio;
        else alto = medio - 1;
      }
      const propios = rectangulos(nodo, inicio, bajo);
      if (propios.length > 0) segmentos.push({ inicio, fin: bajo, rect: unir(propios) });
      inicio = bajo;
    }
    return segmentos;
  };

  /** Posiciones de cada letra en el texto, sin partir los pares sustitutos (emojis, letras raras). */
  const letras = (texto: string): [number, number][] => {
    const posiciones: [number, number][] = [];
    for (let i = 0; i < texto.length; i += 1) {
      const codigo = texto.charCodeAt(i);
      const ancho = codigo >= 0xd800 && codigo <= 0xdbff && i + 1 < texto.length ? 2 : 1;
      posiciones.push([i, i + ancho]);
      i += ancho - 1;
    }
    return posiciones;
  };

  /** Un texto girado en diagonal ocupa mucho menos que su caja: se mide letra a letra. */
  const girado = (el: Element): boolean => {
    if (!(el instanceof SVGGraphicsElement)) return false;
    const m = el.getScreenCTM();
    return m !== null && Math.abs(Math.sin(2 * Math.atan2(m.b, m.a))) > 0.05;
  };

  const textos: TrozoDeTexto[] = [];
  const escondidos: TextoEscondido[] = [];
  const nodoDeTrozo: Text[] = [];
  const bloqueDeLectura = new Map<number, Element>();
  const atributosInvalidos: AtributoInvalido[] = [];

  for (const nodo of nodosDeTexto) {
    const el = nodo.parentElement;
    if (el === null || !visible(el)) continue;
    const cs = estilo(el);
    const enSvg = el instanceof SVGElement;
    const rellenoSvg = enSvg ? cs.fill : '';
    if (enSvg && rellenoSvg === 'none' && cs.stroke === 'none') continue;
    const todos = rectangulos(nodo, 0, nodo.data.length);
    if (todos.length === 0) continue;

    // Un valor sin calcular que llega a la pantalla: «NaN» en una barra, «undefined» en un rótulo. Fuera
    // de un dibujo solo cuenta si es todo el texto y no va resaltado, porque el libro habla de NaN; en un
    // código, nunca.
    const muestra = nodo.data.trim();
    const enCodigo = el.closest('code, pre, kbd, samp') !== null;
    const resaltado = el.closest('em, strong, i, b, dfn, var, cite, abbr, q, mark') !== null;
    const sinCalcular =
      muestra.includes('[object Object]') ||
      (VALOR_SIN_CALCULAR.test(muestra) && !resaltado) ||
      (enSvg && /\b(?:NaN|undefined|Infinity)\b/u.test(muestra));
    if (sinCalcular && !enCodigo) {
      atributosInvalidos.push({ elemento: registrar(el), atributo: '#texto', valor: muestra });
    }

    const segmentos: readonly Segmento[] = girado(el)
      ? letras(nodo.data).flatMap(([inicio, fin]) => {
          const rs = rectangulos(nodo, inicio, fin);
          return rs.length === 0 ? [] : [{ inicio, fin, rect: unir(rs) }];
        })
      : enSvg
        ? [{ inicio: 0, fin: nodo.data.length, rect: unir(todos) }]
        : lineasDe(nodo, todos);

    const escala = escalaDe(el);
    const tamano = numero(cs.fontSize) * escala;
    const negrita = numero(cs.fontWeight, 400) >= 700;
    const colorDeclarado = enSvg
      ? rellenoSvg.startsWith('url(') || rellenoSvg === 'none'
        ? null
        : aRgba(rellenoSvg)
      : aRgba(cs.getPropertyValue('-webkit-text-fill-color'));
    const opacidad = opacidadAcumulada(el) * (enSvg ? numero(cs.fillOpacity, 1) : 1);
    const color: Rgba | null =
      colorDeclarado === null ? null : { ...colorDeclarado, a: colorDeclarado.a * opacidad };
    if (color !== null && color.a < 0.02 && cs.backgroundClip !== 'text' && !enSvg) continue;
    const control = el.closest(SELECTOR_DE_CONTROL);
    const contenedor = enSvg ? null : contenedorDe(el);
    const fijo = esFijo(el);
    const capa = enCapaSuperior(el);
    const cadena = recortesDe(el);
    const deshabilitado = el.closest(':disabled, [aria-disabled="true"]') !== null;
    const bloque = enSvg ? null : el.closest('p, li, dd, dt, blockquote, figcaption');
    const lectura = bloque?.closest('pre, table, nav, svg, [role="navigation"]') === null ? bloque : null;

    prepararPincel(cs);
    for (const { inicio, fin, rect } of segmentos) {
      const texto = nodo.data.slice(inicio, fin);
      if (texto.trim() === '') continue;
      const metricas = pincel.measureText(texto.trim());
      const ascenso = metricas.fontBoundingBoxAscent;
      const descenso = metricas.fontBoundingBoxDescent;
      // La caja de la línea va de lo alto a lo bajo de la letra; la tinta se coloca con la línea base.
      const proporcion = ascenso + descenso > 0 ? rect.height / (ascenso + descenso) : escala;
      const base = rect.top + ascenso * proporcion;
      const caja = enDocumento(rect, fijo);
      const tinta = girado(el)
        ? caja
        : enDocumento(
            new DOMRect(
              rect.left,
              base - metricas.actualBoundingBoxAscent * proporcion,
              rect.width,
              (metricas.actualBoundingBoxAscent + metricas.actualBoundingBoxDescent) * proporcion,
            ),
            fijo,
          );

      // Lo que queda oculto del todo por algo que no se desplaza suele estar escondido a propósito. Se
      // apunta aparte: si otra línea del mismo bloque asoma por el mismo sitio, el párrafo está cortado.
      const fijos = cadena.filter((r) => !r.desplazable);
      /**
       * Lo que le llega de la línea a algo que no se desliza: lo que dejan ver los trozos que sí se deslizan dentro de
       * él. `null` si no le llega nada. La cadena va de fuera adentro.
       */
      const loQueLeLlega = (este: Recorte): Caja | null =>
        cadena
          .slice(cadena.indexOf(este) + 1)
          .reduce<Caja | null>(
            (queda, otro) => (queda !== null && otro.desplazable ? interseccion(queda, otro.caja) : queda),
            tinta,
          );
      const grupo = grupoDe(el, base);
      let alVista: Caja = tinta;
      let escondePor: (typeof fijos)[number] | null = null;
      for (const r of fijos) {
        const queda: Caja | null = interseccion(alVista, r.caja);
        if (queda === null || queda.ancho * queda.alto < 2) {
          escondePor = r;
          break;
        }
        alVista = queda;
      }
      if (escondePor !== null) {
        // Lo que esconden unos puntos suspensivos ya cuenta en la elipsis, y a lo que esconde un trozo que se desliza
        // se llega deslizándolo.
        const loEscondeEl = !escondePor.elipsis && loQueLeLlega(escondePor) !== null;
        if (loEscondeEl && escondidos.length < MAXIMO_DE_ESCONDIDOS) {
          escondidos.push({
            elemento: registrar(el),
            grupo,
            tinta,
            texto,
            por: { elemento: registrar(escondePor.elemento), caja: escondePor.caja },
          });
        }
        continue;
      }
      const fueraDelDocumento =
        tinta.x + tinta.ancho <= 0 ||
        tinta.y + tinta.alto <= 0 ||
        tinta.x >= Math.max(anchoVentana, anchoDocumento);
      if (fueraDelDocumento && !fijo) continue;

      let ahora: Caja | null = alVista;
      for (const r of cadena) if (r.desplazable) ahora = ahora === null ? null : interseccion(ahora, r.caja);
      if (fijo && ahora !== null) {
        ahora = interseccion(ahora, { x: xInicial, y: yInicial, ancho: anchoVentana, alto: altoVentana });
      }

      const indice = textos.length;
      textos.push({
        elemento: registrar(el),
        grupo,
        caja,
        tinta,
        visible: ahora,
        texto,
        tamano,
        negrita,
        color,
        enSvg,
        control: control === null ? null : registrar(control),
        contenedor: contenedor === null ? null : registrar(contenedor),
        recortes: fijos
          .filter((r) => !r.elipsis)
          .flatMap((r) => {
            const llega = loQueLeLlega(r);
            return llega === null ? [] : [{ elemento: registrar(r.elemento), caja: r.caja, llega }];
          }),
        deshabilitado,
        fijo,
        enCapaSuperior: capa,
        enDesplazable: cadena.some((r) => r.desplazable),
        desplazables: desplazablesDe(el),
      });
      nodoDeTrozo.push(nodo);
      if (lectura !== null) bloqueDeLectura.set(indice, lectura);
    }
  }

  /**
   * Los campos de formulario pintan su texto por dentro, y no hay nodo que preguntar. En los de una línea va centrado en
   * la caja de contenido. En los demás empieza por arriba, y vale la caja entera.
   */
  const tintaDeCampo = (campo: Element, texto: string, contenido: DOMRect): DOMRect => {
    if (campo instanceof HTMLTextAreaElement) return contenido;
    prepararPincel(estilo(campo));
    const letra = pincel.measureText(texto.trim());
    const escala = escalaHtml(campo);
    const base =
      contenido.top +
      contenido.height / 2 +
      ((letra.fontBoundingBoxAscent - letra.fontBoundingBoxDescent) / 2) * escala;
    return new DOMRect(
      contenido.left,
      base - letra.actualBoundingBoxAscent * escala,
      contenido.width,
      (letra.actualBoundingBoxAscent + letra.actualBoundingBoxDescent) * escala,
    );
  };
  for (const campo of document.querySelectorAll('input, textarea, select')) {
    if (!(
      campo instanceof HTMLInputElement ||
      campo instanceof HTMLTextAreaElement ||
      campo instanceof HTMLSelectElement
    ))
      continue;
    if (
      campo instanceof HTMLInputElement &&
      !['text', 'search', 'email', 'url', 'tel', 'number', 'password', ''].includes(campo.type)
    )
      continue;
    if (!visible(campo)) continue;
    const marcador = campo instanceof HTMLSelectElement ? '' : campo.placeholder;
    const valor = campo instanceof HTMLSelectElement ? (campo.selectedOptions[0]?.text ?? '') : campo.value;
    const texto = valor === '' ? marcador : valor;
    if (texto.trim() === '') continue;
    const cs = estilo(campo);
    const cssColor = valor === '' ? getComputedStyle(campo, '::placeholder').color : cs.color;
    const r = campo.getBoundingClientRect();
    const izquierda = numero(cs.borderLeftWidth) + numero(cs.paddingLeft);
    const arriba = numero(cs.borderTopWidth) + numero(cs.paddingTop);
    const contenido = new DOMRect(
      r.left + izquierda,
      r.top + arriba,
      Math.max(0, r.width - izquierda - numero(cs.borderRightWidth) - numero(cs.paddingRight)),
      Math.max(0, r.height - arriba - numero(cs.borderBottomWidth) - numero(cs.paddingBottom)),
    );
    const fijo = esFijo(campo);
    const caja = enDocumento(contenido, fijo);
    const tinta = enDocumento(tintaDeCampo(campo, texto, contenido), fijo);
    // Si está dentro de algo que se desliza, lo que se ve ahora es lo que cabe en su ventana, como en el resto del texto.
    const aLaVista = recortesDe(campo)
      .filter(({ desplazable }) => desplazable)
      .reduce<Caja | null>(
        (queda, { caja: ventana }) => (queda === null ? null : interseccion(queda, ventana)),
        tinta,
      );
    const color = aRgba(cssColor);
    textos.push({
      elemento: registrar(campo),
      grupo: idDeGrupo(campo),
      caja,
      tinta,
      visible: aLaVista,
      texto,
      tamano: numero(cs.fontSize) * escalaHtml(campo),
      negrita: numero(cs.fontWeight, 400) >= 700,
      color: color === null ? null : { ...color, a: color.a * opacidadAcumulada(campo) },
      enSvg: false,
      control: registrar(campo),
      contenedor: null,
      recortes: [],
      deshabilitado: campo.disabled,
      fijo,
      enCapaSuperior: enCapaSuperior(campo),
      enDesplazable: recortesDe(campo).some((rr) => rr.desplazable),
      desplazables: desplazablesDe(campo),
    });
    nodoDeTrozo.push(document.createTextNode(texto));
  }

  // ---------------------------------------------------------------------------------------------
  // Controles

  const controles: Control[] = [];
  const elementoDeControl: Element[] = [];
  for (const el of document.querySelectorAll(SELECTOR_DE_CONTROL)) {
    if (!visible(el) || el.closest('[inert]') !== null || el.getClientRects().length === 0) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 0.5 || r.height < 0.5) continue;
    const enSvg = el instanceof SVGElement;
    const { display } = estilo(el);
    const enLaLinea = !enSvg && display === 'inline';
    const bloque = enLaLinea ? bloqueDe(el) : null;
    // En una frase: el bloque tiene más texto que el del enlace, fuera de cualquier control.
    const enFrase =
      bloque !== null &&
      [...bloque.childNodes].some(
        (hijo) =>
          (hijo instanceof Text && /[\p{L}\p{N}]/u.test(hijo.data)) ||
          (hijo instanceof Element &&
            !hijo.matches(SELECTOR_DE_CONTROL) &&
            hijo !== el &&
            /[\p{L}\p{N}]/u.test(hijo.textContent)),
      );
    const arriba = padre(el)?.closest(SELECTOR_DE_CONTROL) ?? null;
    const fijo = esFijo(el);
    controles.push({
      elemento: registrar(el),
      caja: enDocumento(r, fijo),
      grupo: bloque === null ? idDeGrupo(el) : idDeGrupo(bloque),
      dentroDe: arriba === null ? null : registrar(arriba),
      alcance: enDocumento(r, fijo),
      tapadoPor: null,
      enLinea: enLaLinea && enFrase,
      // Sin contar el propio control, que puede ser un campo con desplazamiento.
      desplazables: desplazablesDe(padre(el)),
      pieza: el.hasAttribute('data-pieza'),
      enSvg,
      deshabilitado: el.matches(':disabled') || el.closest('[aria-disabled="true"]') !== null,
      fijo,
      enCapaSuperior: enCapaSuperior(el),
    });
    elementoDeControl.push(el);
  }

  // ---------------------------------------------------------------------------------------------
  // Barrido: preguntar al navegador qué hay en cada punto, con cada cosa dentro de la ventana

  const llevarAVista = (caja: Caja): void => {
    const arriba = window.scrollY;
    if (caja.y >= arriba && caja.y + Math.min(caja.alto, altoVentana) <= arriba + altoVentana) return;
    window.scrollTo({ left: window.scrollX, top: Math.max(0, caja.y - 8), behavior: 'instant' });
  };
  /** Un punto del documento en la ventana, o `null` si ahora mismo no está en ella. */
  const enVentana = (x: number, y: number, fijo: boolean): { x: number; y: number } | null => {
    const vx = x - (fijo ? xInicial : window.scrollX);
    const vy = y - (fijo ? yInicial : window.scrollY);
    return vx >= 0 && vy >= 0 && vx < anchoVentana && vy < altoVentana ? { x: vx, y: vy } : null;
  };
  const ignorable = (el: Element, propioFijo: boolean, propioEnCapa: boolean): boolean =>
    (!propioEnCapa && enCapaSuperior(el)) || (!propioFijo && !propioEnCapa && esFijoOPegajoso(el));

  /**
   * Trae a la vista un control que ha quedado fuera de algo que se desplaza, como hará el lector antes de
   * tocarlo. Da la caja que ocupa entonces y cómo dejarlo todo donde estaba.
   */
  const traer = (el: Element, control: Control): { readonly caja: Caja; readonly dejar: () => void } => {
    const seVeEntero = control.desplazables.every(({ caja: zona }) => {
      const dentro = interseccion(control.caja, zona);
      return dentro !== null && dentro.ancho > control.caja.ancho - 1 && dentro.alto > control.caja.alto - 1;
    });
    if (seVeEntero) return { caja: control.caja, dejar: () => undefined };
    const donde = recortesDe(el)
      .filter((r) => r.desplazable)
      .map(({ elemento }) => ({ elemento, left: elemento.scrollLeft, top: elemento.scrollTop }));
    el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    return {
      caja: enDocumento(el.getBoundingClientRect(), control.fijo),
      dejar: () => {
        for (const { elemento, left, top } of donde) elemento.scrollTo({ left, top, behavior: 'instant' });
      },
    };
  };

  /** Alcance de un control, con el puntero tal como es: lo que no responde no tapa. */
  const alcanceDe = (el: Element, control: Control): Pick<Control, 'alcance' | 'tapadoPor'> | null => {
    if (!control.fijo) llevarAVista(control.caja);
    const propio = (otro: Element): boolean =>
      otro === el || el.contains(otro) || (otro instanceof HTMLLabelElement && otro.control === el);
    /** Qué responde al puntero en un punto de la ventana, sin contar lo que se mueve aparte. */
    const quien = (x: number, y: number): Element | null => {
      for (const otro of document.elementsFromPoint(x, y)) {
        if (!ignorable(otro, control.fijo, control.enCapaSuperior) || propio(otro)) return otro;
      }
      return null;
    };
    const { caja } = control;
    const candidatos: { x: number; y: number }[] = [
      { x: caja.x + caja.ancho / 2, y: caja.y + caja.alto / 2 },
    ];
    for (let fx = 0.1; fx < 1; fx += 0.2)
      for (let fy = 0.1; fy < 1; fy += 0.2)
        candidatos.push({ x: caja.x + caja.ancho * fx, y: caja.y + caja.alto * fy });
    let centro: { x: number; y: number } | null = null;
    let primeroEnElCentro: Element | null = null;
    let fueraDeVentana = true;
    for (const [j, punto] of candidatos.entries()) {
      const v = enVentana(punto.x, punto.y, control.fijo);
      if (v === null) continue;
      fueraDeVentana = false;
      const encontrado = quien(v.x, v.y);
      if (j === 0) primeroEnElCentro = encontrado;
      if (encontrado !== null && propio(encontrado)) {
        centro = v;
        break;
      }
    }
    if (fueraDeVentana) return null;
    if (centro === null)
      return {
        alcance: null,
        tapadoPor:
          primeroEnElCentro === null || propio(primeroEnElCentro) ? null : registrar(primeroEnElCentro),
      };
    const { x: cx, y: cy } = centro;
    /**
     * Hasta dónde sigue respondiendo el control en una dirección. Con un octavo de píxel de precisión y
     * el punto medio de lo que queda en duda: con un píxel entero, un botón de 44 medía 43 y pico.
     */
    const extension = (dx: number, dy: number, maximo: number): number => {
      let dentro = 0;
      let fuera = maximo;
      const responde = (d: number): boolean => {
        const x = cx + dx * d;
        const y = cy + dy * d;
        if (x < 0 || y < 0 || x >= anchoVentana || y >= altoVentana) return false;
        const encontrado = quien(x, y);
        return encontrado !== null && propio(encontrado);
      };
      if (responde(fuera)) return fuera;
      while (fuera - dentro > 0.125) {
        const medio = (dentro + fuera) / 2;
        if (responde(medio)) dentro = medio;
        else fuera = medio;
      }
      return (dentro + fuera) / 2;
    };
    const margen = 30;
    const izquierda = extension(-1, 0, cx - (caja.x - (control.fijo ? xInicial : window.scrollX)) + margen);
    const derecha = extension(
      1,
      0,
      caja.x + caja.ancho - (control.fijo ? xInicial : window.scrollX) - cx + margen,
    );
    const arriba = extension(0, -1, cy - (caja.y - (control.fijo ? yInicial : window.scrollY)) + margen);
    const abajo = extension(
      0,
      1,
      caja.y + caja.alto - (control.fijo ? yInicial : window.scrollY) - cy + margen,
    );
    const desX = control.fijo ? xInicial : window.scrollX;
    const desY = control.fijo ? yInicial : window.scrollY;
    // Chrome responde por píxeles enteros: un botón de 43 responde en 43,96. Menos de un píxel de más es redondeo,
    // no zona ampliada.
    const sobra = (medido: number, suyo: number): boolean => medido > suyo && medido - suyo < 1;
    const [ancho, alto] = [izquierda + derecha, arriba + abajo];
    const [justoDeAncho, justoDeAlto] = [sobra(ancho, caja.ancho), sobra(alto, caja.alto)];
    return {
      alcance: {
        x: justoDeAncho ? caja.x : cx - izquierda + desX,
        y: justoDeAlto ? caja.y : cy - arriba + desY,
        ancho: justoDeAncho ? caja.ancho : ancho,
        alto: justoDeAlto ? caja.alto : alto,
      },
      tapadoPor: null,
    };
  };

  const porAltura = controles
    .map((_, k) => k)
    .sort((a, b) => (controles[a]?.caja.y ?? 0) - (controles[b]?.caja.y ?? 0));
  for (const k of porAltura) {
    const control = controles[k];
    const el = elementoDeControl[k];
    if (control === undefined || el === undefined) continue;
    const { caja, dejar } = traer(el, control);
    const medido = alcanceDe(el, { ...control, caja });
    dejar();
    if (medido === null) continue;
    const { alcance } = medido;
    controles[k] = {
      ...control,
      ...medido,
      // Se midió donde estaba al traerlo, y se cuenta donde está.
      alcance: alcance && {
        ...alcance,
        x: alcance.x + control.caja.x - caja.x,
        y: alcance.y + control.caja.y - caja.y,
      },
    };
  }

  // Textos tapados: ahora todo responde al puntero, para encontrar también lo que tapa sin responder.
  const tapados: Tapado[] = [];
  const sondeo = document.createElement('style');
  sondeo.textContent = '*, *::before, *::after { pointer-events: auto !important; }';
  document.head.append(sondeo);
  try {
    const textosPorAltura = textos
      .map((_, k) => k)
      .sort((a, b) => (textos[a]?.tinta.y ?? 0) - (textos[b]?.tinta.y ?? 0));
    for (const k of textosPorAltura) {
      const trozo = textos[k];
      if (trozo === undefined) continue;
      const nodo = nodoDeTrozo[k];
      const el = nodo?.parentElement;
      if (nodo === undefined || el === null || el === undefined || trozo.enSvg) continue;
      if (!trozo.fijo) llevarAVista(trozo.tinta);
      const cuenta = new Map<Element, number>();
      let muestras = 0;
      for (const f of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        const x = trozo.tinta.x + trozo.tinta.ancho * f;
        const y = trozo.tinta.y + trozo.tinta.alto / 2;
        // Donde no asoma de lo que se desplaza está lo de fuera, que no le tapa nada.
        const asoma = trozo.desplazables.every(
          ({ caja: { x: x0, y: y0, ancho, alto } }) =>
            x >= x0 && x <= x0 + ancho && y >= y0 && y <= y0 + alto,
        );
        const v = asoma ? enVentana(x, y, trozo.fijo) : null;
        if (v === null) continue;
        muestras += 1;
        for (const otro of document.elementsFromPoint(v.x, v.y)) {
          if (otro === el || otro.contains(nodo)) break;
          if (ignorable(otro, trozo.fijo, trozo.enCapaSuperior)) continue;
          if (pintaFondo(otro)) {
            cuenta.set(otro, (cuenta.get(otro) ?? 0) + 1);
            break;
          }
        }
      }
      for (const [tapa, puntos] of cuenta)
        tapados.push({ trozo: k, tapa: registrar(tapa), puntos, de: muestras });
    }
  } finally {
    sondeo.remove();
    window.scrollTo({ left: xInicial, top: yInicial, behavior: 'instant' });
  }

  // ---------------------------------------------------------------------------------------------
  // Cruces: trazos y bordes de un dibujo que pasan por donde hay letras

  interface Forma {
    readonly el: SVGGeometryElement;
    readonly caja: Caja;
    readonly trazo: boolean;
    readonly relleno: boolean;
    readonly opaca: boolean;
    readonly marcadores: readonly { readonly x: number; readonly y: number; readonly radio: number }[];
  }
  const formasDe = new Map<SVGSVGElement, readonly Forma[]>();
  const raizSvg = (el: Element): SVGSVGElement | null => {
    let svg: SVGSVGElement | null =
      el instanceof SVGSVGElement ? el : el instanceof SVGElement ? el.ownerSVGElement : null;
    while (svg?.ownerSVGElement) svg = svg.ownerSVGElement;
    return svg;
  };
  const marcadorDe = (url: string): SVGMarkerElement | null => {
    const id = /#([^)"']+)/u.exec(url)?.[1];
    const el = id === undefined ? null : document.getElementById(decodeURIComponent(id));
    return el instanceof SVGMarkerElement ? el : null;
  };
  const formas = (svg: SVGSVGElement): readonly Forma[] => {
    const guardadas = formasDe.get(svg);
    if (guardadas !== undefined) return guardadas;
    const lista: Forma[] = [];
    for (const el of svg.querySelectorAll('path, line, polyline, polygon, rect, circle, ellipse')) {
      if (!(el instanceof SVGGeometryElement) || !visible(el)) continue;
      if (el.closest('defs, clipPath, mask, marker, pattern, symbol') !== null) continue;
      const cs = estilo(el);
      const opacidad = opacidadAcumulada(el);
      const alfaDe = (pintura: string, opacidadPropia: string): number =>
        pintura === 'none'
          ? 0
          : pintura.startsWith('url(')
            ? 1
            : (aRgba(pintura)?.a ?? 0) * numero(opacidadPropia, 1) * opacidad;
      const grosor = numero(cs.strokeWidth);
      const trazo = grosor > 0 && alfaDe(cs.stroke, cs.strokeOpacity) > 0.05;
      const alfaRelleno = alfaDe(cs.fill, cs.fillOpacity);
      const escala = escalaDe(el);
      const marcadores: { x: number; y: number; radio: number }[] = [];
      const m = el.getScreenCTM();
      for (const [propiedad, enLongitud] of [
        [cs.getPropertyValue('marker-start'), 0],
        [cs.getPropertyValue('marker-end'), 1],
      ] as const) {
        const marcador = propiedad === 'none' ? null : marcadorDe(propiedad);
        if (marcador === null || m === null) continue;
        const largo = el.getTotalLength();
        const punto = el.getPointAtLength(enLongitud * largo).matrixTransform(m);
        const unidades =
          marcador.markerUnits.baseVal === SVGMarkerElement.SVG_MARKERUNITS_STROKEWIDTH ? grosor : 1;
        const lado =
          Math.max(marcador.markerWidth.baseVal.value, marcador.markerHeight.baseVal.value) *
          unidades *
          escala;
        marcadores.push({ x: punto.x + window.scrollX, y: punto.y + window.scrollY, radio: lado * 0.75 });
      }
      const r = el.getBoundingClientRect();
      const holgura = (grosor * escala) / 2 + Math.max(0, ...marcadores.map((mk) => mk.radio));
      lista.push({
        el,
        caja: {
          x: r.left + window.scrollX - holgura,
          y: r.top + window.scrollY - holgura,
          ancho: r.width + 2 * holgura,
          alto: r.height + 2 * holgura,
        },
        trazo,
        relleno: alfaRelleno > 0.05,
        opaca: alfaRelleno >= 0.9,
        marcadores,
      });
    }
    formasDe.set(svg, lista);
    return lista;
  };
  const despues = (a: Node, b: Node): boolean =>
    (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

  const cruces: Cruce[] = [];
  const svgs = [...document.querySelectorAll('svg')]
    .filter((svg) => svg.ownerSVGElement === null && visible(svg))
    .map((svg) => {
      const r = svg.getBoundingClientRect();
      return {
        svg,
        caja: { x: r.left + window.scrollX, y: r.top + window.scrollY, ancho: r.width, alto: r.height },
      };
    });
  for (const [k, trozo] of textos.entries()) {
    const nodo = nodoDeTrozo[k];
    const el = nodo?.parentElement ?? null;
    if (el === null || trozo.tinta.ancho < 2 || trozo.tinta.alto < 2) continue;
    const textoSvg = el instanceof SVGElement ? el.closest('text') : null;
    const csTexto = estilo(textoSvg ?? el);
    // Un halo (el trazo del texto pintado antes que su relleno) borra las líneas que pasan por debajo.
    const halo =
      textoSvg !== null &&
      csTexto.paintOrder.startsWith('stroke') &&
      csTexto.stroke !== 'none' &&
      numero(csTexto.strokeWidth) * escalaDe(textoSvg) >= 1.5;
    // Un texto HTML con fondo propio también tapa lo que pasa por debajo.
    let conFondo = false;
    if (textoSvg === null) {
      for (let a: Element | null = el; a !== null && a !== cuerpo; a = padre(a)) {
        if ((aRgba(estilo(a).backgroundColor)?.a ?? 0) >= 0.9) {
          conFondo = true;
          break;
        }
      }
    }
    const { tinta } = trozo;
    const filas = tinta.alto >= 6 ? [0.25, 0.5, 0.75] : [0.5];
    const columnas = Math.min(40, Math.max(1, Math.floor((tinta.ancho - 2) / 3)));
    const puntos = filas.flatMap((f) =>
      Array.from({ length: columnas }, (_, c) => ({
        x: tinta.x + 1 + ((tinta.ancho - 2) * (c + 0.5)) / columnas,
        y: tinta.y + tinta.alto * f,
      })),
    );
    const propio = textoSvg === null ? null : raizSvg(textoSvg);
    for (const { svg, caja: cajaSvg } of svgs) {
      if (svg !== propio && (textoSvg !== null || conFondo)) continue;
      if (interseccion(tinta, cajaSvg) === null) continue;
      const zonas = dondeSeVenLosDos(svg, el);
      const aLaVista = puntos.filter((p) =>
        zonas.every(
          (zona) => p.x >= zona.x && p.x <= zona.x + zona.ancho && p.y >= zona.y && p.y <= zona.y + zona.alto,
        ),
      );
      if (aLaVista.length === 0) continue;
      const todas = formas(svg);
      for (const forma of todas) {
        if (interseccion(tinta, forma.caja) === null) continue;
        const m = forma.el.getScreenCTM();
        if (m === null) continue;
        const inversa = m.inverse();
        const encima = textoSvg !== null && despues(textoSvg, forma.el);
        if (!encima && halo) continue;
        // Formas opacas pintadas entre esta y el texto: lo que tapan no se ve.
        const entre =
          encima || textoSvg === null
            ? []
            : todas.filter((o) => o.opaca && despues(forma.el, o.el) && despues(o.el, textoSvg));
        let enTrazo = 0;
        let enRelleno = 0;
        let enMarcador = 0;
        let validos = 0;
        for (const p of aLaVista) {
          const vx = p.x - window.scrollX;
          const vy = p.y - window.scrollY;
          const tapadoEntre = entre.some((o) => {
            const mo = o.el.getScreenCTM();
            return mo !== null && o.el.isPointInFill(new DOMPoint(vx, vy).matrixTransform(mo.inverse()));
          });
          if (tapadoEntre) continue;
          validos += 1;
          const local = new DOMPoint(vx, vy).matrixTransform(inversa);
          if (forma.trazo && forma.el.isPointInStroke(local)) enTrazo += 1;
          if (forma.relleno && forma.el.isPointInFill(local)) enRelleno += 1;
          if (
            forma.marcadores.some(
              (mk) => Math.abs(mk.x - p.x) <= mk.radio && Math.abs(mk.y - p.y) <= mk.radio,
            )
          )
            enMarcador += 1;
        }
        const posicion = encima ? 'encima' : 'debajo';
        const dibujo = (): number => registrar(forma.el);
        if (enTrazo > 0)
          cruces.push({ trozo: k, dibujo: dibujo(), posicion, parte: 'trazo', muestras: enTrazo });
        if (enMarcador > 0)
          cruces.push({ trozo: k, dibujo: dibujo(), posicion, parte: 'marcador', muestras: enMarcador });
        if (encima && enRelleno > 0)
          cruces.push({ trozo: k, dibujo: dibujo(), posicion, parte: 'relleno', muestras: enRelleno });
        if (!encima && enRelleno > 0 && enRelleno < validos) {
          cruces.push({
            trozo: k,
            dibujo: dibujo(),
            posicion,
            parte: 'relleno',
            muestras: Math.min(enRelleno, validos - enRelleno),
          });
        }
      }
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Fijos, pegajosos y capa superior

  const todosLosElementos: Element[] = [];
  const recorrerElementos = (desde: Element | ShadowRoot): void => {
    for (const el of desde.querySelectorAll('*')) {
      todosLosElementos.push(el);
      if (el.shadowRoot !== null) recorrerElementos(el.shadowRoot);
    }
  };
  recorrerElementos(cuerpo);

  /**
   * Dónde tapa una barra, en coordenadas de la ventana: entera si tiene fondo; si es transparente,
   * solo sus partes con fondo y sus propias letras.
   */
  const zonasQuePinta = (el: Element): Caja[] => {
    const r = el.getBoundingClientRect();
    if (pintaFondo(el) || estilo(el).backdropFilter !== 'none')
      return [{ x: r.left, y: r.top, ancho: r.width, alto: r.height }];
    const zonas: Caja[] = [];
    for (const hijo of el.querySelectorAll('*')) {
      if (zonas.length >= 50) break;
      if (!visible(hijo) || !pintaFondo(hijo)) continue;
      const rh = hijo.getBoundingClientRect();
      if (rh.width > 0 && rh.height > 0)
        zonas.push({ x: rh.left, y: rh.top, ancho: rh.width, alto: rh.height });
    }
    for (const [k, trozo] of textos.entries()) {
      const nodo = nodoDeTrozo[k];
      if (nodo === undefined || !el.contains(nodo)) continue;
      const desX = trozo.fijo ? xInicial : window.scrollX;
      const desY = trozo.fijo ? yInicial : window.scrollY;
      zonas.push({ ...trozo.tinta, x: trozo.tinta.x - desX, y: trozo.tinta.y - desY });
    }
    return zonas;
  };

  const fijos: Fijo[] = [];
  const capaSuperior: { elemento: number; fijo: boolean }[] = [];
  for (const el of todosLosElementos) {
    const cs = estilo(el);
    if (el.matches(':popover-open, dialog:modal') && visible(el))
      capaSuperior.push({ elemento: registrar(el), fijo: cs.position === 'fixed' });
    if (cs.position !== 'fixed' && cs.position !== 'sticky') continue;
    if (enCapaSuperior(el) || !visible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    if (cs.position === 'fixed') {
      fijos.push({ elemento: registrar(el), zonas: zonasQuePinta(el), desde: 0, hasta: null });
      continue;
    }
    // Se pega a lo que se desplaza por dentro, y no a la ventana: una cabecera, a su tabla.
    if (recortesDe(el).some((r) => r.desplazable && r.elemento !== el)) continue;
    // Pegajoso: dónde estaría sin pegarse, y entre qué desplazamientos se pega.
    if (!(el instanceof HTMLElement)) continue;
    const previo = el.style.getPropertyValue('position');
    const prioridad = el.style.getPropertyPriority('position');
    el.style.setProperty('position', 'static', 'important');
    const natural = el.getBoundingClientRect();
    if (previo === '') el.style.removeProperty('position');
    else el.style.setProperty('position', previo, prioridad);
    const contenedor = padre(el);
    const rc = contenedor?.getBoundingClientRect();
    if (rc === undefined) continue;
    const arribaNatural = natural.top + window.scrollY;
    const finContenedor = rc.bottom + window.scrollY;
    // Relativas a lo alto del elemento, para colocarlas donde queda al pegarse.
    const zonas = zonasQuePinta(el).map((z) => ({ ...z, y: z.y - r.top }));
    if (cs.top !== 'auto') {
      const tope = numero(cs.top);
      fijos.push({
        elemento: registrar(el),
        zonas: zonas.map((z) => ({ ...z, y: z.y + tope })),
        desde: Math.max(0, arribaNatural - tope),
        hasta: Math.max(0, finContenedor - tope - natural.height),
      });
    } else if (cs.bottom !== 'auto') {
      const tope = numero(cs.bottom);
      const abajoNatural = natural.bottom + window.scrollY;
      fijos.push({
        elemento: registrar(el),
        zonas: zonas.map((z) => ({ ...z, y: z.y + altoVentana - tope - natural.height })),
        desde: Math.max(0, rc.top + window.scrollY + natural.height + tope - altoVentana),
        hasta: Math.max(0, abajoNatural + tope - altoVentana),
      });
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Lo que sobresale de la ventana por los lados

  const excesos = new Map<Element, { izquierda: number; derecha: number }>();
  const excesoDe = (el: Element): { izquierda: number; derecha: number } => {
    const guardado = excesos.get(el);
    if (guardado !== undefined) return guardado;
    const r = el.getBoundingClientRect();
    const izquierdaDoc = r.left + window.scrollX;
    const valor =
      r.width === 0 && r.height === 0
        ? { izquierda: 0, derecha: 0 }
        : {
            izquierda: Math.max(0, -izquierdaDoc),
            derecha: Math.max(0, izquierdaDoc + r.width - anchoVentana),
          };
    excesos.set(el, valor);
    return valor;
  };
  const desbordan: Desborda[] = [];
  for (const el of todosLosElementos) {
    if (esFijo(el) || enCapaSuperior(el) || el.getClientRects().length === 0) continue;
    const propio = excesoDe(el);
    if (propio.izquierda <= 0.5 && propio.derecha <= 0.5) continue;
    if (!visible(el)) continue;
    // Si lo recorta algo que lo deja dentro de la ventana, no se ve lo que sobra.
    const r = el.getBoundingClientRect();
    let zona: Caja | null = {
      x: r.left + window.scrollX,
      y: r.top + window.scrollY,
      ancho: r.width,
      alto: r.height,
    };
    for (const recorte of recortesDe(el).filter((rr) => rr.elemento !== el))
      zona = zona === null ? null : interseccion(zona, recorte.caja);
    if (zona === null || zona.x >= anchoVentana || zona.x + zona.ancho <= 0) continue;
    const visibleIzquierda = Math.max(0, -zona.x);
    const visibleDerecha = Math.max(0, zona.x + zona.ancho - anchoVentana);
    if (visibleIzquierda <= 0.5 && visibleDerecha <= 0.5) continue;
    const arriba = padre(el);
    const delPadre =
      arriba === null || arriba === cuerpo || arriba === raiz
        ? { izquierda: 0, derecha: 0 }
        : excesoDe(arriba);
    if (visibleIzquierda <= delPadre.izquierda + 0.5 && visibleDerecha <= delPadre.derecha + 0.5) continue;
    desbordan.push({
      elemento: registrar(el),
      izquierda: visibleIzquierda,
      derecha: visibleDerecha,
      pinta: pintaAlgo(el),
    });
    if (desbordan.length >= 50) break;
  }

  // ---------------------------------------------------------------------------------------------
  // Líneas por bloque de lectura y texto acortado

  const porBloque = new Map<Element, TrozoDeTexto[]>();
  for (const [k, bloque] of bloqueDeLectura) {
    const trozo = textos[k];
    if (trozo === undefined) continue;
    const lista = porBloque.get(bloque) ?? [];
    lista.push(trozo);
    porBloque.set(bloque, lista);
  }
  const lineas: LineasDeBloque[] = [];
  for (const [bloque, trozos] of porBloque) {
    const ordenados = [...trozos].sort((a, b) => a.caja.y + a.caja.alto / 2 - (b.caja.y + b.caja.alto / 2));
    const filas: { centro: number; alto: number; caracteres: string[] }[] = [];
    for (const trozo of ordenados) {
      const centro = trozo.caja.y + trozo.caja.alto / 2;
      const ultima = filas.at(-1);
      if (
        ultima !== undefined &&
        Math.abs(centro - ultima.centro) < Math.max(ultima.alto, trozo.caja.alto) / 2
      ) {
        ultima.caracteres.push(trozo.texto);
      } else {
        filas.push({ centro, alto: trozo.caja.alto, caracteres: [trozo.texto] });
      }
    }
    const largos = filas.map((f) => f.caracteres.join('').replace(/\s+/gu, ' ').trim().length);
    lineas.push({ elemento: registrar(bloque), lineas: filas.length, maximo: Math.max(0, ...largos) });
  }

  const elipsis: Elipsis[] = [];
  for (const el of todosLosElementos) {
    if (!(el instanceof HTMLElement)) continue;
    const cs = estilo(el);
    const cortaEnLinea =
      cs.textOverflow === 'ellipsis' && cs.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1;
    const cortaEnLineas =
      cs.getPropertyValue('-webkit-line-clamp') !== 'none' && el.scrollHeight > el.clientHeight + 1;
    if ((cortaEnLinea || cortaEnLineas) && visible(el)) {
      elipsis.push({
        elemento: registrar(el),
        oculto: cortaEnLinea ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight,
      });
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Vacíos, imágenes rotas, valores imposibles y referencias rotas

  const GRAFICOS =
    'img, svg, canvas, video, picture, iframe, object, embed, input, select, textarea, math, meter, progress, audio[controls]';
  const conContenido = (el: Element): boolean => {
    for (const nodo of [el, ...el.querySelectorAll('*')]) {
      if (!visible(nodo)) continue;
      for (const hijo of nodo.childNodes) if (hijo instanceof Text && hijo.data.trim() !== '') return true;
      if (nodo.matches(GRAFICOS)) {
        const r = nodo.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) return true;
      }
      const cs = estilo(nodo);
      if (cs.backgroundImage !== 'none' || cs.getPropertyValue('mask-image') !== 'none') return true;
      for (const seudo of ['::before', '::after']) {
        const contenido = getComputedStyle(nodo, seudo).content;
        if (!['none', 'normal', '""', "''"].includes(contenido)) return true;
      }
    }
    return false;
  };
  const vacios: number[] = [];
  const vaciosVistos = new Set<Element>();
  const DEBEN_TENER_ALGO = [
    'h1, h2, h3, h4, h5, h6, p, li, figure, figcaption, blockquote, button, a[href], label, summary, legend, caption, dt, dd, ul, ol, dl',
    '[data-lamina], [data-diseccion], [data-laboratorio], [data-instrumento], [data-ejemplo], [data-ejecucion], [data-medicion], [data-rayosx]',
  ].join(', ');
  for (const el of cuerpo.querySelectorAll(DEBEN_TENER_ALGO)) {
    if (!visible(el) || [...vaciosVistos].some((v) => v.contains(el))) continue;
    if (el.closest('svg') !== null && !(el instanceof HTMLElement)) continue;
    if (!conContenido(el)) {
      vaciosVistos.add(el);
      vacios.push(registrar(el));
    }
  }

  const imagenesRotas = [...document.images]
    .filter(
      (img) =>
        visible(img) &&
        img.complete &&
        img.naturalWidth === 0 &&
        img.currentSrc !== '' &&
        !/\.svg(?:[?#]|$)/iu.test(img.currentSrc),
    )
    .map((img) => registrar(img));

  const GEOMETRICOS = [
    'd',
    'x',
    'y',
    'x1',
    'y1',
    'x2',
    'y2',
    'cx',
    'cy',
    'r',
    'rx',
    'ry',
    'width',
    'height',
    'points',
    'transform',
    'viewBox',
    'offset',
    'stroke-width',
    'stroke-dasharray',
    'font-size',
    'opacity',
    'fill-opacity',
    'stroke-opacity',
    'dx',
    'dy',
    'rotate',
    'textLength',
    'pathLength',
    'refX',
    'refY',
    'markerWidth',
    'markerHeight',
    'style',
  ];
  const IMPOSIBLE = /\bNaN\b|\bInfinity\b|\bundefined\b|\[object Object\]|(?:^|[\s,(:])null(?:[\s,);]|$)/u;
  const referenciasRotas: ReferenciaRota[] = [];
  const existe = (id: string): boolean => {
    try {
      return document.getElementById(decodeURIComponent(id)) !== null;
    } catch {
      return document.getElementById(id) !== null;
    }
  };
  const IDREFS = [
    'aria-labelledby',
    'aria-describedby',
    'aria-controls',
    'aria-owns',
    'aria-details',
    'aria-flowto',
    'aria-errormessage',
    'aria-activedescendant',
    'popovertarget',
    'commandfor',
    'headers',
    'list',
    'form',
    'anchor',
  ];
  for (const el of todosLosElementos) {
    const enSvg = el instanceof SVGElement;
    for (const atributo of enSvg ? GEOMETRICOS : ['style']) {
      const valor = el.getAttribute(atributo);
      if (valor !== null && IMPOSIBLE.test(valor))
        atributosInvalidos.push({ elemento: registrar(el), atributo, valor });
    }
    if (enSvg) {
      for (const atributo of ['width', 'height', 'r', 'rx', 'ry']) {
        const valor = el.getAttribute(atributo);
        if (valor !== null && numero(valor) < 0)
          atributosInvalidos.push({ elemento: registrar(el), atributo, valor });
      }
      const caja = el.getAttribute('viewBox');
      if (caja !== null) {
        const partes = caja
          .trim()
          .split(/[\s,]+/u)
          .map(Number);
        if (
          partes.length !== 4 ||
          partes.some((p) => !Number.isFinite(p)) ||
          (partes[2] ?? 0) <= 0 ||
          (partes[3] ?? 0) <= 0
        ) {
          atributosInvalidos.push({ elemento: registrar(el), atributo: 'viewBox', valor: caja });
        }
      }
    }
    for (const atributo of IDREFS) {
      const valor = el.getAttribute(atributo);
      if (valor === null || valor.trim() === '') continue;
      for (const id of valor.trim().split(/\s+/u))
        if (!existe(id)) referenciasRotas.push({ elemento: registrar(el), atributo, destino: id });
    }
    if (el instanceof HTMLLabelElement && el.htmlFor !== '' && !existe(el.htmlFor)) {
      referenciasRotas.push({ elemento: registrar(el), atributo: 'for', destino: el.htmlFor });
    }
    const href = el.getAttribute('href') ?? el.getAttribute('xlink:href');
    if (
      href !== null &&
      href.startsWith('#') &&
      href.length > 1 &&
      (el instanceof SVGUseElement ||
        el instanceof HTMLAnchorElement ||
        el instanceof SVGAElement ||
        el instanceof HTMLAreaElement)
    ) {
      const destino = href.slice(1);
      const conNombre = document.getElementsByName(destino).length > 0;
      if (!existe(destino) && !conNombre && destino.toLowerCase() !== 'top') {
        referenciasRotas.push({ elemento: registrar(el), atributo: 'href', destino });
      }
    }
    const cs = estilo(el);
    const pinturas = enSvg
      ? [
          cs.fill,
          cs.stroke,
          cs.clipPath,
          cs.mask,
          cs.filter,
          cs.getPropertyValue('marker-start'),
          cs.getPropertyValue('marker-mid'),
          cs.getPropertyValue('marker-end'),
        ]
      : [cs.clipPath, cs.mask, cs.filter];
    for (const pintura of pinturas) {
      for (const coincidencia of pintura.matchAll(/url\("?([^")]*)"?\)/gu)) {
        const direccion = coincidencia[1] ?? '';
        const almohadilla = direccion.indexOf('#');
        if (almohadilla === -1) continue;
        const delDocumento =
          almohadilla === 0 || direccion.slice(0, almohadilla) === location.href.split('#')[0];
        const id = direccion.slice(almohadilla + 1);
        if (delDocumento && id !== '' && !existe(id))
          referenciasRotas.push({ elemento: registrar(el), atributo: 'url()', destino: id });
      }
    }
  }

  // Las declaraciones, al final: así sus elementos quedan registrados con todo lo demás.
  const declaraciones = declarados.map((el) => ({
    elemento: registrar(el),
    valor: el.getAttribute('data-auditoria') ?? '',
  }));

  return {
    ventana: { ancho: anchoVentana, alto: altoVentana },
    desplazamiento: { x: xInicial, y: yInicial },
    documento: { ancho: anchoDocumento, alto: altoDocumento },
    elementos,
    declaraciones,
    textos,
    escondidos,
    controles,
    tapados,
    cruces,
    desbordan,
    capaSuperior,
    fijos,
    lineas,
    elipsis,
    vacios,
    imagenesRotas,
    atributosInvalidos: atributosInvalidos.filter(
      (a, i, lista) => lista.findIndex((b) => b.elemento === a.elemento && b.atributo === a.atributo) === i,
    ),
    referenciasRotas,
  };
}
