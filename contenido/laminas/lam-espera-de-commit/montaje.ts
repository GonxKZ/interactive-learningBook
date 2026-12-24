/**
 * Una regla de milisegundos con un pie de rey en cada orilla, el de Madrid al fondo y el de Bogotá delante. Entre las dos
 * mordazas cabe la hora de verdad, que es la aguja que cruza la regla. La marca es una clavija: Madrid no contesta hasta
 * que la mordaza de atrás ha pasado por ella. Quien lee es una lámina de vidrio puesta en el 10.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** La hora de verdad, en milisegundos. */
  readonly hora: number;
  /** Cuándo ha preguntado la hora cada una, o `null` si todavía no. */
  readonly madrid: number | null;
  readonly bogota: number | null;
  readonly marcada: boolean;
  readonly espera: number;
  readonly contestado: boolean;
  readonly segundaMarca: boolean;
}

const ANTES: Estado = {
  hora: 0,
  madrid: 0,
  bogota: null,
  marcada: false,
  espera: 0,
  contestado: false,
  segundaMarca: false,
};
const MARCADA: Estado = { ...ANTES, marcada: true };
const ESPERADO: Estado = { ...MARCADA, hora: 8, madrid: 8, espera: 8 };
const CONTESTADO: Estado = { ...ESPERADO, contestado: true };
const EN_BOGOTA: Estado = { ...CONTESTADO, hora: 9, bogota: 9 };
export const REPOSO: Estado = { ...EN_BOGOTA, segundaMarca: true };

export const estadoDelPaso = pasosDe({
  'el-orden': [ANTES, MARCADA, ESPERADO, CONTESTADO, EN_BOGOTA, REPOSO],
}) satisfies EstadoDelPaso<Estado>;

/* — La regla ————————————————————————————————————————————————————————————————— */

const PRIMERO = -4;
const ULTIMO = 15;
/** Lo que ocupa un milisegundo. */
const MS = 1.9;
const enX = (ms: number): number => (ms - (PRIMERO + ULTIMO) / 2) * MS;
const LARGO = (ULTIMO - PRIMERO) * MS + 2.4;
const SUELO = 0.4;
const REGLA = 0.7;
const ENCIMA = SUELO + REGLA;
/** Lo que se equivoca un reloj como mucho, hacia cada lado, y lo que adelantan estos dos. */
const MARGEN = 4;
const ADELANTA = 1;

function regla(): readonly Solido[] {
  const ms = Array.from({ length: ULTIMO - PRIMERO + 1 }, (_, i) => PRIMERO + i);
  return [
    caja('regla', null, [0, SUELO, 0], [LARGO, REGLA, 4.2], 'papel', {
      impresos: ms
        .filter((uno) => uno % 2 === 0)
        .map((uno) => letra(String(uno).replace('-', '−'), 1.3, [enX(uno), 0], { letra: 'interfaz' })),
    }),
    ...[-1, 1].map((lado): Solido => ({
      id: `rayas-${lado === 1 ? 'delante' : 'detras'}`,
      forma: 'caja',
      en: [enX(PRIMERO), ENCIMA, lado * 1.7],
      mide: [0.1, 0.05, 0.8],
      material: 'tungsteno',
      copias: { cuantas: [ms.length, 1, 1], paso: [MS, 0, 0] },
    })),
  ];
}

/* — Los dos lados ———————————————————————————————————————————————————————————— */

interface Lado {
  readonly pieza: 'primera' | 'segunda';
  /** Hacia dónde queda su orilla: −1 al fondo, 1 delante. */
  readonly hacia: -1 | 1;
  readonly ciudad: string;
  readonly que: string;
}
const MADRID: Lado = { pieza: 'primera', hacia: -1, ciudad: 'Madrid', que: 'transfiere' };
const BOGOTA: Lado = { pieza: 'segunda', hacia: 1, ciudad: 'Bogotá', que: 'retira' };
/** Por dónde corre cada cosa, contando desde el centro de la regla. */
const CARRIL = { calibre: 4.6, espera: 8 } as const;
const CIUDAD_X = -LARGO / 2 - 4.4;

function ciudad({ pieza, hacia, ciudad: nombre, que }: Lado): readonly Solido[] {
  return [
    caja(`mesa-${pieza}`, pieza, [-4.2, 0, hacia * 6.15], [LARGO + 9.6, SUELO, 7.7], 'carton', {
      tono: hacia === 1 ? 0.15 : 0,
    }),
    tarjeta(
      `ciudad-${pieza}`,
      pieza,
      [CIUDAD_X, SUELO, hacia * 6.15],
      { renglones: [nombre, que], cuerpo: 1.25, ancho: 7.6, fondo: 4.4, grosor: 0.5, letra: 'interfaz' },
      { aparte: [0, 1, 0], turno: 0.1 },
    ),
  ];
}

/** El pie de rey: dos mordazas y la barra que las une, con lo que contesta el reloj escrito en ella. */
function calibre({ pieza, hacia }: Lado, preguntado: number | null): readonly Solido[] {
  const suya = `${pieza}/intervalo`;
  const mas: Mas = { aparte: [0, 3, 0], turno: 0.4 };
  // Sin haber preguntado, está cerrado y aparcado al principio de su carril.
  const [temprana, tardia] =
    preguntado === null
      ? [PRIMERO + 0.4, PRIMERO + 1]
      : [preguntado + ADELANTA - MARGEN, preguntado + ADELANTA + MARGEN];
  const z = hacia * CARRIL.calibre;
  const luz = preguntado === null ? 0 : 0.5;
  return [
    ...(['temprana', 'tardia'] as const).map((cual) =>
      caja(
        `mordaza-${cual}-${pieza}`,
        suya,
        [enX(cual === 'temprana' ? temprana : tardia), ENCIMA + 0.1, hacia * 3],
        [0.35, 1.1, 4.4],
        'aluminio',
        { ...mas, luz },
      ),
    ),
    caja(
      `barra-${pieza}`,
      suya,
      [enX((temprana + tardia) / 2), ENCIMA + 0.1, z],
      [(tardia - temprana) * MS, 0.7, 2.2],
      'aluminio',
      {
        ...mas,
        luz,
        impresos:
          preguntado === null
            ? []
            : [
                letra(`de ${String(temprana).replace('-', '−')} a ${String(tardia)}`, 1.4, [0, 0], {
                  letra: 'interfaz',
                }),
              ],
      },
    ),
  ];
}

function marca({ pieza, hacia }: Lado, ms: number, puesta: boolean): readonly Solido[] {
  const suya = `${pieza}/marca`;
  const mas: Mas = { luz: puesta ? 1 : 0, aparte: [0, 4.5, 0], turno: 0.6 };
  // Hasta que se elige está tumbada junto a la ciudad.
  const en: V3 = puesta ? [enX(ms), ENCIMA, hacia * 1.7] : [CIUDAD_X + 5.2, SUELO, hacia * 9];
  return [
    {
      id: `clavija-${pieza}`,
      pieza: suya,
      forma: 'cilindro',
      en,
      mide: [0.7, puesta ? 4.4 : 0.5, 0.7],
      material: 'cobre',
      ...mas,
    },
    tarjeta(
      `numero-${pieza}`,
      suya,
      [en[0], en[1] + (puesta ? 4.4 : 0.5), en[2]],
      {
        renglones: [puesta ? String(ms) : '?'],
        cuerpo: 1.7,
        ancho: 3,
        fondo: 2.4,
        grosor: 0.4,
        letra: 'interfaz',
      },
      mas,
    ),
  ];
}

function espera({ espera: van, contestado }: Estado): readonly Solido[] {
  const z = -CARRIL.espera;
  const mas: Mas = { aparte: [0, 1.5, 0], turno: 0.2 };
  return [
    // El canal que hay que llenar, de 0 a 8, y lo que ya se ha esperado.
    caja('canal', 'primera/espera', [enX(4), SUELO, z], [8 * MS, 0.25, 2.2], 'papel', mas),
    caja(
      'esperado',
      'primera/espera',
      [enX(van / 2), SUELO + 0.25, z],
      [Math.max(0.05, van * MS), 0.5, 1.9],
      'cobre',
      {
        ...mas,
        luz: van > 0 ? 0.7 : 0,
        impresos: van > 0 ? [letra('esperar 8 ms', 1.3, [0, 0], { letra: 'interfaz' })] : [],
      },
    ),
    tarjeta(
      'respuesta',
      'primera/respuesta',
      [enX(8) + 4.6, SUELO, z],
      {
        renglones: [contestado ? 'hecho' : 'sin contestar'],
        cuerpo: 1.2,
        ancho: 8.4,
        fondo: 2.4,
        grosor: contestado ? 1 : 0.3,
        letra: 'interfaz',
      },
      { ...mas, luz: contestado ? 1 : 0 },
    ),
  ];
}

/* — La hora de verdad, la llamada y quien lee ——————————————————————————————————— */

const aguja = ({ hora }: Estado): Solido =>
  caja('hora-de-verdad', null, [enX(hora), ENCIMA + 0.05, 0], [0.22, 0.5, 4], 'dato', { luz: 1 });

function lectura({ segundaMarca }: Estado): readonly Solido[] {
  const mas: Mas = { aparte: [0, 2, 0], turno: 0.8 };
  return [
    caja('vidrio', 'lectura', [enX(10), ENCIMA, 0], [0.2, 4.6, 5.4], 'vidrio', {
      ...mas,
      luz: segundaMarca ? 0.3 : 0,
    }),
    tarjeta(
      'quien-lee',
      'lectura',
      [enX(10), ENCIMA + 4.6, 0],
      { renglones: ['leer a las 10'], cuerpo: 1.2, ancho: 9.4, fondo: 2.2, grosor: 0.4, letra: 'interfaz' },
      mas,
    ),
  ];
}

/** Alguien ve la transferencia y llama a Bogotá. Las máquinas no se han dicho nada. */
const llamada = ({ bogota }: Estado): readonly Solido[] =>
  flecha(
    'llamada',
    'primera/respuesta',
    [enX(8) + 8.4, SUELO + 1, -CARRIL.espera],
    [enX(13), ENCIMA + 0.9, CARRIL.calibre],
    { tendida: bogota !== null, arco: 5, radio: 0.13 },
    { aparte: [0, 2, 0], turno: 0.7 },
  );

const solidos = (estado: Estado): readonly Solido[] => [
  ...ciudad(MADRID),
  ...ciudad(BOGOTA),
  ...regla(),
  aguja(estado),
  ...calibre(MADRID, estado.madrid),
  ...calibre(BOGOTA, estado.bogota),
  ...marca(MADRID, 5, estado.marcada),
  ...marca(BOGOTA, 14, estado.segundaMarca),
  ...espera(estado),
  ...lectura(estado),
  ...llamada(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidos(REPOSO), { grados: -10, altura: 46 }).pose;

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
