/**
 * Un trozo de superficie visto muy de cerca, y en medio un punto. Por la derecha le llega un haz de veinticinco rayos
 * iguales. Atraviesan una reja de veinticinco huecos y mojan cincuenta espejitos, porque llegan a 60 grados: a cada
 * espejito le toca la mitad. En un plástico rebota uno de los veinticinco y los demás entran, chocan y salen rojos por
 * todos lados. En el oro rebotan todos.
 *
 * Los alfileres son la luz que sale hacia cada lado. Los de la parte mate miden todos lo mismo, y los del brillo, lo que da
 * `luz.ts` con las fórmulas del capítulo. Delante está la ecuación: cada ficha es de la misma pieza que su dibujo.
 */
import { por, suma, unidad } from '#dominio/montaje/algebra.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, medidaDe, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { brillo, enLaMediaEsfera, espejito } from './luz.ts';

type Pieza = 'entra' | 'coseno' | 'fresnel' | 'brillo' | 'mate' | 'sale';
export interface Estado {
  readonly mira: Pieza | null;
  readonly metal: boolean;
  /** Lo que ya se ha contado. Cada cosa aparece en su paso y se queda. */
  readonly hay: ReadonlySet<Pieza>;
}

const TODO: ReadonlySet<Pieza> = new Set(['entra', 'coseno', 'fresnel', 'brillo', 'mate', 'sale']);
export const REPOSO: Estado = { mira: null, metal: false, hay: TODO };
const hasta = (metal: boolean, ...orden: readonly Pieza[]): readonly Estado[] =>
  orden.map((mira, paso) => ({ mira, metal, hay: new Set(orden.slice(0, paso + 1)) }));
export const estadoDelPaso = pasosDe<Estado>({
  'un-plastico-rojo': hasta(false, 'entra', 'coseno', 'fresnel', 'brillo', 'mate', 'sale'),
  'un-metal': hasta(true, 'entra', 'fresnel', 'brillo', 'mate'),
}) satisfies EstadoDelPaso<Estado>;

// — Las direcciones ——————————————————————————————————————————————————————————————————————————

const GRADO = Math.PI / 180;
/** Hacia un lado u otro de la normal, en el plano del dibujo. */
const aGrados = (grados: number): V3 => [Math.sin(grados * GRADO), Math.cos(grados * GRADO), 0];
const LLEGA = 60;
const NORMAL: V3 = [0, 1, 0];
const LUZ = aGrados(LLEGA);
const ESPEJO = aGrados(-LLEGA);
/** Algo hacia el fondo, para que se vea el iris. */
const OJOS = unidad([-0.8, 0.55, -0.32]);
/** La del plástico que el capítulo mete en el horno, también a 60 grados. */
const RUGOSIDAD = 0.3;

const hilo = (
  id: string,
  pieza: string,
  en: V3,
  hastaDonde: V3,
  radio: number,
  material: Material,
  mas: Mas = {},
): Solido => ({ id, pieza, forma: 'hilo', en, hasta: hastaDonde, radio, material, ...mas });
/** Un alfiler con su cabeza, clavado en el punto. Si todavía no toca está recogido, y así se le ve salir. */
function alfiler(
  id: string,
  pieza: string,
  hacia: V3,
  largo: number,
  material: Material,
  fuera: boolean,
  mas: Mas = {},
): readonly Solido[] {
  const CABEZA = 0.22;
  const [x, y, z] = por(hacia, fuera ? 0.4 + largo : 0.41);
  const cabeza = fuera ? CABEZA : 0.002;
  return [
    hilo(id, pieza, por(hacia, 0.4), [x, y, z], fuera ? 0.05 : 0.001, material, mas),
    redondo(`${id}/cabeza`, pieza, 'esfera', [x, y - cabeza / 2, z], [cabeza, cabeza, cabeza], material, mas),
  ];
}
const redondo = (
  id: string,
  pieza: string,
  forma: 'cilindro' | 'esfera',
  en: V3,
  mide: V3,
  material: Material,
  mas: Mas = {},
): Solido => ({ id, pieza, forma, en, mide, material, ...mas });

// — La superficie ————————————————————————————————————————————————————————————————————————————

const LADO = 5;
/** Lo que separa a dos rayos en el haz, y a dos espejitos en la superficie. */
const PASO = 0.5;
const SUELO = -2;
const CARA = 1.24;
const corre = (lugar: number, cuantos: number): number => (lugar - (cuantos - 1) / 2) * PASO;

/** Dónde caen los rayos. A 60 grados se separan el doble, y entre uno y otro caben dos espejitos. */
const CAIDAS = Array.from({ length: LADO * LADO }, (_, i): V3 => {
  const [columna, fila] = [i % LADO, Math.floor(i / LADO)];
  return [corre(columna, LADO) / Math.cos(LLEGA * GRADO), 0.12, corre(fila, LADO)];
});
const EN_EL_CENTRO = Math.floor(CAIDAS.length / 2);

function superficie({ metal }: Estado): readonly Solido[] {
  const espejitos = Array.from({ length: LADO * LADO * 2 }, (_, i): Solido => {
    const [x, y, z] = espejito(i, RUGOSIDAD);
    return caja(
      `espejito/${String(i)}`,
      'espejitos',
      [corre(i % (2 * LADO), 2 * LADO), 0.08, corre(Math.floor(i / (2 * LADO)), LADO)],
      [0.45, 0.06, 0.45],
      metal ? 'oro' : 'estaño',
      {
        giro: [Math.asin(z) / GRADO, 0, Math.atan2(-x, y) / GRADO],
        canto: 0.01,
        aparte: [0, 0.8, 0],
      },
    );
  });
  return [
    {
      ...caja('trozo', 'punto', [0, SUELO, (CARA - 3) / 2], [9.6, -SUELO, CARA + 3], metal ? 'oro' : 'dato', {
        tono: metal ? -0.15 : -0.1,
        canto: 0.08,
      }),
      // El plástico es rojo y no da luz. Con la de su copia a cero, el motor no lo cuenta entre lo que alumbra.
      copias: { cuantas: [1, 1, 1], paso: [1, 1, 1], luces: new Uint8Array(1) },
    },
    ...espejitos,
    hilo('normal/asta', 'normal', [0, 0, 0], [0, 3.5, 0], 0.07, 'aluminio', { aparte: [0, 1.2, 0] }),
    redondo('normal/punta', 'normal', 'esfera', [0, 3.4, 0], [0.32, 0.32, 0.32], 'aluminio', {
      aparte: [0, 1.2, 0],
    }),
  ];
}

// — La luz que llega —————————————————————————————————————————————————————————————————————————

const LAMPARA = 5.7;
const alLado: V3 = por(LUZ, 1.5);

function haz(): readonly Solido[] {
  const pie = por(LUZ, LAMPARA + 1.1);
  return [
    ...CAIDAS.map((cae, i) => {
      // Todos salen del mismo plano, el de la boca de la lámpara.
      const desde = suma(cae, por(LUZ, LAMPARA - cae[0] * Math.sin(LLEGA * GRADO)));
      return hilo(`rayo/${String(i)}`, 'entra', desde, cae, 0.035, 'papel', { tono: 0.2, aparte: alLado });
    }),
    redondo('lampara/boca', 'entra', 'cilindro', por(LUZ, LAMPARA), [3.1, 0.14, 3.1], 'papel', {
      giro: [0, 0, -LLEGA],
      tono: 0.3,
      aparte: alLado,
    }),
    redondo('lampara/cuerpo', 'entra', 'cilindro', por(LUZ, LAMPARA + 0.12), [3.4, 1.8, 3.4], 'aluminio', {
      giro: [0, 0, -LLEGA],
      tono: -0.3,
      aparte: alLado,
    }),
    hilo('lampara/pie', 'entra', pie, [pie[0], SUELO, 0], 0.12, 'aluminio', { tono: -0.3, aparte: alLado }),
  ];
}

/** La reja por la que pasa el haz, lo que moja en la superficie y el ángulo con la normal. */
function coseno({ metal, hay }: Estado): readonly Solido[] {
  if (!metal && !hay.has('coseno')) return [];
  const pieza = 'coseno';
  const [medio, alAncho] = [por(LUZ, 4.2), aGrados(LLEGA - 90)];
  const orilla = (LADO * PASO) / 2;
  const enLaReja = (alto: number, hondo: number): V3 => {
    const [x, y] = suma(medio, por(alAncho, alto));
    return [x, y, hondo];
  };
  const barra = (id: string, de: V3, a: V3, mas: Mas = {}): Solido =>
    hilo(`reja/${id}`, pieza, de, a, 0.045, 'cobre', mas);
  const reja = Array.from({ length: LADO + 1 }, (_, i) => corre(i, LADO + 1)).flatMap((lugar, i) => [
    barra(`alto-${String(i)}`, enLaReja(-orilla, lugar), enLaReja(orilla, lugar), { aparte: alLado }),
    barra(`ancho-${String(i)}`, enLaReja(lugar, -orilla), enLaReja(lugar, orilla), { aparte: alLado }),
  ]);
  const lejos = orilla / Math.cos(LLEGA * GRADO);
  const esquinas: readonly V3[] = [
    [-lejos, 0.2, -orilla],
    [lejos, 0.2, -orilla],
    [lejos, 0.2, orilla],
    [-lejos, 0.2, orilla],
  ];
  const mojado = esquinas.map((esquina, i) =>
    barra(`mojado-${String(i)}`, esquina, esquinas[(i + 1) % 4] ?? esquina, { aparte: [0, 0.8, 0] }),
  );
  const arco = Array.from({ length: 6 }, (_, i) => {
    const [de, a] = [i, i + 1].map((parte) => suma(por(aGrados((parte * LLEGA) / 6), 2.9), [0, 0, -1.7]));
    return de === undefined || a === undefined
      ? []
      : barra(`arco-${String(i)}`, de, a, { aparte: [0, 1.2, 0] });
  }).flat();
  return [
    ...reja,
    ...mojado,
    ...arco,
    cartel('angulo', pieza, [1.5, 2.9, -1.7], [`${String(LLEGA)}°`], 0.8, { aparte: [0, 1.2, 0] }),
  ];
}

// — La luz que sale ——————————————————————————————————————————————————————————————————————————

/** Lo que refleja el oro de frente, en rojo, en verde y en azul, y lo que refleja cualquier cosa que no sea un metal. */
const DEL_ORO = [
  ['rojo', 1],
  ['verde', 0.71],
  ['azul', 0.29],
] as const;
const DE_LO_DEMAS = 0.04;
const enPorcentaje = (parte: number): string => `${String(Math.round(parte * 100))}\u202F%`;

function rebota({ metal, hay }: Estado): readonly Solido[] {
  const fuera = hay.has('fresnel');
  const aparte = por(ESPEJO, 1.4);
  const rayos = CAIDAS.map((cae, i) => {
    const suyo = fuera && (metal || i === EN_EL_CENTRO);
    return hilo(
      `rebota/${String(i)}`,
      'fresnel',
      cae,
      suma(cae, por(ESPEJO, suyo ? 5.2 : 0.01)),
      suyo ? 0.05 : 0.001,
      metal ? 'oro' : 'papel',
      { tono: 0.2, aparte },
    );
  });
  const dice = metal
    ? DEL_ORO.map(([color, parte]) => `${color} ${enPorcentaje(parte)}`)
    : [enPorcentaje(DE_LO_DEMAS)];
  const cuerpo = metal ? 0.55 : 0.9;
  const donde: V3 = [-6.4, -0.6, 2.4];
  // El hilo se engancha en el canto de arriba del cartel.
  const fondo = medidaDe({ renglones: dice, cuerpo })[1];
  const canto = suma(
    donde,
    suma([0, Math.sin(RECOSTADO * GRADO) * fondo, 0], por(DE_FRENTE, -Math.cos(RECOSTADO * GRADO) * fondo)),
  );
  return [
    ...rayos,
    ...(fuera
      ? [
          cartel('rebota/cartel', 'fresnel', donde, dice, cuerpo, { aparte }),
          hilo('rebota/baja', 'fresnel', por(ESPEJO, 5.2), canto, 0.03, 'aluminio', { aparte }),
        ]
      : []),
  ];
}

/** Alrededor de la dirección del espejo, cada alfiler mide lo que brilla hacia ese lado. */
const DEL_BRILLO = (() => {
  const [abre, cuantos] = [27, 46];
  const [alLadoDelEspejo, hondo]: readonly [V3, V3] = [aGrados(90 - LLEGA), [0, 0, 1]];
  const lados = Array.from({ length: cuantos }, (_, i): V3 => {
    const seAparta = abre * GRADO * Math.sqrt((i + 0.5) / cuantos);
    const vuelta = i * Math.PI * (3 - Math.sqrt(5));
    return suma(
      por(ESPEJO, Math.cos(seAparta)),
      suma(
        por(alLadoDelEspejo, Math.sin(seAparta) * Math.cos(vuelta)),
        por(hondo, Math.sin(seAparta) * Math.sin(vuelta)),
      ),
    );
  }).filter(([, y]) => y > 0.05);
  const cuanto = lados.map((lado) => brillo(NORMAL, LUZ, lado, RUGOSIDAD, DE_LO_DEMAS));
  const elMayor = Math.max(...cuanto);
  return lados.map((hacia, i) => ({ hacia, parte: (cuanto[i] ?? 0) / elMayor }));
})();
const DE_LA_MATE = enLaMediaEsfera(36).filter(([, y]) => y > 0.06);

/** A qué distancia del punto está el ojo. */
const OJO = 6;

function sale({ metal, hay }: Estado): readonly Solido[] {
  const conMate = hay.has('mate') && !metal;
  const llegaAlOjo = hay.has('sale');
  const aparte = por(OJOS, 1.5);
  const ojo = por(OJOS, OJO);
  const mira = suma(ojo, por(OJOS, -0.72));
  // Mira hacia el punto, que es al contrario de donde está.
  const [haciaX, haciaY, haciaZ] = por(OJOS, -1);
  const girado: Mas = { giro: [Math.asin(haciaZ) / GRADO, 0, Math.atan2(-haciaX, haciaY) / GRADO], aparte };
  const rayos = [
    { cual: 'mate', material: 'dato', corrido: 0, hay: llegaAlOjo && !metal },
    { cual: 'brillo', material: metal ? 'oro' : 'papel', corrido: 0.14, hay: llegaAlOjo },
  ] as const;
  return [
    ...DEL_BRILLO.flatMap(({ hacia, parte }, i) =>
      alfiler(
        `brillo/${String(i)}`,
        'brillo',
        hacia,
        4 * parte + 0.1,
        metal ? 'oro' : 'papel',
        hay.has('brillo'),
        {
          tono: 0.2,
          aparte: por(ESPEJO, 1.4),
        },
      ),
    ),
    ...DE_LA_MATE.flatMap((hacia, i) =>
      alfiler(`mate/${String(i)}`, 'mate', hacia, 1.9, 'dato', conMate, { aparte: [0, 1.9, 0] }),
    ),
    ...rayos.map(({ cual, material, corrido, hay: seVe }) =>
      hilo(
        `sale/${cual}`,
        'sale',
        suma(por(OJOS, 0.4), [0, 0, corrido]),
        suma(por(OJOS, seVe ? OJO - 0.9 : 0.41), [0, 0, corrido]),
        seVe ? 0.07 : 0.001,
        material,
        { tono: 0.2, aparte },
      ),
    ),
    redondo('ojo/globo', 'sale', 'esfera', [ojo[0], ojo[1] - 0.9, ojo[2]], [1.8, 1.8, 1.8], 'papel', {
      tono: 0.2,
      aparte,
    }),
    redondo('ojo/iris', 'sale', 'cilindro', mira, [1, 0.16, 1], 'vidrio', { tono: 1, ...girado }),
    redondo('ojo/pupila', 'sale', 'cilindro', mira, [0.46, 0.2, 0.46], 'plastico', { tono: -0.6, ...girado }),
    hilo('ojo/pie', 'sale', [ojo[0], ojo[1] - 0.8, ojo[2]], [ojo[0], SUELO, ojo[2]], 0.08, 'aluminio', {
      aparte,
    }),
  ];
}

/** En la cara cortada se ve lo que hace la luz que entra: choca, deja allí el verde y el azul, y sale por otro lado. */
type Punto = readonly [x: number, y: number];
const POR_DENTRO: readonly (readonly [entra: number, choca: Punto, vuelve: Punto, sale: number])[] = [
  [-2, [-2.5, -0.65], [-3.4, -0.95], -3.9],
  [-1, [-1.5, -1], [-0.8, -1.35], -0.4],
  [0, [-0.6, -0.5], [-1.4, -0.65], -2.5],
  [1, [0.4, -0.8], [1.2, -1.15], 1.5],
  [2, [1.6, -0.5], [2.5, -0.85], 3.3],
];
function porDentro({ metal, hay }: Estado): readonly Solido[] {
  if (!hay.has('mate')) return [];
  const [pieza, z] = ['mate', CARA + 0.05];
  const mas: Mas = { aparte: [0, 0, 1.6] };
  return POR_DENTRO.flatMap(([entra, choca, vuelve, sale], i): readonly Solido[] => {
    const id = `dentro/${String(i)}`;
    const enLaCara = ([x, y]: Punto): V3 => [x, y, z];
    if (metal) {
      const fondo: Punto = [entra - 0.3, -0.5];
      return [
        hilo(`${id}/entra`, pieza, enLaCara([entra, 0]), enLaCara(fondo), 0.045, 'papel', mas),
        redondo(
          `${id}/se-queda`,
          pieza,
          'esfera',
          [fondo[0], fondo[1] - 0.12, z],
          [0.24, 0.24, 0.24],
          'plastico',
          mas,
        ),
      ];
    }
    const [x, y] = choca;
    const grano = (cual: string, [dx, dy]: Punto, mide: number, material: Material): Solido =>
      redondo(
        `${id}/${cual}`,
        pieza,
        'esfera',
        [x + dx, y + dy - mide / 2, z],
        [mide, mide, mide],
        material,
        {
          tono: 1,
          ...mas,
        },
      );
    return [
      hilo(`${id}/entra`, pieza, enLaCara([entra, 0]), enLaCara(choca), 0.045, 'papel', mas),
      hilo(`${id}/rebota`, pieza, enLaCara(choca), enLaCara(vuelve), 0.045, 'dato', { tono: 0.8, ...mas }),
      hilo(`${id}/sale`, pieza, enLaCara(vuelve), enLaCara([sale, 0]), 0.045, 'dato', { tono: 0.8, ...mas }),
      grano('choca', [0, 0], 0.36, 'ceramica'),
      grano('verde', [-0.26, -0.12], 0.22, 'laca'),
      grano('azul', [0.2, -0.24], 0.22, 'silicio'),
    ];
  });
}

// — El resto de la escena ————————————————————————————————————————————————————————————————————

/** Otra pared, que también manda luz a este punto. Allí habría que hacer la misma cuenta. */
function otraPared(): readonly Solido[] {
  const [pieza, donde]: readonly [string, V3] = ['rebotes', [1.6, 1.4, -4.6]];
  const aparte: V3 = [0, 0, -1.6];
  const comun: Mas = { tono: 0.5, aparte };
  return [
    caja('pared', pieza, [1.8, SUELO, -5], [5.6, 5.4, 0.7], 'ceramica', { aparte }),
    ...enLaMediaEsfera(14).map(([x, y, z], i) =>
      hilo(
        `pared/sale-${String(i)}`,
        pieza,
        donde,
        suma(donde, por([x, z, y], 1.1)),
        0.035,
        'ceramica',
        comun,
      ),
    ),
    hilo('pared/llega', pieza, donde, [0.1, 0.2, -0.2], 0.05, 'ceramica', comun),
  ];
}

// — La ecuación ——————————————————————————————————————————————————————————————————————————————

/** Un letrero recostado que mira a quien lee. `en` es donde se apoya, que es su borde de abajo. */
const RECOSTADO = 56;
/** La escena se mira desde la derecha, para que se cuenten los huecos de la reja, y los letreros se giran con quien mira. */
const DESDE = 22;
const DE_LADO: V3 = [Math.cos(DESDE * GRADO), 0, -Math.sin(DESDE * GRADO)];
const DE_FRENTE: V3 = [Math.sin(DESDE * GRADO), 0, Math.cos(DESDE * GRADO)];
function cartel(
  id: string,
  pieza: string | null,
  [x, y, z]: V3,
  renglones: readonly string[],
  cuerpo: number,
  mas: Mas = {},
  aire = 1.2,
): Solido {
  const [ancho, fondo] = medidaDe({ renglones, cuerpo });
  const [sube, atras] = [Math.sin(RECOSTADO * GRADO), Math.cos(RECOSTADO * GRADO)];
  return caja(
    id,
    pieza,
    suma([x, y + (sube * fondo) / 2, z], por(DE_FRENTE, (-atras * fondo) / 2)),
    [ancho - (1.2 - aire) * cuerpo, 0.12, fondo],
    'papel',
    {
      giro: [RECOSTADO, DESDE, 0],
      impresos: renglones.map((texto, i) =>
        letra(texto, cuerpo, [0, (i - (renglones.length - 1) / 2) * 1.25 * cuerpo]),
      ),
      ...mas,
    },
  );
}

const CUERPO = 0.64;
/** Las fichas, por orden. Los signos no son de ninguna pieza. */
const ECUACION: readonly (readonly [texto: string, pieza: string | null, vale?: string])[] = [
  ['Lo', 'sale'],
  ['=', null],
  ['Le', 'emite', '0'],
  ['+', null],
  ['∫', null],
  ['(', null],
  ['brillo', 'brillo'],
  ['+', null],
  ['mate', 'mate'],
  [')', null],
  ['Li', 'entra'],
  ['cos θ', 'coseno', '0,5'],
  ['dl', null],
];
const DELANTE = 3.5;
/** Un sitio en la fila de la ecuación, a lo largo de ella y hacia quien lee. */
const enLaFila = (alLargo: number, y: number, haciaDelante: number): V3 =>
  suma(suma(por(DE_LADO, alLargo), por(DE_FRENTE, DELANTE + haciaDelante)), [0, y, 0]);
const ECUACION_PUESTA = (() => {
  const HUECO = 0.14;
  const anchos = ECUACION.map(
    ([texto, pieza]) => medidaDe({ renglones: [texto], cuerpo: CUERPO })[0] - (pieza === null ? CUERPO : 0),
  );
  const todo = anchos.reduce((suya, ancho) => suya + ancho + HUECO, -HUECO);
  let va = -todo / 2;
  const fichas = ECUACION.flatMap(([texto, pieza, vale], i) => {
    const ancho = anchos[i] ?? 0;
    const x = va + ancho / 2;
    va += ancho + HUECO;
    const mas: Mas = { aparte: por(DE_FRENTE, 1.2), tono: pieza === null ? -0.25 : 0 };
    const id = `ecuacion/${String(i)}`;
    return [
      cartel(id, pieza, enLaFila(x, SUELO + 0.3, 0), [texto], CUERPO, mas, pieza === null ? 0.2 : 1.2),
      ...(vale === undefined
        ? []
        : [cartel(`${id}/vale`, pieza, enLaFila(x, SUELO, 1.3), [vale], 0.62, mas)]),
    ];
  });
  return [
    caja('ecuacion/atril', null, enLaFila(0, SUELO, -0.3), [todo + 0.5, 0.3, 1.4], 'carton', {
      giro: [0, DESDE, 0],
      aparte: por(DE_FRENTE, 1.2),
    }),
    ...fichas,
  ];
})();

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...superficie(estado),
  ...haz(),
  ...coseno(estado),
  ...rebota(estado),
  ...sale(estado),
  ...porDentro(estado),
  ...otraPared(),
  ...ECUACION_PUESTA,
];
const { pose } = conCamara(solidosDe(REPOSO), { grados: DESDE, altura: 30 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-6, pose, solidos: solidosDe(estado) });
