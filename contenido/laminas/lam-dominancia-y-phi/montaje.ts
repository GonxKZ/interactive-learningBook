/**
 * Cada bloque está subido a la bandeja del que lo domina, y en la suya lleva a todos los que domina él. Así el árbol de
 * dominadores son escalones, y la frontera se ve: es adonde lleva una flecha que se baja de una bandeja. Solo hay tres
 * bajadas, cada una con su rampa. La cabecera está además en su propia frontera, porque la flecha del bucle vuelve a ella
 * sin salir de su bandeja.
 *
 * Una φ tiene una casilla a cada lado, y a cada una le llega la flecha de un bloque.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Las φ de la cabecera, en el orden en el que salen en el capítulo: lo que asignan y de dónde lo toman. */
const EN_LA_CABECERA = [
  { id: 'total', es: 'total.2', de: ['total.1', 'total.4'] },
  { id: 'resto', es: 'resto.2', de: ['resto.1', 'resto.3'] },
  { id: 'tercio', es: 'tercio.2', de: ['tercio.1', 'tercio.3'] },
  { id: 'cuenta', es: 'i.cuenta.2', de: ['i.cuenta.1', 'i.cuenta.3'] },
  { id: 'i', es: 'i.1', de: ['indefinido', 'i.2'] },
] as const;
const EN_EL_FINAL = 'si-fin';

export interface Estado {
  /** Las φ que hay puestas. La de `si.1.fin` es `si-fin`. */
  readonly phis: readonly string[];
  /** Mientras se ponen las φ, los nombres todavía no llevan número. */
  readonly numeradas: boolean;
  /** Lo que se enciende: tiras, flechas, rampas y casillas, por su `id`. */
  readonly luces: readonly string[];
  /** Dónde está el valor de `total` en la vuelta que se cuenta, y cuánto vale. */
  readonly moneda?: { readonly en: 'mira' | 'cierto' | 'si-fin'; readonly vale: number };
  /** La `i` de esa vuelta, cuando ya se ha mirado su resto. */
  readonly vuelta?: number;
}

export const REPOSO: Estado = {
  phis: [...EN_LA_CABECERA.map(({ id }) => id), EN_EL_FINAL],
  numeradas: true,
  luces: [],
};

/** La vuelta que se cuenta, que es de las que suman, y lo que lleva sumado `reparte` al empezarla. */
const VUELTA = 6;
const TRAIA = Array.from({ length: VUELTA }, (_, i) => (i % 3 === 0 ? i / 3 : 0)).reduce(
  (suma, tercio) => suma + tercio,
  0,
);
const QUEDA = TRAIA + VUELTA / 3;

const AL_PONERLAS: Estado = { ...REPOSO, phis: [], numeradas: false };
/** Las que quedan al quitar las primeras que no lee nadie. */
const sin = (cuantas: number): Estado['phis'] => {
  const fuera = ['resto', 'tercio', 'i'].slice(0, cuantas);
  return REPOSO.phis.filter((id) => !fuera.includes(id));
};
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'poner-las-phi-de-total': [
    { ...AL_PONERLAS, luces: ['entrada/total', 'cierto/total'] },
    { ...AL_PONERLAS, luces: ['cierto-fin', 'rampa-de-cierto', 'si-fin'] },
    { ...AL_PONERLAS, phis: [EN_EL_FINAL], luces: ['cierto-fin', 'si-fin/phi'] },
    {
      ...AL_PONERLAS,
      phis: [EN_EL_FINAL],
      luces: ['fin-mira', 'rampa-de-si-fin', 'rampa-de-vuelta', 'mira'],
    },
    { ...AL_PONERLAS, phis: [EN_EL_FINAL, 'total'], luces: ['fin-mira', 'mira/total'] },
  ],
  'una-vuelta-que-suma': [
    { ...REPOSO, moneda: { en: 'mira', vale: TRAIA }, luces: ['mira/total/es'] },
    {
      ...REPOSO,
      moneda: { en: 'mira', vale: TRAIA },
      vuelta: VUELTA,
      luces: ['vuelta/resto', 'vuelta/compara', 'vuelta-cierto'],
    },
    {
      ...REPOSO,
      moneda: { en: 'cierto', vale: QUEDA },
      vuelta: VUELTA,
      luces: ['cierto/total', 'vuelta/tercio'],
    },
    {
      ...REPOSO,
      moneda: { en: 'si-fin', vale: QUEDA },
      luces: ['cierto-fin', 'si-fin/phi/derecha', 'si-fin/phi/es'],
    },
    {
      ...REPOSO,
      moneda: { en: 'mira', vale: QUEDA },
      luces: ['fin-mira', 'mira/total/derecha', 'mira/total/es'],
    },
  ],
  podar: [
    { ...REPOSO, luces: ['mira/resto'] },
    { ...REPOSO, phis: sin(1), luces: ['mira/tercio'] },
    { ...REPOSO, phis: sin(2), luces: ['mira/i'] },
    { ...REPOSO, phis: sin(3), luces: ['mira/cuenta', 'mira/compara'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/** Lo alto que queda cada escalón: el de `entrada`, el de la cabecera y el de la vuelta. */
const ESCALON = { entrada: 0.5, mira: 1.2, vuelta: 1.9 } as const;
/** Lo que levanta la bandeja de un bloque sobre el escalón en el que está. */
const BANDEJA = 0.5;
const CUERPO = 1;
/** El renglón del nombre de un bloque, el de una instrucción y el de una φ. */
const RENGLON = { nombre: 2.7, tira: 1.5, phi: 1.85 } as const;

/** La bandeja de un bloque: el centro de su borde de detrás, y lo que mide. */
interface Sitio {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly ancho: number;
  readonly fondo: number;
}
const sitio = (
  escalon: keyof typeof ESCALON,
  [x, z]: readonly [number, number],
  ancho: number,
  { tiras, phis = 0 }: { readonly tiras: number; readonly phis?: number },
): Sitio => ({
  x,
  y: ESCALON[escalon],
  z,
  ancho,
  fondo: RENGLON.nombre + phis * RENGLON.phi + tiras * RENGLON.tira + 0.4,
});
const SITIOS = {
  entrada: sitio('entrada', [-25.1, -7.5], 13.2, { tiras: 4 }),
  mira: sitio('mira', [-3.9, -14.6], 22.7, { tiras: 2, phis: 5 }),
  salida: sitio('mira', [-3.9, 3.6], 12.4, { tiras: 1 }),
  vuelta: sitio('vuelta', [20.65, -14.7], 18.6, { tiras: 5 }),
  cierto: sitio('vuelta', [23.4, -2.8], 13.5, { tiras: 2 }),
  fin: sitio('vuelta', [20.85, 5.3], 18.2, { tiras: 2, phis: 1 }),
} as const;
const delante = ({ z, fondo }: Sitio): number => z + fondo;
const izquierda = ({ x, ancho }: Sitio): number => x - ancho / 2;
const derecha = ({ x, ancho }: Sitio): number => x + ancho / 2;
/** El borde de la bandeja de la vuelta por el que se baja a la cabecera. */
const BORDE_DE_LA_VUELTA = 10.6;

/** Vienen hacia delante lo que suben, y así no tapan el nombre que tienen detrás. */
const SUBE: Mas = { aparte: [0, 0.8, 1], turno: 0.4 };
const SUBE_MAS: Mas = { aparte: [0, 1.1, 1.3], turno: 0 };

interface Contexto {
  readonly luz: (id: string) => number;
  /** El texto, con sus números o sin ellos. */
  readonly escrito: (texto: string) => string;
}

/** Las instrucciones de un bloque, cada una en su tira. La que no cabe en un renglón ocupa dos. */
type Tiras = Readonly<Record<string, readonly [string] | readonly [string, string]>>;

/** Un bloque: su bandeja con el nombre, y encima, sus instrucciones, detrás de las φ si las lleva. */
function bloque(
  id: string,
  pieza: string,
  nombre: string,
  { x, y, z, ancho, fondo }: Sitio,
  tiras: Tiras,
  { luz, escrito }: Contexto,
): readonly Solido[] {
  const cuerpo = 1.95;
  const suyas = Object.entries(tiras);
  const cuantos = suyas.reduce((suma, [, renglones]) => suma + renglones.length, 0);
  let desde = z + fondo - 0.2 - cuantos * RENGLON.tira;
  return [
    caja(id, pieza, [x, y, z + fondo / 2], [ancho, BANDEJA, fondo], 'carton', {
      tono: 0.25,
      luz: luz(id) * 0.6,
      impresos: [
        letra(nombre, cuerpo, [-ancho / 2 + anchoDeLetra(nombre, cuerpo) / 2 + 0.2, -fondo / 2 + 1.2]),
      ],
    }),
    ...suyas.map(([suya, renglones]) => {
      const alto = renglones.length * RENGLON.tira;
      const centro = desde + alto / 2;
      desde += alto;
      return caja(
        `${id}/${suya}`,
        pieza,
        [x, y + BANDEJA, centro],
        [ancho - 0.4, 0.25, alto - 0.2],
        'papel',
        {
          ...SUBE,
          luz: luz(`${id}/${suya}`),
          impresos: renglones.map((texto, i) =>
            letra(escrito(texto), CUERPO, [0, (i - (renglones.length - 1) / 2) * RENGLON.tira * 0.85]),
          ),
        },
      );
    }),
  ];
}

/** Dónde va la φ que hace el número `i` de un bloque. */
const sitioDePhi = ({ x, y, z }: Sitio, i: number): V3 => [
  x,
  y + BANDEJA,
  z + RENGLON.nombre + (i + 0.5) * RENGLON.phi,
];

/** Una φ: en medio, el nombre que asigna, y a cada lado, el que toma si se llega por ahí. */
function phi(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  { es, de: [deUno, deOtro] }: { readonly es: string; readonly de: readonly [string, string] },
  [lado, medio]: readonly [number, number],
  { luz, escrito }: Contexto,
): readonly Solido[] {
  const hueco = 0.1;
  const corre = medio / 2 + hueco + lado / 2;
  const carta = (cual: 'izquierda' | 'es' | 'derecha', texto: string, dx: number, ancho: number): Solido =>
    caja(`${id}/${cual}`, pieza, [x + dx, y + 0.2, z], [ancho, 0.3, 1.35], 'papel', {
      ...SUBE_MAS,
      luz: Math.max(luz(id), luz(`${id}/${cual}`)),
      tono: cual === 'es' ? 0 : -0.14,
      impresos: [letra(escrito(texto), CUERPO)],
    });
  return [
    caja(id, pieza, [x, y, z], [medio + 2 * lado + 2 * hueco + 0.3, 0.2, 1.65], 'carton', {
      ...SUBE,
      tono: -0.35,
    }),
    carta('izquierda', deUno, -corre, lado),
    carta('es', `${es} = φ`, 0, medio),
    carta('derecha', deOtro, corre, lado),
  ];
}

/** Una flecha del grafo, por los puntos que se digan. */
function camino(
  id: string,
  pieza: string,
  puntos: readonly V3[],
  { luz }: Contexto,
  arco = 0,
): readonly Solido[] {
  const encendida = luz(id);
  const radio = encendida > 0 ? 0.17 : 0.11;
  const comun = { pieza, material: 'cobre' as const, luz: encendida };
  const bola = (cual: string, [x, y, z]: V3, mide: number): Solido => ({
    ...comun,
    id: `${id}/${cual}`,
    forma: 'esfera',
    en: [x, y - mide / 2, z],
    mide: [mide, mide, mide],
  });
  return puntos.slice(1).flatMap((hasta, i): readonly Solido[] => {
    const de = puntos[i] ?? hasta;
    const ultima = i === puntos.length - 2;
    return [
      { ...comun, id: `${id}/${String(i)}`, forma: 'hilo', en: de, hasta, radio, arco },
      ultima ? bola('punta', hasta, 0.65) : bola(`codo-${String(i)}`, hasta, 2 * radio),
    ];
  });
}

/** Un tablón por el que se baja de una bandeja, hacia delante o hacia la izquierda. */
function rampa(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  baja: number,
  hacia: 'delante' | 'izquierda',
  { luz }: Contexto,
): Solido {
  const largo = 1.65;
  const grados = (Math.atan2(baja, largo) * 180) / Math.PI;
  const recto = Math.hypot(baja, largo);
  const alto = y - baja / 2 - 0.12;
  return hacia === 'delante'
    ? caja(id, pieza, [x, alto, z + largo / 2], [2, 0.16, recto], 'papel', {
        giro: [grados, 0, 0],
        luz: luz(id),
      })
    : caja(id, pieza, [x - largo / 2, alto, z], [recto, 0.16, 2], 'papel', {
        giro: [0, 0, grados],
        luz: luz(id),
      });
}

/**
 * Las tres bandejas grandes. Delante de cada una pone de quién es todo lo que lleva. El rótulo va aparte, porque la
 * cámara se acerca a lo que lleva escrito una pieza y este se lee desde lejos.
 */
function escalones(): readonly Solido[] {
  const escalon = (
    pieza: 'entrada' | 'mira' | 'vuelta',
    nombre: string,
    [x0, x1]: readonly [number, number],
    [z0, z1]: readonly [number, number],
    alto: number,
    tono: number,
  ): readonly Solido[] => {
    const rotulo = `lo domina ${nombre}`;
    const cuerpo = 1.25;
    const ancho = anchoDeLetra(rotulo, cuerpo);
    return [
      caja(
        `escalon-de-${pieza}`,
        pieza,
        [(x0 + x1) / 2, ESCALON[pieza] - alto, (z0 + z1) / 2],
        [x1 - x0, alto, z1 - z0],
        'carton',
        { tono },
      ),
      caja(
        `rotulo-de-${pieza}`,
        null,
        [x0 + ancho / 2 + 0.6, ESCALON[pieza], z1 - 1.1],
        [ancho, 0.02, 1.5],
        'carton',
        { tono, impresos: [letra(rotulo, cuerpo)] },
      ),
    ];
  };
  return [
    ...escalon('entrada', 'entrada', [-32.7, 32.7], [-16.2, 16.6], ESCALON.entrada, -0.4),
    ...escalon('mira', 'para.1.mira', [-16.2, 31.7], [-15.6, 16], ESCALON.mira - ESCALON.entrada, -0.2),
    ...escalon(
      'vuelta',
      'para.1.vuelta',
      [BORDE_DE_LA_VUELTA, 30.7],
      [-15, 15.4],
      ESCALON.vuelta - ESCALON.mira,
      0,
    ),
  ];
}

function bloques({ phis }: Estado, contexto: Contexto): readonly Solido[] {
  const { entrada, mira, salida, vuelta, cierto, fin } = SITIOS;
  return [
    ...bloque(
      'entrada',
      'entrada',
      'entrada',
      entrada,
      {
        total: ['total.1 = copia 0'],
        resto: ['resto.1 = copia 0'],
        tercio: ['tercio.1 = copia 0'],
        cuenta: ['i.cuenta.1 = copia 0'],
      },
      contexto,
    ),
    ...bloque(
      'mira',
      'mira',
      'para.1.mira',
      mira,
      { compara: ['%6 = menor_e i.cuenta.2, …'], salta: ['si %6, para.1.vuelta, para.1.fin'] },
      contexto,
    ),
    ...EN_LA_CABECERA.flatMap(({ id, es, de }, i) =>
      phis.includes(id)
        ? phi(`mira/${id}`, `mira/phi-${id}`, sitioDePhi(mira, i), { es, de }, [6.4, 9], contexto)
        : [],
    ),
    ...bloque('salida', 'fin', 'para.1.fin', salida, { devuelve: ['devuelve total.2'] }, contexto),
    ...bloque(
      'vuelta',
      'vuelta',
      'para.1.vuelta',
      vuelta,
      {
        i: ['i.2 = copia i.cuenta.2'],
        resto: ['resto.3 = mod_e i.2, 3'],
        tercio: ['tercio.3 = div_e i.2, 3'],
        compara: ['%8 = igual_e resto.3, 0'],
        salta: ['si %8, si.1.cierto, si.1.fin'],
      },
      contexto,
    ),
    ...bloque(
      'cierto',
      'cierto',
      'si.1.cierto',
      cierto,
      { total: ['total.3 = suma_e', 'total.2, tercio.3'] },
      contexto,
    ),
    ...bloque(
      'si-fin',
      'si-fin',
      'si.1.fin',
      fin,
      { cuenta: ['i.cuenta.3 = suma_e', 'i.cuenta.2, 1'] },
      contexto,
    ),
    ...(phis.includes(EN_EL_FINAL)
      ? phi(
          'si-fin/phi',
          'si-fin/phi-total',
          sitioDePhi(fin, 0),
          { es: 'total.4', de: ['total.2', 'total.3'] },
          [4.6, 8.2],
          contexto,
        )
      : []),
  ];
}

function flechas(contexto: Contexto): readonly Solido[] {
  const { entrada, mira, salida, vuelta, cierto, fin } = SITIOS;
  /** Sobre la bandeja de un bloque, y sobre el escalón en el que está. */
  const encima = ({ y }: Sitio): number => y + BANDEJA + 0.1;
  const enElSuelo = (y: number): number => y + 0.2;
  /** Las dos que llegan a `si.1.fin` van cada una a su casilla, y la que vuelve sube por el pasillo. */
  const [deVuelta, deCierto, pasillo] = [fin.x - 6.75, fin.x + 6.75, 9];
  const vuelve = fin.z + 3.6;
  const llega = sitioDePhi(mira, 2)[2];
  return [
    ...camino(
      'entrada-mira',
      'entrada',
      [
        [derecha(entrada), encima(entrada), entrada.z + entrada.fondo / 2],
        [izquierda(mira), encima(mira), llega],
      ],
      contexto,
      0.8,
    ),
    ...camino(
      'mira-vuelta',
      'mira',
      [
        [derecha(mira), encima(mira), delante(mira) - 0.95],
        [izquierda(vuelta), encima(vuelta), delante(vuelta) - 1.5],
      ],
      contexto,
      1.6,
    ),
    ...camino(
      'mira-fin',
      'mira',
      [
        [mira.x, encima(mira), delante(mira)],
        [mira.x, encima(salida), salida.z],
      ],
      contexto,
      0.4,
    ),
    ...camino(
      'vuelta-cierto',
      'vuelta',
      [
        [cierto.x, encima(vuelta), delante(vuelta)],
        [cierto.x, encima(cierto), cierto.z],
      ],
      contexto,
      0.3,
    ),
    ...camino(
      'vuelta-fin',
      'vuelta',
      [
        [deVuelta, encima(vuelta), delante(vuelta)],
        [deVuelta, encima(fin), fin.z],
      ],
      contexto,
      0.5,
    ),
    rampa(
      'rampa-de-cierto',
      'cierto',
      [deCierto, cierto.y + BANDEJA, delante(cierto)],
      BANDEJA,
      'delante',
      contexto,
    ),
    ...camino(
      'cierto-fin',
      'cierto',
      [
        [deCierto, encima(cierto), delante(cierto)],
        [deCierto, enElSuelo(ESCALON.vuelta), delante(cierto) + 1.7],
        [deCierto, encima(fin), fin.z],
      ],
      contexto,
    ),
    rampa(
      'rampa-de-si-fin',
      'si-fin',
      [izquierda(fin), fin.y + BANDEJA, vuelve],
      BANDEJA,
      'izquierda',
      contexto,
    ),
    rampa(
      'rampa-de-vuelta',
      'vuelta',
      [BORDE_DE_LA_VUELTA, ESCALON.vuelta, vuelve],
      ESCALON.vuelta - ESCALON.mira,
      'izquierda',
      contexto,
    ),
    ...camino(
      'fin-mira',
      'si-fin',
      [
        [izquierda(fin), encima(fin), vuelve],
        [BORDE_DE_LA_VUELTA, enElSuelo(ESCALON.vuelta), vuelve],
        [pasillo, enElSuelo(ESCALON.mira), vuelve],
        [pasillo, enElSuelo(ESCALON.mira), llega],
        [derecha(mira), encima(mira), llega],
      ],
      contexto,
    ),
  ];
}

/** El valor de `total` en una vuelta que suma: la misma moneda va de un nombre a otro. */
function valores({ moneda, vuelta }: Estado): readonly Solido[] {
  const ficha = (id: string, pieza: string, en: V3, vale: number): Solido => ({
    id,
    pieza,
    forma: 'cilindro',
    en,
    mide: [1.3, 0.3, 1.3],
    material: 'papel',
    luz: 1,
    ...SUBE_MAS,
    impresos: [letra(String(vale), CUERPO)],
  });
  /** A la derecha de un nombre, sobre su papel. */
  const alLado = ([x, y, z]: V3, corre: number, alto: number): V3 => [x + corre, y + alto, z];
  const deLaTira = ({ x, y, z, fondo }: Sitio, desdeAbajo: number, corre: number): V3 => [
    x + corre,
    y + BANDEJA + 0.25,
    z + fondo - 0.2 - desdeAbajo * RENGLON.tira,
  ];
  const donde = {
    mira: { pieza: 'mira/phi-total', en: alLado(sitioDePhi(SITIOS.mira, 0), 3.8, 0.5) },
    cierto: { pieza: 'cierto', en: deLaTira(SITIOS.cierto, 1, 4.8) },
    'si-fin': { pieza: 'si-fin/phi-total', en: alLado(sitioDePhi(SITIOS.fin, 0), 3.4, 0.5) },
  };
  const deLaVuelta =
    vuelta === undefined
      ? []
      : [vuelta, vuelta % 3, Math.floor(vuelta / 3)].map((vale, i) =>
          ficha(`valor-${String(i)}`, 'vuelta', deLaTira(SITIOS.vuelta, 4.5 - i, 7.9), vale),
        );
  if (moneda === undefined) return deLaVuelta;
  const { pieza, en } = donde[moneda.en];
  return [ficha('valor-de-total', pieza, en, moneda.vale), ...deLaVuelta];
}

const CON_NUMERO = /\b(total|resto|tercio|i\.cuenta|i)\.\d+/gu;

function todos(estado: Estado): readonly Solido[] {
  const contexto: Contexto = {
    luz: (id) => (estado.luces.includes(id) ? 1 : 0),
    escrito: (texto) => (estado.numeradas ? texto : texto.replace(CON_NUMERO, '$1')),
  };
  return [...escalones(), ...bloques(estado, contexto), ...flechas(contexto), ...valores(estado)];
}
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todos(REPOSO), { grados: -4, altura: 53 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todos(estado) });
