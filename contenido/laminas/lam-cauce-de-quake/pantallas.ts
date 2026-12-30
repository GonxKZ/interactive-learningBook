/** Lo que se hace en cada imagen: las cuatro pantallas y la caché de paredes ya iluminadas. */
import { caja } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';
import { abiertosEn, haLlegado, medidasEn } from './casos.ts';
import type { Estado, Reparto } from './casos.ts';
import {
  CABEN,
  MONSTRUO,
  NADA,
  PANTALLA,
  aLaVista,
  cercaEn,
  dentroDe,
  ejesDe,
  figuraDe,
  tiene,
} from './imagen.ts';
import type { Figura, Imagen, Ojo, Pixel, Poligono, Superficie } from './imagen.ts';
import { OJOS } from './nivel.ts';
import type { Cara, Punto } from './nivel.ts';
import { islas } from './regiones.ts';
import type { Fila } from './regiones.ts';
import {
  MARCO,
  MESA,
  SUELO,
  TECHO,
  bola,
  comoElReloj,
  conLuz,
  guardada,
  hilo,
  hiloGuardado,
  luzDe,
  nombre,
  pinturaDe,
  porDentro,
  recorte,
} from './trazos.ts';
import type { Pintura, Planta } from './trazos.ts';

/* — Las cuatro pantallas ——————————————————————————————————————————————————————————————————————————— */

type Cual = 'aristas' | 'tramos' | 'imagen' | 'profundidad';
const TABLERO = { ancho: 8.5, fondo: 6.4 } as const;
const ESQUINAS: Readonly<Record<Cual, Planta>> = {
  aristas: [-4.4, -12],
  tramos: [4.45, -12],
  imagen: [-4.4, -5.2],
  profundidad: [4.45, -5.2],
};
/** Los de detrás llevan la letra mayor, para que se lean igual que los de delante. */
const TITULO: Readonly<Record<Cual, number>> = {
  aristas: 1.35,
  tramos: 1.35,
  imagen: 1.22,
  profundidad: 1.22,
};
/** Lo que mide en la mesa un píxel de los 320 de una línea. */
const PIXEL = 8.3 / PANTALLA.ancho;
const [ANCHO, FONDO] = [PANTALLA.ancho * PIXEL, PANTALLA.alto * PIXEL];
const enPantalla =
  (cual: Cual) =>
  ([u, v]: Pixel): Planta => [ESQUINAS[cual][0] + 0.1 + u * PIXEL, ESQUINAS[cual][1] + 0.1 + v * PIXEL];
const enMedioDe = (cual: Cual): Planta => enPantalla(cual)([PANTALLA.ancho / 2, PANTALLA.alto / 2]);
const ENCIMA = MESA + 0.05;

const ALZADA = { aparte: [0, 0.9, 0], turno: 0.5 } as const satisfies Mas;

/** La mesa de una pantalla, con el cristal en negro y su nombre al pie. */
function pantalla(cual: Cual, estado: Estado): readonly Solido[] {
  const [x0, z0] = ESQUINAS[cual];
  const [x, z] = enMedioDe(cual);
  return [
    caja(
      cual,
      cual,
      [x0 + TABLERO.ancho / 2, 0, z0 + TABLERO.fondo / 2],
      [TABLERO.ancho, MESA, TABLERO.fondo],
      'carton',
      {
        tono: -0.2,
        luz: MARCO * luzDe(estado, cual),
        turno: 0,
      },
    ),
    caja(`${cual}/cristal`, cual, [x, MESA, z], [ANCHO, 0.05, FONDO], 'resina', { turno: 0 }),
    nombre(
      estado,
      cual,
      cual,
      { en: [x, z0 + TABLERO.fondo - 0.55], ancho: ANCHO, alto: TITULO[cual] },
      ALZADA,
    ),
  ];
}

/** Lo que mide de alto, en píxeles y por cada unidad de `1/z`, lo que hay entre los ojos y el suelo. Hasta el techo, lo mismo. */
const HASTA_EL_SUELO = (PANTALLA.ancho / 2) * OJOS;
const dePintura = ({ id }: Pick<Poligono, 'id'>): Pintura =>
  id === 'techo' ? TECHO : id === 'suelo' ? SUELO : pinturaDe(id);

/** Los polígonos que puede haber en una imagen, y los trozos de línea que se ven a la altura de los ojos. */
export const POLIGONOS = 14;
export const EN_LA_LINEA = 13;

/** La columna de en medio del último tramo al que se ha llegado. */
const enMedioDelUltimo = (imagen: Imagen, barrido: number): number => {
  const [desde, hasta] = aLaVista(imagen).findLast(({ u: [de] }) => de < barrido)?.u ?? [0, 0];
  return Math.floor((desde + hasta) / 2);
};
/** Un aro por polígono, apilados por turno: el que va antes, encima. Mientras se barre una línea se encienden los abiertos. */
function aristas(estado: Estado): readonly Solido[] {
  const { imagen, barrido } = estado;
  const poligonos = haLlegado(estado, 'aristas') ? imagen.poligonos : [];
  const sitio = enPantalla('aristas');
  const abiertos = barrido === PANTALLA.ancho ? [] : abiertosEn(imagen, enMedioDelUltimo(imagen, barrido));
  return Array.from({ length: POLIGONOS }, (_, i): Solido => {
    const uno = poligonos[i];
    const contorno = uno?.contorno.map(sitio) ?? [];
    const dentro = porDentro(contorno, 0.11);
    const [material, tono] =
      uno === undefined || uno.cara === null ? (['plastico', 0.5] as const) : pinturaDe(uno.id);
    return recorte(
      `aristas/${String(i)}`,
      'aristas',
      uno === undefined
        ? null
        : {
            contorno,
            ...(dentro !== null && { huecos: [dentro] }),
            alto: ENCIMA + (POLIGONOS - 1 - i) * 0.06,
            grosor: 0.05,
          },
      enMedioDe('aristas'),
      [material, tono],
      {
        luz: 0.75 * Number(uno !== undefined && abiertos.includes(uno)),
        aparte: [0, 0.4 + (POLIGONOS - 1 - i) * 0.16, 0],
        turno: 0.5,
      },
    );
  });
}

/* — Los tramos ————————————————————————————————————————————————————————————————————————————————————— */

/** Las líneas se enseñan de diez en diez, y de cada franja, la de en medio. */
const FRANJA = 10;
const FRANJAS = PANTALLA.alto / FRANJA;
/** La franja en la que está la línea de los ojos. */
const LA_DE_LOS_OJOS = PANTALLA.alto / 2 / FRANJA;
/** Los trozos sueltos que hay en la pantalla como mucho. */
export const RETALES = 16;

function tramos(estado: Estado): readonly Solido[] {
  const { imagen, barrido } = estado;
  const hay = haLlegado(estado, 'tramos');
  const entera = barrido === PANTALLA.ancho;
  // Lo que no es de nadie se queda en negro.
  const quienes = hay ? [...new Set(imagen.tramos.map(({ de }) => de))].filter((de) => de !== NADA) : [];
  const sitio = enPantalla('tramos');
  const enFranjas = (quien: string): readonly Fila[] =>
    Array.from({ length: FRANJAS }, (_, i): Fila => {
      const v = i * FRANJA + FRANJA / 2;
      const hasta = entera || i < LA_DE_LOS_OJOS ? PANTALLA.ancho : 0;
      return {
        y0: i * FRANJA,
        y1: (i + 1) * FRANJA,
        trozos: imagen.tramos.flatMap(({ de, v: suya, u, cuantos }): Fila['trozos'] =>
          de === quien && suya === v && u < hasta ? [[u, u + cuantos]] : [],
        ),
      };
    });
  const sueltos = quienes.flatMap((quien) => islas(enFranjas(quien)).map((isla) => ({ quien, isla })));
  const [x, z] = enMedioDe('tramos');
  const enLinea = hay ? aLaVista(imagen).filter(({ u: [de] }) => de < barrido) : [];
  return [
    ...Array.from({ length: RETALES }, (_, i): Solido => {
      const suyo = sueltos[i];
      return recorte(
        `tramos/${String(i)}`,
        'tramos',
        suyo === undefined
          ? null
          : {
              contorno: suyo.isla.contorno.map(sitio),
              huecos: suyo.isla.huecos.map((hueco) => hueco.map(sitio)),
              alto: ENCIMA,
              grosor: 0.1,
            },
        enMedioDe('tramos'),
        suyo === undefined ? TECHO : dePintura({ id: suyo.quien }),
        ALZADA,
      );
    }),
    {
      ...caja(
        'tramos/lineas',
        'tramos',
        [x, ENCIMA + 0.1, z - FONDO / 2 + FRANJA * PIXEL],
        [ANCHO, 0.012, 0.03],
        'resina',
        ALZADA,
      ),
      copias: { cuantas: [1, 1, FRANJAS - 1], paso: [0, 0, FRANJA * PIXEL] },
    },
    ...Array.from({ length: EN_LA_LINEA }, (_, i): Solido => {
      const suyo = enLinea[i];
      const id = `tramos/ojos/${String(i)}`;
      if (suyo === undefined) return guardada(id, 'tramos', [x, z]);
      const [desde, hasta] = suyo.u;
      const [material, tono] = dePintura(suyo.poligono);
      const [cx, cz] = sitio([(desde + hasta) / 2, PANTALLA.alto / 2 + FRANJA / 2]);
      return caja(id, 'tramos', [cx, ENCIMA, cz], [(hasta - desde) * PIXEL - 0.01, 0.42, 0.42], material, {
        tono,
        luz: entera ? 0 : 0.4 * Number(i === enLinea.length - 1),
        canto: 0.01,
        ...ALZADA,
      });
    }),
  ];
}

/* — La imagen —————————————————————————————————————————————————————————————————————————————————————— */

const PROFUNDO = PANTALLA.alto / 2;
/** Lo que se ve de una pared entre dos columnas. Todas van del suelo al techo, así que por arriba y por abajo es una recta. */
function franja(poligono: Poligono, desde: number, hasta: number): readonly Pixel[] {
  const alto = (u: number): number => HASTA_EL_SUELO * cercaEn(poligono, [u, PROFUNDO]);
  const [a, b] = [alto(desde), alto(hasta)];
  // Donde la pared se sale de la pantalla, el borde sigue por el de la pantalla.
  const corte = desde + ((PROFUNDO - a) / (b - a)) * (hasta - desde);
  const seSale = a > PROFUNDO !== b > PROFUNDO ? [corte] : [];
  const columnas = [desde, ...seSale, hasta];
  const cabe = (u: number): number => Math.min(PROFUNDO, alto(u));
  return [
    ...columnas.map((u): Pixel => [u, PROFUNDO - cabe(u)]),
    ...columnas.toReversed().map((u): Pixel => [u, PROFUNDO + cabe(u)]),
  ];
}

/** En qué punto de la pared da la mirada que pasa por una columna. */
function pega(ojo: Ojo, { eje, en, desde }: Cara, u: number): number {
  const { delante, derecha } = ejesDe(ojo);
  const lado = (u - PANTALLA.ancho / 2) / (PANTALLA.ancho / 2);
  const hacia: Punto = [delante[0] + derecha[0] * lado, delante[1] + derecha[1] * lado];
  const otro = eje === 0 ? 1 : 0;
  return ojo.en[otro] + (hacia[otro] * (en - ojo.en[eje])) / hacia[eje] - desde;
}
/** Donde se hace la división. Entre dos de estas columnas, la textura avanza lo mismo en cada píxel. */
function divisiones(reparto: Reparto, desde: number, hasta: number): readonly number[] {
  const cada = reparto === 'a pasos iguales' ? hasta - desde : 16;
  const cuantas = Math.ceil((hasta - desde) / cada);
  return [...Array.from({ length: cuantas }, (_, i) => desde + i * cada), hasta];
}
interface Tabla {
  /** La unidad de la pared que se pinta, desde su principio. */
  readonly cual: number;
  readonly desde: number;
  readonly hasta: number;
}
/** Las tablas que caen en un trozo de línea, cada una con las columnas que le tocan según cómo se reparta la textura. */
export function tablasEn(
  ojo: Ojo,
  cara: Cara,
  [desde, hasta]: readonly [number, number],
  reparto: Reparto,
): readonly Tabla[] {
  const tablas: Tabla[] = [];
  const pone = (cual: number, a: number, b: number): void => {
    const antes = tablas.at(-1);
    if (b - a < 1e-6) return;
    if (antes?.cual === cual) tablas[tablas.length - 1] = { ...antes, hasta: b };
    else tablas.push({ cual, desde: a, hasta: b });
  };
  const exacta = reparto === 'uno a uno';
  const nudos = divisiones(reparto, desde, hasta);
  for (const [i, a] of nudos.entries()) {
    const b = nudos[i + 1];
    if (b === undefined) break;
    const [sa, sb] = [pega(ojo, cara, a), pega(ojo, cara, b)];
    const sube = sb > sa;
    // Las juntas entre tablas que hay en este trozo, en el orden en que salen.
    const [menor, mayor] = [Math.floor(Math.min(sa, sb) + 1e-9) + 1, Math.ceil(Math.max(sa, sb) - 1e-9) - 1];
    const juntas = Array.from({ length: Math.max(0, mayor - menor + 1) }, (_, j) => menor + j);
    const enOrden = sube ? juntas : juntas.toReversed();
    const columnaDe = (s: number): number =>
      exacta ? dondeSale(ojo, cara, s) : a + ((s - sa) / (sb - sa)) * (b - a);
    let ultima = a;
    let cual = sube ? Math.floor(sa + 1e-9) : Math.ceil(sa - 1e-9) - 1;
    for (const junta of enOrden) {
      const u = columnaDe(junta);
      pone(cual, ultima, u);
      ultima = u;
      cual = sube ? junta : junta - 1;
    }
    pone(cual, ultima, b);
  }
  return tablas;
}
/** La columna en la que sale un punto de la pared. */
function dondeSale(ojo: Ojo, { eje, en, desde }: Cara, s: number): number {
  const { delante, derecha } = ejesDe(ojo);
  const punto: Punto = eje === 0 ? [en, desde + s] : [desde + s, en];
  const [dx, dy] = [punto[0] - ojo.en[0], punto[1] - ojo.en[1]];
  const lejos = dx * delante[0] + dy * delante[1];
  return (PANTALLA.ancho / 2) * (1 + (dx * derecha[0] + dy * derecha[1]) / lejos);
}

/** Las tablas que puede haber en la pantalla, contando las de todas las paredes que se ven. */
export const TABLAS = 52;
/** La luz de una puerta, que no tiene mapa propio en el nivel. */
const EN_LA_PUERTA = 110;
const A_MEDIA_ALTURA = 3;

function luzDeLasTablas({ nivel, explosion }: Estado, { id, desde, hasta }: Cara): (cual: number) => number {
  if (!nivel.caras.some((cara) => cara.id === id)) return () => EN_LA_PUERTA;
  const medidas = medidasEn(nivel, id, explosion);
  const largo = hasta - desde + 1;
  return (cual) =>
    ((medidas[A_MEDIA_ALTURA * largo + cual] ?? 0) + (medidas[A_MEDIA_ALTURA * largo + cual + 1] ?? 0)) / 2;
}

const DEL_MONSTRUO: Pintura = ['laca', -0.35];
/** Las líneas de la silueta van de dos en dos. */
const CADA_DOS = 2;
/** Una silueta, solo donde cae en la pantalla y dentro de las columnas que se digan. */
function siluetaEn({ contorno, cerca }: Figura, columnas: Fila['trozos']): readonly (readonly Pixel[])[] {
  if (cerca <= 0) return [];
  const filas = Array.from({ length: PANTALLA.alto / CADA_DOS }, (_, i): Fila => {
    const v = i * CADA_DOS;
    const trozos = dentroDe(contorno, v).flatMap(([a, b]) =>
      columnas.flatMap(([c, d]): Fila['trozos'] =>
        Math.min(b, d) > Math.max(a, c) ? [[Math.max(a, c), Math.min(b, d)]] : [],
      ),
    );
    return { y0: v, y1: v + CADA_DOS, trozos };
  });
  return islas(filas).map((isla) => isla.contorno);
}
/** Lo que se ve del monstruo: lo que queda de su silueta al quitar las columnas en las que hay algo más cerca. */
function loQueSeVe({ ojo, imagen, monstruo }: Estado): readonly (readonly Pixel[])[] {
  const figura = figuraDe(ojo, monstruo);
  return siluetaEn(
    figura,
    aLaVista(imagen).flatMap(({ poligono, u: [desde, hasta] }): Fila['trozos'] =>
      figura.cerca >= cercaEn(poligono, [(desde + hasta) / 2, PROFUNDO]) ? [[desde, hasta]] : [],
    ),
  );
}
/** Su silueta entera, tapada o no. Si se sale de la pantalla, se corta por el borde. */
function siluetaEntera(figura: Figura): readonly (readonly Pixel[])[] {
  const cabe = figura.contorno.every(
    ([u, v]) => u >= 0 && u <= PANTALLA.ancho && v >= 0 && v <= PANTALLA.alto,
  );
  return cabe ? [figura.contorno] : siluetaEn(figura, [[0, PANTALLA.ancho]]);
}
/** Si ha llegado a mirarse: si está en alguna de las hojas a las que se ha bajado. */
const seMira = ({ nivel, imagen, monstruo }: Estado): boolean => {
  const { radio } = MONSTRUO;
  return nivel.hojas.some(
    ({ numero, marco: [x0, y0, x1, y1] }) =>
      imagen.recorrido.hojas.has(numero) &&
      monstruo[0] + radio > x0 &&
      monstruo[0] - radio < x1 &&
      monstruo[1] + radio > y0 &&
      monstruo[1] - radio < y1,
  );
};
const conMonstruo = (estado: Estado): boolean => haLlegado(estado, 'monstruo') && seMira(estado);
/** Los trozos en los que puede quedar partida la silueta. */
export const TROZOS_DEL_MONSTRUO = 3;

function imagen(estado: Estado): readonly Solido[] {
  const { imagen: esta, ojo, reparto } = estado;
  const hay = haLlegado(estado, 'imagen');
  const sitio = enPantalla('imagen');
  const [x, z] = enMedioDe('imagen');
  const mitad = (cual: 'techo' | 'suelo', v: number, [material, tono]: Pintura): Solido => {
    const id = `imagen/${cual}`;
    return hay && esta.tramos.some(({ de }) => de === cual)
      ? caja(id, 'imagen', [x, ENCIMA, sitio([0, v])[1]], [ANCHO, 0.05, FONDO / 2], material, {
          tono,
          ...ALZADA,
        })
      : guardada(id, 'imagen', [x, z]);
  };
  const tablas = hay
    ? aLaVista(esta).flatMap(({ poligono, u }) => {
        const { cara } = poligono;
        if (cara === null) return [];
        const luz = luzDeLasTablas(estado, cara);
        return tablasEn(ojo, cara, u, reparto).map((tabla) => ({ poligono, tabla, luz: luz(tabla.cual) }));
      })
    : [];
  const figuras = conMonstruo(estado) ? loQueSeVe(estado) : [];
  return [
    mitad('techo', PANTALLA.alto / 4, TECHO),
    mitad('suelo', (3 * PANTALLA.alto) / 4, SUELO),
    ...Array.from({ length: TABLAS }, (_, i): Solido => {
      const suya = tablas[i];
      if (suya === undefined) return recorte(`imagen/${String(i)}`, 'imagen', null, [x, z], TECHO);
      const { poligono, tabla, luz } = suya;
      const [material, tono] = conLuz(pinturaDe(poligono.id), luz);
      return recorte(
        `imagen/${String(i)}`,
        'imagen',
        {
          contorno: franja(poligono, tabla.desde, tabla.hasta).map(sitio),
          alto: ENCIMA + 0.05,
          grosor: 0.06,
        },
        [x, z],
        [material, tono + (tabla.cual % 2 === 0 ? 0.1 : -0.1)],
        ALZADA,
      );
    }),
    ...Array.from({ length: TROZOS_DEL_MONSTRUO }, (_, i): Solido => {
      const contorno = figuras[i];
      return recorte(
        `imagen/monstruo/${String(i)}`,
        'monstruo',
        contorno === undefined ? null : { contorno: contorno.map(sitio), alto: ENCIMA + 0.11, grosor: 0.05 },
        [x, z],
        DEL_MONSTRUO,
        { luz: 0.4 * luzDe(estado, 'monstruo'), ...ALZADA },
      );
    }),
  ];
}

/* — La profundidad ————————————————————————————————————————————————————————————————————————————————— */

/** Lo que sube el relieve como mucho, y lo que sube cada unidad de `1/z` mientras no se pase de ahí. */
const [CIMA, POR_CERCA] = [0.62, 2.96] as const;
const EN_EL_BORDE = PROFUNDO / HASTA_EL_SUELO;

/** Una lámina en cuesta: por cada punto pasa a la altura que le toca. */
function enPendiente(
  id: string,
  pixeles: readonly Pixel[],
  altura: (pixel: Pixel) => number,
  [material, tono]: Pintura,
): Solido {
  const sitio = enPantalla('profundidad');
  const puntos = pixeles.map(sitio);
  const [xs, zs] = [puntos.map(([x]) => x), puntos.map(([, z]) => z)];
  const [cx, cz] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2];
  const [us, vs] = [pixeles.map(([u]) => u), pixeles.map(([, v]) => v)];
  const medio: Pixel = [(Math.min(...us) + Math.max(...us)) / 2, (Math.min(...vs) + Math.max(...vs)) / 2];
  const alto = altura(medio);
  const porX = (altura([medio[0] + 1, medio[1]]) - alto) / PIXEL;
  const porZ = (altura([medio[0], medio[1] + 1]) - alto) / PIXEL;
  // Se gira primero alrededor de x y luego alrededor de z. El contorno se escribe tal como queda antes de girarlo.
  const enZ = Math.atan(porX);
  const enX = Math.atan(-porZ * Math.cos(enZ));
  const grados = (radianes: number): number => (radianes * 180) / Math.PI;
  const contorno = puntos.map(([x, z]): Planta => {
    const fondo = (z - cz) / Math.cos(enX);
    return [(x - cx - fondo * Math.sin(enX) * Math.sin(enZ)) / Math.cos(enZ), fondo];
  });
  return {
    id,
    pieza: 'profundidad',
    forma: 'hoja',
    en: [cx, ENCIMA + alto, cz],
    giro: [grados(enX), 0, grados(enZ)],
    grosor: 0.06,
    material,
    tono,
    hoja: { contorno: comoElReloj(contorno) },
    ...ALZADA,
  };
}

/** Los tres lados del relieve que se ven, para que no quede hueco por debajo. */
function faldon(
  id: string,
  perfil: readonly (readonly [a: number, alto: number])[],
  de: 'frente' | 'oeste' | 'este',
): Solido {
  const sitio = enPantalla('profundidad');
  const [largo, pixeles] = de === 'frente' ? [ANCHO, PANTALLA.ancho] : [FONDO, PANTALLA.alto];
  const [x0, z0] = sitio([0, 0]);
  const enSitio = {
    frente: [x0 + ANCHO / 2, ENCIMA, z0 + FONDO - 0.03],
    oeste: [x0, ENCIMA, z0 + FONDO / 2],
    este: [x0 + ANCHO - 0.03, ENCIMA, z0 + FONDO / 2],
  } as const;
  // De pie, lo que era hacia quien mira queda hacia abajo. En los lados, además, la x de la hoja va hacia el fondo.
  const contorno = [[0, 0] as const, ...perfil, [pixeles, 0] as const].map(([a, alto]): Planta => [
    (de === 'frente' ? 1 : -1) * (a * PIXEL - largo / 2),
    -alto,
  ]);
  return {
    id,
    pieza: 'profundidad',
    forma: 'hoja',
    en: enSitio[de],
    giro: de === 'frente' ? [90, 0, 0] : [90, 90, 0],
    grosor: 0.03,
    material: 'papel',
    tono: -0.1,
    hoja: { contorno: comoElReloj(contorno) },
    ...ALZADA,
  };
}
const sinRepetir = (perfil: readonly (readonly [number, number])[]): readonly (readonly [number, number])[] =>
  perfil.filter(([a, alto], i) => {
    const antes = perfil[i - 1];
    return antes === undefined || Math.abs(antes[0] - a) > 1e-6 || Math.abs(antes[1] - alto) > 1e-6;
  });

function profundidad(estado: Estado): readonly Solido[] {
  const { imagen: esta, ojo, monstruo } = estado;
  const enMedio = enMedioDe('profundidad');
  const guardado = (id: string, pieza: 'profundidad' | 'monstruo' = 'profundidad'): Solido =>
    recorte(id, pieza, null, enMedio, ['papel', 0]);
  const ids = Array.from({ length: EN_LA_LINEA }, (_, i) => `profundidad/${String(i)}`);
  const delMonstruo = Array.from(
    { length: TROZOS_DEL_MONSTRUO },
    (_, i) => `profundidad/monstruo/${String(i)}`,
  );
  if (!haLlegado(estado, 'profundidad'))
    return [
      guardado('profundidad/techo'),
      guardado('profundidad/suelo'),
      ...ids.map((id) => guardado(id)),
      guardado('profundidad/frente'),
      guardado('profundidad/oeste'),
      guardado('profundidad/este'),
      ...delMonstruo.map((id) => guardado(id, 'monstruo')),
    ];
  const vistas = aLaVista(esta);
  const cercaDe = (poligono: Poligono, u: number): number => cercaEn(poligono, [u, PROFUNDO]);
  const figura = figuraDe(ojo, monstruo);
  const conEl = conMonstruo(estado) && figura.cerca > 0;
  const trozos = conEl ? siluetaEntera(figura) : [];
  const mayor = Math.max(
    EN_EL_BORDE,
    ...(conEl ? [figura.cerca] : []),
    ...vistas.flatMap(({ poligono, u: [a, b] }) => [cercaDe(poligono, a), cercaDe(poligono, b)]),
  );
  const sube = Math.min(POR_CERCA, CIMA / mayor);
  const pintura = (cerca: number): Pintura => ['papel', -0.75 + 0.95 * Math.min(1, cerca / EN_EL_BORDE)];
  const enElPlano = ([, v]: Pixel): number => (sube * Math.abs(v - PROFUNDO)) / HASTA_EL_SUELO;
  const mitad = (id: string, [v0, v1]: readonly [number, number]): Solido =>
    enPendiente(
      id,
      [
        [0, v0],
        [PANTALLA.ancho, v0],
        [PANTALLA.ancho, v1],
        [0, v1],
      ],
      // Fuera de su mitad se sigue la misma cuesta: con el valor absoluto se doblaría en el horizonte.
      ([, v]) => (sube * (v0 === 0 ? PROFUNDO - v : v - PROFUNDO)) / HASTA_EL_SUELO,
      pintura(EN_EL_BORDE / 2),
    );
  /** La altura de lo que se ve en el borde de abajo, de izquierda a derecha. */
  const frente = vistas.flatMap(({ poligono, u: [a, b] }) => {
    const [ca, cb] = [cercaDe(poligono, a), cercaDe(poligono, b)];
    const corte = a + ((EN_EL_BORDE - ca) / (cb - ca)) * (b - a);
    return [a, ...(ca > EN_EL_BORDE !== cb > EN_EL_BORDE ? [corte] : []), b].map(
      (u) => [u, sube * Math.max(EN_EL_BORDE, cercaDe(poligono, u))] as const,
    );
  });
  /** Y en uno de los lados, del techo al suelo. */
  const lado = (
    u: number,
    cual: (typeof vistas)[number] | undefined,
  ): readonly (readonly [number, number])[] => {
    const cerca = cual === undefined ? 0 : cercaDe(cual.poligono, u);
    const pared = Math.min(PROFUNDO, cerca * HASTA_EL_SUELO);
    return [0, PROFUNDO - pared, PROFUNDO + pared, PANTALLA.alto].map(
      (v) => [v, Math.max(sube * cerca, enElPlano([u, v]))] as const,
    );
  };
  return [
    mitad('profundidad/techo', [0, PROFUNDO]),
    mitad('profundidad/suelo', [PROFUNDO, PANTALLA.alto]),
    ...ids.map((id, i): Solido => {
      const suya = vistas[i];
      if (suya === undefined) return guardado(id);
      const { poligono, u } = suya;
      const contorno = franja(poligono, ...u);
      const [ca, cb] = [cercaDe(poligono, u[0]), cercaDe(poligono, u[1])];
      // De frente está toda a la misma altura, y se hace maciza.
      return Math.abs(ca - cb) * sube < 0.01
        ? recorte(
            id,
            'profundidad',
            { contorno: contorno.map(enPantalla('profundidad')), alto: ENCIMA, grosor: sube * ca + 0.06 },
            enMedio,
            pintura(ca),
            ALZADA,
          )
        : enPendiente(id, contorno, (pixel) => sube * cercaEn(poligono, pixel), pintura((ca + cb) / 2));
    }),
    faldon('profundidad/frente', sinRepetir(frente), 'frente'),
    faldon('profundidad/oeste', sinRepetir(lado(0, vistas[0])), 'oeste'),
    faldon('profundidad/este', sinRepetir(lado(PANTALLA.ancho, vistas.at(-1))), 'este'),
    // Se apunta a su altura, y lo que tiene algo más cerca queda por debajo.
    ...delMonstruo.map((id, i): Solido => {
      const contorno = trozos[i];
      return contorno === undefined
        ? guardado(id, 'monstruo')
        : recorte(
            id,
            'monstruo',
            {
              contorno: contorno.map(enPantalla('profundidad')),
              alto: ENCIMA,
              grosor: sube * figura.cerca + 0.06,
            },
            enMedio,
            DEL_MONSTRUO,
            { luz: 0.4 * luzDe(estado, 'monstruo'), ...ALZADA },
          );
    }),
  ];
}

/* — La caché ——————————————————————————————————————————————————————————————————————————————————————— */

const CACHE = { x: 13.35, z: -6.1, ancho: 9.45, fondo: 7.3 } as const;
const CENTRO: Planta = [CACHE.x + CACHE.ancho / 2, CACHE.z + 3.05];
const [FUERA, DENTRO] = [2.9, 1.35] as const;
/** De un sitio de la memoria a su ángulo, que empieza arriba y va como las agujas del reloj. */
const vueltaDe = (byte: number): number => (byte / CABEN) * 2 * Math.PI;
const enElAnillo = (angulo: number, radio: number): Planta => [
  CENTRO[0] + radio * Math.sin(angulo),
  CENTRO[1] - radio * Math.cos(angulo),
];
/** Un gajo del anillo, con una pequeña junta a cada lado. */
function gajo(en: number, bytes: number): readonly Planta[] {
  const junta = 0.02;
  const [a, b] = [vueltaDe(en) + junta, vueltaDe(en + bytes) - junta];
  const partes = Math.max(1, Math.ceil((b - a) / 0.17));
  const angulos = Array.from({ length: partes + 1 }, (_, i) => a + ((b - a) * i) / partes);
  return [
    ...angulos.map((angulo) => enElAnillo(angulo, FUERA)),
    ...angulos.toReversed().map((angulo) => enElAnillo(angulo, DENTRO)),
  ];
}
const nombreDe = ({ id, tamano }: Superficie): string => `cache/${id}/${String(tamano)}`;

/** Todas las superficies que pasan por la caché en algún paso. Cada una tiene su gajo, esté o no. */
export type EnLaCache = readonly Superficie[];

function cache(estado: Estado, todas: EnLaCache): readonly Solido[] {
  const { cache: esta, hechas } = estado;
  const [x, z] = CENTRO;
  const recien = luzDe(estado, 'hechas');
  const [ax, az] = enElAnillo(vueltaDe(esta.aguja), FUERA + 0.12);
  const alto = MESA + 0.95;
  const conAguja = estado.enJuego && haLlegado(estado, 'cache');
  const mas = { aparte: [0, 0.8, 0], turno: 0.5 } as const satisfies Mas;
  return [
    caja('cache', 'cache', [x, 0, CACHE.z + CACHE.fondo / 2], [CACHE.ancho, MESA, CACHE.fondo], 'carton', {
      tono: -0.2,
      luz: MARCO * luzDe(estado, 'cache'),
      turno: 0,
    }),
    nombre(
      estado,
      'cache',
      'caché, 80 KB',
      { en: [x, CACHE.z + CACHE.fondo - 0.62], ancho: CACHE.ancho - 0.2, alto: 1.22 },
      mas,
    ),
    {
      id: 'cache/hueco',
      pieza: 'cache',
      forma: 'cilindro',
      en: [x, MESA, z],
      mide: [2 * FUERA + 0.16, 0.05, 2 * FUERA + 0.16],
      material: 'resina',
      turno: 0,
    },
    ...todas.map((cual): Solido => {
      const suyo = esta.bloques.find(({ de }) => de?.id === cual.id && de.tamano === cual.tamano);
      const reciente =
        recien * Number(hechas.some((una) => una.id === cual.id && una.tamano === cual.tamano));
      return recorte(
        nombreDe(cual),
        'cache',
        suyo === undefined || !tiene(esta, cual)
          ? null
          : { contorno: gajo(suyo.en, cual.bytes), alto: ENCIMA, grosor: reciente === 1 ? 0.62 : 0.3 },
        [x, z],
        pinturaDe(cual.id),
        { luz: 0.3 * reciente, ...mas },
      );
    }),
    conAguja
      ? hilo('cache/aguja', 'cache', [x, alto, z], [ax, alto, az], 0.09, 'cobre', {
          luz: luzDe(estado, 'aguja'),
          ...mas,
        })
      : hiloGuardado('cache/aguja', 'cache', [x, z]),
    conAguja
      ? bola('cache/eje', 'cache', [x, MESA + 0.05, z], 0.95, 'cobre', {
          luz: luzDe(estado, 'aguja'),
          ...mas,
        })
      : guardada('cache/eje', 'cache', [x, z], 'cobre'),
  ];
}

export const pantallas = (estado: Estado, enLaCache: EnLaCache): readonly Solido[] => [
  ...(['aristas', 'tramos', 'imagen', 'profundidad'] as const).flatMap((cual) => pantalla(cual, estado)),
  ...aristas(estado),
  ...tramos(estado),
  ...imagen(estado),
  ...profundidad(estado),
  ...cache(estado, enLaCache),
];
