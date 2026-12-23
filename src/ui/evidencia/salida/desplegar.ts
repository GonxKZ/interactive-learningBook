/**
 * El doblez de una salida que no cabe en su hoja. Abrirla y cerrarla ya lo hace el navegador con `popover`; aquí se
 * añade lo que no puede hacer solo:
 *
 * - Todo el doblez se toca, y no solo el trozo del botón. Si la tabla cabe, el teclado se salta el botón.
 * - En un teléfono de pie, la hoja sale tumbada si así cabe más.
 * - Se despliega en paños, como un mapa, desde el sitio en que estaba doblada.
 */
import { prefiereMenosMovimiento } from '#ui/movimiento/movil.ts';

const DURACION = 620;
const FOTOGRAMAS = 24;
/** Lo que mide un paño, más o menos, en píxeles. */
const ANCHO_DE_PANO = 280;
/** Casi de canto. Con noventa grados justos no se vería nada en el primer fotograma. */
const DOBLADO = (86 * Math.PI) / 180;
/** Lo que mide la letra más pequeña, el avance de cada una y los márgenes de la hoja: lo mismo dice evidencia.css. */
const LETRA = { minima: 11, avance: 0.5, margenes: 68 } as const;

const botonDe = (texto: Element | null | undefined): HTMLButtonElement | null =>
  texto?.querySelector<HTMLButtonElement>('.sl-doblez') ?? null;

/** Dónde empieza el doblez, contado desde el principio de la fila. Si pasa de su ancho, la tabla cabe. */
const estaDoblada = (boton: HTMLButtonElement): boolean =>
  boton.offsetLeft < (boton.parentElement?.clientWidth ?? 0) - 1;

const anchos = new ResizeObserver((cambios) => {
  for (const { target } of cambios) {
    const boton = botonDe(target);
    if (boton !== null) boton.inert = !estaDoblada(boton);
  }
});

function tumbar(hoja: HTMLElement): void {
  const letras = Number(getComputedStyle(hoja).getPropertyValue('--letras'));
  const necesita = letras * LETRA.avance * LETRA.minima + LETRA.margenes;
  hoja.toggleAttribute('data-tumbada', necesita > innerWidth && innerHeight > innerWidth);
}

const suavizar = (t: number): number => 1 - (1 - t) ** 3;

/** Los paños, cada uno colgado del borde del anterior: al girar uno se lleva a los que le siguen. */
function hacerPanos(hoja: HTMLElement, cuantos: number, ancho: number, alto: number): readonly HTMLElement[] {
  const panos: HTMLElement[] = [];
  const cada = ancho / cuantos;
  for (let i = 0; i < cuantos; i++) {
    const pano = document.createElement('div');
    pano.className = 'pano';
    pano.style.inlineSize = `${cada}px`;
    if (i > 0) pano.style.insetInlineStart = `${cada}px`;
    const cara = document.createElement('div');
    cara.className = 'pano-cara';
    const copia = document.createElement('div');
    copia.className = 'pano-hoja';
    copia.style.cssText = `inline-size:${ancho}px;block-size:${alto}px;margin-inline-start:${-i * cada}px`;
    copia.append(...[...hoja.children].map((parte) => parte.cloneNode(true)));
    const luz = document.createElement('div');
    luz.className = 'pano-luz';
    cara.append(copia, luz);
    pano.append(cara);
    panos.at(-1)?.append(pano);
    panos.push(pano);
  }
  return panos;
}

/** Cierra lo que quede de la vez anterior: la hoja puede cerrarse a medio abrir. */
function recoger(hoja: HTMLElement): void {
  hoja.querySelector(':scope > .panos')?.remove();
  hoja.removeAttribute('data-abriendose');
}

function desplegar(hoja: HTMLElement, boton: HTMLElement | null): void {
  recoger(hoja);
  if (prefiereMenosMovimiento()) return;
  const [ancho, alto] = [hoja.clientWidth, hoja.clientHeight];
  const cuantos = Math.min(4, Math.max(2, Math.round(ancho / ANCHO_DE_PANO)));
  const capa = document.createElement('div');
  capa.className = 'panos';
  capa.inert = true;
  const panos = hacerPanos(hoja, cuantos, ancho, alto);
  const [primero] = panos;
  if (primero === undefined) return;
  capa.append(primero);

  // Tumbada, lo que en la pantalla es bajar en la hoja es ir de lado: sale del centro.
  const suya = hoja.getBoundingClientRect();
  const doblez = hoja.hasAttribute('data-tumbada') ? undefined : boton?.getBoundingClientRect();
  const lejos = {
    x: doblez === undefined ? 0 : doblez.x + doblez.width / 2 - (suya.x + suya.width / 2),
    y: doblez === undefined ? 0 : doblez.y + doblez.height / 2 - (suya.y + suya.height / 2),
  };
  const tiempos = Array.from({ length: FOTOGRAMAS + 1 }, (_, i) => i / FOTOGRAMAS);
  /** El ángulo de cada paño: el último acaba de abrirse un poco después que el primero. */
  const angulo = (pano: number, t: number): number => {
    const retraso = (0.22 * pano) / cuantos;
    return DOBLADO * (1 - suavizar(Math.min(1, Math.max(0, (t - retraso) / (1 - 0.22)))));
  };
  const cada = ancho / cuantos;
  const opciones: KeyframeAnimationOptions = { duration: DURACION, fill: 'both' };
  const marcha = capa.animate(
    tiempos.map((t) => {
      const ocupa = panos.reduce((suma, _, i) => suma + cada * Math.cos(angulo(i, t)), 0);
      const falta = 1 - suavizar(t);
      return { transform: `translate(${lejos.x * falta + (ancho - ocupa) / 2}px, ${lejos.y * falta}px)` };
    }),
    opciones,
  );
  for (const [i, pano] of panos.entries()) {
    const signo = i % 2 === 0 ? 1 : -1;
    pano.animate(
      tiempos.map((t) => {
        const giro = angulo(i, t) + (i === 0 ? 0 : angulo(i - 1, t));
        return { transform: `rotateY(${(signo * giro * 180) / Math.PI}deg)` };
      }),
      opciones,
    );
    pano.querySelector(':scope > .pano-cara > .pano-luz')?.animate(
      tiempos.map((t) => ({ opacity: Math.sin(angulo(i, t)) * (signo > 0 ? 0.42 : 0.16) })),
      opciones,
    );
  }
  hoja.setAttribute('data-abriendose', '');
  hoja.append(capa);
  const acabar = (): void => {
    if (capa.isConnected) recoger(hoja);
  };
  marcha.finished.then(acabar, acabar);
}

/** Tocar fuera cierra la hoja: si lo que se toca es su propio doblez, no tiene que volver a abrirse. */
let estabaAbierta = false;
document.addEventListener(
  'pointerdown',
  () => {
    estabaAbierta = document.querySelector('.hoja-suelta:popover-open') !== null;
  },
  { capture: true },
);

document.addEventListener('click', (evento) => {
  if (!(evento.target instanceof Element) || estabaAbierta || evento.target.closest('button') !== null)
    return;
  const fila = evento.target.closest('.salida-texto .sl[data-fila]');
  const boton = botonDe(fila?.closest('.salida-texto'));
  if (fila === null || boton === null || !estaDoblada(boton)) return;
  if (evento.clientX - fila.getBoundingClientRect().left < boton.offsetLeft) return;
  // Al cerrar la hoja, el foco vuelve a quien lo tenía al abrirla. Una fila no lo coge al tocarla.
  boton.focus({ preventScroll: true });
  boton.click();
});

for (const hoja of document.querySelectorAll<HTMLElement>('.hoja-suelta')) {
  const boton = document.querySelector<HTMLElement>(`.sl-doblez[popovertarget="${CSS.escape(hoja.id)}"]`);
  hoja.addEventListener('beforetoggle', ({ newState }) => {
    if (newState === 'open') tumbar(hoja);
    else recoger(hoja);
  });
  hoja.addEventListener('toggle', ({ newState }) => {
    if (newState === 'open') desplegar(hoja, boton);
  });
}

for (const texto of document.querySelectorAll('.salida-texto:has(.sl-doblez)')) anchos.observe(texto);

addEventListener('resize', () => {
  const abierta = document.querySelector<HTMLElement>('.hoja-suelta:popover-open');
  if (abierta !== null) tumbar(abierta);
});
