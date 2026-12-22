/**
 * Presta un montaje levantado al controlador de láminas, que lleva los gestos, el teclado, la ficha y «¿y si no
 * estuviera?» sin saber con qué está hecho el dibujo. Cumple su interfaz `Dibujante` (`src/ui/anatomia/dibujante.ts`).
 */
import type { IndiceDeAnatomia } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import type { Montaje } from '#dominio/montaje/montaje.ts';

/** De la `Escena` del motor, solo lo que hace falta. */
export interface EscenaPrestada {
  readonly cajaDe: (
    pieza: string,
  ) => { readonly x: number; readonly y: number; readonly width: number; readonly height: number } | null;
  readonly piezaEn: (x: number, y: number) => { readonly pieza: string | null } | null;
  readonly destacar: (piezas: Iterable<string>) => void;
  readonly ir: (mandos: { readonly foco?: number; readonly hondura?: number }) => void;
  readonly fijar: (mandos: { readonly hondura: number }) => void;
  readonly mando: (cual: 'hondura') => { readonly valor: number; readonly destino: number };
  readonly poner: (montaje: Montaje) => void;
  readonly retirar: () => void;
}

/** Del aspecto de la lámina, lo que se ve en un montaje. */
export interface AspectoDelMontaje {
  readonly foco: IdPieza | null;
  readonly vecinas: ReadonlySet<IdPieza>;
  readonly quitadas: ReadonlySet<IdPieza>;
}

interface Rectangulo {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

/**
 * A qué hondura se mira una pieza. Si se puede entrar en ella, a la de dentro. Si solo se ve, a la suya. Si no tiene
 * cuerpo, a la de la primera que la contiene y sí lo tiene.
 */
export function honduraDe(pieza: IdPieza | null, montaje: Montaje, indice: IndiceDeAnatomia): number {
  if (pieza === null) return 0;
  const camino = niveles(montaje);
  for (const id of [pieza, ...indice.ancestros(pieza).map((p) => p.id)]) {
    const seEntra = camino.findIndex(({ dentro }) => dentro?.pieza === id);
    if (seEntra >= 0) return seEntra + 1;
    const seVe = camino.findIndex(({ solidos }) => solidos.some((solido) => solido.pieza === id));
    if (seVe >= 0) return seVe;
  }
  return 0;
}

/** El montaje sin unas piezas, en todos sus niveles. Lo que no cambia es el mismo objeto. */
export function sinPiezas(montaje: Montaje, quitadas: ReadonlySet<IdPieza>): Montaje {
  if (quitadas.size === 0) return montaje;
  const solidos = montaje.solidos.filter(({ pieza }) => pieza === undefined || !quitadas.has(pieza));
  const { dentro, ...resto } = montaje;
  if (dentro === undefined) return { ...resto, solidos };
  return { ...resto, solidos, dentro: { ...dentro, montaje: sinPiezas(dentro.montaje, quitadas) } };
}

/** `montaje` da el de ahora mismo: si la ilustración cambia de estado, lo que se quita se quita del último. */
export function dibujanteDeMontaje(escena: EscenaPrestada, montaje: () => Montaje, indice: IndiceDeAnatomia) {
  let faltaban = '';
  const cajaDe = (pieza: IdPieza): Rectangulo | null => {
    const caja = escena.cajaDe(pieza);
    return caja === null ? null : { x: caja.x, y: caja.y, ancho: caja.width, alto: caja.height };
  };
  return {
    // No hay elementos del documento: el controlador pone su botón transparente encima de `cajaDe`.
    elementosDe: (): readonly HTMLElement[] => [],
    cajaDe,
    piezasEn: ({ x, y }: { readonly x: number; readonly y: number }): readonly IdPieza[] => {
      const pieza = escena.piezaEn(x, y)?.pieza ?? null;
      return pieza === null ? [] : [pieza, ...indice.ancestros(pieza).map(({ id }) => id)];
    },
    relacionEn: (): null => null,
    seLee: (pieza: IdPieza): boolean => cajaDe(pieza) !== null,
    // Los nombres son HTML y los coloca la lámina: aquí no se escribe ninguno.
    rotulos: (): readonly [] => [],
    mostrar({ foco, vecinas, quitadas }: AspectoDelMontaje): void {
      escena.destacar(foco === null ? [] : [foco, ...vecinas]);
      escena.ir({ foco: foco === null ? 0 : 1 });
      const faltan = [...quitadas].sort().join(' ');
      if (faltan === faltaban) return;
      faltaban = faltan;
      escena.poner(sinPiezas(montaje(), quitadas));
    },
    mirar(vista: IdPieza | null, como: 'viajando' | 'de-golpe'): Promise<void> {
      const hondura = honduraDe(vista, montaje(), indice);
      if (como === 'de-golpe') escena.fijar({ hondura });
      else escena.ir({ hondura });
      return new Promise((llegar) => {
        const comprobar = (): void => {
          const { valor, destino } = escena.mando('hondura');
          if (valor === destino || destino !== hondura) llegar();
          else requestAnimationFrame(comprobar);
        };
        comprobar();
      });
    },
    retirar(): void {
      escena.retirar();
    },
  };
}
