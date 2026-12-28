/**
 * Dos ciudades de papel con el mar en medio, y el cable por el fondo. Delante, una barra que se llena con los
 * milisegundos que van pasando: cada trozo es del color de quien los gasta, y casi todos son del cable.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Los sitios por los que pasa el paquete. */
type Sitio =
  | 'navegador'
  | 'nucleo-de-casa'
  | 'router-de-casa'
  | 'cola-de-subida'
  | 'ultima-milla'
  | 'cable'
  | 'nucleo-de-londres'
  | 'programa';
/** Quién gasta el tiempo, y cuántos milisegundos. */
type Tramo = readonly [quien: 'cable' | 'programa' | 'cola-de-subida', ms: number];

export interface Estado {
  readonly habla: Sitio | null;
  /** Lo que viaja y dónde está. */
  readonly paquete: { readonly dice: string; readonly en: Sitio } | null;
  readonly tiempo: readonly Tramo[];
  /** Los paquetes del vídeo que esperan para salir. */
  readonly esperan: number;
}

const IDA: Tramo = ['cable', 28];
const VUELTA: Tramo = ['cable', 28];
const PROGRAMA: Tramo = ['programa', 1];
/** Lo que tarda en salir 1 MB por una línea de 5 Mbit/s. */
const COLA: Tramo = ['cola-de-subida', 1600];
const CABEN = 8;

export const REPOSO: Estado = { habla: null, paquete: null, tiempo: [IDA, PROGRAMA, VUELTA], esperan: 2 };
const lleva = (dice: string, en: Sitio, tiempo: readonly Tramo[], esperan = 0): Estado => ({
  habla: en,
  paquete: { dice, en },
  tiempo,
  esperan,
});

export const estadoDelPaso = pasosDe<Estado>({
  'el-primer-paquete': [
    { ...REPOSO, habla: 'navegador', tiempo: [], esperan: 0 },
    lleva('SYN', 'nucleo-de-casa', []),
    lleva('SYN', 'router-de-casa', []),
    lleva('SYN', 'ultima-milla', []),
    lleva('SYN', 'cable', [IDA]),
    lleva('SYN-ACK', 'nucleo-de-londres', [IDA]),
    lleva('SYN-ACK', 'nucleo-de-casa', [IDA, VUELTA]),
  ],
  'con-la-conexion-abierta': [
    lleva('petición', 'navegador', []),
    lleva('petición', 'cable', [IDA]),
    lleva('petición', 'programa', [IDA, PROGRAMA]),
    lleva('página', 'nucleo-de-londres', [IDA, PROGRAMA]),
    lleva('página', 'cable', [IDA, PROGRAMA, VUELTA]),
    lleva('página', 'navegador', [IDA, PROGRAMA, VUELTA]),
  ],
  'la-cola-llena': [
    { ...REPOSO, habla: 'router-de-casa', tiempo: [], esperan: 3 },
    lleva('', 'cola-de-subida', [], CABEN - 1),
    { ...lleva('', 'cola-de-subida', [COLA], 1), habla: 'ultima-milla' },
    lleva('petición', 'cable', [COLA, IDA], 2),
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.5;
/** La fila de delante, por donde va el camino de una punta a la otra. */
const CAMINO = 5;
const CIUDADES = {
  'nueva-york': { x: [-23.4, -3.6] },
  londres: { x: [11.8, 23.4] },
} as const;
const FONDO = { z: [-7.4, 7.4] } as const;
const CASA = { x: [-22.9, -11.2], z: [-6, 6.9] } as const;
const ORDENADOR = { x: -17, z: -1.6, ancho: 8 } as const;
const ROUTER = { x: -20.6, ancho: 4 } as const;
const COLA_DE_SUBIDA = { x: [-18.2, -12], paso: 0.72 } as const;
const PROVEEDOR = { x: -6.9, ancho: 6 } as const;
/** El de Londres, hecho como el de casa: el programa en la pantalla y, delante, el TCP. */
const MAQUINA = { x: 18, z: -0.4, ancho: 7.6 } as const;
/** Lo que mide de alto la pantalla de una máquina, y lo echada que está. */
const PANTALLA = { alto: 4.4, giro: 62 } as const;
const BARRA = { x: [-15.6, 23.4], z: 10.4, alto: 0.6, fondo: 2.1 } as const;

const medio = ([a, b]: readonly [number, number]): number => (a + b) / 2;
const mide = ([a, b]: readonly [number, number]): number => b - a;
const deInterfaz = (texto: string, cuerpo: number, en: Impreso['en'] = [0, 0]): Impreso =>
  letra(texto, cuerpo, en, { letra: 'interfaz' });

const EN_EL_AIRE = { aparte: [0, 1.3, 0], turno: 0.5 } as const;

const luzDe = ({ habla }: Estado, pieza: string): number => (habla === pieza ? 1 : 0);

/** Un recorte de pie, con el borde de abajo en `en`. El perfil va de izquierda a derecha, con la altura en cada punto. */
const recorte = (
  id: string,
  pieza: string | null,
  en: V3,
  perfil: readonly (readonly [x: number, alto: number])[],
  material: Material,
  mas: Mas = {},
  impresos: readonly Impreso[] = [],
): Solido => {
  const [x0] = perfil[0] ?? [0];
  const [x1] = perfil.at(-1) ?? [0];
  return {
    id,
    ...(pieza !== null && { pieza }),
    forma: 'hoja',
    en,
    giro: [84, 0, 0],
    hoja: {
      contorno: [...perfil.map(([x, alto]) => [x, -alto] as const), [x1, 0], [x0, 0]],
      impresos,
    },
    grosor: 0.18,
    material,
    ...mas,
  };
};

/** Bien oscuras, para que su letra vaya siempre en blanco: a contraluz, un gris cualquiera la cambiaría a cada paso. */
const DE_SILUETA = { tono: -0.9 } as const;

/** Unos tejados: cada casa, con su ancho y su altura, y si acaba en punta. */
const tejados = (
  desde: number,
  casas: readonly (readonly [ancho: number, alto: number, punta?: number])[],
): readonly (readonly [number, number])[] => {
  let x = desde;
  return casas.flatMap(([ancho, alto, punta = 0]) => {
    const izquierda = x;
    x += ancho;
    return punta === 0
      ? [[izquierda, alto] as const, [x, alto] as const]
      : [[izquierda, alto] as const, [izquierda + ancho / 2, alto + punta] as const, [x, alto] as const];
  });
};

function ciudades(): readonly Solido[] {
  const suelo = (cual: keyof typeof CIUDADES): Solido => {
    const { x } = CIUDADES[cual];
    const pieza = cual === 'londres' ? 'londres' : null;
    return caja(
      `suelo-de-${cual}`,
      pieza,
      [medio(x), 0, medio(FONDO.z)],
      [mide(x), SUELO, mide(FONDO.z)],
      'carton',
    );
  };
  const detras = FONDO.z[0] + 0.5;
  return [
    suelo('nueva-york'),
    suelo('londres'),
    recorte(
      'tejados-de-nueva-york',
      null,
      [0, SUELO, detras],
      tejados(-23, [
        [1.6, 4.6],
        [1.8, 6.4],
        [1.3, 5.2],
        [1.9, 7.4, 1.8],
        [1.5, 5.6],
        [2, 6.6],
        [1.4, 4.8],
        [7.4, 3],
      ]),
      'papel',
      DE_SILUETA,
      [deInterfaz('Nueva York', 1.7, [-8, -1.6])],
    ),
    recorte(
      'tejados-de-londres',
      'londres',
      [0, SUELO, detras],
      tejados(12.2, [
        [1.4, 3.6, 1.2],
        [6, 7],
        [1.5, 7.6, 1.8],
        [1.9, 4.4],
      ]),
      'papel',
      DE_SILUETA,
      // Arriba del todo, para que al separar las piezas no lo tape la pantalla de la máquina.
      [deInterfaz('Londres', 1.7, [16.6, -5.95])],
    ),
  ];
}

/** Filas de olas recortadas, y delante, el fondo del mar con el cable. */
function mar(estado: Estado): readonly Solido[] {
  const x: readonly [number, number] = [CIUDADES['nueva-york'].x[1], CIUDADES.londres.x[0]];
  const olas = Array.from({ length: 5 }, (_, fila) => {
    const puntos = Array.from({ length: 49 }, (__, i) => {
      const donde = x[0] + 0.2 + ((mide(x) - 0.4) * i) / 48;
      return [donde, 1.5 - fila * 0.12 + 0.28 * Math.sin(donde * 1.9 + fila * 2.1)] as const;
    });
    return recorte(
      `olas-${String(fila)}`,
      null,
      [0, 0.12, FONDO.z[0] + 0.8 + fila * 2.05],
      puntos,
      'tungsteno',
      {
        tono: fila % 2 === 0 ? 0.1 : 0.35,
      },
    );
  });
  const luz = luzDe(estado, 'cable');
  const [desde, hasta] = [PROVEEDOR.x + PROVEEDOR.ancho / 2, CIUDADES.londres.x[0] + 1.4];
  return [
    // De óxido y no de tungsteno, como las olas: tumbado reflejaría la luz, y desde Londres el mar se vería blanco.
    caja('fondo-del-mar', null, [medio(x), 0, medio(FONDO.z)], [mide(x), 0.12, mide(FONDO.z)], 'oxido', {
      tono: -1,
    }),
    ...olas,
    {
      id: 'cable',
      pieza: 'cable',
      forma: 'cilindro',
      en: [desde, 0.75, CAMINO],
      mide: [0.7, hasta - desde, 0.7],
      giro: [0, 0, -90],
      material: 'oro',
      tono: 0.25,
      luz,
      ...EN_EL_AIRE,
    },
    // Donde sale del mar, y el trozo que falta hasta la máquina.
    caja('salida-del-mar', 'cable', [hasta, SUELO, CAMINO], [1.6, 1.1, 1.6], 'oro', { tono: 0.25, luz }),
    {
      id: 'hasta-la-maquina',
      pieza: 'cable',
      forma: 'hilo',
      en: [hasta + 0.6, SUELO + 0.7, CAMINO],
      hasta: [MAQUINA.x - MAQUINA.ancho / 2 + 0.3, SUELO + 0.4, MAQUINA.z],
      radio: 0.2,
      arco: 0.4,
      material: 'oro',
      luz,
    },
    caja('distancia', 'cable', [medio(x), 0.12, CAMINO + 1.75], [6.4, 0.15, 1.9], 'papel', {
      luz,
      impresos: [letra('5585 km', 1.5)],
    }),
  ];
}

/** Una máquina con dos pisos: el programa en la pantalla, y delante, en el teclado, su TCP. */
function maquina(
  estado: Estado,
  [x, y, z]: V3,
  ancho: number,
  arriba: readonly [id: string, pieza: Sitio, dice: string],
  abajo: readonly [id: string, pieza: Sitio],
): readonly Solido[] {
  const [sube = 0, retrocede = 0] = [Math.sin, Math.cos].map(
    (f) => (f((PANTALLA.giro * Math.PI) / 180) * PANTALLA.alto) / 2,
  );
  const [pantalla, programa, dice] = arriba;
  const [teclado, tcp] = abajo;
  return [
    caja(teclado, tcp, [x, y, z], [ancho, 0.5, 3], 'aluminio', {
      luz: luzDe(estado, tcp),
      ...EN_EL_AIRE,
      impresos: [deInterfaz('TCP', 1.6)],
    }),
    caja(
      pantalla,
      programa,
      [x, y + 0.5 + sube, z - 1.5 - retrocede],
      [ancho, 0.25, PANTALLA.alto],
      'papel',
      {
        giro: [PANTALLA.giro, 0, 0],
        luz: luzDe(estado, programa),
        aparte: [0, 1.8, -0.6],
        turno: 0.6,
        impresos: [deInterfaz(dice, 1.6, [0, 0.4])],
      },
    ),
  ];
}

function casa(estado: Estado): readonly Solido[] {
  const encima = SUELO + 0.25;
  const luzDelRouter = luzDe(estado, 'router-de-casa');
  return [
    caja(
      'suelo-de-la-casa',
      'casa',
      [medio(CASA.x), SUELO, medio(CASA.z)],
      [mide(CASA.x), 0.25, mide(CASA.z)],
      'papel',
    ),
    ...maquina(
      estado,
      [ORDENADOR.x, encima, ORDENADOR.z],
      ORDENADOR.ancho,
      ['pantalla', 'navegador', 'navegador'],
      ['teclado', 'nucleo-de-casa'],
    ),
    caja('router-de-casa', 'router-de-casa', [ROUTER.x, encima, CAMINO], [ROUTER.ancho, 0.9, 2.2], 'resina', {
      luz: luzDelRouter,
      ...EN_EL_AIRE,
      impresos: [deInterfaz('router', 1.5)],
    }),
    ...[-1, 1].map((lado): Solido => ({
      id: `antena-${String(lado)}`,
      pieza: 'router-de-casa',
      forma: 'cilindro',
      en: [ROUTER.x + lado * 1.6, encima + 0.9, CAMINO - 0.9],
      mide: [0.22, 1.7, 0.22],
      material: 'resina',
      luz: luzDelRouter,
      ...EN_EL_AIRE,
    })),
  ];
}

/** Dónde está cada paquete de la cola. El primero en salir es el de la derecha. */
const enLaCola = (puesto: number): number => COLA_DE_SUBIDA.x[1] - 0.5 - puesto * COLA_DE_SUBIDA.paso;

function cola(estado: Estado): readonly Solido[] {
  const { x } = COLA_DE_SUBIDA;
  const encima = SUELO + 0.25;
  const luz = luzDe(estado, 'cola-de-subida');
  return [
    caja('canal', 'cola-de-subida', [medio(x), encima, CAMINO], [mide(x), 0.2, 2.2], 'estaño', {
      luz: luz * 0.4,
    }),
    ...[-1, 1].map((lado) =>
      caja(
        `borde-${String(lado)}`,
        'cola-de-subida',
        [medio(x), encima + 0.2, CAMINO + lado * 1],
        [mide(x), 0.35, 0.2],
        'estaño',
        { luz: luz * 0.4 },
      ),
    ),
    ...Array.from({ length: CABEN }, (_, puesto) => {
      const esta = puesto < estado.esperan;
      return caja(
        `espera-${String(puesto)}`,
        'cola-de-subida',
        [enLaCola(puesto), encima + 0.2, CAMINO],
        esta ? [0.52, 1, 1.6] : [0.52, 0.02, 1.6],
        esta ? 'cobre' : 'estaño',
        { luz: esta ? luz * 0.6 : 0, ...EN_EL_AIRE },
      );
    }),
  ];
}

function calle(estado: Estado): readonly Solido[] {
  const luz = luzDe(estado, 'ultima-milla');
  const salida = PROVEEDOR.x - PROVEEDOR.ancho / 2;
  return [
    {
      id: 'ultima-milla',
      pieza: 'ultima-milla',
      forma: 'hilo',
      en: [COLA_DE_SUBIDA.x[1], SUELO + 0.75, CAMINO],
      hasta: [salida, SUELO + 0.75, CAMINO],
      radio: 0.2,
      arco: 0.5,
      material: 'cobre',
      luz,
    },
    caja(
      'proveedor',
      'router-del-proveedor',
      [PROVEEDOR.x, SUELO, CAMINO],
      [PROVEEDOR.ancho, 1.3, 2.6],
      'resina',
      {
        ...EN_EL_AIRE,
        impresos: [deInterfaz('proveedor', 1.5)],
      },
    ),
    caja('cercano', 'servidor-cercano', [PROVEEDOR.x, SUELO, -1.2], [PROVEEDOR.ancho, 1.3, 3.9], 'estaño', {
      ...EN_EL_AIRE,
      impresos: [deInterfaz('servidor', 1.5, [0, -0.85]), deInterfaz('cercano', 1.5, [0, 0.85])],
    }),
    {
      id: 'desvio',
      pieza: 'servidor-cercano',
      forma: 'hilo',
      en: [PROVEEDOR.x, SUELO + 0.9, CAMINO - 1.3],
      hasta: [PROVEEDOR.x, SUELO + 0.9, 0.75],
      radio: 0.16,
      arco: 0.4,
      material: 'cobre',
    },
  ];
}

const londres = (estado: Estado): readonly Solido[] =>
  maquina(
    estado,
    [MAQUINA.x, SUELO, MAQUINA.z],
    MAQUINA.ancho,
    ['pantalla-de-londres', 'programa', 'programa'],
    ['teclado-de-londres', 'nucleo-de-londres'],
  );

/** Dónde se posa el paquete en cada sitio: al lado de su dueño, para no taparle el nombre. */
const POSADO: Readonly<Record<Sitio, V3>> = {
  navegador: [ORDENADOR.x, SUELO + 0.25, 1.6],
  'nucleo-de-casa': [ORDENADOR.x, SUELO + 0.25, 1.6],
  'router-de-casa': [ROUTER.x + 0.4, SUELO + 0.25, 2.6],
  'cola-de-subida': [enLaCola(CABEN - 1), SUELO + 0.45, CAMINO],
  'ultima-milla': [-11.7, SUELO + 1.4, CAMINO],
  cable: [medio([CIUDADES['nueva-york'].x[1], CIUDADES.londres.x[0]]), 1.5, CAMINO],
  'nucleo-de-londres': [MAQUINA.x, SUELO, MAQUINA.z + 3],
  programa: [MAQUINA.x, SUELO, MAQUINA.z + 3],
};

function paquete({ paquete: suyo, esperan }: Estado): readonly Solido[] {
  if (suyo === null) return [];
  const { dice, en } = suyo;
  const sitio: V3 = en === 'cola-de-subida' ? [enLaCola(esperan), POSADO[en][1], POSADO[en][2]] : POSADO[en];
  return [
    caja(
      'paquete',
      en,
      sitio,
      // En la cola no le cabe el letrero. Es bastante más pequeño que los del vídeo, y por eso se distingue.
      dice === '' ? [0.52, 0.45, 0.85] : [Array.from(dice).length * 0.64 + 1, 0.55, 1.9],
      'papel',
      { luz: 1, impresos: dice === '' ? [] : [letra(dice, 1.45)] },
    ),
  ];
}

const DE_QUIEN: Readonly<Record<Tramo[0], Material>> = {
  cable: 'oro',
  programa: 'laca',
  'cola-de-subida': 'cobre',
};

/** Los milisegundos que han pasado, y quién los ha gastado. */
function reloj({ tiempo }: Estado): readonly Solido[] {
  const total = tiempo.reduce((suma, [, ms]) => suma + ms, 0);
  const [x0] = BARRA.x;
  // Con la cola llena, lo que cabe en la barra son segundos.
  const porMs = mide(BARRA.x) / Math.max(57, total);
  let van = 0;
  return [
    caja('total', null, [-19.7, 0, BARRA.z], [7.4, 0.4, BARRA.fondo], 'papel', {
      impresos: [letra(`${String(total)} ms`, 1.7)],
    }),
    caja('pista', null, [medio(BARRA.x), 0, BARRA.z], [mide(BARRA.x), 0.15, BARRA.fondo], 'papel', {
      tono: -0.2,
    }),
    ...tiempo.map(([quien, ms], i) => {
      const largo = ms * porMs;
      const x = x0 + van + largo / 2;
      van += largo;
      const dice =
        quien === 'cable' ? `${i === 0 || tiempo[0]?.[0] !== 'cable' ? 'ida' : 'vuelta'} ${String(ms)}` : '';
      const escrito = quien === 'cola-de-subida' ? `en la cola ${String(ms)}` : dice;
      return caja(
        `tramo-${String(i)}`,
        quien,
        [x, 0.15, BARRA.z],
        [Math.max(0.12, largo - 0.06), BARRA.alto, BARRA.fondo - 0.3],
        DE_QUIEN[quien],
        {
          ...(quien === 'cable' && { tono: 0.25 }),
          impresos: largo > 9 ? [letra(escrito, 1.5)] : [],
        },
      );
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...ciudades(),
  ...mar(estado),
  ...casa(estado),
  ...cola(estado),
  ...calle(estado),
  ...londres(estado),
  ...paquete(estado),
  ...reloj(estado),
];

const MIRAR = { grados: -7, altura: 47 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
