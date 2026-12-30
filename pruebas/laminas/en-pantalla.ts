/** Lo que lleva escrito una lámina en un paso, y si se lee en una ventana de cada ancho. */
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { camaraDeEstampa } from '#dominio/grabado/geometria.ts';
import { conPasoAdelante } from '#dominio/libro/encuadre.ts';
import type { Tamano } from '#dominio/libro/estampas.ts';
import {
  altoDeLetra,
  daLaCara,
  esquinasDelLetrero,
  LEGIBLE,
  letrerosDe,
  letrerosDePieza,
} from '#dominio/libro/legible.ts';
import type { Letrero } from '#dominio/libro/legible.ts';
import { esquinasDe, miradaDe } from '#dominio/libro/llamadas.ts';
import { losQueSeBorran } from '#dominio/libro/seguir.ts';
import type { Pose, Solido } from '#dominio/montaje/montaje.ts';
import { ANCHOS } from './anchos.ts';

export interface Corta {
  readonly donde: string;
  readonly texto: string;
  readonly mide: number;
}

/** Lo que hay delante en un paso: sus piezas, desde dónde se miran y de cuál se habla. */
export interface EnPantalla {
  readonly caso: string;
  readonly numero: number;
  readonly nivel: number;
  /** La lámina entera, tal como está en el papel: de ella se lee lo que quepa. */
  readonly entera?: boolean;
  /** Pieza a pieza, cada una se mira apartada de las demás. */
  readonly separadas?: boolean;
  readonly pieza: string;
  readonly solidos: readonly Solido[];
  readonly pose: Pose;
}

export type EnCadaPaso = (tamano: Tamano, alto: number) => readonly EnPantalla[];

export function lasQueNoSeLeen({ piezas }: Lamina, enCadaPaso: EnCadaPaso): readonly Corta[] {
  const deDentro = (id: string): readonly string[] =>
    piezas.filter(({ padre }) => padre === id).flatMap((una) => [una.id, ...deDentro(una.id)]);
  return Object.entries(ANCHOS).flatMap(([ventana, { tamano, ancho, alto }]) =>
    enCadaPaso(tamano, alto).flatMap(({ caso, numero, entera = false, separadas = false, ...una }) => {
      const { pieza, solidos, pose } = una;
      const hijas = deDentro(pieza);
      const esquinas = esquinasDe(solidos, separadas ? 1 : 0);
      const propias = esquinas.filter(({ solido }) => solido.pieza === pieza);
      const suyas =
        propias.length > 0
          ? propias
          : esquinas.filter(({ solido }) => solido.pieza !== undefined && hijas.includes(solido.pieza));
      if (suyas.length === 0 || entera) return [];
      const mirada = miradaDe(camaraDeEstampa(conPasoAdelante(pose), ancho, alto));
      const dentro = (uno: Letrero): boolean =>
        esquinasDelLetrero(uno)
          .map(mirada.proyector)
          .every(({ x, y }) => x > -1 && y > -1 && x < ancho + 1 && y < alto + 1);
      const cortas = (letreros: readonly Letrero[]): readonly Corta[] =>
        letreros
          .filter((uno) => daLaCara(uno, mirada))
          .map((uno) => ({
            donde: `${ventana} ${caso} ${String(numero)}`,
            texto: uno.texto,
            mide: dentro(uno) ? altoDeLetra(uno, mirada) : 0,
          }))
          .filter(({ mide }) => mide < LEGIBLE);
      const como = separadas ? 'separadas' : 'juntas';
      const puntos = suyas.flatMap((suya) => suya.puntos);
      // Lo que está dentro de otra pieza tiene, en el hilo, su propio paso: se lee al llegar a él.
      const deEllas = separadas ? [] : hijas;
      const todas = cortas(letrerosDePieza(letrerosDe(solidos, como), { pieza, puntos, deDentro: deEllas }));
      // De varias iguales, en el hilo basta con que se lea una.
      const iguales = propias
        .map(({ solido }) => letrerosDe([solido], como))
        .filter((letreros) => letreros.some((uno) => daLaCara(uno, mirada)));
      const seLeeUna =
        separadas && iguales.length > 1 && iguales.some((letreros) => cortas(letreros).length === 0);
      return seLeeUna ? [] : todas;
    }),
  );
}

/** Los que se leían en un paso y se borran en el siguiente, con su pieza a la vista y sin alejarse de ella. */
export const losQueSeVan = (enCadaPaso: EnCadaPaso): readonly string[] =>
  Object.entries(ANCHOS).flatMap(([ventana, { tamano, ancho, alto }]) => {
    const pasos = enCadaPaso(tamano, alto);
    return pasos.flatMap((ahora, i) => {
      const antes = pasos[i - 1];
      // De una pieza a la siguiente se cambia de asunto. Dentro de un caso, no.
      if (antes?.caso !== ahora.caso || antes.nivel !== ahora.nivel || ahora.separadas === true) return [];
      const [deAntes, deAhora] = [antes, ahora].map(({ solidos, pose }) => ({
        letreros: letrerosDe(solidos),
        pose,
      }));
      if (deAntes === undefined || deAhora === undefined) return [];
      return losQueSeBorran(deAntes, deAhora, { ancho, alto }).map(
        (cual) => `${ventana} ${ahora.caso} ${String(ahora.numero)}: ${cual}`,
      );
    });
  });
