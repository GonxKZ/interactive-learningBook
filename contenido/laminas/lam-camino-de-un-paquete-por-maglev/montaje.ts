/**
 * La ida pasa por detrás, por Maglev, y lleva un paquete pequeño. La vuelta va derecha por delante, con una fila de
 * paquetes grandes. Todos tienen forma de flecha y apuntan hacia donde van. Cada dirección es de un color, y donde sale
 * el mismo color es la misma dirección: la del navegador, la virtual y la del servidor.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Dónde está lo que mandó el navegador. */
type Sitio = 'navegador' | 'router' | 'maglev' | 'sobre' | 'servidor';

export interface Estado {
  readonly luces: readonly string[];
  readonly paquete: Sitio;
  /** Maglev ha mirado ya la tabla y ha apuntado a quién le toca esta conexión. */
  readonly apuntada: boolean;
  readonly respuesta: 'no-ha-salido' | 'sale' | 'llega' | 'por-maglev' | 'tirada';
  /** Con todo a la vista: el paquete está en su sitio, y otra vez dentro del sobre. */
  readonly todo?: boolean;
  /** Esta máquina se apaga, y al paquete le toca otra que no conoce la conexión. */
  readonly maglev?: 'apagada' | 'otra';
  /** Se apaga el servidor de esta conexión, y el siguiente paquete va a otro. */
  readonly servidor?: 'apagado' | 'otro';
  /** Hasta cuándo se rellena la tabla sin el que se ha apagado. */
  readonly rehecha?: boolean;
  /** Alguien ha llenado con las suyas la tabla de conexiones. */
  readonly llena?: boolean;
  /** Maglev cambia la dirección de destino en vez de meter el paquete en otro. */
  readonly sinSobre?: boolean;
}

export const REPOSO: Estado = {
  luces: [],
  paquete: 'navegador',
  apuntada: true,
  respuesta: 'llega',
  todo: true,
};
const DE_IDA: Estado = { luces: [], paquete: 'navegador', apuntada: false, respuesta: 'no-ha-salido' };
/** La conexión ya estaba abierta y apuntada cuando pasa algo. */
const ABIERTA: Estado = { ...DE_IDA, paquete: 'maglev', apuntada: true };
const SIN_SOBRE: Estado = { ...DE_IDA, sinSobre: true, paquete: 'servidor', apuntada: true };

export const estadoDelPaso = pasosDe<Estado>({
  'de-ida': [
    { ...DE_IDA, luces: ['paquete', 'paquete/destino'] },
    { ...DE_IDA, paquete: 'router', luces: ['router'] },
    { ...DE_IDA, paquete: 'maglev', luces: ['maglev/conexiones'] },
    { ...DE_IDA, paquete: 'maglev', apuntada: true, luces: ['maglev/tabla'] },
    { ...DE_IDA, paquete: 'sobre', apuntada: true, luces: ['sobre/ip'] },
    { ...DE_IDA, paquete: 'servidor', apuntada: true, luces: ['servidor'] },
  ],
  'de-vuelta': [
    { ...DE_IDA, paquete: 'servidor', apuntada: true, luces: ['servidor', 'paquete/remite'] },
    { ...DE_IDA, paquete: 'servidor', apuntada: true, respuesta: 'sale', luces: ['respuesta/remite'] },
    {
      ...DE_IDA,
      paquete: 'servidor',
      apuntada: true,
      respuesta: 'llega',
      luces: ['persona', 'respuesta/remite'],
    },
  ],
  'ya-la-conocia': [
    { ...ABIERTA, paquete: 'navegador', luces: ['paquete'] },
    { ...ABIERTA, luces: ['maglev/conexiones'] },
    { ...ABIERTA, paquete: 'sobre', luces: ['sobre/ip'] },
  ],
  'se-cae-el-servidor': [
    { ...ABIERTA, paquete: 'router', servidor: 'apagado', luces: ['servidor'] },
    { ...ABIERTA, servidor: 'apagado', luces: ['maglev/conexiones'] },
    { ...ABIERTA, servidor: 'otro', rehecha: true, luces: ['maglev/tabla'] },
    { ...ABIERTA, paquete: 'servidor', servidor: 'otro', rehecha: true, luces: ['servidor'] },
  ],
  'falta-un-maglev': [
    { ...ABIERTA, paquete: 'navegador', maglev: 'apagada', luces: ['maglev'] },
    { ...DE_IDA, paquete: 'router', maglev: 'otra', luces: ['router'] },
    { ...DE_IDA, paquete: 'maglev', maglev: 'otra', luces: ['maglev/conexiones'] },
    { ...ABIERTA, maglev: 'otra', luces: ['maglev/tabla'] },
    { ...ABIERTA, maglev: 'otra', paquete: 'servidor', luces: ['servidor'] },
  ],
  'se-llena': [
    { ...DE_IDA, paquete: 'maglev', llena: true, luces: ['maglev/conexiones'] },
    { ...ABIERTA, llena: true, luces: ['maglev/tabla'] },
    { ...ABIERTA, paquete: 'sobre', llena: true, luces: ['sobre/ip'] },
  ],
  'sin-sobre': [
    { ...SIN_SOBRE, paquete: 'maglev', luces: ['paquete/destino'] },
    { ...SIN_SOBRE, luces: ['servidor'] },
    { ...SIN_SOBRE, respuesta: 'sale', luces: ['respuesta/remite'] },
    { ...SIN_SOBRE, respuesta: 'tirada', luces: ['persona'] },
  ],
  'vuelve-por-maglev': [
    { ...ABIERTA, paquete: 'servidor', respuesta: 'sale', luces: ['respuesta'] },
    { ...ABIERTA, paquete: 'servidor', respuesta: 'por-maglev', luces: ['maglev', 'respuesta'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

interface Color {
  readonly material: Material;
  readonly tono: number;
  readonly tinta?: Impreso['tinta'];
}
/** De quién es cada dirección. */
const DIRECCION = {
  navegador: { es: '198.51.100.7', material: 'cobre', tono: 0.3 },
  virtual: { es: '203.0.113.1', material: 'oro', tono: 0.25 },
  servidor: { es: '10.0.4.21', material: 'laca', tono: -0.3, tinta: 'claro' },
  otro: { es: '10.0.4.24', material: 'papel', tono: -0.7, tinta: 'claro' },
} as const satisfies Readonly<Record<string, Color & { readonly es: string }>>;
type DeQuien = keyof typeof DIRECCION;

const CUERPO = 1.45;
/** Las dos filas: por la de detrás se va, y por la de delante se vuelve. */
const FILA = { ida: -2, vuelta: 5.2 } as const;
const PAQUETE = { ancho: 10, fondo: 4.2, alto: 0.4, punta: 0.9 } as const;
const PERSONA = { x: -20.9, ancho: 8.2 } as const;
const ROUTER = { x: -2.9, ancho: 4.6, alto: 1.6 } as const;
const SOBRE = { x: 6.2, ancho: 12, fondo: 5, pared: 1.1 } as const;
const SERVIDOR = { x: 18.9, ancho: 11.4, alto: 0.9 } as const;
const MAGLEV = { x: [-5.6, 23], z: -10.7, fondo: 7, alto: 0.9, hueco: 11.4 } as const;
/** Lo que mira Maglev: las conexiones que ya conoce, y la tabla. */
const CONEXIONES = { x: 10.1, ancho: 7.8 } as const;
const TABLA = { x: 18.5, ancho: 8.4 } as const;
/** Los dos ordenadores corrientes que hay aquí, el de Maglev y el del servidor. */
const CHAPA = { material: 'oxido', tono: -0.7 } as const;
const BORDE = { detras: -4.6, delante: 7.4 } as const;

const medio = ([a, b]: readonly [number, number]): number => (a + b) / 2;
const mide = ([a, b]: readonly [number, number]): number => b - a;
const deInterfaz = (
  texto: string,
  cuerpo: number,
  en: Impreso['en'] = [0, 0],
  tinta?: Impreso['tinta'],
): Impreso => letra(texto, cuerpo, en, { letra: 'interfaz', ...(tinta !== undefined && { tinta }) });
const luzDe = ({ luces }: Estado, pieza: string): number => (luces.includes(pieza) ? 1 : 0);

/** Una ficha con una dirección, de su color. Encendida es casi blanca, así que la letra va en negro. */
const ficha = (
  id: string,
  pieza: string,
  en: V3,
  [delante, quien]: readonly ['de' | 'a' | '', DeQuien],
  ancho: number,
  { luz = 0, ...mas }: Mas = {},
): Solido => {
  const { es, material, tono, tinta }: Color & { readonly es: string } = DIRECCION[quien];
  const dice = delante === '' ? es : `${delante} ${es}`;
  return caja(id, pieza, en, [ancho, 0.3, 1.9], material, {
    tono,
    luz,
    impresos: [letra(dice, CUERPO, [0, 0], tinta !== undefined && luz < 0.5 ? { tinta } : {})],
    ...mas,
  });
};

type Hacia = 'derecha' | 'izquierda';

/** Un rectángulo que acaba en punta hacia donde va. Con muesca, le cabe detrás la punta del siguiente. */
const enPunta = (
  ancho: number,
  fondo: number,
  punta: number,
  hacia: Hacia,
  muesca = 0,
): readonly (readonly [x: number, z: number])[] => {
  const [a, b] = [ancho / 2, fondo / 2];
  const puntos = [
    [-a, -b],
    [a, -b],
    [a + punta, 0],
    [a, b],
    [-a, b],
    ...(muesca === 0 ? [] : [[-a + muesca, 0] as const]),
  ] as const;
  // Del revés se recorre también al revés, para que siga yendo en el sentido de las agujas.
  return hacia === 'derecha' ? puntos : puntos.map(([x, z]) => [-x, z] as const).toReversed();
};

/** Los caminos, unas cintas de cartón. En las dos que van y vienen de Maglev una punta dice hacia dónde. */
const caminos = (): readonly Solido[] => {
  const izquierda = PERSONA.x + PERSONA.ancho / 2;
  const [antes, despues] = [ROUTER.x - ROUTER.ancho / 2, SERVIDOR.x - SERVIDOR.ancho / 2];
  const deMaglev = MAGLEV.z + MAGLEV.fondo / 2;
  const cinta = (
    id: string,
    pieza: string | null,
    x: readonly [number, number],
    z: readonly [number, number],
  ): Solido => caja(id, pieza, [medio(x), 0, medio(z)], [mide(x), 0.12, mide(z)], 'carton');
  const alrededorDe = (z: number): readonly [number, number] => [z - 2.6, z + 2.6];
  const bajoElSobre = [FILA.ida - SOBRE.fondo / 2, FILA.ida + SOBRE.fondo / 2] as const;
  const punta = (id: string, x: number, sube: boolean): Solido => ({
    id,
    forma: 'hoja',
    en: [x, 0.12, medio([deMaglev, BORDE.detras])],
    hoja: {
      contorno: sube
        ? [
            [0, -0.8],
            [1.2, 0.6],
            [-1.2, 0.6],
          ]
        : [
            [0, 0.8],
            [-1.2, -0.6],
            [1.2, -0.6],
          ],
    },
    grosor: 0.15,
    material: 'cobre',
    tono: 0.3,
  });
  return [
    cinta('camino-al-router', null, [izquierda, antes], alrededorDe(FILA.ida)),
    cinta('camino-a-maglev', null, [ROUTER.x - 1.7, ROUTER.x + 1.7], [deMaglev, BORDE.detras]),
    // Las dos hacen esquina debajo del sobre. Sin él se ve entera, y con él no asoma por delante.
    cinta('camino-desde-maglev', null, [SOBRE.x - 1.7, SOBRE.x + 1.7], [deMaglev, bajoElSobre[0]]),
    cinta('camino-al-servidor', null, [SOBRE.x - 1.7, despues], bajoElSobre),
    cinta('camino-de-vuelta', 'respuesta', [izquierda, despues], alrededorDe(FILA.vuelta)),
    punta('sube-a-maglev', ROUTER.x, true),
    punta('baja-de-maglev', SOBRE.x, false),
  ];
};

/** El hueco donde se posa el paquete en las dos máquinas que lo abren. */
const hueco = (id: string, pieza: string, en: V3): Solido => ({
  id,
  pieza,
  forma: 'hoja',
  en,
  hoja: { contorno: enPunta(PAQUETE.ancho, PAQUETE.fondo, PAQUETE.punta, 'derecha') },
  grosor: 0.06,
  material: 'papel',
  tono: -0.35,
});

function persona(estado: Estado): readonly Solido[] {
  const luz = luzDe(estado, 'persona');
  const { x, ancho } = PERSONA;
  const pantalla = { alto: 4.2, giro: 56 } as const;
  const [sube, retrocede] = [Math.sin, Math.cos].map(
    (f) => (f((pantalla.giro * Math.PI) / 180) * pantalla.alto) / 2,
  );
  return [
    caja(
      'mesa',
      'persona',
      [x, 0, medio([BORDE.detras, BORDE.delante])],
      [ancho, 0.5, mide([BORDE.detras, BORDE.delante])],
      'papel',
      {
        tono: -0.15,
      },
    ),
    caja(
      'pantalla',
      'persona',
      [x, 0.5 + (sube ?? 0), -1 - (retrocede ?? 0)],
      [ancho - 0.6, 0.25, pantalla.alto],
      'papel',
      {
        giro: [pantalla.giro, 0, 0],
        luz,
        impresos: [deInterfaz('navegador', CUERPO, [0, 0.5])],
      },
    ),
    caja('teclado', 'persona', [x, 0.5, 1], [ancho - 0.6, 0.3, 2.6], 'oxido', { tono: -0.7 }),
    {
      ...caja('teclas', 'persona', [x - 3.2, 0.8, 0.25], [0.65, 0.2, 0.6], 'papel'),
      copias: { cuantas: [9, 1, 3], paso: [0.8, 0, 0.75] },
    },
    ficha('direccion-del-navegador', 'persona', [x, 0.5, FILA.vuelta - 0.2], ['', 'navegador'], ancho - 0.4, {
      luz,
    }),
  ];
}

function router(estado: Estado): readonly Solido[] {
  const { x, ancho, alto } = ROUTER;
  const luz = luzDe(estado, 'router');
  const [z, fondo] = [medio([BORDE.detras, BORDE.delante]), mide([BORDE.detras, BORDE.delante])];
  return [
    caja('router', 'router', [x, 0, z], [ancho, alto, fondo], 'plastico', { luz: luz * 0.3 }),
    caja('nombre-del-router', 'router', [x, alto, z], [ancho - 0.4, 0.15, 2.2], 'papel', {
      luz,
      impresos: [deInterfaz('router', CUERPO)],
    }),
    // Las bocas de los cables: dos filas por cada carril.
    ...[FILA.ida - 0.9, FILA.ida + 0.9, FILA.vuelta - 0.9, FILA.vuelta + 0.9].flatMap((enZ, fila) =>
      [-1.35, -0.45, 0.45, 1.35].map((dx, i) =>
        caja(`boca-${String(fila)}-${String(i)}`, 'router', [x + dx, alto, enZ], [0.6, 0.1, 0.8], 'estaño'),
      ),
    ),
  ];
}

/** El principio de la tabla que llena el programa del capítulo con cuatro servidores. El 0 es la 10.0.4.21. */
const TROZO = '213332311120201110123332323';
/** El mismo trozo si falta el 0. En él solo cambian tres casillas, que eran suyas. */
const SIN_EL_0 = '213332311123221112123332323';
const COLUMNAS = 9;
/** La casilla que le toca a esta conexión. */
const LA_SUYA = 11;
const COLOR_DEL_SERVIDOR: readonly Color[] = [
  DIRECCION.servidor,
  { material: 'papel', tono: -0.2 },
  { material: 'papel', tono: -0.45 },
  DIRECCION.otro,
];
/** De quién eran las conexiones que ya había, en esta máquina y en la otra. */
const APUNTADAS = { esta: [2, 0, 3, 1, 1], otra: [1, 3, 0, 2, 3] } as const;
/** Lo que se queda sin color porque no está en marcha. */
const APAGADO = { material: 'carton', tono: -0.3 } as const;
const LETRERO_DE_MAGLEV = { apagada: 'apagada', otra: 'otra Maglev' } as const;

/** Las que caben en el dibujo. La última es la de esta conexión, si no se ha llenado antes con otras. */
const LAS_QUE_CABEN = 6;

function maglev(estado: Estado): readonly Solido[] {
  const { maglev: cual, llena = false, rehecha = false, servidor: elServidor } = estado;
  const apagada = cual === 'apagada';
  const apuntadas = APUNTADAS[cual === 'otra' ? 'otra' : 'esta'];
  const { x: enX, z, fondo, alto } = MAGLEV;
  const [luzDeLasConexiones, luzDeLaTabla] = [
    luzDe(estado, 'maglev/conexiones'),
    luzDe(estado, 'maglev/tabla'),
  ];
  const libre = medio([enX[0], enX[0] + MAGLEV.hueco]);
  const arriba = alto + 0.25;
  const colorDe = (servidor: number | undefined): Color =>
    servidor === undefined
      ? { material: 'papel', tono: 0 }
      : (COLOR_DEL_SERVIDOR[servidor] ?? { material: 'papel', tono: 0 });
  const fila = (i: number): number => z - 0.4 + i * 1.3;
  return [
    caja('maglev', 'maglev', [medio(enX), 0, z], [mide(enX), alto, fondo], CHAPA.material, {
      tono: CHAPA.tono,
      luz: luzDe(estado, 'maglev') * 0.3,
    }),
    caja(
      'nombre-de-maglev',
      'maglev',
      [libre, alto, z - 2.35],
      [MAGLEV.hueco - 0.6, 0.25, 1.8],
      apagada ? APAGADO.material : 'papel',
      {
        luz: luzDe(estado, 'maglev'),
        tono: apagada ? APAGADO.tono : 0,
        impresos: [deInterfaz(cual === undefined ? 'Maglev' : LETRERO_DE_MAGLEV[cual], CUERPO)],
      },
    ),
    hueco('hueco-de-maglev', 'maglev', [libre - PAQUETE.punta / 2, alto, z + 1.15]),
    caja(
      'fondo-de-las-conexiones',
      'maglev/conexiones',
      [CONEXIONES.x, alto, z],
      [CONEXIONES.ancho, 0.25, fondo - 0.5],
      'papel',
      {
        luz: luzDeLasConexiones,
        impresos: [deInterfaz('conexiones', CUERPO, [0, -2.3])],
      },
    ),
    ...Array.from({ length: LAS_QUE_CABEN }, (_, i) => {
      const esLaNueva = i === apuntadas.length && !llena;
      const deQuien = rehecha ? 3 : 0;
      const suyo = apagada
        ? undefined
        : llena
          ? (i * 2 + 1) % 4
          : esLaNueva
            ? estado.apuntada
              ? deQuien
              : undefined
            : apuntadas[i];
      const [columna, enZ] = [i % 2, fila(Math.floor(i / 2))];
      const centro = CONEXIONES.x + (columna === 0 ? -1.7 : 1.7);
      const vacia = suyo === undefined;
      // Las que iban al que se ha apagado siguen escritas, y ya no valen.
      const tachada = suyo === 0 && elServidor !== undefined;
      const cliente: Color = vacia
        ? { material: 'papel', tono: -0.3 }
        : llena
          ? { material: 'tungsteno', tono: -0.3 }
          : esLaNueva
            ? DIRECCION.navegador
            : { material: 'papel', tono: -0.3 };
      const servidorSuyo: Color = vacia
        ? { material: 'papel', tono: -0.3 }
        : tachada
          ? APAGADO
          : colorDe(suyo);
      return [
        caja(
          `cliente-${String(i)}`,
          'maglev/conexiones',
          [centro - 0.75, arriba, enZ],
          [1.3, vacia ? 0.03 : 0.35, 1],
          cliente.material,
          { tono: cliente.tono },
        ),
        caja(
          `apuntado-${String(i)}`,
          'maglev/conexiones',
          [centro + 0.75, arriba, enZ],
          [1.3, vacia || tachada ? 0.03 : 0.35, 1],
          servidorSuyo.material,
          { tono: servidorSuyo.tono },
        ),
      ];
    }).flat(),
    caja('fondo-de-la-tabla', 'maglev/tabla', [TABLA.x, alto, z], [TABLA.ancho, 0.25, fondo - 0.5], 'papel', {
      impresos: [deInterfaz('tabla', CUERPO, [0, -2.3])],
    }),
    ...Array.from(rehecha ? SIN_EL_0 : TROZO, (servidor, i) => {
      const { material, tono } = apagada ? APAGADO : colorDe(Number(servidor));
      const laSuya = i === LA_SUYA && luzDeLaTabla === 1;
      return caja(
        `casilla-${String(i)}`,
        'maglev/tabla',
        [TABLA.x + ((i % COLUMNAS) - (COLUMNAS - 1) / 2) * 0.88, arriba, fila(Math.floor(i / COLUMNAS))],
        [0.76, laSuya ? 1.1 : 0.35, 1.05],
        material,
        { tono, luz: laSuya ? 1 : 0 },
      );
    }),
  ];
}

const DEL_PAQUETE = { aparte: [0, 1.1, 0], turno: 0.4 } as const;

/** El paquete, con sus dos direcciones encima. */
const elPaquete = (
  id: string,
  piezas: readonly [entero: string, remite: string, destino: string],
  [x, y, z]: V3,
  estado: Estado,
): readonly Solido[] => {
  const [entero, remite, destino] = piezas;
  const aQuien = estado.sinSobre === true ? 'servidor' : 'virtual';
  const luz = luzDe(estado, entero);
  const arriba = y + PAQUETE.alto;
  return [
    {
      id,
      pieza: entero,
      forma: 'hoja',
      en: [x, y, z],
      hoja: { contorno: enPunta(PAQUETE.ancho, PAQUETE.fondo, PAQUETE.punta, 'derecha') },
      grosor: PAQUETE.alto,
      material: 'papel',
      ...DEL_PAQUETE,
      luz: luz * 0.6,
    },
    ficha(`${id}/de`, remite, [x, arriba, z - 0.98], ['de', 'navegador'], PAQUETE.ancho - 0.2, {
      ...DEL_PAQUETE,
      luz: luzDe(estado, remite),
    }),
    ficha(`${id}/a`, destino, [x, arriba, z + 0.98], ['a', aQuien], PAQUETE.ancho - 0.2, {
      ...DEL_PAQUETE,
      luz: luzDe(estado, destino),
    }),
  ];
};

const EN_EL_CAMINO = -11.5;
const POSADO: Readonly<Record<Sitio, V3>> = {
  navegador: [EN_EL_CAMINO, 0.12, FILA.ida],
  router: [EN_EL_CAMINO + 0.5, 0.12, FILA.ida],
  maglev: [MAGLEV.x[0] + (MAGLEV.hueco - PAQUETE.punta) / 2, MAGLEV.alto + 0.06, MAGLEV.z + 1.15],
  sobre: [SOBRE.x - PAQUETE.punta / 2, 0.42, FILA.ida],
  servidor: [SERVIDOR.x - PAQUETE.punta / 2, SERVIDOR.alto + 0.06, FILA.ida],
};

function sobre(estado: Estado): readonly Solido[] {
  if (estado.sinSobre === true) return [];
  const { x, ancho, fondo, pared } = SOBRE;
  const luz = luzDe(estado, 'sobre');
  const bordes: readonly (readonly [string, V3, V3])[] = [
    ['detras', [x, 0.42, FILA.ida - fondo / 2 + 0.12], [ancho, pared, 0.24]],
    ['delante', [x, 0.42, FILA.ida + fondo / 2 - 0.12], [ancho, pared * 0.6, 0.24]],
    ['izquierda', [x - ancho / 2 + 0.12, 0.42, FILA.ida], [0.24, pared, fondo - 0.5]],
    ['derecha', [x + ancho / 2 - 0.12, 0.42, FILA.ida], [0.24, pared, fondo - 0.5]],
  ];
  // Las dos cabeceras cuelgan del borde de delante, como la etiqueta de una maleta.
  const colgada = { giro: [38, 0, 0], aparte: [0, 1.5, 0.5], turno: 0.6 } as const;
  const enZ = FILA.ida + fondo / 2 + 0.9;
  const deIp = { ancho: 7.4, x: x - 1.9 } as const;
  const puestas = estado.todo === true || ['sobre', 'servidor'].includes(estado.paquete);
  return [
    caja('fondo-del-sobre', 'sobre', [x, 0.12, FILA.ida], [ancho, 0.3, fondo], 'carton', { luz, tono: -0.2 }),
    ...bordes.map(([lado, en, suyo]) =>
      caja(`sobre-${lado}`, 'sobre', en, suyo, 'carton', { luz, tono: -0.2 }),
    ),
    // Hasta que Maglev no mira la tabla no se sabe a qué servidor va. Entonces sale de ella la dirección, y va al sobre.
    ...(estado.apuntada
      ? [
          ficha(
            'sobre/ip',
            'sobre/ip',
            puestas
              ? [deIp.x, 0.75, enZ]
              : [TABLA.x - 3, 0.75, medio([MAGLEV.z + MAGLEV.fondo / 2, BORDE.detras])],
            ['a', estado.servidor === 'otro' ? 'otro' : 'servidor'],
            deIp.ancho,
            { ...colgada, luz: luzDe(estado, 'sobre/ip') },
          ),
        ]
      : []),
    ...(puestas
      ? [
          caja('sobre/gre', 'sobre/gre', [x + 3.8, 0.75, enZ], [3.2, 0.3, 1.9], 'papel', {
            ...colgada,
            luz: luzDe(estado, 'sobre/gre'),
            impresos: [letra('GRE', CUERPO)],
          }),
        ]
      : []),
    ...(estado.todo === true
      ? elPaquete('dentro', ['sobre/dentro', 'sobre/dentro', 'sobre/dentro'], POSADO.sobre, estado)
      : []),
  ];
}

function servidor(estado: Estado): readonly Solido[] {
  const { x, ancho, alto } = SERVIDOR;
  const luz = luzDe(estado, 'servidor');
  const [z, fondo] = [medio([BORDE.detras, BORDE.delante]), mide([BORDE.detras, BORDE.delante])];
  const apagado = estado.servidor === 'apagado';
  return [
    caja('servidor', 'servidor', [x, 0, z], [ancho, alto, fondo], CHAPA.material, { tono: CHAPA.tono }),
    hueco('hueco-del-servidor', 'servidor', [x - PAQUETE.punta / 2, alto, FILA.ida]),
    caja(
      'nombre-del-servidor',
      'servidor',
      [x, alto, 1.35],
      [ancho - 0.8, 0.25, 1.8],
      apagado ? APAGADO.material : 'papel',
      {
        luz,
        tono: apagado ? APAGADO.tono : 0,
        impresos: [
          deInterfaz(apagado ? 'apagado' : estado.servidor === 'otro' ? 'otro servidor' : 'servidor', CUERPO),
        ],
      },
    ),
    // Los discos, en sus bahías.
    {
      ...caja('discos', 'servidor', [x - 4.55, alto, 3.75], [1.1, 0.35, 2.4], 'estaño'),
      copias: { cuantas: [8, 1, 1], paso: [1.3, 0, 0] },
    },
    ficha(
      'direccion-del-servidor',
      'servidor',
      [x, alto, 6.2],
      ['', estado.servidor === 'otro' ? 'otro' : 'servidor'],
      ancho - 0.8,
      { luz },
    ),
  ];
}

const DE_LA_RESPUESTA = { aparte: [0, 0, 1.6], turno: 0.4 } as const;
/** Una página no cabe en un paquete. Aquí van unos cuantos de los que hacen falta. */
const LOS_DEMAS = 8;
/** Los que se amontonan encima de Maglev si la respuesta vuelve por él. */
const ENCIMA_DE_MAGLEV = 3;

/** Lo que gira la respuesta que el navegador no quiere. */
const TIRADA = 13;

function respuesta(estado: Estado): readonly Solido[] {
  const { respuesta: suya } = estado;
  if (suya === 'no-ha-salido') return [];
  const [llega, tirada, porMaglev] = [suya === 'llega', suya === 'tirada', suya === 'por-maglev'];
  const alto = porMaglev ? 0.25 : 1;
  const enMaglev = POSADO.maglev;
  const [x, y, z]: V3 = porMaglev
    ? [enMaglev[0] + PAQUETE.punta, enMaglev[1] + ENCIMA_DE_MAGLEV * alto, enMaglev[2] + 1]
    : [llega || tirada ? EN_EL_CAMINO + PAQUETE.punta : SOBRE.x + 1, 0.12, FILA.vuelta];
  const luz = luzDe(estado, 'respuesta');
  const giro: V3 = [0, tirada ? TIRADA : 0, 0];
  const flecha = (id: string, en: V3, ancho: number, muesca: number, tono = 0): Solido => ({
    id,
    pieza: 'respuesta',
    forma: 'hoja',
    en,
    giro,
    hoja: { contorno: enPunta(ancho, PAQUETE.fondo, PAQUETE.punta, 'izquierda', muesca) },
    grosor: alto,
    material: tirada ? APAGADO.material : 'papel',
    ...DE_LA_RESPUESTA,
    luz,
    tono: tirada ? APAGADO.tono : tono,
  });
  /** Una de sus dos direcciones, a un lado del centro. Si está torcida, la dirección va torcida con ella. */
  const suDireccion = (dz: number): V3 => {
    const angulo = ((tirada ? TIRADA : 0) * Math.PI) / 180;
    return [x + dz * Math.sin(angulo), y + alto, z + dz * Math.cos(angulo)];
  };
  return [
    flecha('respuesta', [x, y, z], PAQUETE.ancho, 0),
    ficha(
      'respuesta/de',
      'respuesta/remite',
      suDireccion(-0.98),
      // Contesta con la dirección a la que venía el paquete.
      ['de', estado.sinSobre === true ? 'servidor' : 'virtual'],
      PAQUETE.ancho - 0.2,
      {
        ...DE_LA_RESPUESTA,
        giro,
        luz: luzDe(estado, 'respuesta/remite'),
      },
    ),
    ficha('respuesta/a', 'respuesta', suDireccion(0.98), ['a', 'navegador'], PAQUETE.ancho - 0.2, {
      ...DE_LA_RESPUESTA,
      giro,
      luz,
    }),
    ...Array.from({ length: llega ? LOS_DEMAS : 0 }, (_, i) =>
      flecha(
        `respuesta-${String(i)}`,
        [1.2 + i * 1.6, 0.12, FILA.vuelta],
        1.15,
        PAQUETE.punta,
        i % 2 === 0 ? 0 : -0.2,
      ),
    ),
    // Si pasaran por Maglev se irían amontonando allí.
    ...Array.from({ length: porMaglev ? ENCIMA_DE_MAGLEV : 0 }, (_, i) =>
      flecha(
        `respuesta-${String(i)}`,
        [x, enMaglev[1] + i * alto, z],
        PAQUETE.ancho,
        0,
        i % 2 === 0 ? -0.2 : 0,
      ),
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...caminos(),
  ...persona(estado),
  ...router(estado),
  ...maglev(estado),
  ...sobre(estado),
  ...servidor(estado),
  ...elPaquete('paquete', ['paquete', 'paquete/remite', 'paquete/destino'], POSADO[estado.paquete], estado),
  ...respuesta(estado),
];

const MIRAR = { grados: -6, altura: 54 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
