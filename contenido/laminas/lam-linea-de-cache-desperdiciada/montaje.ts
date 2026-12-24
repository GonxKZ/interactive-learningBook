/**
 * Los bytes, a escala. Al fondo, el objeto de 112 repartido en sus dos líneas de caché; delante, la chispa de 20 bytes,
 * que en una línea cabe tres veces y pico. El bucle levanta y enciende lo que usa. Lo demás ha viajado para nada, y al
 * final se va a su propia bandeja.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

interface Campo {
  readonly id: string;
  readonly desde: number;
  readonly bytes: number;
  /** Los que mira el bucle. El resto del trozo es relleno. */
  readonly usa: number;
  readonly texto: readonly string[];
}

/** Como los pone GCC 15 en `Chispa`. */
const OBJETO: readonly Campo[] = [
  { id: 'tabla', desde: 0, bytes: 8, usa: 8, texto: ['tabla', '8'] },
  { id: 'nombre', desde: 8, bytes: 32, usa: 0, texto: ['nombre', '32'] },
  { id: 'activa', desde: 40, bytes: 4, usa: 1, texto: ['on', '1'] },
  { id: 'posicion', desde: 44, bytes: 12, usa: 8, texto: ['x, y', '8'] },
  { id: 'textura', desde: 56, bytes: 8, usa: 0, texto: ['textura', '8'] },
  { id: 'color', desde: 64, bytes: 16, usa: 0, texto: ['color', '16'] },
  { id: 'velocidad', desde: 80, bytes: 8, usa: 8, texto: ['vx, vy', '8'] },
  { id: 'choque', desde: 88, bytes: 16, usa: 0, texto: ['choque', '16'] },
  { id: 'edad', desde: 104, bytes: 4, usa: 4, texto: ['edad', '4'] },
  { id: 'dura', desde: 108, bytes: 4, usa: 0, texto: ['dura', '4'] },
];
const JUSTA: readonly Campo[] = [
  { id: 'posicion', desde: 0, bytes: 8, usa: 8, texto: ['x, y', '8'] },
  { id: 'velocidad', desde: 8, bytes: 8, usa: 8, texto: ['vx, vy', '8'] },
  { id: 'edad', desde: 16, bytes: 4, usa: 4, texto: ['edad', '4'] },
];

export interface Estado {
  /** Hasta qué campo ha llegado el bucle, en el orden en que los lee. */
  readonly mira: string | null;
  readonly leidos: readonly string[];
  readonly lineas: 0 | 1 | 2;
  readonly justa: boolean;
  readonly aparte: boolean;
}

const EN_ORDEN = ['tabla', 'activa', 'posicion', 'velocidad', 'edad'] as const;
const hasta = (cuantos: number, mira: string | null, lineas: 1 | 2): Estado => ({
  mira,
  leidos: EN_ORDEN.slice(0, cuantos),
  lineas,
  justa: false,
  aparte: false,
});

export const REPOSO: Estado = { ...hasta(5, null, 2), justa: true, aparte: true };
export const estadoDelPaso = pasosDe<Estado>({
  'de-112-a-20': [
    hasta(1, 'tabla', 1),
    hasta(1, 'nombre', 1),
    hasta(2, 'activa', 1),
    hasta(3, 'posicion', 1),
    hasta(3, 'color', 2),
    hasta(4, 'velocidad', 2),
    hasta(5, 'edad', 2),
    { ...hasta(5, null, 2), justa: true },
    REPOSO,
  ],
}) satisfies EstadoDelPaso<Estado>;

const LINEA = 64;
/** Lo que mide un byte. */
const B = 0.36;
const SUELO = 0.4;
const RIEL = 0.35;
const FILAS = { primera: -7.4, segunda: -3, justa: 2.2, resto: 6.9 } as const;
const HONDO = 2.7;
const ALTO = 0.9;

/** El centro de un trozo de `bytes` que empieza en `desde`, en una fila de 64. */
const enLaFila = (desde: number, bytes: number): number => (desde + bytes / 2 - LINEA / 2) * B;

function trozo(
  id: string,
  pieza: string,
  en: V3,
  { bytes, texto }: Pick<Campo, 'bytes' | 'texto'>,
  mas: Mas & { readonly cobre?: boolean } = {},
): Solido {
  const { cobre = false, ...resto } = mas;
  const ancho = bytes * B - 0.08;
  // En cuatro bytes no cabe una palabra a lo ancho: se escribe más pequeña.
  const cuerpo = Math.min(0.85, (ancho - 0.12) / (0.62 * Math.max(...texto.map((uno) => uno.length))));
  return caja(id, pieza, en, [ancho, ALTO, HONDO], cobre ? 'cobre' : 'papel', {
    impresos: texto.map((uno, i) => letra(uno, cuerpo, [0, (i - (texto.length - 1) / 2) * 1.05])),
    ...resto,
  });
}

/** El carril de una línea: 64 bytes que viajan juntos, se quieran o no. */
const carril = (id: string, z: number, traida: boolean): readonly Solido[] => [
  caja(`linea-${id}`, 'linea', [0, SUELO, z], [LINEA * B + 0.5, RIEL, HONDO + 0.7], 'aluminio', {
    ejemplar: id,
    luz: traida ? 0.3 : 0,
    tono: traida ? 0 : -0.3,
  }),
  ...[-1, 1].map((lado) =>
    caja(
      `linea-${id}/tope${lado < 0 ? 'a' : 'b'}`,
      'linea',
      [lado * (LINEA * B * 0.5 + 0.35), SUELO, z],
      [0.25, RIEL + 0.7, HONDO + 0.7],
      'aluminio',
      { ejemplar: id, luz: traida ? 0.3 : 0 },
    ),
  ),
];

function objeto({ mira, leidos, lineas }: Estado): readonly Solido[] {
  const suyos = OBJETO.map((campo) => {
    const segunda = campo.desde >= LINEA;
    const traido = lineas > (segunda ? 1 : 0);
    const leido = leidos.includes(campo.id);
    const ahora = mira === campo.id || (mira === 'color' && campo.id === 'textura');
    const x = enLaFila(campo.desde % LINEA, campo.bytes);
    return trozo(
      `objeto-${campo.id}`,
      `objeto/${campo.id}`,
      [x, SUELO + RIEL + (leido ? 0.7 : 0), segunda ? FILAS.segunda : FILAS.primera],
      campo,
      {
        cobre: campo.usa > 0,
        luz: leido ? (ahora ? 1 : 0.45) : 0,
        tono: ahora && !leido ? 0.35 : traido ? 0 : -0.25,
        aparte: [0, campo.usa > 0 ? 3.4 : 1.4, 0],
        turno: campo.usa > 0 ? 0 : 0.4,
      },
    );
  });
  const usados = OBJETO.reduce((suma, { id, usa }) => suma + (leidos.includes(id) ? usa : 0), 0);
  const cuenta = tarjeta(
    'cuenta-del-objeto',
    'objeto',
    [15.6, SUELO, (FILAS.primera + FILAS.segunda) / 2],
    { renglones: [String(usados), 'de 112'], cuerpo: 1.7, ancho: 6.4, fondo: 5.2 },
    { luz: usados > 0 ? 0.5 : 0 },
  );
  const siguiente = caja(
    'la-siguiente',
    'linea',
    [enLaFila(48, 16), SUELO + RIEL, FILAS.segunda],
    [16 * B - 0.08, 0.3, HONDO],
    'carton',
    { ejemplar: 'b', impresos: [letra('la siguiente', 0.66)] },
  );
  const carriles = [...carril('a', FILAS.primera, lineas > 0), ...carril('b', FILAS.segunda, lineas > 1)];
  return [
    bandeja('bandeja-del-objeto', 'objeto', [...carriles, cuenta], { margen: 0.7, grosor: SUELO }),
    ...carriles,
    ...suyos,
    siguiente,
    cuenta,
  ];
}

/** Tres chispas enteras en 64 bytes, y 4 de la cuarta. */
function justa({ justa: esta }: Estado): readonly Solido[] {
  const chispas = [0, 1, 2].flatMap((cual) =>
    JUSTA.map((campo) => {
      const primera = cual === 0;
      const x = enLaFila(cual * 20 + campo.desde, campo.bytes);
      return trozo(
        `justa-${String(cual)}-${campo.id}`,
        primera ? `justa/${campo.id}` : 'justa',
        [x, SUELO + RIEL + (esta && primera ? 0.7 : 0), FILAS.justa],
        primera ? campo : { bytes: campo.bytes, texto: [String(campo.bytes)] },
        {
          cobre: true,
          luz: esta ? (primera ? 1 : 0.45) : 0,
          tono: cual % 2 === 0 ? 0 : -0.2,
          aparte: [0, primera ? 3 : 1.4, 0],
          turno: 0.6,
        },
      );
    }),
  );
  const cuarta = trozo(
    'justa-3',
    'justa',
    [enLaFila(60, 4), SUELO + RIEL, FILAS.justa],
    { bytes: 4, texto: ['4.ª'] },
    { cobre: true, tono: -0.2, luz: esta ? 0.45 : 0, turno: 0.6 },
  );
  const cuenta = tarjeta(
    'cuenta-de-la-justa',
    'justa',
    [15.6, SUELO, FILAS.justa],
    { renglones: ['20 de 20'], cuerpo: 1.25, ancho: 6.4, fondo: 2.6 },
    { luz: esta ? 0.5 : 0 },
  );
  const suya = carril('c', FILAS.justa, esta);
  return [
    bandeja('bandeja-de-la-justa', 'justa', [...suya, cuenta], { margen: 0.7, grosor: SUELO }),
    ...suya,
    ...chispas,
    cuarta,
    cuenta,
  ];
}

/** Lo que se queda en otro array: 76 bytes que este bucle no vuelve a ver. */
function resto({ aparte }: Estado): readonly Solido[] {
  const suyos = OBJETO.filter(({ id, usa }) => usa === 0 && id !== 'tabla');
  let x = 0;
  const total = suyos.reduce((suma, { bytes }) => suma + bytes, 0);
  const trozos = suyos.map((campo) => {
    const centro = (x + campo.bytes / 2 - total / 2) * B;
    x += campo.bytes;
    return trozo(`resto-${campo.id}`, 'resto', [centro + 1.4, SUELO, FILAS.resto], campo, {
      tono: aparte ? 0 : -0.3,
      luz: aparte ? 0.25 : 0,
      aparte: [0, 1.4, 0],
      turno: 0.9,
    });
  });
  return [bandeja('bandeja-del-resto', 'resto', trozos, { margen: 0.6, grosor: SUELO }), ...trozos];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...objeto(estado),
  ...justa(estado),
  ...resto(estado),
];
const { pose } = conCamara(solidosDe(REPOSO), { grados: -14, altura: 50 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
