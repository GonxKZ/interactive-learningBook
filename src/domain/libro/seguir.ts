/**
 * Lo que se está leyendo no se borra al pasar de paso.
 *
 * La letra que no llega a su mínimo no se dibuja. Si al cambiar de paso la cámara baja o se gira un poco, un letrero que
 * se leía deja de leerse sin que nadie se haya alejado de él, y parece un fallo. Aquí se busca, para ese paso, una cámara
 * parecida desde la que se siga leyendo.
 */
import { camaraDeEstampa } from '../grabado/geometria.ts';
import { largo, mezcla, mezclaV, resta } from '../montaje/algebra.ts';
import type { Pose, V3 } from '../montaje/montaje.ts';
import { conPasoAdelante } from './encuadre.ts';
import { PAPELES } from './estampas.ts';
import type { Tamano } from './estampas.ts';
import { altoDeLetra, daLaCara, desdeDondeSeLee, laMasPequena, LEGIBLE, SE_QUITA } from './legible.ts';
import type { Acercarse, Letrero } from './legible.ts';
import { miradaDe } from './llamadas.ts';
import type { Mirada } from './llamadas.ts';

/** Lo que puede alejarse la cámara de un letrero sin que se cuente como alejarse. */
const SIN_ALEJARSE = 1.02;
/** Lo más por encima que se asoma, en grados: desde arriba del todo, una caja es un cuadrado. */
const MAS_ALTA = 80;
/** Lo que mide el dibujo en una pantalla, en píxeles. */
export interface Pantalla {
  readonly ancho: number;
  readonly alto: number;
}

const deAlto = (alto: number, veces: number): Pantalla => ({ ancho: alto * veces, alto });
/**
 * Los tamaños con los que se prueba, del más pequeño al más grande. A lo ancho del libro abierto queda algo más de sitio a
 * los lados que en el papel de la estampa.
 */
export const PANTALLAS: Readonly<Record<Tamano, readonly Pantalla[]>> = {
  ancho: [279, 303, 324, 364, 404].map((alto) => deAlto(alto, 3.42)),
  estrecho: [247, 283, 323, 383, 443].map((alto) => deAlto(alto, 1.053)),
};

/** Lo que hay delante: los letreros del montaje y desde dónde se miran. */
export interface Delante {
  readonly letreros: readonly Letrero[];
  readonly pose: Pose;
}

interface Visto {
  readonly mide: number;
  readonly lejos: number;
  readonly dentro: boolean;
}

const mirarDesde = (pose: Pose, { ancho, alto }: Pantalla): { readonly mirada: Mirada; readonly ojo: V3 } => {
  const camara = camaraDeEstampa(conPasoAdelante(pose), ancho, alto);
  return { mirada: miradaDe(camara), ojo: camara.ojo };
};

/** Cada letrero, por su pieza, lo que dice y cuál de ellos es, si hay varios que dicen lo mismo. */
function vistos({ letreros, pose }: Delante, pantalla: Pantalla): ReadonlyMap<string, Visto> {
  const { mirada, ojo } = mirarDesde(pose, pantalla);
  const { ancho, alto } = pantalla;
  const van = new Map<string, number>();
  return new Map(
    letreros.map((uno) => {
      const nombre = `${uno.pieza ?? ''} ${uno.texto}`;
      const cual = van.get(nombre) ?? 0;
      van.set(nombre, cual + 1);
      const { x, y } = mirada.proyector(uno.centro);
      return [
        `${nombre} ${String(cual)}`,
        {
          mide: altoDeLetra(uno, mirada),
          lejos: largo(resta(uno.centro, ojo)),
          dentro: daLaCara(uno, mirada) && x > 0 && y > 0 && x < ancho && y < alto,
        },
      ];
    }),
  );
}

/** Los letreros que se leían y se borran con la pieza a la vista y sin haberse alejado de ella. */
export function losQueSeBorran(antes: Delante, ahora: Delante, pantalla: Pantalla): readonly string[] {
  const deAhora = vistos(ahora, pantalla);
  return [...vistos(antes, pantalla)].flatMap(([nombre, { mide, lejos, dentro }]) => {
    if (!dentro || mide < LEGIBLE) return [];
    const suyo = deAhora.get(nombre);
    if (suyo === undefined || !suyo.dentro || suyo.mide >= SE_QUITA) return [];
    return suyo.lejos <= lejos * SIN_ALEJARSE ? [nombre] : [];
  });
}

/** Una cámara para todas las pantallas de un tamaño: la abierta y hasta dónde se acerca para leer. */
export interface Camara {
  readonly abierta: Pose;
  readonly acercarse: Acercarse | null;
}

export interface EnElPaso {
  readonly camara: Camara;
  /** Los del nivel en el que está. */
  readonly letreros: readonly Letrero[];
  /** Los de la pieza de la que se habla. */
  readonly suyos: readonly Letrero[];
  /** Todo lo que tiene que caber: el contorno de la pieza. */
  readonly puntos: readonly V3[];
}

const enPantalla = ({ abierta, acercarse }: Camara, tamano: Tamano, { alto }: Pantalla): Pose =>
  desdeDondeSeLee(abierta, acercarse ?? undefined, (LEGIBLE * PAPELES[tamano].alto) / alto);

const conAltura = ({ abierta, acercarse }: Camara, altura: number): Camara => ({
  abierta: { ...abierta, altura },
  acercarse: acercarse === null ? null : { ...acercarse, pose: { ...acercarse.pose, altura } },
});

/** Entre dos cámaras, tan cerca de la segunda como diga `parte`. */
function aMedias(una: Camara, otra: Camara, parte: number): Camara {
  const entre = (a: Pose, b: Pose): Pose => ({
    mira: mezclaV(a.mira, b.mira, parte),
    distancia: mezcla(a.distancia, b.distancia, parte),
    grados: mezcla(a.grados, b.grados, parte),
    altura: mezcla(a.altura, b.altura, parte),
  });
  const abierta = entre(una.abierta, otra.abierta);
  if (una.acercarse === null) return { abierta, acercarse: null };
  const pose = entre(una.acercarse.pose, otra.acercarse?.pose ?? otra.abierta);
  return { abierta, acercarse: { ...una.acercarse, pose } };
}

/** Hasta dónde se acerca una cámara depende de lo que mida la letra desde ella. */
function paraLeerlos({ abierta, acercarse }: Camara, suyos: readonly Letrero[], tamano: Tamano): Camara {
  if (acercarse === null) return { abierta, acercarse };
  const { ancho, alto } = PAPELES[tamano];
  const mide = (pose: Pose): number =>
    Number(laMasPequena(suyos, miradaDe(camaraDeEstampa(pose, ancho, alto))).toPrecision(5));
  return { abierta, acercarse: { ...acercarse, letra: [mide(abierta), mide(acercarse.pose)] } };
}

/** La cámara de un paso, cambiada lo menos posible para que no se borre lo que se leía en el anterior. */
export function seguirLeyendo(antes: EnElPaso, ahora: EnElPaso, tamano: Tamano): Camara {
  const pantallas = PANTALLAS[tamano];
  const seBorran = (camara: Camara): number =>
    pantallas.reduce(
      (total, pantalla) =>
        total +
        losQueSeBorran(
          { letreros: antes.letreros, pose: enPantalla(antes.camara, tamano, pantalla) },
          { letreros: ahora.letreros, pose: enPantalla(camara, tamano, pantalla) },
          pantalla,
        ).length,
      0,
    );
  let mejor = { camara: ahora.camara, borra: seBorran(ahora.camara) };
  if (mejor.borra === 0) return ahora.camara;

  /** Cuánto mide la letra más pequeña de las suyas y cuántos puntos de la pieza se ven, en cada pantalla. */
  const loSuyo = (camara: Camara) =>
    pantallas.map((pantalla) => {
      const { ancho, alto } = pantalla;
      const { mirada } = mirarDesde(enPantalla(camara, tamano, pantalla), pantalla);
      const seVe = (p: V3): boolean => {
        const { x, y, fondo } = mirada.proyector(p);
        return fondo > 0 && x >= 0 && x <= ancho && y >= 0 && y <= alto;
      };
      return {
        letra: laMasPequena(ahora.suyos, mirada),
        seVen: ahora.puntos.filter(seVe).length,
        leidos: ahora.suyos.filter((uno) => seVe(uno.centro)).length,
      };
    });
  const deAntes = loSuyo(ahora.camara);
  const sirve = (camara: Camara): boolean =>
    loSuyo(camara).every(({ letra, seVen, leidos }, i) => {
      const suyo = deAntes[i];
      return (
        suyo !== undefined &&
        letra >= Math.min(LEGIBLE, suyo.letra) &&
        seVen >= suyo.seVen &&
        leidos >= suyo.leidos
      );
    });

  const sube = Math.max(antes.camara.abierta.altura - ahora.camara.abierta.altura, 8);
  // De la que menos cambia a la que más: asomarse por encima, y quedarse entre donde se estaba y a donde se iba.
  const otras = [0, 0.15, 0.3, 0.5, 0.75, 1]
    .flatMap((vuelve) => [0, 0.5, 1, 1.5, 2, 3].map((asoma) => ({ vuelve, asoma })))
    .slice(1)
    .toSorted((a, b) => a.vuelve * 3 + a.asoma - (b.vuelve * 3 + b.asoma))
    .map(({ vuelve, asoma }) => {
      const camara = vuelve === 0 ? ahora.camara : aMedias(ahora.camara, antes.camara, vuelve);
      return asoma === 0
        ? camara
        : conAltura(camara, Math.min(MAS_ALTA, camara.abierta.altura + sube * asoma));
    });
  for (const otra of otras) {
    const camara = paraLeerlos(otra, ahora.suyos, tamano);
    if (!sirve(camara)) continue;
    const borra = seBorran(camara);
    if (borra < mejor.borra) mejor = { camara, borra };
    if (borra === 0) break;
  }
  return mejor.camara;
}
