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
  readonly respuesta: 'no-ha-salido' | 'sale' | 'llega';
  /** Con todo a la vista: el paquete está en su sitio, y otra vez dentro del sobre. */
  readonly todo?: boolean;
}

export const REPOSO: Estado = {
  luces: [],
  paquete: 'navegador',
  apuntada: true,
  respuesta: 'llega',
  todo: true,
};
const DE_IDA: Estado = { luces: [], paquete: 'navegador', apuntada: false, respuesta: 'no-ha-salido' };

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
    cinta('camino-desde-maglev', null, [SOBRE.x - 1.7, SOBRE.x + 1.7], [deMaglev, FILA.ida]),
    cinta('camino-al-servidor', null, [SOBRE.x, despues], alrededorDe(FILA.ida)),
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
const COLUMNAS = 9;
/** La casilla que le toca a esta conexión. */
const LA_SUYA = 11;
const COLOR_DEL_SERVIDOR: readonly Color[] = [
  DIRECCION.servidor,
  { material: 'papel', tono: -0.2 },
  { material: 'papel', tono: -0.45 },
  { material: 'papel', tono: -0.7 },
];
/** De quién eran las conexiones que ya había. */
const APUNTADAS = [2, 0, 3, 1, 1] as const;

function maglev(estado: Estado): readonly Solido[] {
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
    caja('nombre-de-maglev', 'maglev', [libre, alto, z - 2.35], [MAGLEV.hueco - 0.6, 0.25, 1.8], 'papel', {
      luz: luzDe(estado, 'maglev'),
      impresos: [deInterfaz('Maglev', CUERPO)],
    }),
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
    ...Array.from({ length: 6 }, (_, i) => {
      const suyo = i < APUNTADAS.length ? APUNTADAS[i] : estado.apuntada ? 0 : undefined;
      const esLaNueva = i === APUNTADAS.length;
      const [columna, enZ] = [i % 2, fila(Math.floor(i / 2))];
      const centro = CONEXIONES.x + (columna === 0 ? -1.7 : 1.7);
      const vacia = suyo === undefined;
      return [
        caja(
          `cliente-${String(i)}`,
          'maglev/conexiones',
          [centro - 0.75, arriba, enZ],
          [1.3, vacia ? 0.03 : 0.35, 1],
          esLaNueva && !vacia ? 'cobre' : 'papel',
          {
            tono: esLaNueva && !vacia ? DIRECCION.navegador.tono : -0.3,
          },
        ),
        caja(
          `apuntado-${String(i)}`,
          'maglev/conexiones',
          [centro + 0.75, arriba, enZ],
          [1.3, vacia ? 0.03 : 0.35, 1],
          vacia ? 'papel' : colorDe(suyo).material,
          {
            tono: vacia ? -0.3 : colorDe(suyo).tono,
          },
        ),
      ];
    }).flat(),
    caja('fondo-de-la-tabla', 'maglev/tabla', [TABLA.x, alto, z], [TABLA.ancho, 0.25, fondo - 0.5], 'papel', {
      impresos: [deInterfaz('tabla', CUERPO, [0, -2.3])],
    }),
    ...Array.from(TROZO, (servidor, i) => {
      const { material, tono } = colorDe(Number(servidor));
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
    ficha(`${id}/a`, destino, [x, arriba, z + 0.98], ['a', 'virtual'], PAQUETE.ancho - 0.2, {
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
            ['a', 'servidor'],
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
  return [
    caja('servidor', 'servidor', [x, 0, z], [ancho, alto, fondo], CHAPA.material, { tono: CHAPA.tono }),
    hueco('hueco-del-servidor', 'servidor', [x - PAQUETE.punta / 2, alto, FILA.ida]),
    caja('nombre-del-servidor', 'servidor', [x, alto, 1.35], [ancho - 0.8, 0.25, 1.8], 'papel', {
      luz,
      impresos: [deInterfaz('servidor', CUERPO)],
    }),
    // Los discos, en sus bahías.
    {
      ...caja('discos', 'servidor', [x - 4.55, alto, 3.75], [1.1, 0.35, 2.4], 'estaño'),
      copias: { cuantas: [8, 1, 1], paso: [1.3, 0, 0] },
    },
    ficha('direccion-del-servidor', 'servidor', [x, alto, 6.2], ['', 'servidor'], ancho - 0.8, { luz }),
  ];
}

const DE_LA_RESPUESTA = { aparte: [0, 0, 1.6], turno: 0.4 } as const;
/** Una página no cabe en un paquete. Aquí van unos cuantos de los que hacen falta. */
const LOS_DEMAS = 8;

function respuesta(estado: Estado): readonly Solido[] {
  const { respuesta: suya } = estado;
  if (suya === 'no-ha-salido') return [];
  const llega = suya === 'llega';
  const x = llega ? EN_EL_CAMINO + PAQUETE.punta : SOBRE.x + 1;
  const alto = 1;
  const luz = luzDe(estado, 'respuesta');
  const flecha = (id: string, enX: number, ancho: number, muesca: number, tono = 0): Solido => ({
    id,
    pieza: 'respuesta',
    forma: 'hoja',
    en: [enX, 0.12, FILA.vuelta],
    hoja: { contorno: enPunta(ancho, PAQUETE.fondo, PAQUETE.punta, 'izquierda', muesca) },
    grosor: alto,
    material: 'papel',
    ...DE_LA_RESPUESTA,
    luz,
    tono,
  });
  return [
    flecha('respuesta', x, PAQUETE.ancho, 0),
    ficha(
      'respuesta/de',
      'respuesta/remite',
      [x, 0.12 + alto, FILA.vuelta - 0.98],
      ['de', 'virtual'],
      PAQUETE.ancho - 0.2,
      {
        ...DE_LA_RESPUESTA,
        luz: luzDe(estado, 'respuesta/remite'),
      },
    ),
    ficha(
      'respuesta/a',
      'respuesta',
      [x, 0.12 + alto, FILA.vuelta + 0.98],
      ['a', 'navegador'],
      PAQUETE.ancho - 0.2,
      { ...DE_LA_RESPUESTA, luz },
    ),
    ...Array.from({ length: llega ? LOS_DEMAS : 0 }, (_, i) =>
      flecha(`respuesta-${String(i)}`, 1.2 + i * 1.6, 1.15, PAQUETE.punta, i % 2 === 0 ? 0 : -0.2),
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
