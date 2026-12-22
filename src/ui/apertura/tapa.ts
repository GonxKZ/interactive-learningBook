/** Abrir el libro: con un toque, con el teclado o llevándose la tapa con el dedo. */
import { CERRADA, enLaMano, mover, reposa } from './tapa-peso.ts';
import type { Tapa } from './tapa-peso.ts';

const pedir = <Clase extends Element>(donde: ParentNode, selector: string, clase: new () => Clase): Clase => {
  const hallado = donde.querySelector(selector);
  if (hallado instanceof clase) return hallado;
  throw new Error(`Falta «${selector}» en la tapa`);
};

/** Las teclas que en el libro pasan páginas. Cerrado, las de ir hacia delante lo abren y las demás no hacen nada. */
const ADELANTE = new Set(['ArrowRight', 'PageDown', ' ', 'End']);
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
  libro.inert = true;

  let estado: Tapa = CERRADA;
  let laAbren = false;
  let cogida: { readonly id: number; readonly x: number } | null = null;
  /** Si el último toque ha acabado llevándose la tapa: entonces el clic que trae detrás no es otro toque. */
  let arrastrada = false;
  let antes = 0;
  let pendiente = 0;

  const pintar = (): void => {
    const { grados } = estado;
    const parte = grados / 180;
    const seno = Math.sin((grados * Math.PI) / 180);
    raiz.style.setProperty('--grados', grados.toFixed(3));
    raiz.style.setProperty('--fuera', (parte * parte * (3 - 2 * parte)).toFixed(4));
    raiz.style.setProperty('--penumbra', (seno * 0.42).toFixed(3));
    // La sombra se acorta según la tapa se pone de pie, y del otro lado ya no llega.
    raiz.style.setProperty('--sombra-fuerza', (0.5 * Math.max(0, 1 - parte * 1.5)).toFixed(3));
    raiz.style.setProperty(
      '--sombra-llega',
      `${Math.max(6, 100 * Math.cos(Math.min(grados, 90) * (Math.PI / 180))).toFixed(1)}%`,
    );
  };

  const acabar = (): void => {
    raiz.dataset['abierto'] = '';
    libro.inert = false;
    for (const cual of ['--grados', '--fuera', '--penumbra', '--sombra-fuerza', '--sombra-llega'])
      raiz.style.removeProperty(cual);
    window.removeEventListener('keydown', conTecla, { capture: true });
    if (document.activeElement === boton || document.activeElement === document.body)
      libro.querySelector<HTMLElement>('main')?.focus({ preventScroll: true });
    alAbrir();
  };

  const paso = (ahora: number): void => {
    pendiente = 0;
    if (cogida !== null && arrastrada) return;
    const dt = antes === 0 ? 1 / 60 : Math.min(0.05, (ahora - antes) / 1000);
    antes = ahora;
    estado = mover(estado, dt, laAbren);
    if (estado.grados > 97) laAbren = false;
    pintar();
    if (!reposa(estado) || laAbren) {
      pendiente = requestAnimationFrame(paso);
      return;
    }
    antes = 0;
    if (estado.grados === 180) acabar();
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
  let ultima = { grados: 0, cuando: 0 };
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
      ultima = { grados: estado.grados, cuando: evento.timeStamp };
    }
    // Del lomo al dedo: 1 en el borde de la tapa cerrada y −1 en el de la abierta.
    const lomo = tapa.getBoundingClientRect().left + tabla.offsetLeft;
    const grados = enLaMano((evento.clientX - lomo) / tabla.offsetWidth);
    const dt = (evento.timeStamp - ultima.cuando) / 1000;
    const velocidad = dt > 0 ? (grados - ultima.grados) / dt : 0;
    ultima = { grados, cuando: evento.timeStamp };
    estado = { grados, velocidad: 0.6 * estado.velocidad + 0.4 * Math.max(-700, Math.min(700, velocidad)) };
    pintar();
  });
  const dejar = (): void => {
    if (cogida === null) return;
    cogida = null;
    if (arrastrada) soltar();
  };
  tabla.addEventListener('pointerup', dejar);
  tabla.addEventListener('pointercancel', dejar);
}
