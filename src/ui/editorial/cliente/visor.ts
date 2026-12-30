/**
 * El visor de fichas: una sola ventana flotante por página en la que se abren los términos, los hitos,
 * las clases de afirmación y las obras citadas.
 *
 * Lo que está abierto lo decide el canal de lectura, que comparten todos los componentes del libro: abrir
 * una ficha desde otra la apila, «Volver» o Escape la desapila y cerrar vacía la pila. Las clases de
 * afirmación no son elementos del libro, así que se abren aquí mismo, por encima de lo que haya.
 *
 * Las fichas vienen en plantillas que la página ya trae. La de un término que la página no trae se pide
 * a su página del glosario la primera vez que el lector se acerca al enlace.
 */
import { CLASES_DE_ELEMENTO } from '#dominio/conexiones/conexiones.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { canal } from '#ui/armazon/canal.ts';
import { colocar } from './colocar.ts';

/** Las clases de elemento cuyas fichas abre este visor. */
const PROPIAS = ['termino', 'hito', 'recurso'] as const;
const CATEGORIA = 'categoria:';
const MARGEN = 8;
const SEPARACION = 6;

function esElemento(valor: string): valor is Elemento {
  return CLASES_DE_ELEMENTO.some((clase) => valor.startsWith(`${clase}:`));
}

function esPropio(valor: string): valor is Elemento {
  return PROPIAS.some((clase) => valor.startsWith(`${clase}:`));
}

const selector = (atributo: string, valor: string) => `[${atributo}="${CSS.escape(valor)}"]`;

function plantillaDe(clave: string): HTMLTemplateElement | null {
  return document.querySelector<HTMLTemplateElement>(`template${selector('data-ficha', clave)}`);
}

/** Píxeles de un tamaño en `rem`, que crece si el lector agranda la letra. */
const rem = (cuantos: number) =>
  cuantos * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

/** Lo que tapa una barra fija arriba: las páginas que la tienen lo declaran en `scroll-padding-top`. */
function reservaArriba(): number {
  const valor = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
  return Number.isFinite(valor) ? valor : 0;
}

/** La columna de texto en la que está la palabra: el párrafo, la lista o la celda que la contiene. */
function columnaDe(ancla: Element): { izquierda: number; derecha: number } | null {
  const bloque = ancla.closest('p, li, dd, dt, blockquote, td, th, figcaption, h2, h3, h4');
  if (bloque === null) return null;
  const { left, right } = bloque.getBoundingClientRect();
  return { izquierda: left, derecha: right };
}

class VisorDeFichas extends HTMLElement {
  #desmontar: (() => void) | null = null;

  connectedCallback(): void {
    this.#desmontar ??= montar(this);
  }

  disconnectedCallback(): void {
    this.#desmontar?.();
    this.#desmontar = null;
  }
}

function montar(anfitrion: HTMLElement): (() => void) | null {
  const panel = anfitrion.querySelector<HTMLElement>('[data-ed-panel]');
  const cuerpo = anfitrion.querySelector<HTMLElement>('[data-ed-cuerpo]');
  const volver = anfitrion.querySelector<HTMLButtonElement>('[data-ed-volver]');
  const textoVolver = anfitrion.querySelector<HTMLElement>('[data-ed-volver-texto]');
  const cerrar = anfitrion.querySelector<HTMLButtonElement>('[data-ed-cerrar]');
  if (panel === null || cuerpo === null || volver === null || textoVolver === null || cerrar === null)
    return null;
  const casa = panel.parentElement ?? anfitrion;

  /** El último enlace pulsado de cada ficha: su palabra y el lugar exacto de una cita. */
  const disparadores = new Map<string, HTMLElement>();
  /** La ficha de una clase de afirmación, abierta por encima de lo que diga el canal. */
  let local: string | null = null;
  let mostrada: string | null = null;
  /** La palabra del texto desde la que se abrió la primera ficha: ahí vuelve el foco al cerrar. */
  let origen: HTMLElement | null = null;
  let devolverFoco = true;
  let pendiente = 0;
  let unico = 0;
  const pedidas = new Map<string, Promise<boolean>>();

  const abierta = () => panel.matches(':popover-open');

  const cima = (): string | null => {
    if (local !== null) return local;
    const ultima = canal.actual().abiertos.at(-1);
    return ultima !== undefined && esPropio(ultima) ? ultima : null;
  };

  const anterior = (): string | null => {
    if (local !== null) {
      const debajo = canal.actual().abiertos.at(-1);
      return debajo !== undefined && esPropio(debajo) ? debajo : null;
    }
    const debajo = canal.actual().abiertos.at(-2);
    return debajo !== undefined && esPropio(debajo) ? debajo : null;
  };

  /** Pide al glosario la página de un término y se queda con sus plantillas. */
  const traer = (clave: string, direccion: string): Promise<boolean> => {
    const conocida = pedidas.get(clave);
    if (conocida !== undefined) return conocida;
    const fichero = document.querySelector('[data-ed-fichero]') ?? casa;
    const promesa = fetch(direccion)
      .then((respuesta) =>
        respuesta.ok ? respuesta.text() : Promise.reject(new Error(String(respuesta.status))),
      )
      .then((html) => {
        const documento = new DOMParser().parseFromString(html, 'text/html');
        for (const plantilla of documento.querySelectorAll<HTMLTemplateElement>(
          'template[data-ficha], template[data-adelanto]',
        )) {
          const clave = plantilla.dataset['ficha'] ?? plantilla.dataset['adelanto'] ?? '';
          const atributo = plantilla.dataset['ficha'] === undefined ? 'data-adelanto' : 'data-ficha';
          if (document.querySelector(`template${selector(atributo, clave)}`) === null) {
            fichero.append(document.importNode(plantilla, true));
          }
        }
        const suelta = documento.querySelector(`article${selector('data-ficha-de', clave)}`);
        if (suelta !== null && plantillaDe(clave) === null) {
          const plantilla = document.createElement('template');
          plantilla.dataset['ficha'] = clave;
          plantilla.content.append(document.importNode(suelta, true));
          fichero.append(plantilla);
        }
        return plantillaDe(clave) !== null;
      })
      // Un fallo también se recuerda: si el glosario no responde, no se le vuelve a preguntar en cada roce.
      .catch(() => false);
    pedidas.set(clave, promesa);
    return promesa;
  };

  const direccionDe = (clave: string): string | null => {
    const enlace =
      disparadores.get(clave) ?? document.querySelector<HTMLElement>(`a${selector('data-abre', clave)}`);
    return enlace instanceof HTMLAnchorElement ? enlace.href : null;
  };

  const marcarOrigen = (marcar: boolean) => {
    origen?.classList.toggle('ed-abierto', marcar);
  };

  const ocultar = () => {
    const teniaFoco = panel.contains(document.activeElement);
    if (abierta()) panel.hidePopover();
    panel.removeAttribute('aria-labelledby');
    cuerpo.replaceChildren();
    mostrada = null;
    marcarOrigen(false);
    if (teniaFoco && devolverFoco && origen?.isConnected === true) origen.focus({ preventScroll: true });
    origen = null;
  };

  /** Coloca el panel junto a su palabra sin salirse de la ventana ni taparla. */
  const recolocar = (permitirDesplazar = true): void => {
    if (!abierta()) return;
    const ventana = { ancho: document.documentElement.clientWidth, alto: window.innerHeight };
    const ancho = Math.min(rem(26), ventana.ancho - 2 * MARGEN);
    panel.style.width = `${ancho}px`;
    panel.style.maxHeight = 'none';
    const altoNatural = panel.getBoundingClientRect().height;
    const ancla =
      mostrada !== null && origen?.isConnected === true && origen.getClientRects().length > 0 ? origen : null;
    const caja = ancla?.getBoundingClientRect();
    const sitio = colocar(
      caja === undefined
        ? null
        : { izquierda: caja.left, derecha: caja.right, arriba: caja.top, abajo: caja.bottom },
      {
        ventana,
        reservaArriba: reservaArriba(),
        margen: MARGEN,
        separacion: SEPARACION,
        columna: ancla === null ? null : columnaDe(ancla),
      },
      { anchoPreferido: ancho, altoNatural, altoMinimo: rem(10) },
      { desplazar: permitirDesplazar },
    );
    if (sitio.modo === 'desplazar') {
      window.scrollBy({ top: sitio.delta, behavior: 'instant' });
      recolocar(false);
      return;
    }
    panel.dataset['modo'] = sitio.modo;
    panel.style.left = `${sitio.x}px`;
    panel.style.top = `${sitio.y}px`;
    panel.style.width = `${sitio.ancho}px`;
    panel.style.maxHeight = `${sitio.altoMaximo}px`;
  };

  let cuadro = 0;
  const programar = () => {
    if (cuadro !== 0) return;
    cuadro = requestAnimationFrame(() => {
      cuadro = 0;
      recolocar(false);
    });
  };
  const observador = new ResizeObserver(programar);

  const pintar = (clave: string, plantilla: HTMLTemplateElement) => {
    const ficha = document.importNode(plantilla.content, true);
    unico += 1;
    for (const opcion of ficha.querySelectorAll<HTMLInputElement>('input[type="radio"]')) {
      opcion.name = `${opcion.name}-${unico}`;
    }
    const adelanto = document.querySelector<HTMLTemplateElement>(
      `template${selector('data-adelanto', clave)}`,
    );
    if (adelanto !== null) ficha.querySelector('header')?.after(document.importNode(adelanto.content, true));
    const lugar = disparadores.get(clave)?.dataset['lugar'];
    if (lugar !== undefined && lugar !== '') {
      for (const hueco of ficha.querySelectorAll('[data-cita-lugar]')) hueco.textContent = `, ${lugar}`;
      for (const texto of ficha.querySelectorAll('[data-lugar-texto]')) texto.textContent = lugar;
      for (const aviso of ficha.querySelectorAll<HTMLElement>('[data-citado-aqui]')) aviso.hidden = false;
    }
    const titulo = ficha.querySelector<HTMLElement>('[data-ficha-titulo]');
    if (titulo !== null) {
      titulo.id = 'ed-visor-titulo';
      panel.setAttribute('aria-labelledby', titulo.id);
    } else {
      panel.removeAttribute('aria-labelledby');
    }

    observador.disconnect();
    cuerpo.replaceChildren(ficha);
    cuerpo.scrollTop = 0;
    for (const hijo of cuerpo.children) observador.observe(hijo);
    mostrada = clave;

    const atras = anterior();
    const nombreAtras =
      atras === null ? null : plantillaDe(atras)?.content.querySelector('[data-ficha-titulo]')?.textContent;
    volver.hidden = atras === null && local === null;
    textoVolver.textContent =
      nombreAtras === null || nombreAtras === undefined ? 'Volver' : `Volver a «${nombreAtras.trim()}»`;

    if (!abierta()) {
      // Justo detrás de su palabra: el tabulador pasa de la palabra a la ficha y de la ficha al texto.
      if (origen !== null && origen.isConnected && !panel.contains(origen)) origen.after(panel);
      panel.showPopover();
      marcarOrigen(true);
    }
    recolocar();
    titulo?.focus({ preventScroll: true });
  };

  const mostrar = () => {
    const clave = cima();
    if (clave === null) {
      ocultar();
      return;
    }
    if (clave === mostrada && abierta()) return;
    const plantilla = plantillaDe(clave);
    if (plantilla !== null) {
      pintar(clave, plantilla);
      return;
    }
    const direccion = direccionDe(clave);
    if (direccion === null) return;
    if (!clave.startsWith('termino:')) {
      window.location.assign(direccion);
      return;
    }
    pendiente += 1;
    const esta = pendiente;
    void traer(clave, direccion).then((hay) => {
      if (esta !== pendiente || cima() !== clave) return;
      const lista = plantillaDe(clave);
      if (hay && lista !== null) pintar(clave, lista);
      else window.location.assign(direccion);
    });
  };

  const cerrarTodo = (conFoco: boolean) => {
    devolverFoco = conFoco;
    local = null;
    if (canal.actual().abiertos.length > 0) canal.enviar({ tipo: 'cerrar' });
    else mostrar();
    devolverFoco = true;
  };

  const retroceder = () => {
    if (local !== null) {
      local = null;
      mostrar();
    } else {
      canal.enviar({ tipo: 'volver' });
    }
  };

  const alPulsar = (evento: MouseEvent) => {
    if (evento.defaultPrevented || evento.button !== 0) return;
    if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
    const objetivo = evento.target instanceof Element ? evento.target : null;
    const disparador = objetivo?.closest<HTMLElement>('[data-abre]');
    const clave = disparador?.dataset['abre'];
    if (disparador === null || disparador === undefined || clave === undefined) return;
    const elemento = esPropio(clave) ? clave : null;
    if (elemento === null && !clave.startsWith(CATEGORIA)) return;
    evento.preventDefault();
    const dentro = panel.contains(disparador);
    if (!dentro && disparador === origen && abierta()) {
      cerrarTodo(true);
      return;
    }
    disparadores.set(clave, disparador);
    if (!dentro) {
      cerrarTodo(false);
      origen = disparador;
    }
    if (elemento === null) {
      local = clave;
      mostrar();
    } else {
      local = null;
      canal.enviar({ tipo: 'abrir', elemento });
    }
  };

  const alApretar = (evento: PointerEvent) => {
    if (!abierta()) return;
    const objetivo = evento.target instanceof Element ? evento.target : null;
    if (objetivo === null || panel.contains(objetivo) || objetivo.closest('[data-abre]') !== null) return;
    cerrarTodo(false);
  };

  const alTeclear = (evento: KeyboardEvent) => {
    if (evento.key !== 'Escape' || evento.defaultPrevented) return;
    evento.preventDefault();
    evento.stopPropagation();
    retroceder();
  };

  /** Señalar: el elemento bajo el puntero o el foco se ilumina en todos los sitios en que aparece. */
  let senalado: string | null = null;
  const alAcercarse = (evento: Event) => {
    const objetivo = evento.target instanceof Element ? evento.target : null;
    const senalable = objetivo?.closest<HTMLElement>('[data-senalable][data-elemento]') ?? null;
    const elemento = senalable?.dataset['elemento'] ?? null;
    const enlace = objetivo?.closest<HTMLAnchorElement>('a[data-abre^="termino:"]') ?? null;
    const clave = enlace?.dataset['abre'];
    if (enlace !== null && clave !== undefined && plantillaDe(clave) === null) void traer(clave, enlace.href);
    if (elemento === senalado) return;
    senalado = elemento;
    canal.enviar({ tipo: 'senalar', elemento: elemento !== null && esElemento(elemento) ? elemento : null });
  };
  const alAlejarse = (evento: PointerEvent) => {
    if (evento.relatedTarget !== null || senalado === null) return;
    senalado = null;
    canal.enviar({ tipo: 'senalar', elemento: null });
  };
  const iluminar = (elemento: Elemento | null) => {
    for (const viejo of document.querySelectorAll('.ed-senalado')) viejo.classList.remove('ed-senalado');
    if (elemento === null) return;
    for (const nuevo of document.querySelectorAll(`[data-senalable]${selector('data-elemento', elemento)}`)) {
      nuevo.classList.add('ed-senalado');
    }
  };

  const alCopiar = (evento: MouseEvent) => {
    const boton = evento.target instanceof Element ? evento.target.closest('[data-copiar]') : null;
    if (boton === null) return;
    const ficha = boton.closest('.ed-ficha');
    const cita = ficha?.querySelector('[data-cita]')?.textContent.replace(/\s+/gu, ' ').trim() ?? '';
    const aviso = ficha?.querySelector('[data-copiado]');
    const avisar = (texto: string) => {
      if (aviso !== null && aviso !== undefined) aviso.textContent = texto;
    };
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(cita))
      .then(
        () => avisar('Cita copiada.'),
        () => {
          const texto = ficha?.querySelector('[data-cita]');
          if (texto !== null && texto !== undefined) window.getSelection()?.selectAllChildren(texto);
          avisar('No se ha podido copiar: la cita queda seleccionada para copiarla a mano.');
        },
      );
  };

  const quitarDelCanal = canal.escuchar((lectura, suceso) => {
    if (suceso.tipo === 'senalar') {
      iluminar(lectura.senalado);
      return;
    }
    if (suceso.tipo === 'abrir' || suceso.tipo === 'volver' || suceso.tipo === 'cerrar') {
      local = null;
      mostrar();
    }
  });

  // Sin JavaScript, la etiqueta de una clase de afirmación no hace nada y se ve desactivada.
  for (const boton of document.querySelectorAll<HTMLButtonElement>('button[data-abre][disabled]')) {
    boton.disabled = false;
  }

  const opciones = { passive: true } as const;
  document.addEventListener('click', alPulsar);
  document.addEventListener('pointerdown', alApretar, opciones);
  document.addEventListener('pointerover', alAcercarse, opciones);
  document.addEventListener('focusin', alAcercarse);
  document.addEventListener('pointerout', alAlejarse, opciones);
  window.addEventListener('scroll', programar, { passive: true, capture: true });
  window.addEventListener('resize', programar, opciones);
  panel.addEventListener('keydown', alTeclear);
  panel.addEventListener('click', alCopiar);
  volver.addEventListener('click', retroceder);
  const alCerrar = () => cerrarTodo(true);
  // La palabra se va con su hoja, y la ficha con ella. El foco no vuelve: llevaría el libro atrás.
  const alPasarLaHoja = () => cerrarTodo(false);
  /**
   * El libro ha rehecho sus páginas, como al girar el teléfono. Si la palabra está en una lámina, puede habérsela llevado a
   * otro sitio, y entonces el navegador cierra la ficha y no lo dice. Se abre otra vez junto a su palabra.
   */
  const alRehacerse = () => {
    if (mostrada === null) return;
    if (!abierta()) {
      panel.showPopover();
      recolocar(false);
      if (document.activeElement === document.body)
        cuerpo.querySelector<HTMLElement>('[data-ficha-titulo]')?.focus({ preventScroll: true });
    }
    programar();
  };
  const libro = document.querySelector('[data-libro]');
  libro?.addEventListener('libro:antes-de-pasar', alPasarLaHoja);
  libro?.addEventListener('libro:pagina-quieta', alRehacerse);
  cerrar.addEventListener('click', alCerrar);

  return () => {
    quitarDelCanal();
    observador.disconnect();
    document.removeEventListener('click', alPulsar);
    document.removeEventListener('pointerdown', alApretar);
    document.removeEventListener('pointerover', alAcercarse);
    document.removeEventListener('focusin', alAcercarse);
    document.removeEventListener('pointerout', alAlejarse);
    window.removeEventListener('scroll', programar, { capture: true });
    window.removeEventListener('resize', programar);
    panel.removeEventListener('keydown', alTeclear);
    panel.removeEventListener('click', alCopiar);
    volver.removeEventListener('click', retroceder);
    cerrar.removeEventListener('click', alCerrar);
    libro?.removeEventListener('libro:antes-de-pasar', alPasarLaHoja);
    libro?.removeEventListener('libro:pagina-quieta', alRehacerse);
    if (panel.parentElement !== casa) casa.append(panel);
  };
}

if (customElements.get('ed-visor') === undefined) customElements.define('ed-visor', VisorDeFichas);
