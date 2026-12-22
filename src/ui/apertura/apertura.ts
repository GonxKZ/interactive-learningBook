/**
 * El primer pliego, vivo: se abre la tapa, se pulsa la tecla Intro del dibujo y la película sale de la lámina. Aquí
 * solo se reparte lo que hace la mano; el pase está en `pase.ts` y la tapa, en `tapa.ts`.
 */
import type { DetalleAntesDePasar } from '#ui/armazon/libro.ts';
import { Pase, pedirRodaje } from './pase.ts';
import { prepararTapa } from './tapa.ts';

/** Lo que hay que mover el dedo para que sea girar y no tocar. */
const UMBRAL = 5;
const SEGUNDOS_POR_TECLA = 0.5;
/** El libro espera 300 ms a que se recoja lo que esté levantado. */
const AL_PASAR = 0.27;
const EN_EL_PERFIL: Readonly<Record<string, number>> = {
  ArrowRight: SEGUNDOS_POR_TECLA,
  ArrowUp: SEGUNDOS_POR_TECLA,
  ArrowLeft: -SEGUNDOS_POR_TECLA,
  ArrowDown: -SEGUNDOS_POR_TECLA,
  PageDown: 4,
  PageUp: -4,
  Home: -Infinity,
  End: Infinity,
};

/** Donde no hay tarjeta gráfica que valga, la tecla pasa la página: el descenso está grabado a la vuelta. */
const DESCENSO = '#descenso';

function atenderIntro(pase: Pase): void {
  const empezar = async (): Promise<void> => {
    if (!(await pase.empezar())) location.hash = DESCENSO;
  };
  for (const tecla of document.querySelectorAll('[data-intro]'))
    tecla.addEventListener('click', () => void empezar());
  // La del teclado de verdad también vale, si no se está en otra cosa.
  document.addEventListener('keydown', (evento) => {
    const enAlgo =
      evento.target instanceof Element && evento.target.closest('a, button, input, [role]') !== null;
    if (evento.key !== 'Enter' || evento.defaultPrevented || evento.repeat || enAlgo || pase.enMarcha) return;
    const delante = document.querySelector('.paginas .pliego[data-lado="derecha"]')?.getBoundingClientRect();
    if (delante === undefined || delante.left > innerWidth || delante.right < 0) return;
    void empezar();
  });
}

function atenderAire(aire: HTMLElement, pase: Pase): void {
  let desde: { readonly x: number; readonly y: number; readonly id: number } | null = null;
  let girar: ((dx: number, dy: number) => void) | null = null;
  aire.addEventListener('pointerdown', (evento) => {
    if (evento.button !== 0 || !evento.isPrimary) return;
    desde = { x: evento.clientX, y: evento.clientY, id: evento.pointerId };
  });
  aire.addEventListener('pointermove', ({ clientX, clientY, pointerId }) => {
    if (desde?.id !== pointerId) return;
    const [dx, dy] = [clientX - desde.x, clientY - desde.y];
    if (girar === null) {
      if (Math.hypot(dx, dy) < UMBRAL) return;
      girar = pase.coger();
      aire.setPointerCapture(pointerId);
    }
    girar(dx, dy);
  });
  const dejar = (tocando: boolean): void => {
    if (desde === null) return;
    const { x, y } = desde;
    desde = null;
    if (girar === null) {
      if (tocando) pase.tocar(x, y);
      return;
    }
    girar = null;
    pase.soltar();
  };
  aire.addEventListener('pointerup', () => {
    dejar(true);
  });
  aire.addEventListener('pointercancel', () => {
    dejar(false);
  });
  // Antes que el libro, para que las teclas de la película no pasen la página.
  window.addEventListener(
    'keydown',
    (evento) => {
      if (!pase.enMarcha || (evento.key !== ' ' && evento.key !== 'Escape')) return;
      evento.preventDefault();
      if (evento.key === ' ') pase.alternar();
      else void pase.posar();
    },
    { capture: true },
  );
}

function atenderPerfil(perfil: HTMLElement, pase: Pase): void {
  const fin = Number(perfil.getAttribute('aria-valuemax') ?? 0);
  const llevar = ({ clientX }: PointerEvent): void => {
    const { left, width } = perfil.getBoundingClientRect();
    void pase.irA(((clientX - left) / width) * fin, true);
  };
  perfil.addEventListener('pointerdown', (evento) => {
    if (evento.button !== 0) return;
    perfil.setPointerCapture(evento.pointerId);
    llevar(evento);
  });
  perfil.addEventListener('pointermove', (evento) => {
    if (perfil.hasPointerCapture(evento.pointerId)) llevar(evento);
  });
  for (const suelta of ['pointerup', 'pointercancel'] as const)
    perfil.addEventListener(suelta, () => {
      pase.dejarElPerfil();
    });
  perfil.addEventListener('keydown', (evento) => {
    const paso = EN_EL_PERFIL[evento.key];
    if (paso === undefined || evento.ctrlKey || evento.metaKey || evento.altKey) return;
    evento.preventDefault();
    void pase.irA(pase.segundo + paso, false);
  });
}

/** Con la película en el aire no se pasa la página: primero se posa. */
function recogerAntes({ detail }: CustomEvent<DetalleAntesDePasar>, pase: Pase): void {
  detail.esperar(pase.posar(AL_PASAR));
}

function prepararPliego(): void {
  const aire = document.querySelector<HTMLElement>('[data-escenario]');
  const perfil = document.querySelector<HTMLElement>('.paginas [data-perfil]');
  if (aire === null || perfil === null) return;
  const pase = new Pase(aire, perfil);
  atenderIntro(pase);
  atenderAire(aire, pase);
  atenderPerfil(perfil, pase);
  document.querySelector('[data-libro]')?.addEventListener('libro:antes-de-pasar', (evento) => {
    if (pase.enMarcha && evento instanceof CustomEvent) recogerAntes(evento, pase);
  });
  window.addEventListener('resize', () => {
    pase.medir();
  });
}

prepararPliego();
prepararTapa(() => {
  try {
    sessionStorage.setItem('estratos:abierto', '');
  } catch {
    // Sin sitio donde guardarlo, la próxima vez el libro vuelve a estar cerrado.
  }
  // Con el libro abierto hay unos segundos hasta que alguien pulse la tecla: da tiempo a traer el motor.
  requestIdleCallback(
    () =>
      void pedirRodaje().then(({ calentar }) => {
        calentar();
      }),
  );
});
