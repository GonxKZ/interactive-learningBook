/**
 * El sprite, la máscara y la imagen, uno al lado de otro, y delante lo que hace falta para moverla: la nave por tramos, lo
 * que se guarda de debajo, la cuenta de la dirección y la paleta.
 *
 * La máscara es una plantilla de las de pintar: una hoja con el hueco de la nave, y debajo, los unos. En la imagen, la nave
 * se mete en el cielo, y al levantarla se ve el agujero que ha dejado. Qué enseña cada casilla lo decide `casos.ts`, que
 * escribe en ella como lo haría el programa.
 *
 * Una unidad es un centímetro de papel, y un píxel, algo más de medio.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import {
  ALTO,
  ANCHO,
  AQUI,
  bordesDe,
  caeEn,
  CASOS,
  CIELO,
  CRUZADA,
  DEL_ALA,
  direccionDe,
  EN_EL_BORDE,
  esDeFuera,
  esDeLaNave,
  ESQUINA,
  LADO,
  NAVE,
  NEGRO,
  nombreDe,
  numeroEn,
  PAISAJE,
  REPOSO,
  sePinta,
  sitioDe,
  TRAMOS,
  trozosDe,
} from './casos.ts';
import type { Estado, Pieza, Punto, Sitio, Tramo } from './casos.ts';

export type { Estado } from './casos.ts';
export { REPOSO } from './casos.ts';
export const estadoDelPaso = pasosDe(CASOS) satisfies EstadoDelPaso<Estado>;

/**
 * Las dieciséis primeras casillas de la paleta. Cada número tiene que tener el mismo color en el sprite, en la imagen y
 * aquí, se mire desde donde se mire. Un metal refleja lo que tiene al lado y el silicio cambia de color con el ángulo, así
 * que no hay ninguno de los dos, y el `electrodo`, que es metal a medias, no llega a notarse. Por eso tampoco hay azules.
 */
type Pintura = readonly [Material, number];
const PALETA: readonly Pintura[] = [
  ['resina', 0],
  ['oxido', -0.95],
  ['laca', 0.1],
  ['electrodo', -0.85],
  ['electrodo', -0.5],
  ['carton', -1],
  ['carton', -0.6],
  ['oxido', -0.1],
  ['plastico', 0.35],
  ['oxido', -0.5],
  ['laca', 0.9],
  ['laca', 0.45],
  ['carton', -0.2],
  ['ceramica', 0.3],
  ['electrodo', -0.05],
  ['papel', 0.4],
];
const OCASO: Pintura = ['electrodo', -0.75];
const pintura = (numero: number, { ocho }: Estado): Pintura =>
  numero === CIELO && ocho === 'ocaso' ? OCASO : (PALETA[numero] ?? ['papel', 0]);

// — Dónde va cada cosa —————————————————————————————————————————————————————————————————————————————————————————

const PIXEL = 0.55;
/** La primera fila del sprite y la de la máscara están a la altura de la fila 1 de la imagen, que es donde cae la nave. */
const ARRIBA = -5.2;
const LARGO = LADO * PIXEL;
const EN_X = { sprite: -15.9, mascara: -5.9, imagen: 1.9 } as const;
const DELANTE = { nave: 5.35, esquina: 7.2 } as const;
/** Donde empieza la segunda fila de cosas. */
const ABAJO = 9.3;
const BANDEJA = 0.35;
const MARGEN = 0.35;

/** La esquina de arriba a la izquierda de cada rejilla, para contar píxeles desde ella. */
const ORIGEN = {
  sprite: [EN_X.sprite - LARGO / 2, ARRIBA],
  mascara: [EN_X.mascara - LARGO / 2, ARRIBA],
  imagen: [EN_X.imagen, ARRIBA - PIXEL],
  tramos: [EN_X.sprite - LARGO / 2, ABAJO],
  guardado: [EN_X.mascara - LARGO / 2, ABAJO],
} as const satisfies Readonly<Record<string, Punto>>;
type Rejilla = keyof typeof ORIGEN;

const centroDe = (rejilla: Rejilla, { columna, fila }: Sitio, y: number): V3 => [
  ORIGEN[rejilla][0] + (columna + 0.5) * PIXEL,
  y,
  ORIGEN[rejilla][1] + (fila + 0.5) * PIXEL,
];

/** Las baldosas de un tramo, todas iguales y seguidas. */
const baldosas = (
  id: string,
  pieza: IdPieza,
  rejilla: Rejilla,
  { fila, desde, cuantos }: Tramo,
  { y, alto, de: [material, tono] }: { y: number; alto: number; de: Pintura },
  mas: Mas,
): Solido => ({
  ...caja(
    id,
    pieza,
    centroDe(rejilla, { columna: desde, fila }, y),
    [PIXEL - 0.05, alto, PIXEL - 0.05],
    material,
    { tono, ...mas },
  ),
  copias: { cuantas: [cuantos, 1, 1], paso: [PIXEL, 0, 0] },
});
/** Lo que no se ve está guardado dentro de la tabla que tiene debajo. */
const GUARDADO = { y: 0.05, alto: 0.1 } as const;

const hay = (nombres: readonly Pieza[], ...cuales: readonly Pieza[]): boolean =>
  cuales.some((uno) => nombres.includes(uno));
const luzDe = ({ luces }: Estado, ...cuales: readonly Pieza[]): number => (hay(luces, ...cuales) ? 1 : 0);
/** La luz del píxel que se sigue y la de su hilo. Con más, tiñen la nave entera y no se sabe cuál es. */
const POCA = 0.4;
/** Y la de las bandejas, que son grandes. */
const DE_BANDEJA = 0.18;

const esElMismo = (uno: Sitio, otro: Sitio): boolean =>
  uno.columna === otro.columna && uno.fila === otro.fila;
const empieza = ({ fila, desde }: Tramo): Sitio => ({ columna: desde, fila });
/** Si con esta regla se mira píxel a píxel. */
const pregunta = ({ regla }: Estado): boolean => regla === 'mascara' || regla === 'reservado';

/** El centro de cada columna de números. En la imagen, debajo de la nave. */
const EN_LA_FILA = {
  sprite: EN_X.sprite,
  mascara: EN_X.mascara,
  imagen: ORIGEN.imagen[0] + AQUI.columna * PIXEL + LARGO / 2,
} as const;

/** El número de un píxel, en grande, delante de su rejilla, y el hilo que va hasta él. */
function enGrande(
  id: string,
  pieza: IdPieza,
  {
    texto,
    rejilla,
    cual,
    hasta,
    suelto = false,
  }: {
    texto: string;
    rejilla: keyof typeof EN_LA_FILA;
    cual: 'nave' | 'esquina';
    hasta: V3;
    /** Si no hay ningún sitio al que llevar el hilo. */
    suelto?: boolean;
  },
  luz: number,
): readonly Solido[] {
  const [px, y, pz] = hasta;
  const [x, z] = [EN_LA_FILA[rejilla], DELANTE[cual]];
  /** Sin nada que decir, la tarjeta se queda en nada. */
  const seVe = texto !== '';
  const tendido = seVe && !suelto;
  const hilo = (trozo: string, en: V3, fin: V3, arco = 0): Solido => ({
    id: `${id}-${trozo}`,
    pieza,
    forma: 'hilo',
    en: tendido ? en : [x, 0.01, z],
    hasta: tendido ? fin : [x, 0.02, z],
    radio: tendido ? 0.05 : 0.001,
    arco: tendido ? arco : 0,
    material: 'cobre',
    luz: POCA * luz,
    turno: 0,
  });
  const fuera = px - PIXEL / 2 - MARGEN - 0.25;
  return [
    caja(id, pieza, [x, 0, z], seVe ? [2.4, 0.35, 1.6] : [0.02, 0.01, 0.02], 'papel', {
      luz,
      impresos: seVe ? [letra(texto, texto.length > 2 ? 1.05 : 1.3)] : [],
      turno: 0,
    }),
    ...(cual === 'nave'
      ? [hilo('hilo', [px, y + 0.05, pz + PIXEL / 2], [x, 0.35, z - 0.8], 0.7)]
      : // El de la esquina baja por el borde de fuera. En la imagen no tiene por dónde, y no lleva hilo.
        rejilla === 'imagen'
        ? []
        : [
            hilo('sale', [px - PIXEL / 2, y + 0.08, pz], [fuera, 0.2, pz]),
            hilo('hilo', [fuera, 0.2, pz], [fuera, 0.2, z]),
            hilo('codo', [fuera, 0.2, z], [x - 1.2, 0.2, z]),
          ]),
  ];
}

const bandeja = (
  id: Pieza,
  rejilla: 'sprite' | 'mascara' | 'tramos' | 'guardado',
  alto: number,
  luz: number,
  [material, tono]: Pintura = ['plastico', 0.2],
): Solido =>
  caja(
    id,
    id,
    [ORIGEN[rejilla][0] + LARGO / 2, 0, ORIGEN[rejilla][1] + LARGO / 2],
    [LARGO + 2 * MARGEN, alto, LARGO + 2 * MARGEN],
    material,
    { tono, luz: DE_BANDEJA * luz, turno: 0 },
  );

function sprite(estado: Estado): readonly Solido[] {
  const { cabina, sigue, alza } = estado;
  return [
    bandeja('sprite', 'sprite', BANDEJA, luzDe(estado, 'sprite')),
    ...TRAMOS.map((tramo): Solido => {
      const id = `sprite-${nombreDe(tramo)}`;
      const aqui = empieza(tramo);
      if (!esDeLaNave(aqui)) {
        const levantado = esElMismo(aqui, ESQUINA) && hay(alza, 'hueco');
        return baldosas(
          id,
          'hueco',
          'sprite',
          tramo,
          { y: BANDEJA, alto: levantado ? 0.7 : 0.14, de: ['oxido', -0.8] },
          { luz: esElMismo(aqui, ESQUINA) ? luzDe(estado, 'hueco') : 0, turno: 0 },
        );
      }
      const numero = numeroEn(aqui, cabina);
      const seSigue = esElMismo(aqui, sigue);
      // Los seis que llevan el mismo número que el cielo, y el que se está mirando.
      const levantado = (numero === CIELO && hay(alza, 'sprite')) || (seSigue && hay(alza, 'opaco'));
      return baldosas(
        id,
        'opaco',
        'sprite',
        tramo,
        { y: BANDEJA, alto: levantado ? 1.15 : seSigue ? 0.6 : 0.42, de: pintura(numero, estado) },
        { luz: seSigue ? POCA * luzDe(estado, 'opaco') : 0, aparte: [0, 1.5, 0], turno: 0.3 },
      );
    }),
    ...enGrande(
      'opaco-numero',
      'opaco',
      {
        texto: String(numeroEn(sigue, cabina)),
        rejilla: 'sprite',
        cual: 'nave',
        hasta: centroDe('sprite', sigue, BANDEJA + (hay(alza, 'opaco') ? 1.05 : 0.5)),
      },
      luzDe(estado, 'opaco'),
    ),
    ...enGrande(
      'hueco-numero',
      'hueco',
      { texto: '0', rejilla: 'sprite', cual: 'esquina', hasta: centroDe('sprite', ESQUINA, BANDEJA) },
      luzDe(estado, 'hueco'),
    ),
  ];
}

/** Lo que contesta la máscara, o la comparación con el 0 si no la hay. Sin preguntar, nada. */
function respuesta(estado: Estado, sitio: Sitio): string {
  if (estado.regla === 'mascara') return esDeLaNave(sitio) ? '1' : '0';
  if (estado.regla !== 'reservado') return '';
  return numeroEn(sitio, estado.cabina) === NEGRO ? '= 0' : '≠ 0';
}

/** Los unos, debajo, y encima la plantilla con el hueco de la nave. Si no se usa, queda la bandeja vacía. */
function mascara(estado: Estado): readonly Solido[] {
  const pieza = 'mascara';
  const z = ARRIBA + LARGO / 2;
  const medio = LARGO / 2 + MARGEN;
  const puesta = estado.regla === 'mascara';
  const fondo = BANDEJA - 0.1;
  const { sigue, alza } = estado;
  const contorno: readonly Punto[] = [
    [-medio, -medio],
    [medio, -medio],
    [medio, medio],
    [-medio, medio],
  ];
  const hueco = LA_NAVE_ENTERA.map(([x, zz]): Punto => [x * PIXEL - LARGO / 2, zz * PIXEL - LARGO / 2]);
  return [
    bandeja('mascara', 'mascara', fondo, luzDe(estado, 'mascara')),
    // Los unos: un tramo por fila, porque la nave no tiene huecos por dentro.
    ...NAVE.map((renglon, fila): Solido => {
      const desde = renglon.search(/[^.]/u);
      return baldosas(
        `mascara-unos-${String(fila)}`,
        pieza,
        'mascara',
        { fila, desde, cuantos: renglon.replaceAll('.', '').length },
        { ...(puesta ? { y: fondo, alto: 0.1 } : GUARDADO), de: ['papel', 0.4] },
        { luz: 0.2 * luzDe(estado, 'mascara'), turno: 0 },
      );
    }),
    {
      id: 'plantilla',
      pieza,
      forma: 'hoja',
      en: [EN_X.mascara, puesta ? BANDEJA : 0.05, z],
      grosor: puesta ? 0.4 : 0.05,
      material: 'carton',
      tono: -0.1,
      luz: 0.15 * luzDe(estado, 'mascara'),
      // La nave llega a la primera fila y a la última, y el recorte necesita un borde alrededor.
      hoja: { contorno, huecos: [hueco] },
      aparte: [0, 2.2, 0],
      turno: 0.3,
    },
    caja(
      'mascara-uno',
      pieza,
      centroDe('mascara', sigue, puesta ? BANDEJA : 0.05),
      [PIXEL, !puesta ? 0.1 : hay(alza, 'uno') ? 0.8 : 0.12, PIXEL],
      'cobre',
      { tono: 0.3, luz: POCA * luzDe(estado, 'uno'), turno: 0 },
    ),
    caja(
      'mascara-cero',
      pieza,
      centroDe('mascara', ESQUINA, puesta ? BANDEJA + 0.4 : 0.05),
      [PIXEL, !puesta ? 0.1 : hay(alza, 'cero') ? 0.55 : 0.08, PIXEL],
      'plastico',
      { tono: 0.7, luz: luzDe(estado, 'cero'), aparte: [0, 2.2, 0], turno: 0.3 },
    ),
    ...enGrande(
      'uno-numero',
      pieza,
      {
        texto: respuesta(estado, sigue),
        rejilla: 'mascara',
        cual: 'nave',
        hasta: centroDe('mascara', sigue, BANDEJA + (hay(alza, 'uno') ? 0.7 : 0.1)),
        suelto: !puesta,
      },
      luzDe(estado, 'uno'),
    ),
    ...enGrande(
      'cero-numero',
      pieza,
      {
        texto: respuesta(estado, ESQUINA),
        rejilla: 'mascara',
        cual: 'esquina',
        hasta: centroDe('mascara', ESQUINA, BANDEJA + 0.4),
        suelto: !puesta,
      },
      luzDe(estado, 'cero'),
    ),
  ];
}

/** El borde de la nave entera, contado en píxeles desde su esquina. */
const LA_NAVE_ENTERA: readonly Punto[] =
  bordesDe(
    Array.from({ length: LADO * LADO }, (_, i) => ({
      numero: 1,
      de: esDeLaNave({ columna: i % LADO, fila: Math.floor(i / LADO) }) ? 'nave' : 'fuera',
    })),
    LADO,
    (de) => de === 'nave',
  )[0] ?? [];

/** Al despiezar, el cielo se levanta un poco, y con él lo que está encima. */
const CON_EL_CIELO = { aparte: [0, 0.9, 0], turno: 0.2 } as const satisfies Mas;
const DE_LA_NAVE_SOLA = TRAMOS.filter((tramo) => esDeLaNave(empieza(tramo)));
/** Un recorte tan pequeño que no se ve, para lo que en este momento no está. */
const NADA: readonly Punto[] = [
  [-0.01, -0.01],
  [0.01, -0.01],
  [0.01, 0.01],
  [-0.01, 0.01],
];

/** Lo que ha escrito el programa en la imagen, y lo que queda de lo que había. */
function imagen(estado: Estado): readonly Solido[] {
  const { sigue, alza, en, cabina } = estado;
  const [ancho, fondo] = [ANCHO * PIXEL, ALTO * PIXEL];
  const [x0, z0] = ORIGEN.imagen;
  const [x, z] = [x0 + ancho / 2, z0 + fondo / 2];
  const [hojaDelCielo, tono] = pintura(CIELO, estado);
  const enElPapel = (borde: readonly Punto[]): readonly Punto[] =>
    borde.map(([px, pz]) => [px * PIXEL - ancho / 2, pz * PIXEL - fondo / 2]);
  const escrito = bordesDe(estado.imagen, ANCHO, (de) => de.startsWith('a-') || de.startsWith('b-'));
  const negro = bordesDe(estado.imagen, ANCHO, (de) => de === 'a-negro');
  const trozos = trozosDe(estado.imagen, ANCHO);
  const luzDelCielo = 0.05 * luzDe(estado, 'fondo');
  /** Una hoja fina, separada de la tabla: el agujero de la nave se ve hondo. */
  const hoja = (
    id: string,
    pieza: IdPieza,
    contorno: readonly Punto[],
    huecos: readonly (readonly Punto[])[],
    { y, grosor, de }: { y: number; grosor: number; de: Pintura },
    mas: Mas,
  ): Solido => ({
    id,
    pieza,
    forma: 'hoja',
    en: [x, contorno === NADA ? 0.05 : y, z],
    grosor: contorno === NADA ? 0.02 : grosor,
    material: de[0],
    tono: de[1],
    hoja: { contorno, huecos },
    ...mas,
  });
  const cielo = { y: BANDEJA + 0.2, grosor: 0.1, de: [hojaDelCielo, tono] } as const;
  const [rx, rz] = [ancho / 2 + 0.1, fondo / 2 + 0.1];
  const isla = escrito.find((borde) => !esDeFuera(borde));
  const nave = (cual: 'a' | 'b', casa: Sitio): readonly Solido[] =>
    DE_LA_NAVE_SOLA.map((tramo): Solido => {
      const trozo = trozos.get(`${cual}-${nombreDe(tramo)}`);
      const aqui = empieza(tramo);
      const numero = numeroEn(aqui, cabina);
      const seSigue = cual === 'a' && esElMismo(aqui, sigue);
      const levantado = (seSigue && hay(alza, 'pintado')) || (numero === CIELO && hay(alza, 'sprite'));
      const alto = (seSigue ? 0.62 : 0.45) + (estado.delante === cual ? 0.14 : 0) + (levantado ? 0.6 : 0);
      const alli = caeEn(casa, aqui);
      return baldosas(
        `nave-${cual}-${nombreDe(tramo)}`,
        'pintado',
        'imagen',
        trozo ?? { fila: alli.fila, desde: alli.columna, cuantos: tramo.cuantos },
        { ...(trozo === undefined ? GUARDADO : { y: BANDEJA, alto }), de: pintura(numero, estado) },
        {
          luz: trozo !== undefined && seSigue ? POCA * luzDe(estado, 'pintado') : 0,
          aparte: [0, trozo === undefined ? 0 : 2.6, 0],
          turno: 0.5,
        },
      );
    });
  const enLaEsquina = estado.imagen[direccionDe(en)]?.numero ?? NEGRO;
  const [deLaEsquina, tonoDeLaEsquina] = pintura(enLaEsquina, estado);
  const cae = sitioDe(direccionDe(estado.senala ?? caeEn(en, sigue)));
  const enSuSitio = sitioDe(direccionDe(caeEn(en, sigue), estado.porFila));
  return [
    // El marco: a la izquierda y arriba deja sitio para los dos números de la posición.
    caja('resultado', 'resultado', [x - 1, 0, z - 0.75], [ancho + 2.6, BANDEJA, fondo + 2.1], 'carton', {
      tono: -0.2,
      luz: 0.12 * luzDe(estado, 'resultado'),
      turno: 0,
    }),
    hoja(
      'cielo',
      'fondo',
      [
        [-rx, -rz],
        [rx, -rz],
        [rx, rz],
        [-rx, rz],
      ],
      escrito.filter(esDeFuera).map(enElPapel),
      cielo,
      { luz: luzDelCielo, ...CON_EL_CIELO },
    ),
    // El cielo que se ve por dentro de la nave, si se ve alguno.
    hoja('cielo-dentro', 'fondo', isla === undefined ? NADA : enElPapel(isla.toReversed()), [], cielo, {
      luz: luzDelCielo,
      ...CON_EL_CIELO,
    }),
    ...PAISAJE.map((tramo, i): Solido => {
      const trozo = trozos.get(`paisaje-${String(i)}`);
      return baldosas(
        `paisaje-${String(i)}`,
        'fondo',
        'imagen',
        trozo ?? tramo,
        {
          ...(trozo === undefined ? GUARDADO : { y: BANDEJA + 0.3, alto: 0.12 }),
          de: pintura(tramo.numero, estado),
        },
        trozo === undefined ? { turno: 0.2 } : { ...CON_EL_CIELO },
      );
    }),
    ...nave('a', AQUI),
    ...nave('b', CRUZADA),
    // Las esquinas, cuando se copian con todo lo demás.
    ...(['izquierda', 'derecha'] as const).map((lado, i) =>
      hoja(
        `negro-${lado}`,
        'pintado',
        negro[i] === undefined ? NADA : enElPapel(negro[i]),
        [],
        { y: BANDEJA, grosor: 0.42, de: pintura(NEGRO, estado) },
        { aparte: [0, negro[i] === undefined ? 0 : 2.6, 0], turno: 0.5 },
      ),
    ),
    caja(
      'respetado',
      'respetado',
      centroDe('imagen', en, BANDEJA + 0.3),
      [PIXEL, hay(alza, 'respetado') ? 0.9 : enLaEsquina === CIELO ? 0.12 : 0.18, PIXEL],
      deLaEsquina,
      {
        tono: tonoDeLaEsquina + (enLaEsquina === CIELO ? 0.35 : 0),
        luz: POCA * luzDe(estado, 'respetado'),
        ...CON_EL_CIELO,
      },
    ),
    // Dónde cae el píxel del que se está haciendo la cuenta.
    caja(
      'donde-cae',
      'posicion',
      centroDe('imagen', cae, estado.senala === null ? 0.05 : BANDEJA + 0.3),
      [PIXEL, estado.senala === null ? 0.1 : 0.6, PIXEL],
      'oro',
      { luz: estado.senala === null ? 0 : 0.3, turno: 0 },
    ),
    ...posicion(estado),
    ...enGrande(
      'pintado-numero',
      'pintado',
      {
        texto: String(estado.imagen[direccionDe(enSuSitio)]?.numero ?? NEGRO),
        rejilla: 'imagen',
        cual: 'nave',
        hasta: centroDe('imagen', enSuSitio, BANDEJA + (hay(alza, 'pintado') ? 1.2 : 0.65)),
      },
      luzDe(estado, 'pintado'),
    ),
    ...enGrande(
      'respetado-numero',
      'respetado',
      {
        texto: String(enLaEsquina),
        rejilla: 'imagen',
        cual: 'esquina',
        hasta: centroDe('imagen', en, BANDEJA + 0.35),
      },
      luzDe(estado, 'respetado'),
    ),
  ];
}

/** El cuadrado en el que cae la nave, y sus dos números en el borde. */
function posicion(estado: Estado): readonly Solido[] {
  const { columna, fila } = estado.en;
  const [x0, z0] = ORIGEN.imagen;
  const [x, z] = [x0 + columna * PIXEL, z0 + fila * PIXEL];
  const y = BANDEJA + 0.42;
  const luz = luzDe(estado, 'posicion');
  const linea = (id: string, en: V3, hasta: V3): Solido => ({
    id,
    pieza: 'posicion',
    forma: 'hilo',
    en,
    hasta,
    radio: 0.06,
    material: 'cobre',
    luz,
    ...CON_EL_CIELO,
  });
  const tarjeta = (id: string, en: V3, numero: number, cuerpo: number): Solido =>
    caja(id, 'posicion', en, [2, 0.3, 1.45], 'papel', {
      luz,
      impresos: [letra(String(numero), cuerpo)],
      ...CON_EL_CIELO,
    });
  return [
    // El de arriba está un poco más lejos y lleva la letra algo mayor. Así, de lejos, se leen los dos o ninguno.
    tarjeta('posicion-columna', [x, BANDEJA, z0 - 0.85], columna, 1.27),
    tarjeta('posicion-fila', [x0 - 1.15, BANDEJA, z + 0.35], fila, 1.23),
    linea('posicion-baja', [x, y, z0 - 0.15], [x, y, z + LARGO]),
    linea('posicion-cruza', [x0 - 0.1, y, z], [x + LARGO, y, z]),
    linea('posicion-derecha', [x + LARGO, y, z], [x + LARGO, y, z + LARGO]),
    linea('posicion-abajo', [x, y, z + LARGO], [x + LARGO, y, z + LARGO]),
  ];
}

/** Del sprite a la máscara llega el número, y de ahí a la imagen pasa solo el que se pinta. */
function pasos(estado: Estado): readonly Solido[] {
  const { sprite: a, mascara: b, imagen: c } = EN_LA_FILA;
  const va = (id: string, pieza: IdPieza, [desde, hasta]: Punto, z: number, tendida: boolean, luz: number) =>
    flecha(
      id,
      pieza,
      [desde + 1.2, 0.2, z],
      [hasta - 1.42, 0.2, z],
      { arco: 0, radio: 0.09, tendida },
      { luz, turno: 0 },
    );
  const deUno = (cual: 'nave' | 'esquina', sitio: Sitio, llega: number, pasa: number): readonly Solido[] => {
    const z = DELANTE[cual];
    const [deDonde, porDonde]: readonly [IdPieza, IdPieza] =
      cual === 'nave' ? ['opaco', 'mascara'] : ['hueco', 'mascara'];
    // Sin preguntar nada va derecho a la imagen. Por tramos no va píxel a píxel.
    const derecho = estado.regla === 'todo';
    return [
      ...va(`llega-${cual}`, deDonde, [a, derecho ? c : b], z, estado.regla !== 'tramos', llega),
      ...va(
        `pasa-${cual}`,
        porDonde,
        [b, c],
        z,
        pregunta(estado) && sePinta(sitio, estado.regla, estado.cabina),
        pasa,
      ),
    ];
  };
  return [
    ...deUno('nave', estado.sigue, luzDe(estado, 'uno'), luzDe(estado, 'pintado')),
    ...deUno('esquina', ESQUINA, luzDe(estado, 'cero'), 0),
  ];
}

const CON_SU_TRAMO = { aparte: [0, 1.2, 0], turno: 0.3 } as const satisfies Mas;
/**
 * La letra de los dos números de cada fila. Las de arriba están más lejos y la llevan un poco mayor, para que de lejos se lean
 * todas o ninguna.
 */
const cuerpoDelTramo = (fila: number): number => 0.55 - (0.09 * fila) / (LADO - 1);
/** La nave sin huecos: en cada fila, dónde empieza, cuántos píxeles son y cuáles. */
function tramos(estado: Estado): readonly Solido[] {
  const pieza = 'tramos';
  return [
    bandeja('tramos', 'tramos', BANDEJA, luzDe(estado, 'tramos')),
    ...NAVE.map((renglon, fila): Solido => {
      const [x, , z] = centroDe('tramos', { columna: 0, fila }, 0);
      const copiado = fila < estado.tramos;
      return caja(
        `tramo-${String(fila)}`,
        pieza,
        [x + PIXEL / 2, BANDEJA, z],
        [2 * PIXEL - 0.05, copiado ? 0.5 : 0.2, PIXEL - 0.05],
        'papel',
        {
          luz: 0.35 * (copiado ? luzDe(estado, 'tramos') : 0),
          impresos: [
            letra(String(renglon.search(/[^.]/u)), cuerpoDelTramo(fila), [-0.33, 0]),
            letra(String(renglon.replaceAll('.', '').length), cuerpoDelTramo(fila), [0.2, 0]),
          ],
          // Los dos números suben con su tramo. Si se quedaran abajo, los píxeles los taparían.
          ...CON_SU_TRAMO,
        },
      );
    }),
    ...DE_LA_NAVE_SOLA.map((tramo): Solido => {
      const numero = numeroEn(empieza(tramo), estado.cabina);
      const antes = NAVE[tramo.fila]?.search(/[^.]/u) ?? 0;
      return baldosas(
        `tramo-de-${nombreDe(tramo)}`,
        pieza,
        'tramos',
        { ...tramo, desde: 2 + tramo.desde - antes },
        { y: BANDEJA, alto: tramo.fila < estado.tramos ? 0.6 : 0.3, de: pintura(numero, estado) },
        CON_SU_TRAMO,
      );
    }),
  ];
}

/** Los trozos que se han guardado en algún caso, y dónde estaban la primera vez. */
const EN_LO_GUARDADO: ReadonlyMap<string, Tramo> = new Map(
  [REPOSO, ...Object.values(CASOS).flat()]
    .flatMap(({ guardado }) => [...trozosDe(guardado ?? [], LADO)])
    .filter(([de]) => de !== 'cielo')
    .toReversed(),
);
/** De qué número es un trozo, por el nombre de quien lo escribió. */
function numeroDelTrozo(de: string, { cabina }: Estado): number {
  const [quien = '', uno = '', otro = ''] = de.split('-');
  return quien === 'paisaje'
    ? (PAISAJE[Number(uno)]?.numero ?? CIELO)
    : numeroEn({ fila: Number(uno), columna: Number(otro) }, cabina);
}

/** El trozo de imagen que tapa la nave, copiado aparte. Si no se ha guardado nada, la bandeja está vacía. */
function guardado(estado: Estado): readonly Solido[] {
  const pieza = 'guardado';
  const lleno = estado.guardado !== null;
  const trozos = trozosDe(estado.guardado ?? [], LADO);
  const [material, tono] = pintura(CIELO, estado);
  return [
    bandeja('guardado', 'guardado', BANDEJA, luzDe(estado, 'guardado'), ['carton', -0.2]),
    caja(
      'guardado-cielo',
      pieza,
      [EN_X.mascara, lleno ? BANDEJA : 0.05, ABAJO + LARGO / 2],
      [LARGO, 0.1, LARGO],
      material,
      { tono, aparte: [0, 0.6, 0], turno: 0.2 },
    ),
    ...[...EN_LO_GUARDADO].map(([de, primera]): Solido => {
      const trozo = trozos.get(de);
      const deNave = !de.startsWith('paisaje');
      return baldosas(
        `guardado-${de}`,
        pieza,
        'guardado',
        trozo ?? primera,
        {
          ...(trozo === undefined ? GUARDADO : { y: BANDEJA + 0.1, alto: deNave ? 0.35 : 0.12 }),
          de: pintura(numeroDelTrozo(de, estado), estado),
        },
        { aparte: [0, trozo === undefined ? 0 : 0.6, 0], turno: 0.2 },
      );
    }),
  ];
}

/** La cuenta de la dirección, escrita con los números de ahora, y las dieciséis primeras casillas de las 256. */
function cuentaYPaleta(estado: Estado): readonly Solido[] {
  const { columna, fila } = estado.cuenta;
  const [ancho, columnas] = [ANCHO * PIXEL, 8];
  const x0 = EN_X.imagen;
  const [lado, fondo, z0] = [ancho / columnas, 2.85, ABAJO + 2.75];
  return [
    caja('direccion', 'direccion', [x0 + ancho / 2, 0, ABAJO + 0.85], [ancho + 0.6, 0.35, 2.1], 'papel', {
      luz: POCA * luzDe(estado, 'direccion'),
      impresos: [
        letra(
          `${String(fila)} × ${String(estado.porFila)} + ${String(columna)} = ${String(direccionDe(estado.cuenta, estado.porFila))}`,
          1.4,
        ),
      ],
      turno: 0,
    }),
    caja(
      'paleta',
      'paleta',
      [x0 + ancho / 2, 0, z0 + fondo],
      [ancho + 0.6, BANDEJA, 2 * fondo + 0.6],
      'plastico',
      {
        tono: 0.3,
        turno: 0,
      },
    ),
    ...PALETA.map((_, numero) => {
      const [material, tono] = pintura(numero, estado);
      const seMira = numero === estado.casilla;
      return caja(
        `color-${String(numero)}`,
        'paleta',
        [
          x0 + ((numero % columnas) + 0.5) * lado,
          BANDEJA,
          z0 + (Math.floor(numero / columnas) + 0.5) * fondo,
        ],
        // La de la que se habla se levanta, y se enciende poco para que se siga viendo su color.
        [lado - 0.12, seMira ? 1.1 : 0.35, fondo - 0.12],
        material,
        {
          tono,
          luz: seMira ? 0.06 * luzDe(estado, 'paleta') : 0,
          impresos: [letra(String(numero), 1.25)],
          turno: 0.3,
        },
      );
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...sprite(estado),
  ...mascara(estado),
  ...imagen(estado),
  ...pasos(estado),
  ...tramos(estado),
  ...guardado(estado),
  ...cuentaYPaleta(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. Deja sitio para la que se sale. */
const POSE = conCamara([...solidosDe(REPOSO), ...posicion({ ...REPOSO, en: EN_EL_BORDE, sigue: DEL_ALA })], {
  grados: 0,
  altura: 56,
}).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});
