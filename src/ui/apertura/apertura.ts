/**
 * El primer pliego, vivo: se abre la tapa, se pulsa la tecla Intro del dibujo y la película sale de la lámina. Aquí
 * solo se reparte lo que hace la mano; el pase está en `pase.ts` y la tapa, en `tapa.ts`.
 */
import { PARADAS } from './paradas.ts';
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
  PageUp: 4,
  PageDown: -4,
  Home: -Infinity,
  End: Infinity,
};

/** Lo que se espera, en milisegundos, a que la hoja que lleva hasta la tecla acabe de pasar. */
const PARA_LLEGAR = 4000;
/** Donde no hay tarjeta gráfica que valga, la tecla pasa la página: a la vuelta empieza el mismo viaje, por escrito. */
const DESCENSO = '#descenso';
/** Lo que ya tiene su tecla: con el foco en un enlace o en un botón, el espacio es suyo. */
const CON_SU_TECLA = 'a:not([data-a-la-tecla]), button:not([data-intro])';

/** Si la página del ordenador es una de las que se ven. Con la tapa puesta, o a medio abrir, no hay nada que pulsar. */
function seVeLaTecla(): boolean {
  if (document.documentElement.dataset['abierto'] === undefined) return false;
  const pagina = document.querySelector('.paginas .pliego[data-lado="derecha"]')?.getBoundingClientRect();
  return pagina !== undefined && pagina.left < innerWidth && pagina.right > 0;
}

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
    if (seVeLaTecla()) void empezar();
  });
  // Y la palabra del texto. Si el ordenador está en la página siguiente, el enlace lleva hasta allí y entonces se pulsa.
  const libro = document.querySelector<HTMLElement>('[data-libro]');
  document.querySelector('.paginas [data-a-la-tecla]')?.addEventListener('click', (evento) => {
    if (seVeLaTecla()) {
      evento.preventDefault();
      void empezar();
      return;
    }
    // Recién abierto, el libro también avisa de que está quieto sin haber pasado ninguna hoja: ese aviso no es.
    const llegada = new AbortController();
    const signal = AbortSignal.any([llegada.signal, AbortSignal.timeout(PARA_LLEGAR)]);
    libro?.addEventListener(
      'libro:pagina-quieta',
      () => {
        if (!seVeLaTecla()) return;
        llegada.abort();
        void empezar();
      },
      { signal },
    );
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
      const enLoSuyo = evento.target instanceof Element && evento.target.closest(CON_SU_TECLA) !== null;
      if (evento.key === ' ' && enLoSuyo) return;
      evento.preventDefault();
      if (evento.key === ' ') pase.alternar();
      else void pase.posar();
    },
    { capture: true },
  );
}

/** Dónde se cuenta lo que pasa en ese segundo. Más cerca de la tecla que de los chips, a la vuelta; si no, donde lleve su parada. */
function dondeSeCuenta(segundo: number): string {
  const deLejos = ({ t }: { readonly t: number }): number => Math.abs(t - segundo);
  const cerca = PARADAS.toSorted((a, b) => deLejos(a) - deLejos(b))[0];
  if (cerca === undefined || deLejos(cerca) > segundo) return DESCENSO;
  const suya = document.querySelector<HTMLAnchorElement>(`.paginas [data-etapa="${cerca.id}"]`);
  return suya?.href ?? DESCENSO;
}

function atenderPerfil(perfil: HTMLElement, pase: Pase): void {
  const fin = Number(perfil.getAttribute('aria-valuemax') ?? 0);
  const ir = async (segundo: number, enElPerfil: boolean): Promise<void> => {
    if (!(await pase.irA(segundo, enElPerfil))) location.assign(dondeSeCuenta(segundo));
  };
  const llevar = ({ clientX }: PointerEvent): void => {
    const { left, width } = perfil.getBoundingClientRect();
    void ir(((clientX - left) / width) * fin, true);
  };
  perfil.addEventListener('pointerdown', (evento) => {
    if (evento.button !== 0) return;
    perfil.setPointerCapture(evento.pointerId);
    llevar(evento);
  });
  perfil.addEventListener('pointermove', (evento) => {
    // Donde no hay 3D, el primer toque ya ha pasado la página.
    if (perfil.hasPointerCapture(evento.pointerId) && pase.enMarcha) llevar(evento);
  });
  for (const suelta of ['pointerup', 'pointercancel'] as const)
    perfil.addEventListener(suelta, () => {
      pase.dejarElPerfil();
    });
  perfil.addEventListener('keydown', (evento) => {
    const paso = EN_EL_PERFIL[evento.key];
    if (paso === undefined || evento.ctrlKey || evento.metaKey || evento.altKey) return;
    evento.preventDefault();
    void ir(pase.segundo + paso, false);
  });
}

function prepararPliego(): void {
  const aire = document.querySelector<HTMLElement>('[data-escenario]');
  const perfil = document.querySelector<HTMLElement>('.paginas [data-perfil]');
  if (aire === null || perfil === null) return;
  const pase = new Pase(aire, perfil);
  atenderIntro(pase);
  atenderAire(aire, pase);
  atenderPerfil(perfil, pase);
  // Con la película en el aire no se pasa la página: primero se posa.
  document
    .querySelector<HTMLElement>('[data-libro]')
    ?.addEventListener('libro:antes-de-pasar', ({ detail }) => {
      if (pase.enMarcha) detail.esperar(pase.posar(AL_PASAR));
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
  // Con el libro abierto hay unos segundos hasta que alguien pulse la tecla: da tiempo a traer el motor. Si no llega, ya se
  // volverá a pedir al pulsarla.
  const traer = (): void => {
    pedirRodaje().then(
      ({ calentar }) => {
        calentar();
      },
      () => undefined,
    );
  };
  // Safari no sabe esperar a que no haya nada que hacer.
  if (typeof requestIdleCallback === 'undefined') setTimeout(traer, 200);
  else requestIdleCallback(traer);
});
