/**
 * El fotograma entero sobre su memoria. A lo ancho va el tiempo, una columna por pase. A lo hondo, los megabytes. Cada
 * textura es una losa que empieza donde se pinta, acaba en el último que la lee y ocupa en la memoria lo que mide. Los
 * clavos son los pases que la leen. De pie, lo que hay pintado en ella.
 *
 * Las vidas y los sitios los calcula `memoria.ts`, y las imágenes las pinta `fotograma.ts`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { fotograma } from './fotograma.ts';
import { ENTERA, PASES, PIXELES, PUESTAS } from './memoria.ts';
import type { Puesta, Textura } from './memoria.ts';
import { enColores, enGrises, enLuz, mosaico } from './mosaico.ts';
import type { Colorea } from './mosaico.ts';

/** Cómo se llama cada una en el tablero, de qué es su losa y cómo se ve lo que tiene pintado. */
interface Aspecto {
  readonly nombre: string;
  readonly material: Material;
  readonly tono: number;
  readonly colorea: Colorea;
}
const ASPECTO: Readonly<Record<Textura, Aspecto>> = {
  sombras: { nombre: 'sombras', material: 'tungsteno', tono: 0, colorea: enGrises(50, 32) },
  profundidad: { nombre: 'profundidad', material: 'aluminio', tono: 0, colorea: enGrises(17, 4) },
  color: { nombre: 'color', material: 'laca', tono: 0.5, colorea: enColores() },
  normales: { nombre: 'normales', material: 'laca', tono: 0.2, colorea: enColores() },
  material: { nombre: 'material', material: 'laca', tono: 0.5, colorea: enGrises(0, 0.9) },
  oclusion: { nombre: 'oclusión', material: 'ceramica', tono: -0.2, colorea: enGrises(0.3, 1) },
  suave: { nombre: 'suave', material: 'ceramica', tono: -0.2, colorea: enGrises(0.3, 1) },
  luz: { nombre: 'luz', material: 'oro', tono: 0, colorea: enLuz(3) },
  enfocada: { nombre: 'enfocada', material: 'oro', tono: -0.1, colorea: enLuz(3) },
  brillos: { nombre: 'brillos', material: 'oro', tono: 0, colorea: enLuz(1.2) },
  imagen: { nombre: 'imagen', material: 'cobre', tono: 0, colorea: enColores(2) },
  lisa: { nombre: 'lisa', material: 'cobre', tono: 0.1, colorea: enColores(2) },
};
const MEGA = 1e6;

export interface Estado {
  /** Dónde está el marco. */
  readonly pase: number;
  /** Hasta qué pase se ha pintado. */
  readonly visto: number;
  /** Se señalan las texturas que lee el pase del marco. */
  readonly lee: boolean;
  /** Las piezas que se encienden. */
  readonly mira: readonly string[];
  /** Ya se ha quitado el pase que sobra. */
  readonly quitado: boolean;
}
export const REPOSO: Estado = { pase: 6, visto: 12, lee: false, mira: [], quitado: false };

const HACEN_FALTA = PASES.filter(({ id }) => id !== 'ver-normales').map(({ id }) => `pases/${id}`);
const enPasada = (pase: number, lee: boolean, ...mira: readonly string[]): Estado => ({
  ...REPOSO,
  pase,
  visto: pase,
  lee,
  mira,
});
export const estadoDelPaso = pasosDe<Estado>({
  'de-la-escena-a-la-pantalla': [
    enPasada(2, true, 'texturas/profundidad'),
    enPasada(3, true, 'texturas/color', 'texturas/normales', 'texturas/material'),
    enPasada(4, true, 'texturas/oclusion'),
    enPasada(5, false, 'texturas/sombras'),
    enPasada(6, true, 'texturas/luz'),
    enPasada(9, true, 'texturas/imagen'),
    enPasada(12, true, 'texturas/pantalla'),
  ],
  'hacia-atras': [
    enPasada(12, false, 'texturas/pantalla'),
    enPasada(12, true, 'pases/presentar'),
    enPasada(12, true, 'texturas/lisa'),
    { ...REPOSO, pase: 10, lee: true, mira: HACEN_FALTA },
    { ...REPOSO, pase: 11, mira: ['texturas/vista'] },
    { ...REPOSO, pase: 11, quitado: true },
  ],
  'un-sitio-tres-texturas': [
    { ...REPOSO, pase: 1, visto: 0, mira: ['memoria/principio'] },
    enPasada(6, false, 'texturas/sombras'),
    enPasada(7, false, 'texturas/enfocada'),
    enPasada(10, false, 'texturas/lisa'),
  ],
}) satisfies EstadoDelPaso<Estado>;

/** Desde dónde se ve en el papel. */
const MIRADA = { grados: -8, altura: 48 };

/* — Medidas —————————————————————————————————————————————————————————————————— */

const COLUMNA = 2.6;
/** Lo que mide un megabyte a lo hondo. */
const HONDO = 0.2;
const ALTO = 0.5;
const enPase = (pase: number): number => (pase - 6.5) * COLUMNA;
/** El principio de la memoria está delante, y lo demás, hacia el fondo. */
const enByte = (byte: number): number => (-byte / MEGA) * HONDO;
const FONDO = enByte(ENTERA);
const [IZQUIERDA, DERECHA] = [enPase(0.5), enPase(12.5)];
/** Delante de la memoria, el calendario de los pases. */
const LABIO = 2.2;
const encendida = (estado: Estado, pieza: string, cuanto: number): number =>
  estado.mira.includes(pieza) ? cuanto : 0;
/** Al fondo la letra se ve más pequeña, y se escribe mayor para que se lea igual. */
const letraEn = (z: number): number => 0.8 + 0.024 * Math.max(0, -z);
const seLevanta: Mas = { aparte: [0, 1.6, 0] };

const anchoDeChapa = (texto: string, cuerpo: number): number => anchoDeLetra(texto, cuerpo) + 0.24;
const chapa = (
  id: string,
  pieza: string,
  en: V3,
  texto: string,
  { cuerpo = letraEn(en[2]), ...mas }: Mas & { readonly cuerpo?: number } = {},
): Solido =>
  caja(id, pieza, en, [anchoDeChapa(texto, cuerpo), 0.05, 1.3 * cuerpo], 'papel', {
    ...mas,
    impresos: [letra(texto, cuerpo)],
  });

/* — Las imágenes ————————————————————————————————————————————————————————————— */

const FOTOS = fotograma(40, 22, 48);
const RECOSTADA = 22;
const GRUESO = 0.1;

interface Foto {
  readonly marco: Solido;
  readonly cuentas: readonly Solido[];
}
/** Una lámina negra recostada en su borde de abajo, que está en `pie`, y encima la imagen hecha con cuentas. */
function foto(
  id: string,
  pieza: string,
  pie: V3,
  { ancho, grados = RECOSTADA, que }: { ancho: number; grados?: number; que: Textura | null },
): Foto {
  const { ancho: columnas, alto: filas } = FOTOS[que ?? 'lisa'];
  const borde = ancho * 0.03;
  const fondo = (ancho * filas) / columnas + 2 * borde;
  const angulo = (grados * Math.PI) / 180;
  const en: V3 = [pie[0], pie[1] + (Math.sin(angulo) * fondo) / 2, pie[2] - (Math.cos(angulo) * fondo) / 2];
  const giro: V3 = [grados, 0, 0];
  return {
    marco: caja(`${id}/marco`, pieza, en, [ancho + 2 * borde, GRUESO, fondo], 'plastico', {
      ...seLevanta,
      giro,
    }),
    cuentas:
      que === null
        ? []
        : mosaico(id, pieza, FOTOS[que], ASPECTO[que].colorea, { en, ancho, giro }, GRUESO).map((una) => ({
            ...una,
            ...seLevanta,
          })),
  };
}

/** Todas las fotos tienen los mismos píxeles, menos la de los brillos, que tiene la mitad a lo ancho y mide la mitad. */
const ANCHO_DE_FOTO = 2.35;
const deAncho = (id: Textura): number => (id === 'brillos' ? ANCHO_DE_FOTO / 2 : ANCHO_DE_FOTO);
/** Una losa en la que no cabe ni el nombre. Lo suyo va al lado, en el sitio que esté libre mientras ella vive. */
const esEstrecha = ({ bytes }: Pick<Puesta, 'bytes'>): boolean => bytes <= PIXELES;

const SUS_FOTOS = new Map(
  PUESTAS.map(({ id, desde, hasta, empieza, bytes }): [Textura, Foto] => {
    const ancho = deAncho(id);
    const x = enPase(desde - 0.5) + ancho / 2 + 0.14;
    const [z0, z1] = [enByte(empieza + bytes), enByte(empieza)];
    const sitios: Readonly<Partial<Record<Textura, V3>>> = {
      oclusion: [x, 0, z0 - 0.06],
      suave: [enPase(hasta + 0.5) + ancho / 2 + 0.2, 0, z1 + 0.8],
    };
    const pie = sitios[id] ?? [x, ALTO, z1 - 0.1];
    return [id, foto(`foto/${id}`, `texturas/${id}`, pie, { ancho, que: id })];
  }),
);
const VACIA = foto('vista', 'texturas/vista', [enPase(11), 0, enByte(41e6)], {
  ancho: ANCHO_DE_FOTO,
  que: null,
});
/** Con el pie detrás de la memoria: no es suya. */
const PANTALLA = foto('pantalla', 'texturas/pantalla', [enPase(10.6), 0.8, FONDO + 1.2], {
  ancho: 5.2,
  grados: 66,
  que: 'lisa',
});

/** Aparte de la memoria, detrás. Hasta que no acaba el último pase no enseña nada. */
function pantalla(estado: Estado): readonly Solido[] {
  const pieza = 'texturas/pantalla';
  const { marco, cuentas } = PANTALLA;
  const [x] = marco.en;
  const detras = FONDO - 1.1;
  return [
    caja('pantalla/pie', pieza, [x, -0.5, detras], [2.8, 0.2, 1.4], 'tungsteno', {
      ...seLevanta,
      tono: -0.3,
    }),
    {
      ...seLevanta,
      id: 'pantalla/brazo',
      pieza,
      forma: 'hilo',
      en: [x, -0.4, detras],
      hasta: [x, 2, FONDO + 0.5],
      radio: 0.22,
      material: 'tungsteno',
      tono: -0.3,
    },
    { ...marco, luz: encendida(estado, pieza, 0.25) },
    ...(estado.visto >= 12 ? cuentas : []),
  ];
}

/* — Las losas ———————————————————————————————————————————————————————————————— */

/** Los clavos son de los pases: uno de cobre donde pintan y uno de papel donde leen. */
function clavos(puesta: Puesta, estado: Estado, [z0, z1]: readonly [number, number]): readonly Solido[] {
  const { id, desde } = puesta;
  const estrecha = esEstrecha(puesta);
  const lado = estrecha ? 0.24 : 0.36;
  const z = estrecha ? (z0 + z1) / 2 : z0 + 0.3;
  return PASES.flatMap(({ id: quien, lee }, i): readonly Solido[] => {
    const pase = i + 1;
    const pinta = pase === desde;
    if ((!pinta && !lee.includes(id)) || pase > estado.visto) return [];
    return [
      {
        ...seLevanta,
        id: `clavo/${id}/${String(pase)}`,
        pieza: `pases/${quien}`,
        forma: 'cilindro',
        en: [enPase(pase) + 0.95, ALTO, z],
        mide: [lado, 0.3, lado],
        material: pinta ? 'cobre' : 'papel',
        luz: estado.pase === pase && estado.lee ? 0.9 : 0,
      },
    ];
  });
}

function losa(puesta: Puesta, estado: Estado): readonly Solido[] {
  const { id, desde, hasta, empieza, bytes } = puesta;
  const { nombre, material, tono } = ASPECTO[id];
  if (estado.visto < desde) return [];
  const pieza = `texturas/${id}`;
  const luz = encendida(estado, pieza, 1);
  const [x0, x1] = [enPase(desde - 0.5), enPase(Math.min(hasta, estado.visto) + 0.5)];
  const [z0, z1] = [enByte(empieza + bytes), enByte(empieza)];
  const cuerpo = letraEn(z1);
  const ancho = anchoDeChapa(nombre, cuerpo);
  const trasLaFoto = x0 + deAncho(id) + 0.4;
  /** El nombre va detrás de la foto si cabe en la losa y, si no, en el sitio libre que haya al lado. */
  const enSuLosa = trasLaFoto + ancho <= enPase(hasta + 0.5) + 0.05;
  const sitioDelNombre: Readonly<Partial<Record<Textura, V3>>> = {
    oclusion: [x0 - ancho / 2 - 0.1, 0, z0 - 0.7],
    suave: [enPase(hasta + 0.5) + ANCHO_DE_FOTO + 0.5 + ancho / 2, 0, z1 + 0.1],
    imagen: [enPase(hasta + 0.5) + ancho / 2 + 0.2, 0, z1 - 0.7],
    brillos: [x0 + ancho / 2 + 0.1, 0, z0 - 1.2],
  };
  const enNombre = sitioDelNombre[id] ?? [trasLaFoto + ancho / 2, ALTO, z1 - 0.42 - cuerpo * 0.3];
  const suya = SUS_FOTOS.get(id);
  return [
    caja(
      `losa/${id}`,
      pieza,
      [(x0 + x1) / 2, 0, (z0 + z1) / 2],
      [x1 - x0 - 0.1, ALTO, z1 - z0 - 0.07],
      material,
      { ...seLevanta, tono, luz: luz * 0.2 },
    ),
    ...(enSuLosa && trasLaFoto + ancho > x1
      ? []
      : [chapa(`losa/${id}/nombre`, pieza, enNombre, nombre, { ...seLevanta, cuerpo })]),
    ...(suya === undefined ? [] : [{ ...suya.marco, luz: luz * 0.35 }, ...suya.cuentas]),
    ...clavos(puesta, estado, [z0, z1]),
  ];
}

/* — Los pases ———————————————————————————————————————————————————————————————— */

const LETRA_DE_PASE = 0.74;
interface Rotulo {
  readonly texto: string;
  readonly ancho: number;
  x: number;
}
/**
 * El calendario, en dos filas: los impares detrás y los pares delante. Cada nombre va debajo de su columna, y si dos se
 * pisan se apartan lo justo, sin salirse por los lados.
 */
function rotular(): readonly Rotulo[] {
  const rotulos: readonly Rotulo[] = PASES.map(({ nombre }, i) => {
    const texto = `${String(i + 1)} ${nombre}`;
    return { texto, ancho: anchoDeChapa(texto, LETRA_DE_PASE), x: enPase(i + 1) };
  });
  for (let vez = 0; vez < 40; vez += 1)
    for (const [i, uno] of rotulos.entries()) {
      const [primero, ultimo] = [IZQUIERDA - 0.2 + uno.ancho / 2, DERECHA + 0.2 - uno.ancho / 2];
      uno.x = Math.min(ultimo, Math.max(primero, uno.x));
      const siguiente = rotulos[i + 2];
      if (siguiente === undefined) continue;
      const falta = Math.max(0, (uno.ancho + siguiente.ancho) / 2 + 0.12 - (siguiente.x - uno.x));
      uno.x -= falta / 2;
      siguiente.x += falta / 2;
    }
  return rotulos;
}
const CALENDARIO = rotular();

const pases = (estado: Estado): readonly Solido[] => [
  ...PASES.flatMap(({ id }, i): readonly Solido[] => {
    const pase = i + 1;
    const sobra = id === 'ver-normales';
    const rotulo = CALENDARIO[i];
    if (rotulo === undefined || (sobra && estado.quitado)) return [];
    const pieza = `pases/${id}`;
    const aqui = estado.pase === pase ? 0.3 : 0;
    return [
      chapa(`pase/${id}/nombre`, pieza, [rotulo.x, 0, 0.64 + (pase % 2 === 1 ? 0 : 1.04)], rotulo.texto, {
        aparte: [0, 0.8, 0],
        cuerpo: LETRA_DE_PASE,
        luz: Math.max(encendida(estado, pieza, 0.45), aqui),
        tono: sobra ? -0.35 : 0,
      }),
    ];
  }),
  // Lo que hace el último pase: llevar la imagen lisa hasta la pantalla.
  ...(estado.visto < 12
    ? []
    : flecha(
        'pase/presentar/cable',
        'pases/presentar',
        [DERECHA - 0.5, ALTO, enByte(4e6)],
        [PANTALLA.marco.en[0] + 2.4, 2, FONDO + 0.9],
        { radio: 0.07, arco: 2.2 },
        { ...seLevanta, luz: estado.pase === 12 && estado.lee ? 0.5 : 0 },
      )),
];

type Tramo = readonly [desde: number, hasta: number];
/** Lo que queda de una raya hacia el fondo en `x` al interrumpirla donde hay un letrero. */
const sinLosLetreros = (x: number, raya: Tramo, encima: readonly Solido[]): readonly Tramo[] =>
  encima.reduce<readonly Tramo[]>(
    (libres, uno) => {
      if (uno.forma !== 'caja' || uno.impresos === undefined) return libres;
      const { en, mide } = uno;
      // La raya va por encima de las losas: a un letrero que está en el fondo lo cruzaría un poco más adelante.
      const porDebajo = ALTO - en[1];
      if (Math.abs(en[0] - x) > mide[0] / 2 + 0.1 + porDebajo * 0.6) return libres;
      const enSuSitio = en[2] + porDebajo / Math.tan((MIRADA.altura * Math.PI) / 180);
      const [detras, delante] = [enSuSitio - mide[2] / 2, enSuSitio + mide[2] / 2];
      return libres
        .flatMap(([a, b]): readonly Tramo[] => [
          [a, Math.min(b, detras)],
          [Math.max(a, delante), b],
        ])
        .filter(([a, b]) => b - a > 0.4);
    },
    [raya],
  );

/** La columna del pase que se está mirando. Pasa por debajo de los letreros. */
function marco({ pase }: Estado, encima: readonly Solido[]): readonly Solido[] {
  const [delante, detras] = [0.02, FONDO - 0.08];
  const [y, lado] = [ALTO + 0.02, 0.13];
  const barra = (id: string, en: V3, mide: V3): Solido =>
    caja(`marco/${id}`, 'pases', en, mide, 'cobre', { luz: 0.55 });
  const deLado = (id: string, x: number): readonly Solido[] =>
    sinLosLetreros(x, [detras, delante], encima).map(([a, b], i) =>
      barra(`${id}-${String(i)}`, [x, y, (a + b) / 2], [lado, lado, b - a]),
    );
  const x = enPase(pase);
  return [
    ...deLado('izquierda', x - COLUMNA / 2),
    ...deLado('derecha', x + COLUMNA / 2),
    barra('delante', [x, y, delante], [COLUMNA + lado, lado, lado]),
    barra('detras', [x, y, detras], [COLUMNA + lado, lado, lado]),
  ];
}

/* — La memoria ——————————————————————————————————————————————————————————————— */

function memoria(estado: Estado): readonly Solido[] {
  const ancho = DERECHA - IZQUIERDA;
  const PRINCIPIO = enByte(2048 * 2048 * 4);
  const principio = 'memoria/principio';
  return [
    caja(
      'bandeja',
      'memoria',
      [0, -0.5, (LABIO + FONDO) / 2],
      [ancho + 0.5, 0.42, LABIO - FONDO + 0.5],
      'carton',
    ),
    caja('fondo', 'memoria', [0, -0.1, FONDO / 2], [ancho, 0.06, -FONDO], 'ceramica', { tono: 0.25 }),
    {
      id: 'columnas',
      pieza: 'memoria',
      forma: 'caja',
      en: [enPase(1.5), -0.05, FONDO / 2],
      mide: [0.05, 0.03, -FONDO],
      material: 'carton',
      tono: -0.3,
      copias: { cuantas: [11, 1, 1], paso: [COLUMNA, 0, 0] },
    },
    caja('principio', principio, [0, -0.045, PRINCIPIO / 2], [ancho, 0.03, -PRINCIPIO], 'electrodo', {
      luz: encendida(estado, principio, 0.14),
    }),
    caja(
      'principio/barra',
      principio,
      [IZQUIERDA - 0.02, -0.04, PRINCIPIO / 2],
      [0.24, 0.3, -PRINCIPIO],
      'cobre',
      {
        luz: encendida(estado, principio, 0.6),
      },
    ),
    chapa('principio/cuanto', principio, [enPase(11.6), 0, PRINCIPIO + 0.72], '16,8 MB', seLevanta),
    chapa(
      'memoria/cuanto',
      'memoria',
      [enPase(1.4), -0.04, FONDO + 0.75],
      `${(ENTERA / MEGA).toFixed(1).replace('.', ',')} MB`,
    ),
  ];
}

function solidosDe(estado: Estado): readonly Solido[] {
  const enElTablero = [
    ...memoria(estado),
    ...PUESTAS.flatMap((puesta) => losa(puesta, estado)),
    ...pases(estado),
    ...(estado.quitado
      ? []
      : [
          { ...VACIA.marco, luz: encendida(estado, 'texturas/vista', 0.6) },
          chapa('vista/nombre', 'texturas/vista', [enPase(11), 0, enByte(41e6) + 0.65], 'vista', seLevanta),
        ]),
  ];
  return [...enElTablero, ...pantalla(estado), ...marco(estado, enElTablero)];
}
const { pose } = conCamara(solidosDe(REPOSO), MIRADA);

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
