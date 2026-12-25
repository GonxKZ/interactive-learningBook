/**
 * Un barrio de la ciudad del programa, a escala 1:1300, visto desde arriba. Cada capa hunde en la mesa los edificios que
 * quita. Los que quedan en pie toman un color, y con ese mismo color salen en la imagen de al lado, que está calculada
 * con la cámara del programa. Delante, tres tiras a la misma escala con lo que queda de los 40 000 objetos.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { escritor } from '#dominio/texto/numeros.ts';
import {
  APERTURA,
  ASPECTO,
  BARRIO,
  EN_EL_AIRE,
  EN_LA_ACERA,
  PASO,
  baja,
  bajaDelHorizonte,
  cajaDe,
  carasDe,
  delanteDe,
  horizonteDe,
  levanta,
  pisosDe,
  sinTapar,
  sueloALaVista,
  vaBasto,
} from './ciudad.ts';
import type { Caja, Cara, Objeto, Rama } from './ciudad.ts';

const CAPAS = [
  'ciudad',
  'arbol',
  'frustum',
  'profundidad',
  'oclusion',
  'detalle',
  'instancias',
  'gpu',
] as const;
type Capa = (typeof CAPAS)[number];
type Sitio = 'acera' | 'aire';
export interface Estado {
  readonly desde: Sitio;
  /** La última capa que ha pasado. */
  readonly capa: Capa;
}
export const REPOSO: Estado = { desde: 'acera', capa: 'gpu' };

export const estadoDelPaso = pasosDe<Estado>({
  'desde-la-acera': CAPAS.map((capa): Estado => ({ desde: 'acera', capa })),
  'desde-el-aire': (['frustum', 'oclusion', 'detalle', 'instancias'] as const).map((capa): Estado => ({
    desde: 'aire',
    capa,
  })),
}) satisfies EstadoDelPaso<Estado>;

const ya = ({ capa }: Estado, cual: Capa): boolean => CAPAS.indexOf(capa) >= CAPAS.indexOf(cual);

/** Lo que imprime el programa del capítulo con la ciudad entera: lo que queda después de cada capa. */
export const CONTADOS = {
  acera: {
    ciudad: { objetos: 40_000, triangulos: 10_000_000, llamadas: 40_000 },
    frustum: { objetos: 8423, triangulos: 2_132_900, llamadas: 8423 },
    oclusion: { objetos: 126, triangulos: 40_800, llamadas: 126 },
    detalle: { objetos: 126, triangulos: 12_540, llamadas: 126 },
    instancias: { objetos: 126, triangulos: 12_540, llamadas: 4 },
  },
  aire: {
    ciudad: { objetos: 40_000, triangulos: 10_000_000, llamadas: 40_000 },
    frustum: { objetos: 31_764, triangulos: 7_977_000, llamadas: 31_764 },
    oclusion: { objetos: 5655, triangulos: 3_580_500, llamadas: 5655 },
    detalle: { objetos: 5655, triangulos: 65_370, llamadas: 5655 },
    instancias: { objetos: 5655, triangulos: 65_370, llamadas: 2 },
  },
} as const;
/** Los que dejan algún píxel en la imagen de la calle. */
export const EN_LA_IMAGEN = 103;
const cuentaDe = (estado: Estado) => {
  const suyos = CONTADOS[estado.desde];
  if (ya(estado, 'instancias')) return suyos.instancias;
  if (ya(estado, 'detalle')) return suyos.detalle;
  if (ya(estado, 'oclusion')) return suyos.oclusion;
  return ya(estado, 'frustum') ? suyos.frustum : suyos.ciudad;
};

const CAMARAS = { acera: EN_LA_ACERA, aire: EN_EL_AIRE } as const;
const edificios = BARRIO.filter(({ clase }) => clase === 'edificio');
const muebles = BARRIO.filter(({ clase }) => clase === 'mueble');

/** Lo que se calcula una vez por cámara, y solo cuando hace falta. */
const unaVez = <T>(cuenta: (sitio: Sitio) => T): ((sitio: Sitio) => T) => {
  const hechas = new Map<Sitio, T>();
  return (sitio) => {
    const hecha = hechas.get(sitio) ?? cuenta(sitio);
    hechas.set(sitio, hecha);
    return hecha;
  };
};
/** Lo del barrio que queda delante de cada cámara. */
export const delante = unaVez((sitio): ReadonlySet<string> => {
  const donde = delanteDe(CAMARAS[sitio]);
  return new Set(BARRIO.filter((uno) => donde(cajaDe(uno)) !== 'fuera').map(({ id }) => id));
});
/** Lo del barrio que además se ve. */
export const vistos = unaVez((sitio): ReadonlySet<string> =>
  sinTapar(
    CAMARAS[sitio],
    sitio === 'acera'
      ? BARRIO.filter(({ id }) => delante('acera').has(id))
      : // Desde el aire, a los primeros los tapa lo que hay antes de llegar al barrio.
        [...levanta([18, 30], [20, 27]).filter(({ clase }) => clase === 'edificio'), ...muebles],
  ),
);
const enPie = (estado: Estado, { id }: Objeto): boolean =>
  !ya(estado, 'frustum') || (ya(estado, 'oclusion') ? vistos(estado.desde) : delante(estado.desde)).has(id);

/** Centímetros por metro. */
const E = 1 / 13;
const RECINTO: Caja = [
  [1254, 0, 1374],
  [1790, 60, 1610],
];
const ANCHO = (RECINTO[1][0] - RECINTO[0][0]) * E;
const FONDO = (RECINTO[1][2] - RECINTO[0][2]) * E;
const PANEL = 19.5;
const HUECO = 0.6;
const SUELO = 0.4;
/** El borde izquierdo de todo, y el del panel de la derecha. */
const [IZQUIERDA, DEL_PANEL] = [-(ANCHO + HUECO + PANEL) / 2, (ANCHO + HUECO - PANEL) / 2];
/** El fondo de la maqueta y de la bandeja de las tiras, que van una delante de otra. */
const TIRAS = 6.7;
const ATRAS = -(FONDO + HUECO + TIRAS) / 2;
const enLaMesa = (x: number, z: number, alto = SUELO): V3 => [
  IZQUIERDA + (x - RECINTO[0][0]) * E,
  alto,
  ATRAS + (z - RECINTO[0][2]) * E,
];

const PAPEL = { material: 'papel', tono: 0.1 } as const;
const CUERPO = 1.5;
const anchoDe = (texto: string): number => (texto.length * 0.6 + 0.3) * CUERPO;
const letrero = (id: string, pieza: string | null, en: V3, texto: string, mas: Mas = {}): Solido =>
  caja(id, pieza, en, [anchoDe(texto), 0.04, 1.15 * CUERPO], PAPEL.material, {
    tono: 0.4,
    impresos: [letra(texto, CUERPO)],
    ...mas,
  });
const entero = escritor({ maximumFractionDigits: 0 });

const COLORES = [
  { material: 'cobre', tono: 0.1 },
  { material: 'laca', tono: 0.25 },
  { material: 'oro', tono: 0 },
  { material: 'oxido', tono: -0.75 },
  { material: 'electrodo', tono: -0.25 },
  { material: 'laca', tono: -0.1 },
  { material: 'cobre', tono: -0.35 },
] as const satisfies readonly { readonly material: Material; readonly tono: number }[];
/** El mismo color en la maqueta y en la imagen. Los que están juntos y los de enfrente no lo repiten. */
const colorDe = ({ id, clase, columna, fila }: Objeto) => {
  const n = Number(id.split('-')[1]);
  return clase === 'mueble'
    ? ({ material: 'laca', tono: 0.5 - (n % 3) * 0.2 } as const)
    : (COLORES[(2 * columna + (n % 2) + 3 * fila + 5 * (Math.floor(n / 2) % 2)) % COLORES.length] ??
        COLORES[0]);
};

const HUNDIDO = 0.12;
/** Al despiezar sube lo que se ve, y debajo quedan su sitio y el suelo que alcanza la vista. */
const SUBE = { aparte: [0, 2.4, 0], turno: 0.3 } as const satisfies Mas;
function maqueta(estado: Estado): readonly Solido[] {
  const { desde, capa } = estado;
  const conColor = ya(estado, 'oclusion');
  const quedan = capa === 'frustum' ? 'frustum' : conColor ? 'detalle' : 'ciudad';
  return [
    caja(
      'ciudad',
      'ciudad',
      [IZQUIERDA + ANCHO / 2, 0, ATRAS + FONDO / 2],
      [ANCHO, SUELO, FONDO],
      PAPEL.material,
      { tono: PAPEL.tono },
    ),
    ...edificios.map((uno): Solido => {
      const arriba = enPie(estado, uno);
      const tapado = delante(desde).has(uno.id);
      return caja(
        uno.id,
        arriba ? quedan : tapado ? 'oclusion' : 'ciudad',
        enLaMesa(uno.x, uno.z),
        [uno.lado * E, arriba ? uno.alto * E : HUNDIDO, uno.lado * E],
        arriba && conColor ? colorDe(uno).material : 'papel',
        {
          tono: arriba ? (conColor ? colorDe(uno).tono : 0.3) : tapado ? -0.35 : -0.12,
          ...(arriba && conColor && SUBE),
        },
      );
    }),
    {
      id: 'arboles',
      pieza: quedan,
      forma: 'nube',
      en: [0, 0, 0],
      diametro: 0.3,
      material: conColor ? 'laca' : 'papel',
      tono: conColor ? 0.3 : 0,
      ...(conColor && SUBE),
      puntos: Float32Array.from(
        muebles.flatMap((uno) => {
          const [x, y, z] = enLaMesa(uno.x, uno.z, SUELO + (uno.alto - uno.lado / 2) * E);
          return [x, y, z, enPie(estado, uno) ? 0.6 + 0.3 * uno.lado : 0];
        }),
      ),
    },
    ...(desde === 'acera' && conColor ? edificios : [])
      .filter((uno) => enPie(estado, uno) && !(ya(estado, 'detalle') && vaBasto(uno, EN_LA_ACERA)))
      .map((uno) =>
        ventanas(`${uno.id}/ventanas`, 'detalle', enLaMesa(uno.x, uno.z), uno.lado * E, uno.alto * E, SUBE),
      ),
  ];
}

/** Las de la fachada que da a quien mira. Son lo que distingue la malla buena de la basta. */
function ventanas(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  lado: number,
  alto: number,
  mas: Mas = {},
): Solido {
  const pisos = pisosDe({ lado, alto });
  const [pasoX, pasoY] = [lado / 3, alto / pisos];
  return {
    ...caja(
      id,
      pieza,
      [x - pasoX, y + pasoY * 0.3, z + lado / 2 + 0.01],
      [pasoX * 0.5, pasoY * 0.45, 0.05],
      'papel',
      { tono: 0.5, ...mas },
    ),
    copias: { cuantas: [3, pisos, 1], paso: [pasoX, pasoY, 0] },
  };
}

/** Un marco plano, sin nada dentro. */
const marco = (
  id: string,
  pieza: string | null,
  [x0, z0]: readonly [number, number],
  [x1, z1]: readonly [number, number],
  y: number,
  grueso: number,
  material: Material,
  mas: Mas = {},
): Solido => {
  const [a, b] = [(x1 - x0) / 2, (z1 - z0) / 2];
  const vuelta = (menos: number) =>
    [
      [-a + menos, -b + menos],
      [a - menos, -b + menos],
      [a - menos, b - menos],
      [-a + menos, b - menos],
    ] as const;
  return {
    id,
    ...(pieza !== null && { pieza }),
    forma: 'hoja',
    en: [(x0 + x1) / 2, y, (z0 + z1) / 2],
    material,
    grosor: 0.08,
    hoja: { contorno: vuelta(0), huecos: [vuelta(grueso)] },
    ...mas,
  };
};
const RAMAS = { acera: baja(EN_LA_ACERA), aire: baja(EN_EL_AIRE) } as const;
const NIVELES = Math.max(...RAMAS.acera.map(({ nivel }) => nivel));
/** A qué altura se levanta cada nivel del árbol: la raíz, la que más. */
const alturaDe = ({ nivel }: Rama): number => 4.4 + (NIVELES - nivel) * 1.05;

/**
 * Las cajas que se prueban. En el suelo rodean sus manzanas, y levantadas se ve cuál sale de cuál. Las que caen enteras
 * a un lado o a otro no se abren: llevan una tapa, oscura si sobra todo lo que tienen debajo y dorada si queda todo.
 */
function arbol(estado: Estado): readonly Solido[] {
  if (!ya(estado, 'arbol')) return [];
  const enElAire = estado.capa === 'arbol';
  return RAMAS[estado.desde].flatMap((rama): readonly Solido[] => {
    const { columnas, filas, nivel, donde } = rama;
    const menos = 1.4 * nivel;
    const [x0, , z0] = enLaMesa(columnas[0] * PASO - 8 + menos, filas[0] * PASO - 8 + menos);
    const [x1, , z1] = enLaMesa(columnas[1] * PASO - 8 - menos, filas[1] * PASO - 8 - menos);
    const id = `rama-${String(columnas)}-${String(filas)}`;
    const alto = alturaDe(rama);
    return [
      marco(
        id,
        enElAire ? null : 'arbol',
        [x0, z0],
        [x1, z1],
        enElAire ? alto : SUELO + 0.02,
        0.1,
        donde === 'dentro' ? 'oro' : 'aluminio',
      ),
      ...(enElAire && donde !== 'corta'
        ? [
            caja(
              `${id}/tapa`,
              'arbol',
              [(x0 + x1) / 2, alto - 0.12, (z0 + z1) / 2],
              [x1 - x0 - 0.2, 0.1, z1 - z0 - 0.2],
              donde === 'dentro' ? 'oro' : 'vidrio',
            ),
          ]
        : []),
    ];
  });
}

const OJO = enLaMesa(EN_LA_ACERA.ojo[0], EN_LA_ACERA.ojo[2]);
/** Quien mira, y los dos lados de lo que abarca. En su paso son dos paredes más altas que ningún edificio. */
function quienMira(estado: Estado): readonly Solido[] {
  if (estado.desde === 'aire') return helicoptero();
  const enPared = estado.capa === 'frustum';
  const lados = [-1, 1].map((lado): Solido => {
    const angulo = EN_LA_ACERA.rumbo + lado * APERTURA;
    const alBorde = (RECINTO[lado > 0 ? 1 : 0][2] - EN_LA_ACERA.ojo[2]) / Math.sin(angulo);
    const largo = alBorde * E;
    return caja(
      `lado-${String(lado)}`,
      'frustum',
      [OJO[0] + (Math.cos(angulo) * largo) / 2, SUELO + 0.02, OJO[2] + (Math.sin(angulo) * largo) / 2],
      [largo, enPared ? 5 : 0.3, 0.14],
      enPared ? 'vidrio' : 'cobre',
      { giro: [0, (-angulo * 180) / Math.PI, 0], luz: enPared ? 0 : 0.3 },
    );
  });
  return [
    caja('alfiler', 'frustum', OJO, [0.16, 4.8, 0.16], 'aluminio'),
    {
      id: 'ojo',
      pieza: 'frustum',
      forma: 'esfera',
      en: [OJO[0], SUELO + 4.6, OJO[2]],
      mide: [1, 1, 1],
      material: 'cobre',
      luz: 0.4,
    },
    ...(ya(estado, 'frustum') ? lados : []),
  ];
}

/** Está mucho más lejos de lo que cabe en la mesa. Aquí solo dice desde qué esquina se mira. */
function helicoptero(): readonly Solido[] {
  const [x, , z] = enLaMesa(RECINTO[0][0] + 44, RECINTO[0][2] + 34);
  const y = 7;
  /** Mira hacia el otro extremo del barrio, y el morro va un poco más bajo que la cola. */
  const atras = (cuanto: number, alto: number, lado = 0): V3 => [
    x - (cuanto + lado) * Math.SQRT1_2,
    y + alto,
    z - (cuanto - lado) * Math.SQRT1_2,
  ];
  const parte = (id: string, en: V3, mide: V3, material: Material, tono = 0, giro = -45): Solido =>
    caja(id, 'frustum', en, mide, material, { giro: [0, giro, 0], tono });
  const bola = (id: string, en: V3, mide: V3, material: Material, tono = 0): Solido => ({
    id,
    pieza: 'frustum',
    forma: 'esfera',
    en,
    mide,
    giro: [0, -45, 0],
    material,
    tono,
  });
  return [
    bola('cabina', [x, y, z], [3.4, 2.1, 2.2], 'laca', 0.35),
    bola('cristal-de-la-cabina', atras(-1, 0.1), [1.7, 1.5, 1.7], 'vidrio', 0.2),
    parte('cola', atras(3.4, 1), [4.4, 0.42, 0.42], 'laca', 0.25),
    parte('timon', atras(5.4, 0.8), [0.8, 1.7, 0.16], 'cobre'),
    ...[-1, 1].map((lado) =>
      parte(`patin-${String(lado)}`, atras(0, -0.5, lado * 0.8), [3.4, 0.14, 0.14], 'aluminio'),
    ),
    parte('mastil', [x, y + 2, z], [0.24, 0.5, 0.24], 'aluminio'),
    // Ninguna de las dos palas cae encima de la cola.
    parte('pala-1', [x, y + 2.5, z], [6.6, 0.06, 0.3], 'resina', 0, 15),
    parte('pala-2', [x, y + 2.5, z], [0.3, 0.06, 6.6], 'resina', 0, 15),
  ];
}

const A_LA_VISTA = sueloALaVista(EN_LA_ACERA, BARRIO, RECINTO);
/** El suelo que se ve desde el ojo, hasta la primera fachada: lo lejos que está cada columna de la imagen. */
function sueloVisto(estado: Estado): readonly Solido[] {
  if (!ya(estado, 'profundidad') || estado.desde === 'aire') return [];
  const ahora = estado.capa === 'profundidad';
  return [
    {
      id: 'suelo-a-la-vista',
      // En su paso se habla de la imagen, que es donde queda apuntado.
      ...(!ahora && { pieza: 'profundidad' }),
      forma: 'hoja',
      en: [OJO[0], SUELO + 0.03, OJO[2]],
      material: 'cobre',
      luz: ahora ? 0.2 : 0.12,
      grosor: 0.05,
      hoja: {
        contorno: A_LA_VISTA.map(([x, z]) => [(x - EN_LA_ACERA.ojo[0]) * E, (z - EN_LA_ACERA.ojo[2]) * E]),
      },
    },
  ];
}

/** Un milímetro de tira son cien objetos. */
const CADA_CM = 1000;
function tiras(estado: Estado): readonly Solido[] {
  const suyos = CONTADOS[estado.desde];
  const z0 = ATRAS + FONDO + HUECO;
  const x0 = IZQUIERDA + 0.6;
  const tira = (
    i: number,
    pieza: string,
    cuantas: number,
    que: string,
    material: Material,
  ): readonly Solido[] => {
    const largo = cuantas / CADA_CM;
    const z = z0 + 1.25 + i * 2.1;
    const texto = `${entero(cuantas)} ${que}`;
    const dentro = largo > anchoDe(texto) + 1;
    return [
      caja(`tira-${pieza}`, pieza, [x0 + largo / 2, SUELO, z], [largo, 0.5, 1.7], material, { canto: 0.03 }),
      letrero(
        `cuantos-${pieza}`,
        null,
        [x0 + (dentro ? 0.5 : largo + 0.4) + anchoDe(texto) / 2, dentro ? SUELO + 0.5 : SUELO, z],
        texto,
        dentro ? {} : { tono: PAPEL.tono },
      ),
    ];
  };
  return [
    caja(
      'bandeja-de-las-tiras',
      null,
      [IZQUIERDA + ANCHO / 2, 0, z0 + TIRAS / 2],
      [ANCHO, SUELO, TIRAS],
      'papel',
      {
        tono: PAPEL.tono,
      },
    ),
    ...tira(0, 'ciudad', suyos.ciudad.objetos, 'objetos', 'carton'),
    ...(ya(estado, 'frustum') ? tira(1, 'frustum', suyos.frustum.objetos, 'delante', 'laca') : []),
    ...(ya(estado, 'oclusion') ? tira(2, 'oclusion', suyos.oclusion.objetos, 'sin tapar', 'cobre') : []),
  ];
}

const PANTALLA = { ancho: 18.2, inclina: 50, barbilla: 2.1, borde: 0.45, fondo: 0.8 } as const;
const CRISTAL_ALTO = PANTALLA.ancho / ASPECTO;
const [SENO, COSENO] = [
  Math.sin((PANTALLA.inclina * Math.PI) / 180),
  Math.cos((PANTALLA.inclina * Math.PI) / 180),
];
const PANEL_X = DEL_PANEL + PANEL / 2;
const PIE_DE_LA_PANTALLA = ATRAS + 10.6;
/** Un punto de la cara de la pantalla: a la derecha del centro, hacia arriba desde su pie y hacia fuera. */
const enSuCara = (derecha: number, arriba: number, fuera: number): V3 => [
  PANEL_X + derecha,
  SUELO + 0.75 + arriba * COSENO + fuera * SENO,
  PIE_DE_LA_PANTALLA - arriba * SENO + fuera * COSENO,
];
const EN_MEDIO = PANTALLA.barbilla + CRISTAL_ALTO / 2;

/** Lo que sale en la imagen: los edificios de la calle, hasta donde llegan a verse, y los árboles más cercanos. */
function loDeLaImagen(): readonly Cara[] {
  const donde = delanteDe(EN_LA_ACERA);
  const calle = levanta([24, 37], [24, 26]).filter((uno) => donde(cajaDe(uno)) !== 'fuera');
  const alaVista = sinTapar(EN_LA_ACERA, calle);
  const [x, , z] = EN_LA_ACERA.ojo;
  const cerca = (uno: Objeto): boolean => uno.clase === 'edificio' || Math.hypot(uno.x - x, uno.z - z) < 140;
  return carasDe(
    EN_LA_ACERA,
    calle.filter((uno) => alaVista.has(uno.id) && cerca(uno)),
  );
}
const CARAS = loDeLaImagen();

const [MEDIO_ANCHO, MEDIO_ALTO] = [PANTALLA.ancho / 2, CRISTAL_ALTO / 2];
/** Un contorno de la imagen, en la pantalla y en el sentido de las agujas del reloj. */
function enElCristal(contorno: Cara['contorno']): Cara['contorno'] {
  const puesto = contorno.map(([x, y]) => [x * MEDIO_ANCHO, -y * MEDIO_ALTO] as const);
  const area = puesto.reduce((suma, [x, y], i) => {
    const [bx, by] = puesto[(i + 1) % puesto.length] ?? [x, y];
    return suma + x * by - bx * y;
  }, 0);
  return area < 0 ? puesto.toReversed() : puesto;
}

/** El gris de lo que está a tantos metros: cuanto más cerca, más oscuro. */
const gris = (lejos: number): { readonly material: Material; readonly tono: number } => {
  if (lejos < 12) return { material: 'plastico', tono: 0.15 };
  if (lejos < 45) return { material: 'plastico', tono: 0.55 };
  if (lejos < 90) return { material: 'papel', tono: -1 };
  if (lejos < 180) return { material: 'papel', tono: -0.75 };
  return { material: 'papel', tono: lejos < 360 ? -0.5 : -0.25 };
};
/** El suelo de la calle, a franjas: hasta cuántos metros llega cada una. */
const FRANJAS = [5, 12, 45, 90, 180, 5000];

/** La imagen, hecha con recortes de papel: cada fachada va encima de las que tiene detrás. */
function imagen(estado: Estado): readonly Solido[] {
  if (estado.desde === 'aire' || !ya(estado, 'profundidad')) return [];
  const pintada = estado.capa === 'gpu';
  const pieza = estado.capa === 'profundidad' ? 'profundidad' : 'gpu';
  const giro: V3 = [90 - PANTALLA.inclina, 0, 0];
  const horizonte = horizonteDe(EN_LA_ACERA) * MEDIO_ALTO;
  return [
    caja('cielo', pieza, enSuCara(0, EN_MEDIO, 0.02), [PANTALLA.ancho, 0.04, CRISTAL_ALTO], 'papel', {
      giro,
      tono: pintada ? 0.3 : 0.6,
    }),
    ...(pintada ? [Infinity] : FRANJAS).map((hasta, i): Solido => {
      const y = (lejos: number): number =>
        Math.max(-MEDIO_ALTO, horizonte - bajaDelHorizonte(EN_LA_ACERA, lejos) * MEDIO_ALTO);
      const [de, a] = [i === 0 ? -MEDIO_ALTO : y(FRANJAS[i - 1] ?? 1), y(hasta)];
      return caja(
        `calle-${String(i)}`,
        pieza,
        enSuCara(0, EN_MEDIO + (de + a) / 2, 0.06),
        [PANTALLA.ancho, 0.04, a - de],
        pintada ? 'tungsteno' : gris(Math.min(hasta, 400) * 0.9).material,
        { giro, tono: pintada ? 0 : gris(Math.min(hasta, 400) * 0.9).tono },
      );
    }),
    ...CARAS.flatMap(({ id, objeto, costado, contorno, ventanas: huecos, lejos }, i): readonly Solido[] => {
      const color = pintada ? colorDe(objeto) : gris(lejos);
      const comun = { pieza, forma: 'hoja', giro, grosor: 0.012 } as const;
      const suyo = enElCristal(contorno);
      const conVentanas = pintada && huecos.length > 0;
      return [
        // Lo oscuro que se ve por las ventanas.
        ...(conVentanas
          ? [
              {
                ...comun,
                id: `dentro-${id}`,
                en: enSuCara(0, EN_MEDIO, 0.094 + i * 0.014),
                material: 'resina',
                hoja: { contorno: suyo },
              } as const,
            ]
          : []),
        {
          ...comun,
          id: `cara-${id}`,
          en: enSuCara(0, EN_MEDIO, 0.1 + i * 0.014),
          material: color.material,
          tono: color.tono + (pintada && !costado ? 0.2 : 0),
          hoja: { contorno: suyo, ...(conVentanas && { huecos: huecos.map(enElCristal) }) },
        },
      ];
    }),
  ];
}

function pantalla(estado: Estado): readonly Solido[] {
  const alto = PANTALLA.barbilla + CRISTAL_ALTO + PANTALLA.borde;
  const tumbada: V3 = [90 - PANTALLA.inclina, 0, 0];
  const texto = `${entero(EN_LA_IMAGEN)} en la imagen`;
  return [
    caja('pie-de-la-pantalla', 'gpu', [PANEL_X, SUELO, PIE_DE_LA_PANTALLA - 8.2], [7, 5, 1.6], 'plastico'),
    caja(
      'pantalla',
      'gpu',
      enSuCara(0, 0, -PANTALLA.fondo / 2),
      [PANTALLA.ancho + 2 * PANTALLA.borde, alto, PANTALLA.fondo],
      'plastico',
      { giro: [-PANTALLA.inclina, 0, 0] },
    ),
    caja('cristal', 'gpu', enSuCara(0, EN_MEDIO, 0), [PANTALLA.ancho, 0.02, CRISTAL_ALTO], 'resina', {
      giro: tumbada,
    }),
    ...(estado.capa === 'gpu'
      ? [
          letrero('cuantos-en-la-imagen', 'gpu', enSuCara(0, PANTALLA.barbilla / 2, 0), texto, {
            giro: tumbada,
          }),
        ]
      : []),
    ...imagen(estado),
  ];
}

/** Las cuatro mallas del programa, con sus triángulos: un edificio y un árbol, cada uno en su versión buena y en la basta. */
export const MALLAS = [
  { id: 'edificio-bueno', triangulos: 700 },
  { id: 'edificio-basto', triangulos: 10 },
  { id: 'arbol-bueno', triangulos: 100 },
  { id: 'arbol-basto', triangulos: 24 },
] as const;
const CADA_MALLA = PANEL / MALLAS.length;

function modelo(id: (typeof MALLAS)[number]['id'], [x, y, z]: V3, comun: Mas): readonly Solido[] {
  const pieza = 'instancias';
  const verde = { ...comun, tono: 0.25 } as const;
  switch (id) {
    case 'edificio-bueno':
      return [
        caja(id, pieza, [x, y, z], [2.2, 3.4, 2.2], 'laca', verde),
        ventanas(`${id}/ventanas`, pieza, [x, y, z], 2.2, 3.4, comun),
      ];
    case 'edificio-basto':
      return [caja(id, pieza, [x, y, z], [2.2, 3.4, 2.2], 'laca', verde)];
    case 'arbol-bueno':
      return [
        {
          ...comun,
          id: `${id}/tronco`,
          pieza,
          forma: 'cilindro',
          en: [x, y, z],
          mide: [0.45, 1.8, 0.45],
          material: 'carton',
          tono: -0.3,
        },
        {
          ...verde,
          id,
          pieza,
          forma: 'esfera',
          en: [x, y + 1.4, z],
          mide: [1.8, 2.2, 1.8],
          material: 'laca',
        },
      ];
    case 'arbol-basto':
      return [
        caja(`${id}/tronco`, pieza, [x, y, z], [0.4, 1.5, 0.4], 'carton', { ...comun, tono: -0.3 }),
        caja(id, pieza, [x, y + 1.4, z], [1.3, 1.9, 1.3], 'laca', { ...verde, giro: [0, 45, 0] }),
      ];
  }
}

/** Las mallas que hay en memoria, y una orden desde cada una que se usa. */
function instancias(estado: Estado): readonly Solido[] {
  const atras = PIE_DE_LA_PANTALLA + 1.1;
  const conOrdenes = ya(estado, 'instancias');
  return [
    caja('mesa-del-panel', null, [PANEL_X, 0, 0], [PANEL, SUELO, FONDO + HUECO + TIRAS], 'papel', {
      tono: PAPEL.tono,
    }),
    ...MALLAS.flatMap(({ id, triangulos }, i): readonly Solido[] => {
      const basta = i % 2 === 1;
      const x = DEL_PANEL + (i + 0.5) * CADA_MALLA;
      const seUsa = conOrdenes && (basta || estado.desde === 'acera');
      const recien = basta && estado.capa === 'detalle' ? { luz: 0.35 } : {};
      const suelta = caja(
        `bandeja-de-${id}`,
        'instancias',
        [x, SUELO, atras + 2.7],
        [CADA_MALLA - 0.4, 0.3, 5.4],
        'carton',
      );
      return [
        suelta,
        ...(basta && !ya(estado, 'detalle')
          ? []
          : [
              ...modelo(id, [x, SUELO + 0.3, atras + 1.9], recien),
              letrero(`triangulos-de-${id}`, 'instancias', [x, SUELO + 0.3, atras + 4.3], entero(triangulos)),
            ]),
        ...(seUsa
          ? flecha(
              `orden-${id}`,
              'instancias',
              [x - 1.75, SUELO + 0.4, atras + 1.9],
              enSuCara((i - 1.5) * CADA_MALLA - 1.75, -0.1, 0.12),
              { arco: 0.5, radio: 0.11 },
              { luz: estado.capa === 'instancias' ? 1 : 0.4 },
            )
          : []),
      ];
    }),
  ];
}

/** Lo que cuesta dibujar lo que va quedando, en dos marcadores. */
function marcadores(estado: Estado): readonly Solido[] {
  const { triangulos, llamadas } = cuentaDe(estado);
  const z = PIE_DE_LA_PANTALLA + 9;
  return [
    { que: 'triángulos', cuanto: triangulos },
    { que: 'llamadas', cuanto: llamadas },
  ].flatMap(({ que, cuanto }, i): readonly Solido[] => {
    const x = PANEL_X + ((i - 0.5) * PANEL) / 2;
    return [
      caja(`marcador-${que}`, null, [x, SUELO, z], [PANEL / 2 - 0.4, 0.4, 2.4], 'carton'),
      caja(`cuantos-${que}`, null, [x, SUELO + 0.4, z], [PANEL / 2 - 0.8, 0.04, 2], PAPEL.material, {
        tono: 0.4,
        impresos: [letra(entero(cuanto), CUERPO)],
      }),
      letrero(`que-${que}`, null, [x, SUELO, z + 2.4], que, { tono: PAPEL.tono }),
    ];
  });
}

const todo = (estado: Estado): readonly Solido[] => [
  ...maqueta(estado),
  ...arbol(estado),
  ...quienMira(estado),
  ...sueloVisto(estado),
  ...tiras(estado),
  ...instancias(estado),
  ...marcadores(estado),
  ...pantalla(estado),
];
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose } = conCamara(todo(REPOSO), { grados: 0, altura: 55 });

export const montaje = (estado: Estado): Montaje => ({ metros: 0.01, pose, solidos: todo(estado) });
