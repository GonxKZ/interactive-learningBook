/** Abrir el libro: con un toque, con el teclado o llevándose la tapa con el dedo. */
import { CERRADA, enLaMano, laAcabaDeAbrir, llevar, mover, reposa, soltada } from './tapa-peso.ts';
import type { Tapa } from './tapa-peso.ts';
import { darRelieve } from './tapa-relieve.ts';

const pedir = <Clase extends Element>(donde: ParentNode, selector: string, clase: new () => Clase): Clase => {
  const hallado = donde.querySelector(selector);
  if (hallado instanceof clase) return hallado;
  throw new Error(`Falta «${selector}» en la tapa`);
};

/**
 * Las teclas que en el libro pasan páginas. Cerrado, las de ir hacia delante lo abren y las demás no hacen nada. Intro
 * también lo abre, porque es la que cualquiera prueba delante de un libro cerrado.
 */
const ADELANTE = new Set(['ArrowRight', 'PageDown', ' ', 'End', 'Enter']);
const ATRAS = new Set(['ArrowLeft', 'PageUp', 'Home']);
/** Lo que hay que mover el dedo para que sea llevarse la tapa y no tocarla. */
const UMBRAL = 6;

export function prepararTapa(alAbrir: () => void): void {
  const raiz = document.documentElement;
  const tapa = document.querySelector<HTMLElement>('[data-tapa]');
  const libro = document.querySelector<HTMLElement>('[data-libro]');
  if (tapa === null || libro === null || raiz.dataset['abierto'] !== undefined) {
    alAbrir();
    return;
  }
  const tabla = pedir(tapa, '[data-tabla]', HTMLElement);
  const boton = pedir(tapa, '[data-abrir]', HTMLButtonElement);
  const sombra = pedir(tapa, '[data-sombra]', HTMLElement);
  /** A doble página, el libro cerrado está en el centro y se aparta para hacer sitio a la tapa. Como en `apertura.css`. */
  const aDoblePagina = window.matchMedia(
    '((min-width: 64rem) and (min-aspect-ratio: 6/5)) or ((min-width: 40rem) and (max-height: 32rem))',
  );
  libro.inert = true;
  const quitarRelieve = darRelieve(tapa);

  let estado: Tapa = CERRADA;
  let laAbren = false;
  let cogida: { readonly id: number; readonly x: number } | null = null;
  /** Si el último toque ha acabado llevándose la tapa: entonces el clic que trae detrás no es otro toque. */
  let arrastrada = false;
  let antes = 0;
  let pendiente = 0;

  // Directamente en cada elemento: una propiedad en la raíz obligaría a recalcular el libro entero en cada imagen.
  const penumbras = [...tapa.querySelectorAll<HTMLElement>('[data-penumbra]')];
  const pintar = (): void => {
    // Se está abriendo: el grabado que hay debajo hace falta ya.
    raiz.dataset['cargada'] ??= '';
    const { grados } = estado;
    const parte = grados / 180;
    const seno = Math.sin((grados * Math.PI) / 180);
    tabla.style.transform = `rotateY(${(-grados).toFixed(3)}deg)`;
    const lado = aDoblePagina.matches ? -25 * (1 - parte * parte * (3 - 2 * parte)) : 0;
    for (const cual of [libro, tapa]) cual.style.translate = `${lado.toFixed(3)}% 0`;
    for (const luz of penumbras)
      luz.style.opacity = (seno * 0.42 * Number(luz.dataset['penumbra'])).toFixed(3);
    // Del otro lado ya no llega sombra ninguna.
    sombra.style.opacity = (0.5 * Math.max(0, 1 - parte * 1.5)).toFixed(3);
    sombra.style.transform = `scaleX(${Math.max(0.06, Math.cos(Math.min(grados, 90) * (Math.PI / 180))).toFixed(3)})`;
  };

  const acabar = (): void => {
    quitarRelieve();
    raiz.dataset['abierto'] = '';
    libro.inert = false;
    libro.style.translate = '';
    window.removeEventListener('keydown', conTecla, { capture: true });
    if (document.activeElement === boton || document.activeElement === document.body)
      libro.querySelector<HTMLElement>('main')?.focus({ preventScroll: true });
    alAbrir();
  };

  const paso = (ahora: number): void => {
    pendiente = 0;
    if (cogida !== null && arrastrada) return;
    // Si el ordenador va justo se ven menos imágenes, pero la tapa tarda lo mismo.
    const dt = antes === 0 ? 1 / 60 : Math.min(0.25, (ahora - antes) / 1000);
    antes = ahora;
    estado = mover(estado, dt, laAbren);
    if (estado.grados > 97) laAbren = false;
    pintar();
    if (!reposa(estado) || laAbren) {
      pendiente = requestAnimationFrame(paso);
      return;
    }
    antes = 0;
    if (estado.grados === 180) {
      acabar();
      return;
    }
    // Cerrada otra vez: que mande la hoja de estilo, por si cambia la ventana.
    for (const cual of [libro, tapa]) cual.style.translate = '';
  };
  const soltar = (): void => {
    antes = 0;
    pendiente ||= requestAnimationFrame(paso);
  };

  const abrir = (): void => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      acabar();
      return;
    }
    laAbren = true;
    soltar();
  };

  function conTecla(evento: KeyboardEvent): void {
    if (evento.ctrlKey || evento.metaKey || evento.altKey) return;
    const adelante = ADELANTE.has(evento.key);
    if (!adelante && !ATRAS.has(evento.key)) return;
    evento.preventDefault();
    if (adelante) abrir();
  }
  window.addEventListener('keydown', conTecla, { capture: true });
  boton.addEventListener('click', ({ detail }) => {
    if (detail === 0 || !arrastrada) abrir();
  });
  tapa.addEventListener(
    'wheel',
    ({ deltaY, ctrlKey }) => {
      if (!ctrlKey && deltaY > 4) abrir();
    },
    { passive: true },
  );

  // — Con la mano ————————————————————————————————————————————————————————————————
  /** Cuándo llegó el último aviso de que el dedo se movía. */
  let ultimo = 0;
  tabla.addEventListener('pointerdown', (evento) => {
    if (evento.button !== 0 || !evento.isPrimary) return;
    arrastrada = false;
    cogida = { id: evento.pointerId, x: evento.clientX };
  });
  tabla.addEventListener('pointermove', (evento) => {
    if (cogida?.id !== evento.pointerId) return;
    if (!arrastrada) {
      if (Math.abs(evento.clientX - cogida.x) < UMBRAL) return;
      arrastrada = true;
      laAbren = false;
      tabla.setPointerCapture(evento.pointerId);
      estado = { ...estado, velocidad: 0 };
      ultimo = evento.timeStamp;
    }
    // Del lomo al dedo: 1 en el borde de la tapa cerrada y −1 en el de la abierta.
    const lomo = tapa.getBoundingClientRect().left + tabla.offsetLeft;
    const grados = enLaMano((evento.clientX - lomo) / tabla.offsetWidth);
    estado = llevar(estado, grados, (evento.timeStamp - ultimo) / 1000);
    ultimo = evento.timeStamp;
    pintar();
  });
  const dejar = ({ timeStamp }: PointerEvent): void => {
    if (cogida === null) return;
    cogida = null;
    if (!arrastrada) return;
    estado = soltada(estado, (timeStamp - ultimo) / 1000);
    laAbren = laAcabaDeAbrir(estado);
    soltar();
  };
  tabla.addEventListener('pointerup', dejar);
  tabla.addEventListener('pointercancel', dejar);
}
