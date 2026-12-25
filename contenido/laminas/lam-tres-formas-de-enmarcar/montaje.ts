/**
 * Las tres tiras, a la misma escala: un byte ocupa lo que una letra. La de texto es tan larga que hay que cortarla en
 * catorce renglones. Donde acaba cada una está su nombre, con los bytes que mide. Cada grupo de cabeceras tiene su color,
 * y ese color vuelve a salir en la trama, en el byte que las sustituye, y en la fila de la tabla donde están escritas.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** La luz de cada pieza de la que se habla. */
  readonly luces: Readonly<Record<string, number>>;
  /** Se enseña qué byte de la trama es la *cookie*, y de qué fila de la tabla sale. */
  readonly cookie?: 'byte' | 'fila';
}

export const REPOSO: Estado = { luces: {} };
const luciendo = (luces: Estado['luces'], cookie?: Estado['cookie']): Estado => ({
  luces,
  ...(cookie !== undefined && { cookie }),
});

export const estadoDelPaso = pasosDe<Estado>({
  'donde-acaba': [
    luciendo({ texto: 0.3, 'texto/vacio': 1 }),
    luciendo({ 'tramas/longitud': 1, tramas: 0.3 }),
    luciendo({ 'mensaje/longitud': 1, 'mensaje/datos': 0.3 }),
  ],
  'a-quien-pertenece': [
    luciendo({ texto: 0.45 }),
    luciendo({ 'tramas/flujo': 1 }),
    luciendo({ mensaje: 0.7 }),
  ],
  'la-cookie-en-cada-uno': [
    luciendo({ 'texto/cookie': 1 }),
    luciendo({}, 'byte'),
    luciendo({}, 'fila'),
    luciendo({ mensaje: 0.7 }),
  ],
}) satisfies EstadoDelPaso<Estado>;

type Grupo =
  'linea' | 'host' | 'conexion' | 'quien' | 'que-acepta' | 'desde-donde' | 'como-lo-quiere' | 'cookie';

/**
 * El color de cada grupo. Ninguno refleja, y todos se apartan de la claridad a la que el motor cambia la letra de negra a
 * blanca: si no, según les diera la luz, dos tiras iguales la llevarían distinta.
 */
const COLOR: Readonly<Record<Grupo, readonly [Material, tono: number]>> = {
  linea: ['cobre', 0.3],
  host: ['oro', 0.25],
  conexion: ['oxido', -0.8],
  quien: ['oxido', -0.4],
  'que-acepta': ['electrodo', 0],
  'desde-donde': ['laca', 1],
  'como-lo-quiere': ['electrodo', -0.4],
  cookie: ['resina', 0],
};

/** Los renglones que mandó Chrome 159, los de `chrome.txt`. Al final de cada uno van `\r\n`, que no se ven. */
const RENGLONES: readonly (readonly [grupo: Grupo, texto: string])[] = [
  ['linea', 'GET /pieza/2 HTTP/1.1'],
  ['host', 'Host: localhost:8081'],
  ['conexion', 'Connection: keep-alive'],
  ['quien', 'sec-ch-ua-platform: "Linux"'],
  [
    'quien',
    'User-Agent: Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.0.0 Safari/537.36',
  ],
  ['quien', 'sec-ch-ua: "Google Chrome";v="159", "Not/A)Brand";v="8", "Chromium";v="159"'],
  ['quien', 'sec-ch-ua-mobile: ?0'],
  ['que-acepta', 'Accept: */*'],
  ['desde-donde', 'Sec-Fetch-Site: same-origin'],
  ['desde-donde', 'Sec-Fetch-Mode: cors'],
  ['desde-donde', 'Sec-Fetch-Dest: empty'],
  ['desde-donde', 'Referer: http://localhost:8081/'],
  ['como-lo-quiere', 'Accept-Encoding: gzip, deflate, br, zstd'],
  ['como-lo-quiere', 'Accept-Language: es-ES,es;q=0.9'],
  ['cookie', 'Cookie: sesion=5f2b7c1e9a4d4e0c8b6a3f1d2e7c9b0a'],
];

/** Los trece bytes de las cabeceras repetidas, en el orden en que van. Cada uno es el número de una fila de la tabla. */
const REPETIDAS: readonly (readonly [byte: string, nombre: string, grupo: Grupo | null])[] = [
  ['cf', 'sec-ch-ua-platform', 'quien'],
  ['cd', 'user-agent', 'quien'],
  ['d1', 'sec-ch-ua', 'quien'],
  ['d0', 'sec-ch-ua-mobile', 'quien'],
  ['c4', 'accept', 'que-acepta'],
  ['c3', 'sec-fetch-site', 'desde-donde'],
  ['c2', 'sec-fetch-mode', 'desde-donde'],
  ['c1', 'sec-fetch-dest', 'desde-donde'],
  ['c0', 'referer', 'desde-donde'],
  ['c7', 'accept-encoding', 'como-lo-quiere'],
  ['c6', 'accept-language', 'como-lo-quiere'],
  ['bf', 'cookie', 'cookie'],
  ['be', 'priority', null],
];
const LA_COOKIE = REPETIDAS.findIndex(([, nombre]) => nombre === 'cookie');
/** Las filas que usa esta trama, la más nueva delante. */
const FILAS = [...REPETIDAS, ['d2', ':authority', 'host'] as const].toSorted(([a], [b]) =>
  a.localeCompare(b),
);

const CUERPO = 1.6;
/** Lo que avanza una letra de código de ese cuerpo, y lo que mide un byte. */
const BYTE = 0.7;
/**
 * Con más, la *cookie* empezaría a la derecha de un renglón y acabaría a la izquierda del siguiente, demasiado lejos para
 * verla entera de cerca.
 */
const POR_RENGLON = 42;
/** Dónde empieza el primer byte, y lo que se guarda delante para el número de cada renglón. */
const IZQUIERDA = -21.3;
const MARGEN = 2.6;
const PASO = 1.56;
const FILA = { fondo: 1.72, texto: -13.2, tramas: 9.6, mensaje: 12.2 } as const;
const ALTO = { texto: 0.5, tramas: 0.8 } as const;
const TABLA = { x: 16.7, ancho: 14.6, cuerpo: 1.5, desde: -11, paso: 1.36 } as const;

const enX = (byte: number, cuantos = 1): number => IZQUIERDA + (byte + cuantos / 2) * BYTE;
const filaDe = (nombre: string): number =>
  TABLA.desde + FILAS.findIndex(([, suyo]) => suyo === nombre) * TABLA.paso;
/**
 * Lo que lleva escrito una tira, cada letra sobre su byte. Los dos últimos son el final del renglón y no se ven, así que el
 * letrero se corre medio byte por cada uno. Los espacios de dentro no se parten, para que no se pierda ninguno.
 */
function escrito(trozoDeTexto: string): Impreso {
  const visto = trozoDeTexto.trimEnd();
  const delante = visto.length - visto.trimStart().length;
  const sobra = trozoDeTexto.length - visto.length;
  return letra(visto.trimStart().replaceAll(' ', '\u00A0'), CUERPO, [((delante - sobra) / 2) * BYTE, 0]);
}

const luzDe = ({ luces }: Estado, pieza: string): number => {
  const [raiz = ''] = pieza.split('/');
  return luces[pieza] ?? luces[raiz] ?? 0;
};
const conColor = (grupo: Grupo | null): { readonly material: Material; readonly mas: Mas } => {
  if (grupo === null) return { material: 'papel', mas: {} };
  const [material, tono] = COLOR[grupo];
  return { material, mas: { tono } };
};

const EN_EL_AIRE = { aparte: [0, 1.3, 0], turno: 0.4 } as const;

/** El nombre de una tira, justo detrás de su último byte. */
const nombreDe = (
  pieza: string,
  acaba: number,
  z: number,
  { texto: nombre, ancho, fondo }: { readonly texto: string; readonly ancho: number; readonly fondo: number },
  mas: Mas = {},
): Solido =>
  caja(`${pieza}/nombre`, pieza, [enX(acaba) + 0.8 + ancho / 2, 0, z], [ancho, 0.4, fondo], 'papel', {
    ...mas,
    impresos: [letra(nombre, CUERPO, [0, 0], { letra: 'interfaz' })],
  });

/** La petición entera, cortada en renglones. Un grupo que cruza de uno a otro son varias tiras. */
function texto(estado: Estado): readonly Solido[] {
  let van = 0;
  const grupos = new Map<Grupo, { readonly desde: number; texto: string }>();
  for (const [grupo, renglon] of RENGLONES) {
    const suyo = grupos.get(grupo) ?? { desde: van, texto: '' };
    suyo.texto += `${renglon}  `;
    grupos.set(grupo, suyo);
    van += renglon.length + 2;
  }
  const tiras = [...grupos].flatMap(([grupo, { desde, texto: suyo }]) => {
    const { material, mas } = conColor(grupo);
    const pieza = `texto/${grupo}`;
    const [primera, ultima] = [desde, desde + suyo.length - 1].map((n) => Math.floor(n / POR_RENGLON));
    return Array.from({ length: (ultima ?? 0) - (primera ?? 0) + 1 }, (_, i) => {
      const renglon = (primera ?? 0) + i;
      const de = Math.max(desde, renglon * POR_RENGLON);
      const hasta = Math.min(desde + suyo.length, (renglon + 1) * POR_RENGLON);
      return caja(
        `${pieza}/${String(renglon)}`,
        pieza,
        [enX(de % POR_RENGLON, hasta - de), 0, FILA.texto + renglon * PASO],
        [(hasta - de) * BYTE - 0.05, ALTO.texto, PASO - 0.06],
        material,
        {
          ...EN_EL_AIRE,
          ...mas,
          luz: luzDe(estado, pieza),
          impresos: [escrito(suyo.slice(de - desde, hasta - desde))],
        },
      );
    });
  });
  const renglones = Math.floor(van / POR_RENGLON) + 1;
  const ultimo = FILA.texto + (renglones - 1) * PASO;
  const [izquierda, derecha] = [IZQUIERDA - MARGEN, IZQUIERDA + POR_RENGLON * BYTE + 0.3];
  const medio = (izquierda + derecha) / 2;
  return [
    caja(
      'texto/base',
      'texto',
      [medio, -0.2, (FILA.texto + ultimo) / 2],
      [derecha - izquierda, 0.2, renglones * PASO + 0.6],
      'carton',
    ),
    // Por qué byte va, delante de cada renglón y arrimado a él. Cada número tiene su ficha, y sube con las tiras.
    ...Array.from({ length: renglones }, (_, i) => {
      const byte = String(i * POR_RENGLON);
      const ancho = MARGEN - 0.16;
      return caja(
        `texto/desde-${byte}`,
        'texto',
        [IZQUIERDA - 0.08 - ancho / 2, 0, FILA.texto + i * PASO],
        [ancho, 0.08, PASO - 0.06],
        'carton',
        {
          ...EN_EL_AIRE,
          impresos: [letra(byte, 1.1 * CUERPO, [(ancho - byte.length * BYTE) / 2 - 0.27, 0])],
        },
      );
    }),
    ...tiras,
    caja(
      'texto/vacio',
      'texto/vacio',
      [enX(van % POR_RENGLON, 2), 0, ultimo],
      [2 * BYTE, 0.9, PASO - 0.06],
      'papel',
      { ...EN_EL_AIRE, luz: luzDe(estado, 'texto/vacio') },
    ),
    // Un poco más acá que su renglón: el de la *cookie* es más alto y, al encenderse, le comería la cabeza a la letra.
    nombreDe(
      'texto',
      (van % POR_RENGLON) + 2,
      ultimo + 0.18,
      { texto: 'HTTP/1.1: 566 bytes', ancho: 13.4, fondo: PASO - 0.06 },
      EN_EL_AIRE,
    ),
  ];
}

/** Un trozo de una trama, tan ancho como los bytes que tiene. */
const trozo = (
  pieza: string,
  desde: number,
  cuantos: number,
  z: number,
  { dice = '', grupo = null, ...mas }: Mas & { readonly dice?: string; readonly grupo?: Grupo | null },
): Solido => {
  const { material, mas: color } = conColor(grupo);
  return caja(
    `${pieza}/${String(desde)}`,
    pieza,
    [enX(desde, cuantos), 0, z],
    [cuantos * BYTE - 0.06, ALTO.tramas, FILA.fondo],
    material,
    { ...EN_EL_AIRE, ...color, impresos: dice === '' ? [] : [letra(dice, CUERPO)], ...mas },
  );
};

/** Una tira corta sobre su base, con el nombre a la derecha. */
function tiraCorta(
  pieza: string,
  bytes: number,
  z: number,
  trozos: readonly Solido[],
  nombre: { readonly texto: string; readonly ancho: number },
): readonly Solido[] {
  return [
    bandeja(`${pieza}/base`, pieza, trozos, { margen: 0.3, grosor: 0.2 }),
    ...trozos,
    nombreDe(pieza, bytes, z, { ...nombre, fondo: FILA.fondo + 0.2 }),
  ];
}

/** La luz de cada uno de los trece bytes. Cuando se habla de la *cookie*, el suyo destaca. */
function luzDeRepetida(estado: Estado, i: number): number {
  if (estado.cookie === undefined) return luzDe(estado, 'tramas/repetidas');
  return i === LA_COOKIE ? 1 : estado.cookie === 'byte' ? 0.2 : 0;
}

function tramas(estado: Estado): readonly Solido[] {
  const z = FILA.tramas;
  const luz = (pieza: string) => ({ luz: luzDe(estado, pieza) });
  const trozos = [
    trozo('tramas/longitud', 0, 3, z, { dice: '29', ...luz('tramas/longitud') }),
    trozo('tramas/tipo', 3, 1, z, { tono: -0.3, ...luz('tramas/tipo') }),
    trozo('tramas/banderas', 4, 1, z, luz('tramas/banderas')),
    trozo('tramas/flujo', 5, 4, z, { dice: '5', tono: -0.15, ...luz('tramas/flujo') }),
    trozo('tramas/prioridad', 9, 5, z, luz('tramas/prioridad')),
    trozo('tramas/metodo', 14, 1, z, { grupo: 'linea', ...luz('tramas/metodo') }),
    trozo('tramas/metodo', 15, 1, z, { grupo: 'host', ...luz('tramas/metodo') }),
    trozo('tramas/metodo', 16, 1, z, { tono: -0.15, ...luz('tramas/metodo') }),
    trozo('tramas/ruta', 17, 8, z, { grupo: 'linea', dice: '/pieza/2', ...luz('tramas/ruta') }),
    ...REPETIDAS.map(([, , grupo], i) =>
      trozo('tramas/repetidas', 25 + i, 1, z, { grupo, luz: luzDeRepetida(estado, i) }),
    ),
  ];
  return tiraCorta('tramas', 38, z, trozos, { texto: 'HTTP/2: 38 bytes', ancho: 11.8 });
}

/** Un mensaje de WebSocket: seis bytes delante y los ocho de la ruta. */
function mensaje(estado: Estado): readonly Solido[] {
  const z = FILA.mensaje;
  const luz = (pieza: string) => ({ luz: luzDe(estado, pieza) });
  const trozos = [
    trozo('mensaje/tipo', 0, 1, z, { tono: -0.3, ...luz('mensaje/tipo') }),
    trozo('mensaje/longitud', 1, 1, z, { dice: '8', ...luz('mensaje/longitud') }),
    trozo('mensaje/mascara', 2, 4, z, { tono: -0.3, ...luz('mensaje/mascara') }),
    trozo('mensaje/datos', 6, 8, z, { grupo: 'linea', dice: '/pieza/2', ...luz('mensaje/datos') }),
  ];
  return tiraCorta('mensaje', 14, z, trozos, { texto: 'WebSocket: 14 bytes', ancho: 13.6 });
}

/** Del byte de la *cookie* a su fila. Va por los huecos que quedan entre las tiras, para no pasar por encima de la letra. */
function hiloDeLaCookie(): readonly Solido[] {
  const x = enX(25 + LA_COOKIE);
  const pasillo = TABLA.x - TABLA.ancho / 2 - 0.35;
  const [alto, bajo, detras] = [0.95, 0.5, FILA.tramas - FILA.fondo / 2 - 0.44];
  const esquinas: readonly V3[] = [
    [x, alto, FILA.tramas - FILA.fondo / 2 + 0.2],
    [x, bajo, detras],
    [pasillo, bajo, detras],
    [pasillo, alto, filaDe('cookie')],
  ];
  return [
    ...esquinas.slice(1).map((hasta, i): Solido => ({
      id: `de-la-fila-al-byte-${String(i)}`,
      pieza: 'tabla',
      forma: 'hilo',
      en: esquinas[i] ?? hasta,
      hasta,
      radio: 0.16,
      arco: 0,
      material: 'cobre',
      luz: 1,
    })),
    ...flecha(
      'de-la-fila-al-byte',
      'tabla',
      [pasillo, alto, filaDe('cookie')],
      [pasillo + 0.95, 0.9, filaDe('cookie')],
      { arco: 0, radio: 0.16 },
    ),
  ];
}

/** Lo que las dos puntas recuerdan de la conexión: el número y la cabecera, del color que tiene en el texto. */
function tabla({ cookie }: Estado): readonly Solido[] {
  const { x, ancho, desde, paso, cuerpo } = TABLA;
  const fondo = (FILAS.length - 1) * paso;
  return [
    caja('tabla', 'tabla', [x, 0, desde + fondo / 2 - 1], [ancho, 0.35, fondo + paso + 2.6], 'carton'),
    tarjeta(
      'tabla/nombre',
      'tabla',
      [x, 0.35, desde - 1.75],
      {
        renglones: ['tabla'],
        cuerpo: 1.55,
        ancho: ancho - 0.4,
        fondo: 1.9,
        grosor: 0.12,
        letra: 'interfaz',
      },
      EN_EL_AIRE,
    ),
    ...FILAS.map(([byte, nombre, grupo], i) => {
      const { material, mas } = conColor(grupo);
      const luz = cookie === 'fila' && nombre === 'cookie' ? 1 : 0;
      return caja(
        `tabla/${byte}`,
        'tabla',
        [x, 0.35, desde + i * paso],
        [ancho - 0.4, 0.4, paso - 0.08],
        material,
        {
          ...EN_EL_AIRE,
          ...mas,
          luz,
          impresos: [letra(`${byte} ${nombre}`, cuerpo)],
        },
      );
    }),
    ...(cookie === undefined ? [] : hiloDeLaCookie()),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...texto(estado),
  ...tramas(estado),
  ...mensaje(estado),
  ...tabla(estado),
];

const MIRAR = { grados: -6, altura: 54 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
