/**
 * Cada hilo es un muelle, y entre los dos no hay suelo. Dentro de un muelle se anda sin más, que es estar secuenciado.
 * Para pasar al otro hace falta la pasarela que une los dos avisos, y esa solo está si uno es `release` y el otro
 * `acquire`. La bola encendida es el camino: hasta donde llega, lo de antes se ve.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const PARADAS = ['prepara/dato', 'prepara/aviso', 'recoge/aviso', 'recoge/dato'] as const;
type Parada = (typeof PARADAS)[number];

export interface Estado {
  /** Hasta dónde ha llegado la bola. `null` si no ha empezado a andar. */
  readonly bola: Parada | null;
  /** Con `relaxed` no hay pasarela. */
  readonly pasarela: boolean;
  /** Lo que ha hecho ya cada uno, contado en paradas. */
  readonly hechas: 0 | 1 | 2 | 3 | 4;
  readonly enciende?: Parada | 'secuenciado' | 'sincroniza' | 'camino' | 'choque';
}

export const REPOSO: Estado = { bola: 'prepara/dato', pasarela: true, hechas: 4 };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'con-camino': [
    { bola: 'prepara/dato', pasarela: true, hechas: 1, enciende: 'prepara/dato' },
    { bola: 'prepara/aviso', pasarela: true, hechas: 2, enciende: 'secuenciado' },
    { bola: 'recoge/aviso', pasarela: true, hechas: 3, enciende: 'sincroniza' },
    { bola: 'recoge/dato', pasarela: true, hechas: 4, enciende: 'recoge/dato' },
    { bola: 'recoge/dato', pasarela: true, hechas: 4, enciende: 'camino' },
  ],
  'sin-camino': [
    { bola: 'prepara/aviso', pasarela: false, hechas: 2, enciende: 'prepara/aviso' },
    { bola: 'prepara/aviso', pasarela: false, hechas: 3, enciende: 'recoge/aviso' },
    { bola: 'prepara/aviso', pasarela: false, hechas: 3, enciende: 'sincroniza' },
    { bola: 'prepara/aviso', pasarela: false, hechas: 4, enciende: 'choque' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const ALTO = 2.4;
const ANCHO = 32;
const FONDO = 5.4;
/** El centro de cada muelle. Entre los dos quedan cinco de hueco. */
const Z = { prepara: -5.2, recoge: 5.2 } as const;
const SITIOS: Readonly<Record<Parada, V3>> = {
  'prepara/dato': [-10, ALTO, Z.prepara],
  'prepara/aviso': [2, ALTO, Z.prepara],
  'recoge/aviso': [2, ALTO, Z.recoge],
  'recoge/dato': [12, ALTO, Z.recoge],
};
const DICE: Readonly<Record<Parada, readonly [string, string]>> = {
  'prepara/dato': ['escribe', 'dato = 42'],
  'prepara/aviso': ['avisa', 'release'],
  'recoge/aviso': ['lo ve', 'acquire'],
  'recoge/dato': ['lee', 'dato: 42'],
};
const CARTEL = { ancho: 8.4, fondo: 3.4, grueso: 0.35 } as const;

function muelle(quien: 'prepara' | 'recoge', numero: 1 | 2): readonly Solido[] {
  const mas = { aparte: [0, 0, quien === 'prepara' ? -1.6 : 1.6], turno: 0.4 } as const;
  return [
    caja(`muelle-${quien}`, quien, [0, 0, Z[quien]], [ANCHO, ALTO, FONDO], 'carton', mas),
    caja(`nombre-${quien}`, quien, [-ANCHO / 2 - 3, 0, Z[quien]], [5.8, ALTO, FONDO], 'papel', {
      ...mas,
      impresos: [letra('hilo', 1.6, [0, -0.9], { letra: 'interfaz' }), letra(String(numero), 2, [0, 1.1])],
    }),
  ];
}

function carteles({ pasarela, hechas, enciende }: Estado): readonly Solido[] {
  return PARADAS.map((parada, i) => {
    const [x, y, z] = SITIOS[parada];
    const [que, como] = DICE[parada];
    const suelto = !pasarela && (parada === 'prepara/aviso' || parada === 'recoge/aviso');
    const chocan = enciende === 'choque' && (i === 0 || i === 3);
    // Sin camino, lo que se lea puede ser cualquier cosa.
    const texto = suelto ? 'relaxed' : !pasarela && i === 3 ? 'dato: ?' : como;
    return caja(`cartel-${parada}`, parada, [x, y, z], [CARTEL.ancho, CARTEL.grueso, CARTEL.fondo], 'papel', {
      luz: enciende === parada || chocan ? 1 : 0,
      tono: i < hechas ? 0 : -0.3,
      impresos: [letra(que, 1.4, [0, -0.78], { letra: 'interfaz' }), letra(texto, 1.4, [0, 0.78])],
      aparte: [0, 2, z < 0 ? -1.6 : 1.6],
      turno: 0.2,
    });
  });
}

/** Las de dentro de cada hilo: del dato al aviso y del aviso al dato. */
function secuenciado({ enciende, hechas }: Estado): readonly Solido[] {
  const luz = enciende === 'secuenciado' || enciende === 'camino' ? 1 : 0;
  const entre = (id: string, de: Parada, a: Parada, desde: number): readonly Solido[] => {
    const [x0, y0, z0] = SITIOS[de];
    const [x1, y1, z1] = SITIOS[a];
    return flecha(
      id,
      'secuenciado',
      [x0 + CARTEL.ancho / 2 + 0.1, y0 + 0.25, z0],
      [x1 - CARTEL.ancho / 2 - 0.3, y1 + 0.25, z1],
      { tendida: hechas >= desde, arco: 0.2, radio: 0.16 },
      { luz, aparte: [0, 2, z0 < 0 ? -1.6 : 1.6], turno: 0.2 },
    );
  };
  return [
    ...entre('primera', 'prepara/dato', 'prepara/aviso', 2),
    ...entre('tercera', 'recoge/aviso', 'recoge/dato', 4),
  ];
}

/** Tres tablones de un muelle a otro. Sin la pareja de `release` y `acquire` están caídos en el hueco. */
function pasarela({ pasarela: puesta, enciende }: Estado): readonly Solido[] {
  const luz = enciende === 'sincroniza' || enciende === 'camino' ? 1 : 0;
  const [x] = SITIOS['prepara/aviso'];
  const largo = Z.recoge - Z.prepara - CARTEL.fondo + 0.4;
  const tablones = [-1, 0, 1].map((cual) =>
    caja(
      `tablon-${String(cual + 2)}`,
      'sincroniza',
      puesta ? [x + cual * 1.5, ALTO + 0.02, 0] : [x + cual * 2.4 + 1, 0.1 + (cual + 1) * 0.3, cual * 0.7],
      [1.4, 0.3, puesta ? largo : 4.4],
      'cobre',
      {
        giro: puesta ? [0, 0, 0] : [0, 34 * cual + 20, 6 * cual],
        tono: cual === 0 ? 0 : -0.15,
        luz: puesta ? luz : luz * 0.7,
        // Menos que los carteles, o les taparía las letras.
        aparte: puesta ? [0, 1.6, 0.9] : [0, 0.6, 0],
        turno: 0,
      },
    ),
  );
  return tablones;
}

/** Los dos tocan la misma variable, y uno escribe en ella. */
function choque({ enciende, pasarela: puesta }: Estado): readonly Solido[] {
  const luz = enciende === 'choque' ? 1 : 0;
  const [x0] = SITIOS['prepara/dato'];
  const [x1] = SITIOS['recoge/dato'];
  const en: V3 = [(x0 + x1) / 2 - 9.6, 0, -0.9];
  const mas = { luz, aparte: [0, 0, 0], turno: 0.8 } as const;
  const cable = (id: string, de: V3, a: V3): Solido => ({
    id,
    pieza: 'choque',
    forma: 'hilo',
    en: de,
    hasta: a,
    radio: puesta ? 0.08 : 0.14,
    arco: 0,
    material: 'tungsteno',
    ...mas,
  });
  return [
    tarjeta(
      'la-variable',
      'choque',
      en,
      { renglones: ['dato'], cuerpo: 1.3, ancho: 6, fondo: 2.6, grosor: 0.8, material: 'estaño' },
      mas,
    ),
    cable('la-escribe', [x0, ALTO, Z.prepara + FONDO / 2 + 0.05], [en[0] - 1, 0.8, en[2] - 0.9]),
    cable('la-lee', [x1 + 3, ALTO, Z.recoge - FONDO / 2 - 0.05], [en[0] + 3, 0.6, en[2] + 0.3]),
  ];
}

/** Un raíl por todo el recorrido, y la bola que va por él. De un muelle a otro va por encima de los tablones. */
function camino({ bola, enciende, pasarela: puesta }: Estado): readonly Solido[] {
  const luz = enciende === 'camino' ? 1 : 0;
  const [xDe] = SITIOS['prepara/dato'];
  const [cruce] = SITIOS['prepara/aviso'];
  const [xHasta] = SITIOS['recoge/dato'];
  const borde = CARTEL.fondo / 2 + 0.45;
  const [atras, delante] = [Z.prepara + borde, Z.recoge - borde];
  // Con la pasarela puesta, los raíles llegan hasta ella. Sin ella, la bola se queda al final del primero.
  const junta = puesta ? 2.35 : -3.8;
  const mas: Mas = { luz, aparte: [0, 1, 0], turno: 0.6 };
  const rail = (id: string, x0: number, x1: number, z: number): Solido =>
    caja(id, 'camino', [(x0 + x1) / 2, ALTO, z], [x1 - x0, 0.14, 0.5], 'oro', mas);
  const donde: Readonly<Record<Parada, V3>> = {
    'prepara/dato': [xDe - 4.2, ALTO + 0.14, atras],
    'prepara/aviso': puesta ? [cruce, ALTO + 0.46, atras + 1.5] : [cruce + 3.6, ALTO + 0.14, atras],
    'recoge/aviso': [cruce, ALTO + 0.46, delante - 0.6],
    'recoge/dato': [xHasta + 4, ALTO + 0.14, delante],
  };
  return [
    rail('rail-1', xDe - 4.4, cruce - junta, atras),
    rail('rail-3', cruce + Math.max(junta, 0), xHasta + 4.2, delante),
    ...(puesta
      ? [
          caja(
            'rail-2',
            'camino',
            [cruce, ALTO + 0.32, (atras + delante) / 2],
            [0.5, 0.14, delante - atras + 0.5],
            'oro',
            { ...mas, aparte: [0, 2.8, 0.9] },
          ),
        ]
      : []),
    ...(bola === null
      ? []
      : [
          {
            id: 'bola',
            pieza: 'camino',
            forma: 'esfera' as const,
            en: donde[bola],
            mide: [1.3, 1.3, 1.3] as const,
            material: 'dato' as const,
            ...mas,
            luz: 1,
          },
        ]),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...muelle('prepara', 1),
  ...muelle('recoge', 2),
  ...carteles(estado),
  ...secuenciado(estado),
  ...pasarela(estado),
  ...choque(estado),
  ...camino(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -10, altura: 42 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
