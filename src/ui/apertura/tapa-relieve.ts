/**
 * El relieve de la tapa. Sus ocho capas están a distinta altura, así que al mirarla desde un lado se corren unas respecto
 * a otras. Desde dónde se mira lo dice el ratón y, en un teléfono, cómo se tiene en la mano.
 */
export interface Mirada {
  /** De −1, desde la izquierda, a 1, desde la derecha. */
  readonly x: number;
  /** De −1, desde arriba, a 1, desde abajo. */
  readonly y: number;
}
export const DE_FRENTE: Mirada = { x: 0, y: 0 };

/** Lo que se corre la capa de delante mirando desde el todo, en unidades del dibujo de la tapa. La de atrás no se mueve. */
export const CORRE = { x: 17, y: 8 } as const;

/** Cuánto se corre una capa. `cerca` va de 0, la de atrás, a 1, la de delante. */
export const corrida = ({ x, y }: Mirada, cerca: number): readonly [x: number, y: number] => [
  0 - x * cerca * CORRE.x,
  0 - y * cerca * CORRE.y,
];

/** Lo que falta para llegar se reparte: cuanto más lejos, más deprisa. */
const PRISA = 7;
const LLEGA = 1e-3;
const paso = (de: number, a: number, dt: number): number => {
  const falta = (a - de) * Math.exp(-dt * PRISA);
  return Math.abs(falta) < LLEGA ? a : a - falta;
};
export const acercarse = (de: Mirada, a: Mirada, dt: number): Mirada => ({
  x: paso(de.x, a.x, dt),
  y: paso(de.y, a.y, dt),
});

/** Grados que hay que inclinar el teléfono para ver la tapa desde el todo. */
const GRADOS = 22;
const entre = (v: number): number => Math.min(1, Math.max(-1, v));

/** Corre las capas según desde dónde se mira. Devuelve cómo dejar de hacerlo. */
export function darRelieve(tapa: HTMLElement): () => void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => undefined;
  const capas = [...tapa.querySelectorAll<SVGElement>('[data-cerca]')].map((capa) => ({
    capa,
    cerca: Number(capa.dataset['cerca']),
  }));
  const nombre = tapa.querySelector<HTMLElement>('[data-brillo]');
  const apagar = new AbortController();
  const { signal } = apagar;
  let mira = DE_FRENTE;
  let meta = DE_FRENTE;
  let antes = 0;
  let pendiente = 0;

  const pintar = (ahora: number): void => {
    pendiente = 0;
    mira = acercarse(mira, meta, antes === 0 ? 1 / 60 : Math.min(0.05, (ahora - antes) / 1000));
    antes = ahora;
    for (const { capa, cerca } of capas) {
      const [x, y] = corrida(mira, cerca);
      capa.style.transform = `translate3d(calc(${x.toFixed(2)} * var(--u)), calc(${y.toFixed(2)} * var(--v)), 0)`;
    }
    nombre?.style.setProperty('--brillo', `${(50 - mira.x * 42 - mira.y * 14).toFixed(1)}%`);
    if (mira.x !== meta.x || mira.y !== meta.y) pendiente = requestAnimationFrame(pintar);
    else antes = 0;
  };
  const mirar = (desde: Mirada): void => {
    meta = desde;
    pendiente ||= requestAnimationFrame(pintar);
  };

  window.addEventListener(
    'pointermove',
    ({ clientX, clientY, pointerType }) => {
      if (pointerType !== 'touch')
        mirar({ x: entre((clientX / innerWidth) * 2 - 1), y: entre((clientY / innerHeight) * 2 - 1) });
    },
    { signal, passive: true },
  );
  document.documentElement.addEventListener(
    'pointerleave',
    () => {
      mirar(DE_FRENTE);
    },
    { signal },
  );
  // En un teléfono manda la mano. Se cuenta desde como estaba al empezar, que casi nunca es de pie.
  let como: { readonly beta: number; readonly gamma: number } | null = null;
  window.addEventListener(
    'deviceorientation',
    ({ beta, gamma }) => {
      if (beta === null || gamma === null) return;
      como ??= { beta, gamma };
      mirar({ x: entre((gamma - como.gamma) / GRADOS), y: entre((como.beta - beta) / GRADOS) });
    },
    { signal },
  );
  return () => {
    apagar.abort();
    cancelAnimationFrame(pendiente);
  };
}
