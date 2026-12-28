/**
 * Una escalera. Arriba están los tres cargadores, y la pregunta sube del de la aplicación al de arranque. La clase nace en
 * el segundo escalón y baja uno en cada etapa, con su nombre, su tabla de constantes y sus variables `static`. Los moldes
 * vacíos son los sitios por los que ha pasado. En el último escalón se busca lo que hay detrás de cada nombre de la tabla,
 * y si es otra clase, el hilo de la izquierda vuelve arriba y todo empieza otra vez.
 *
 * Los bytes son los de `Punto.class`, y cada ficha del archivo vale por siete.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enCuesta, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/* ---- El archivo ---- */

/** Lo que escribe `javac` 21 al compilar `Punto.java`. */
export const PUNTO: readonly number[] = Array.from(
  `
  cafebabe0000004100260a000200030700040c000500060100106a6176612f6c616e672f4f626a6563740100063c696e69743e0100032829560900
  08000907000a0c000b000c01000550756e746f01000763726561646f7301000149120000000e0c000f00100100176d616b65436f6e636174576974
  68436f6e7374616e74730100152849294c6a6176612f6c616e672f537472696e673b010004436f646501000f4c696e654e756d6265725461626c65
  010008746f537472696e6701001428294c6a6176612f6c616e672f537472696e673b01000a536f7572636546696c6501000a50756e746f2e6a6176
  61010010426f6f7473747261704d6574686f647308001901000f70756e746f206ec3ba6d65726f20010f06001b0a001c001d07001e0c000f001f01
  00246a6176612f6c616e672f696e766f6b652f537472696e67436f6e636174466163746f7279010098284c6a6176612f6c616e672f696e766f6b65
  2f4d6574686f6448616e646c6573244c6f6f6b75703b4c6a6176612f6c616e672f537472696e673b4c6a6176612f6c616e672f696e766f6b652f4d
  6574686f64547970653b4c6a6176612f6c616e672f537472696e673b5b4c6a6176612f6c616e672f4f626a6563743b294c6a6176612f6c616e672f
  696e766f6b652f43616c6c536974653b01000c496e6e6572436c61737365730700220100256a6176612f6c616e672f696e766f6b652f4d6574686f
  6448616e646c6573244c6f6f6b757007002401001e6a6176612f6c616e672f696e766f6b652f4d6574686f6448616e646c65730100064c6f6f6b75
  70002100080002000000010008000b000c000000020001000500060001001100000025000200010000000d2ab70001b200070460b30007b1000000
  0100120000000600010000000400010013001400010011000000210001000100000009b20007ba000d0000b0000000010012000000060001000000
  06000300150000000200160017000000080001001a0001001800200000000a00010021002300250019`.matchAll(
    /[0-9a-f]{2}/gu,
  ),
  ([par]) => Number.parseInt(par, 16),
);
const POR_FICHA = 7;
/** La media de cada siete bytes, de 0 a 1. */
const FICHAS: readonly number[] = Array.from({ length: Math.ceil(PUNTO.length / POR_FICHA) }, (_, i) => {
  const suyos = PUNTO.slice(i * POR_FICHA, (i + 1) * POR_FICHA);
  return suyos.reduce((van, uno) => van + uno, 0) / suyos.length / 255;
});
/** El archivo dice cuántas hay más una. */
const CONSTANTES = (PUNTO[8] ?? 0) * 256 + (PUNTO[9] ?? 0) - 1;
/** Las que ya se han buscado cuando acaba el primer `new Punto()`: `Object`, su constructor, `Punto` y `creados`. */
const BUSCADAS: readonly number[] = [1, 2, 7, 8];

/* ---- Los pasos ---- */

const ETAPAS = ['clase', 'verificar', 'preparar', 'inicializar', 'lista'] as const;
type Etapa = (typeof ETAPAS)[number];
const CAMINO = ['nombre', 'cargadores/aplicacion', 'cargadores/arranque', 'bytes', ...ETAPAS] as const;
type Paso = (typeof CAMINO)[number];
/** Lo que sale en cada sitio en el que puede fallar. */
const FALLOS = [
  { toca: 'bytes', hasta: 'cargadores/arranque', donde: null, error: 'ClassNotFoundException' },
  { toca: 'clase', hasta: 'bytes', donde: null, error: 'UnsupportedClassVersionError' },
  { toca: 'verificar', hasta: 'verificar', donde: 'verificar', error: 'VerifyError' },
  { toca: 'inicializar', hasta: 'inicializar', donde: 'inicializar', error: 'ExceptionInInitializerError' },
  { toca: 'estropeada', hasta: 'inicializar', donde: 'estropeada', error: 'NoClassDefFoundError' },
  { toca: 'resolver', hasta: 'lista', donde: 'lista', error: 'NoSuchMethodError' },
] as const satisfies readonly Fallo[];
interface Fallo {
  readonly toca: Paso | 'estropeada' | 'resolver';
  readonly hasta: Paso;
  readonly donde: Etapa | 'estropeada' | null;
  readonly error: string;
}

export interface Estado {
  /** Hasta qué paso del camino se ha llegado. */
  readonly hasta: Paso;
  /** El escalón en el que está la clase, si ya hay clase. */
  readonly donde: Etapa | 'estropeada' | null;
  readonly toca: Fallo['toca'] | null;
  readonly error: string | null;
}
const esEtapa = (paso: Paso): paso is Etapa => ETAPAS.some((una) => una === paso);
export const REPOSO: Estado = { hasta: 'lista', donde: 'lista', toca: null, error: null };
export const estadoDelPaso = pasosDe<Estado>({
  'el-camino-entero': CAMINO.map((toca) => ({
    hasta: toca,
    donde: esEtapa(toca) ? toca : null,
    toca,
    error: null,
  })),
  'donde-puede-fallar': FALLOS,
}) satisfies EstadoDelPaso<Estado>;

const luzDe = (pieza: string, { toca }: Estado): number =>
  toca !== null && (pieza === toca || pieza.startsWith(`${toca}/`)) ? 1 : 0;
const pasado = (paso: Paso, { hasta }: Estado): boolean => CAMINO.indexOf(hasta) >= CAMINO.indexOf(paso);

/* ---- La escalera ---- */

const ANCHO = 26;
const ESCALON = { fondo: 2.8, baja: 0.62 } as const;
const PIE = 5.4;
/** Donde acaban los cargadores y empieza el primer escalón. */
const DELANTE = -8.2;
const DE_LOS_CARGADORES = 3.1;
const ESCALONES = ['nombre', 'clase', 'verificar', 'preparar', 'inicializar', 'lista', 'resolver'] as const;
type Escalon = (typeof ESCALONES)[number];
const alturaDe = (cual: Escalon): number => PIE - ESCALONES.indexOf(cual) * ESCALON.baja;
/** Un punto de un escalón. `atras` es lo que hay hasta su borde de delante. */
const enElEscalon = (cual: Escalon, x: number, atras = 0.15): V3 => [
  x,
  alturaDe(cual),
  DELANTE + (ESCALONES.indexOf(cual) + 1) * ESCALON.fondo - atras,
];
const laEscalera: readonly Solido[] = [
  caja(
    'escalon/cargadores',
    'cargadores',
    [0, 0, DELANTE - DE_LOS_CARGADORES / 2],
    [ANCHO, PIE + ESCALON.baja, DE_LOS_CARGADORES],
    'carton',
  ),
  ...ESCALONES.map((cual) => {
    const [x, y, z] = enElEscalon(cual, 0, ESCALON.fondo / 2);
    return caja(`escalon/${cual}`, null, [x, 0, z], [ANCHO, y, ESCALON.fondo], 'carton');
  }),
];

/* ---- Lo que se lee ---- */

const CUERPO = 1.25;
const ALTO = 1.55;
const INCLINADA = (35 * Math.PI) / 180;
/** Lo que ocupa un texto con su margen. */
const paraLeer = (texto: string, veces = 1): number =>
  (Array.from(texto).length * 0.62 * CUERPO + 0.35) * veces;
interface Ficha extends Mas {
  readonly dice: string;
  readonly material?: Material;
  readonly veces?: number;
}
/** Una ficha en cuesta. `izquierda` es su esquina de delante. */
const ficha = (
  id: string,
  pieza: string | null,
  [izquierda, y, z]: V3,
  { dice, material = 'papel', veces = 1, ...mas }: Ficha,
): Solido =>
  enCuesta(
    caja(
      id,
      pieza,
      [izquierda + paraLeer(dice, veces) / 2, y, z],
      [paraLeer(dice, veces), 0.25, ALTO * veces],
      material,
      {
        impresos: [
          letra(
            dice,
            CUERPO * veces,
            [0, 0],
            material === 'resina' || material === 'laca' ? { tinta: 'claro' } : {},
          ),
        ],
        ...mas,
      },
    ),
  );
/** El borde de arriba de una ficha en cuesta, en `x`, visto desde el de abajo. */
const porArriba = ([x, y, z]: V3, veces = 1): V3 => [
  x,
  y + ALTO * veces * Math.sin(INCLINADA) + 0.15,
  z - ALTO * veces * Math.cos(INCLINADA) - 0.12,
];
/** Lo que todavía no está espera dentro de la escalera. */
const guardada = (id: string, pieza: string | null, [x, y, z]: V3, material: Material): Solido =>
  caja(id, pieza, [x, y - 0.6, z - 0.6], [0.4, 0.1, 0.4], material);
/** Al separar las piezas sube todo lo que va unido por hilos. */
const SUBE: Mas = { aparte: [0, 1.4, 0] };

/** Lo de atrás queda más lejos y va más grande, para que en un móvil se lea igual. */
const [DEL_FONDO, DE_ARRIBA, DE_EN_MEDIO] = [1.22, 1.15, 1.05] as const;

/* ---- Los cargadores ---- */

const DE_CARGADOR = [
  { id: 'app', pieza: 'cargadores/aplicacion', x: -10, ancho: 5.4, alto: 0.6, material: 'cobre' },
  { id: 'platform', pieza: 'cargadores/plataforma', x: -2.3, ancho: 9, alto: 1.4, material: 'aluminio' },
  { id: 'bootstrap', pieza: 'cargadores/arranque', x: 7.6, ancho: 9.9, alto: 2.2, material: 'resina' },
] as const;
type IdCargador = (typeof DE_CARGADOR)[number]['id'];
const cargador = (id: IdCargador): (typeof DE_CARGADOR)[number] => {
  const este = DE_CARGADOR.find((uno) => uno.id === id);
  if (este === undefined) throw new RangeError(`No hay cargador «${id}»`);
  return este;
};
/** El borde de delante del rótulo de un cargador. */
const enElCargador = (id: IdCargador, x = 0): V3 => {
  const suyo = cargador(id);
  return [suyo.x + x, PIE + ESCALON.baja + suyo.alto, DELANTE - 0.45];
};
const losCargadores = (estado: Estado): readonly Solido[] =>
  DE_CARGADOR.flatMap(({ id, pieza, x, ancho, alto, material }) => {
    const luz = luzDe(pieza, estado);
    const [, y, z] = enElCargador(id);
    return [
      caja(
        `cargador/${id}`,
        pieza,
        [x, PIE + ESCALON.baja, DELANTE - DE_LOS_CARGADORES / 2],
        [ancho, alto, DE_LOS_CARGADORES - 0.4],
        material,
        { luz, ...SUBE },
      ),
      ficha(`rotulo/${id}`, pieza, [x - paraLeer(id, DEL_FONDO) / 2, y, z], {
        dice: id,
        veces: DEL_FONDO,
        luz,
        ...SUBE,
      }),
    ];
  });

/* ---- El nombre y los bytes ---- */

const MARGEN = -12.2;
/** Las de este escalón van algo más atrás, para que la clase no las pise al nacer. */
const enSuFila = (x: number): V3 => enElEscalon('nombre', x, 0.45);
const DEL_NOMBRE = { clase: MARGEN, punto: MARGEN + paraLeer('Dos', DE_ARRIBA) + 0.05 } as const;
const elNombre = (estado: Estado): readonly Solido[] => {
  const mas: Mas = { luz: luzDe('nombre', estado), ...SUBE };
  return [
    ficha('nombre/clase', 'nombre', enSuFila(DEL_NOMBRE.clase), {
      dice: 'Dos',
      veces: DE_ARRIBA,
      material: 'resina',
      ...mas,
    }),
    ficha('nombre', 'nombre', enSuFila(DEL_NOMBRE.punto), {
      dice: 'Punto',
      veces: DE_ARRIBA,
      ...mas,
    }),
  ];
};

const MEDIDA = `${String(PUNTO.length)} bytes`;
const RELIEVE = { izquierda: 4.9, porFila: 16, x: 0.5, z: 0.3 } as const;
const A_LO_LARGO = RELIEVE.porFila * RELIEVE.x;
function losBytes(estado: Estado): readonly Solido[] {
  const luz = luzDe('bytes', estado);
  const hay = pasado('bytes', estado);
  const filas = Math.ceil(FICHAS.length / RELIEVE.porFila);
  const [cx, y, cz] = enElEscalon('nombre', RELIEVE.izquierda + A_LO_LARGO / 2, 1.3);
  const donde = enSuFila(RELIEVE.izquierda - paraLeer(MEDIDA, DE_ARRIBA) - 0.4);
  return [
    caja(
      'byte/bandeja',
      'bytes',
      [cx, y, cz],
      [A_LO_LARGO + 0.35, 0.12, filas * RELIEVE.z + 0.35],
      'plastico',
      {
        luz,
        ...SUBE,
      },
    ),
    hay
      ? ficha('bytes', 'bytes', donde, { dice: MEDIDA, veces: DE_ARRIBA, luz, ...SUBE })
      : guardada('bytes', 'bytes', donde, 'papel'),
    ...FICHAS.map((media, i) => {
      const [fila, columna] = [Math.floor(i / RELIEVE.porFila), i % RELIEVE.porFila];
      const en: V3 = [
        RELIEVE.izquierda + (columna + 0.5) * RELIEVE.x,
        y + 0.12,
        cz + (fila - (filas - 1) / 2) * RELIEVE.z,
      ];
      const id = `byte/${String(i)}`;
      return hay
        ? caja(id, 'bytes', en, [RELIEVE.x - 0.05, 0.1 + media, RELIEVE.z - 0.05], 'papel', { luz, ...SUBE })
        : caja(id, 'bytes', [en[0], y - 0.6, en[2]], [0.1, 0.1, 0.1], 'papel');
    }),
  ];
}

/* ---- La clase, que baja ---- */

const NOMBRE = 'Punto';
const dichoDe = (cuantos: number): string => `creados ${String(cuantos)}`;
const CHAPA = { ancho: paraLeer(NOMBRE) + paraLeer(dichoDe(0)) + 0.4, fondo: 2.15 } as const;
const CORTA = paraLeer(NOMBRE) + 0.3;
/** Su esquina izquierda en cada escalón. */
const IZQUIERDA = { suya: -3.1, lista: -7.8, rota: 7.9 } as const;
/** El borde de delante de la clase en un escalón: dónde está su esquina, y a qué altura. */
function enSuSitio(donde: Etapa | 'estropeada'): V3 {
  const x = donde === 'estropeada' ? IZQUIERDA.rota : donde === 'lista' ? IZQUIERDA.lista : IZQUIERDA.suya;
  return enElEscalon(donde === 'estropeada' ? 'lista' : donde, x, 0.2);
}
const MOLDE = 0.1;
const losMoldes = (estado: Estado): readonly Solido[] =>
  [...ETAPAS, 'estropeada' as const].map((donde) => {
    const [x, y, z] = enSuSitio(donde);
    const ancho = donde === 'estropeada' ? CORTA : CHAPA.ancho;
    return caja(
      `molde/${donde}`,
      donde,
      [x + ancho / 2, y, z - CHAPA.fondo / 2],
      [ancho + 0.2, MOLDE, CHAPA.fondo + 0.1],
      'plastico',
      { luz: luzDe(donde, estado) },
    );
  });

function laClase(estado: Estado): readonly Solido[] {
  const { donde, toca } = estado;
  const entera = luzDe('clase', estado);
  if (donde === null) {
    // Sale de los bytes del archivo.
    const fuera = enElEscalon('nombre', RELIEVE.izquierda + A_LO_LARGO / 2, 1.3);
    return [
      guardada('clase', 'clase', fuera, 'cobre'),
      guardada('clase/nombre', 'clase', fuera, 'papel'),
      guardada('estaticos', 'clase/estaticos', fuera, 'papel'),
      ...Array.from({ length: CONSTANTES }, (_, i) =>
        guardada(`tabla/${String(i + 1)}`, 'clase/tabla', fuera, 'papel'),
      ),
    ];
  }
  // Se enciende un poco al llegar a un escalón, que es donde hay que mirar.
  const luz = Math.max(entera, donde === toca ? 0.4 : 0);
  const rota = donde === 'estropeada';
  const [x, y, z] = enSuSitio(donde);
  const ancho = rota ? CORTA : CHAPA.ancho;
  const suelo = y + MOLDE + 0.25;
  /** Detrás de los dientes de la tabla. A la rota no le quedan. */
  const atras = rota ? 0.3 : 0.6;
  const conEstaticos = !rota && ETAPAS.indexOf(donde) >= ETAPAS.indexOf('preparar');
  const paso = (CHAPA.ancho - 0.3) / CONSTANTES;
  const nueva = donde === 'lista';
  return [
    caja(
      'clase',
      'clase',
      [x + ancho / 2, y + MOLDE, z - CHAPA.fondo / 2],
      [ancho, 0.25, CHAPA.fondo],
      'cobre',
      { luz, ...SUBE },
    ),
    ficha('clase/nombre', 'clase', [x + 0.15, suelo, z - atras], {
      dice: NOMBRE,
      luz,
      material: rota ? 'resina' : 'papel',
      ...SUBE,
    }),
    conEstaticos
      ? ficha('estaticos', 'clase/estaticos', [x + paraLeer(NOMBRE) + 0.25, suelo, z - atras], {
          dice: dichoDe(nueva ? 1 : 0),
          luz: Math.max(luz, toca === 'preparar' || toca === 'inicializar' ? 1 : 0),
          ...SUBE,
        })
      : // Salen del cero que hay en el escalón de preparar.
        guardada('estaticos', 'clase/estaticos', enElEscalon('preparar', UTIL, 0.8), 'papel'),
    ...Array.from({ length: CONSTANTES }, (_, i) => {
      const id = `tabla/${String(i + 1)}`;
      const en: V3 = [x + 0.15 + (i + 0.5) * paso, suelo, z - 0.32];
      if (rota) return guardada(id, 'clase/tabla', [x + ancho / 2, y, z - 1], 'papel');
      const buscada = nueva && BUSCADAS.includes(i + 1);
      return caja(
        id,
        'clase/tabla',
        en,
        [paso - 0.07, buscada ? 0.42 : 0.2, 0.42],
        buscada ? 'laca' : 'papel',
        { luz, ...SUBE },
      );
    }),
  ];
}

/* ---- Lo que hay en cada escalón ---- */

/** La columna de la derecha, con lo que se usa en cada etapa. */
const UTIL = 9.2;
function losRotulos(estado: Estado): readonly Solido[] {
  const { error } = estado;
  const rotulo = (pieza: Etapa, material: Material = 'papel'): Solido =>
    ficha(`rotulo/${pieza}`, pieza, enElEscalon(pieza, MARGEN), {
      dice: pieza,
      material,
      veces: pieza === 'clase' ? DE_ARRIBA : pieza === 'verificar' ? DE_EN_MEDIO : 1,
      luz: luzDe(pieza, estado),
      ...SUBE,
    });
  const util = (pieza: Etapa, dice: string): Solido =>
    ficha(`util/${pieza}`, pieza, enElEscalon(pieza, UTIL), {
      dice,
      veces: DE_EN_MEDIO,
      luz: luzDe(pieza, estado),
      ...SUBE,
    });
  const [lx, ly, lz] = enElEscalon('verificar', UTIL + 1, 1.3);
  const lupa: Mas = { luz: luzDe('verificar', estado), ...SUBE };
  const conResolver = error === null || estado.toca === 'resolver';
  const dondeResolver = enElEscalon('resolver', MARGEN);
  return [
    rotulo('clase'),
    rotulo('verificar'),
    rotulo('preparar'),
    rotulo('inicializar'),
    rotulo('lista', 'laca'),
    ficha('rotulo/estropeada', 'estropeada', enElEscalon('lista', IZQUIERDA.rota - paraLeer('rota') - 0.2), {
      dice: 'rota',
      material: 'resina',
      luz: luzDe('estropeada', estado),
      ...SUBE,
    }),
    // Una lupa: se mira el código y no se ejecuta.
    {
      id: 'lupa',
      pieza: 'verificar',
      forma: 'vaso',
      en: [lx, ly, lz],
      mide: [1.9, 0.45, 1.9],
      pared: 0.24,
      material: 'estaño',
      ...lupa,
    },
    caja('lupa/mango', 'verificar', [lx + 1.45, ly, lz + 0.55], [1.5, 0.35, 0.4], 'estaño', {
      giro: [0, -35, 0],
      ...lupa,
    }),
    util('preparar', '0'),
    util('inicializar', '{ }'),
    conResolver
      ? ficha('rotulo/resolver', 'resolver', dondeResolver, {
          dice: 'resolver',
          luz: luzDe('resolver', estado),
          ...SUBE,
        })
      : guardada('rotulo/resolver', 'resolver', dondeResolver, 'papel'),
    error === null
      ? guardada('error', null, enElEscalon('resolver', 0, 1), 'resina')
      : ficha(
          'error',
          estado.toca,
          enElEscalon('resolver', conResolver ? MARGEN + paraLeer('resolver') + 0.4 : -paraLeer(error) / 2),
          { dice: error, material: 'resina' },
        ),
  ];
}

/* ---- Los hilos ---- */

interface Hilo {
  readonly id: string;
  readonly pieza: string;
  readonly de: V3;
  readonly a: V3;
  readonly arco: number;
  readonly hay: boolean;
  readonly material?: Material;
}
function losHilos(estado: Estado): readonly Solido[] {
  const { error, toca } = estado;
  const alFondo = (id: IdCargador, lado: -1 | 1): V3 => {
    const { x, ancho, alto } = cargador(id);
    return [x + lado * (ancho / 2 - 0.5), PIE + ESCALON.baja + alto + 0.1, DELANTE - DE_LOS_CARGADORES + 0.6];
  };
  const encima = enSuFila(DEL_NOMBRE.punto + 1.4);
  const [ax, ay, az] = enElCargador('app', 1.6);
  const alli = enElEscalon('lista', IZQUIERDA.rota + 2.4);
  const delResolver = enElEscalon('resolver', MARGEN + 0.6);
  const todos: readonly Hilo[] = [
    {
      id: 'pregunta/app',
      pieza: 'nombre',
      de: porArriba(encima),
      a: [encima[0], ay + 0.1, az + 0.25],
      arco: 0.4,
      hay: pasado('cargadores/aplicacion', estado),
    },
    {
      id: 'pregunta/platform',
      pieza: 'cargadores/aplicacion',
      de: alFondo('app', 1),
      a: alFondo('platform', -1),
      arco: 1,
      hay: pasado('cargadores/aplicacion', estado),
    },
    {
      id: 'pregunta/bootstrap',
      pieza: 'cargadores/plataforma',
      de: alFondo('platform', 1),
      a: alFondo('bootstrap', -1),
      arco: 1,
      hay: pasado('cargadores/arranque', estado),
    },
    {
      id: 'entrega/bytes',
      pieza: 'bytes',
      de: [ax, ay + 0.1, az + 0.35],
      a: porArriba(enSuFila(RELIEVE.izquierda - paraLeer(MEDIDA, DE_ARRIBA) + 0.6)),
      arco: 0.5,
      hay: pasado('bytes', estado),
    },
    {
      id: 'baja/estropeada',
      pieza: 'estropeada',
      de: enElEscalon('inicializar', UTIL + 1.2, -0.05),
      // Hasta el medio de su molde, o hasta el borde de la ficha si ya está allí.
      a: toca === 'estropeada' ? porArriba(alli) : [alli[0], alli[1] + 0.3, alli[2] - 0.9],
      arco: 0.4,
      hay: toca === null || toca === 'estropeada',
      material: 'estaño',
    },
    {
      id: 'resolver/tabla',
      pieza: 'resolver',
      de: porArriba([delResolver[0] + 4.7, delResolver[1], delResolver[2]]),
      a: enElEscalon('lista', IZQUIERDA.lista + 0.3, 0.05),
      arco: 0.2,
      hay: toca === null || toca === 'resolver',
    },
    {
      id: 'resolver/nombre',
      pieza: 'resolver',
      de: [-12.65, delResolver[1] + 0.75, delResolver[2] - 0.9],
      a: [-12.65, alturaDe('nombre') + 0.75, enElEscalon('nombre', 0)[2] - 0.6],
      arco: 0,
      hay: toca === null || toca === 'resolver',
    },
  ];
  return todos.flatMap(({ id, pieza, de, a, arco, hay, material = 'cobre' }) =>
    flecha(
      id,
      pieza,
      de,
      a,
      { radio: 0.11, arco, tendida: hay, material },
      { luz: hay && error === null ? luzDe(pieza, estado) : 0, ...(hay && SUBE) },
    ),
  );
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...laEscalera,
  ...losCargadores(estado),
  ...elNombre(estado),
  ...losBytes(estado),
  ...losMoldes(estado),
  ...laClase(estado),
  ...losRotulos(estado),
  ...losHilos(estado),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -10, altura: 42 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
