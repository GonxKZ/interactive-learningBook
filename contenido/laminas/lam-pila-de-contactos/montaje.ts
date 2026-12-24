/**
 * Tres discos apilados, y de cada contacto sale una barra tan larga como lo que lleva empujado. El aro es a donde tiene
 * que llegar: 3, 2 y 1. A la izquierda, lo deprisa que baja cada disco. A la derecha, los golpes con los que acabó el
 * paso anterior, que en el segundo recorrido se van a su contacto antes de empezar.
 *
 * Las velocidades y los golpes los calcula `resolver`, que hace lo mismo que el programa del capítulo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, medidaDe, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Tres = readonly [abajo: number, medio: number, arriba: number];

/** Lo que baja cada disco, y lo que lleva empujado cada contacto, del suelo hacia arriba. */
interface Cuentas {
  readonly bajan: Tres;
  readonly golpes: Tres;
}

/** La gravedad de un paso le suma 1 a cada uno. Si hay golpes guardados, se aplican antes de la primera vuelta. */
function empezar({ bajan, golpes }: Cuentas): Cuentas {
  const [suelo, medio, arriba] = golpes;
  return {
    bajan: [bajan[0] + 1 - suelo + medio, bajan[1] + 1 - medio + arriba, bajan[2] + 1 - arriba],
    golpes,
  };
}

const CONTACTOS = ['suelo', 'medio', 'arriba'] as const;
type Contacto = (typeof CONTACTOS)[number];

/** El suelo para a su disco. Los otros dos contactos reparten el golpe entre los dos que se tocan. */
function resolver({ bajan, golpes }: Cuentas, cual: Contacto): Cuentas {
  const [abajo, medio, arriba] = bajan;
  const [enSuelo, enMedio, enArriba] = golpes;
  switch (cual) {
    case 'suelo': {
      const golpe = Math.max(-enSuelo, abajo);
      return { bajan: [abajo - golpe, medio, arriba], golpes: [enSuelo + golpe, enMedio, enArriba] };
    }
    case 'medio': {
      const golpe = Math.max(-enMedio, (medio - abajo) / 2);
      return { bajan: [abajo + golpe, medio - golpe, arriba], golpes: [enSuelo, enMedio + golpe, enArriba] };
    }
    case 'arriba': {
      const golpe = Math.max(-enArriba, (arriba - medio) / 2);
      return { bajan: [abajo, medio + golpe, arriba - golpe], golpes: [enSuelo, enMedio, enArriba + golpe] };
    }
  }
}
const vueltas = (desde: Cuentas, cuantas: number): Cuentas =>
  Array.from({ length: cuantas }, () => CONTACTOS)
    .flat()
    .reduce(resolver, desde);

const FRIO = empezar({ bajan: [0, 0, 0], golpes: [0, 0, 0] });
/** Cómo acaba ese paso con tres vueltas: lo que aún bajan los discos y los golpes que se guardan. */
const ACABA = vueltas(FRIO, 3);

export interface Estado extends Cuentas {
  readonly mira: Contacto | 'discos' | 'disco' | 'guardado' | 'todos' | null;
  /** Cuántos de los guardados han llegado ya a su contacto. */
  readonly puestos: number;
  /** Cómo se escriben los golpes: el último paso los redondea a centésimas, como el texto. */
  readonly decimales: 2 | 3;
}

const enFrio = (cuantos: number, mira: Estado['mira']): Estado => ({
  ...[...CONTACTOS, ...CONTACTOS].slice(0, cuantos).reduce(resolver, FRIO),
  mira,
  puestos: 0,
  decimales: 3,
});
/** El paso siguiente. Los golpes guardados se ponen de uno en uno, y ninguna vuelta los ha tocado todavía. */
const enCaliente = (puestos: number, mira: Estado['mira']): Estado => {
  const [suelo, medio, arriba] = ACABA.golpes;
  return {
    ...empezar({
      bajan: ACABA.bajan,
      golpes: [puestos > 0 ? suelo : 0, puestos > 1 ? medio : 0, puestos > 2 ? arriba : 0],
    }),
    mira,
    puestos,
    decimales: 3,
  };
};

export const REPOSO: Estado = enFrio(3, null);
export const estadoDelPaso = pasosDe<Estado>({
  'en-frio': [
    enFrio(0, 'discos'),
    enFrio(1, 'suelo'),
    enFrio(2, 'medio'),
    enFrio(3, 'arriba'),
    enFrio(3, 'disco'),
    enFrio(4, 'suelo'),
  ],
  'en-caliente': [
    enCaliente(0, 'guardado'),
    enCaliente(1, 'suelo'),
    enCaliente(2, 'medio'),
    enCaliente(3, 'arriba'),
    { ...vueltas(empezar(ACABA), 3), mira: 'todos', puestos: 3, decimales: 2 },
  ],
}) satisfies EstadoDelPaso<Estado>;

const escribir = (numero: number, decimales: number): string =>
  String(Number(numero.toFixed(decimales))).replace('.', ',');

/** Los discos, y entre uno y otro el sitio de su contacto. */
const ANCHO = 7;
const GRUESO = 1.6;
const ENTRE = 1.15;
const PISO = GRUESO + ENTRE;
const alto = (lugar: number): number => lugar * PISO;

/** Un golpe de 1, a lo largo. Las barras salen todas del mismo sitio, fuera del disco. */
const UNO = 3;
const CERO = 5.6;
const HOLGURA = 1.6;

/** Un letrero recostado que mira a quien lee. `en` es donde se apoya, que es su borde de abajo. */
const INCLINADO = 58;
const EN_RADIANES = (INCLINADO * Math.PI) / 180;
function cartel(id: string, pieza: string, en: V3, texto: string, cuerpo: number, mas: Mas = {}): Solido {
  const [ancho, fondo] = medidaDe({ renglones: [texto], cuerpo });
  const [x, y, z] = en;
  const centro: V3 = [x, y + (Math.sin(EN_RADIANES) * fondo) / 2, z - (Math.cos(EN_RADIANES) * fondo) / 2];
  return caja(id, pieza, centro, [ancho, 0.12, fondo], 'papel', {
    giro: [INCLINADO, 0, 0],
    impresos: [letra(texto, cuerpo)],
    ...mas,
  });
}

/** Lo de abajo va más cerca de quien mira. Así nada tapa a lo de debajo ni le hace sombra. */
const ESCALON = 1.5;
const delante = (lugar: number): number => (2 - lugar) * ESCALON;
const alSepararse = (lugar: number): Mas => ({ aparte: [0, lugar * 1.4, 0] });

/**
 * Lo que está en el aire se sostiene en una estaca clavada en la tabla. Dentro lleva otra que no se mueve: al despiezar,
 * se estira.
 */
const estaca = (id: string, pieza: string, [x, y, z]: V3, mas: Mas): readonly Solido[] =>
  [
    { id, radio: 0.09, ...mas },
    { id: `${id}/dentro`, radio: 0.07 },
  ].map((una) => ({
    ...una,
    pieza,
    forma: 'hilo',
    en: [x, 0, z],
    hasta: [x, y, z],
    material: 'electrodo',
    tono: -0.2,
  }));

const DISCOS = ['disco-abajo', 'disco-medio', 'disco-arriba'] as const;

/** Una pesa de fundición con su canto, y la flecha de lo que baja. */
function disco(lugar: 0 | 1 | 2, { bajan, mira }: Estado): readonly Solido[] {
  const pieza = DISCOS[lugar];
  const y = alto(lugar) + ENTRE;
  const z = delante(lugar) + 0.4;
  const baja = bajan[lugar];
  const redondo = (id: string, desde: number, ancho: number, grueso: number, tono: number): Solido => ({
    id: `${pieza}/${id}`,
    pieza,
    forma: 'cilindro',
    en: [0, y + desde, 0],
    mide: [ancho, grueso, ancho],
    material: 'tungsteno',
    tono,
    ...alSepararse(lugar),
  });
  const senalado = mira === 'discos' || (mira === 'disco' && lugar === 2);
  const enX = -ANCHO / 2 - 1;
  const desde = y + (baja < 0 ? 0.1 : GRUESO);
  return [
    redondo('cuerpo', 0.12, ANCHO, GRUESO - 0.24, -0.1),
    redondo('canto-de-abajo', 0, ANCHO - 0.5, 0.14, -0.3),
    redondo('canto-de-arriba', GRUESO - 0.14, ANCHO - 0.5, 0.14, 0.05),
    redondo('cubo', GRUESO - 0.02, 1.7, 0.1, -0.3),
    // Hacia abajo si baja, y hacia arriba si un golpe de más lo ha echado para arriba.
    ...flecha(
      `${pieza}/baja`,
      pieza,
      [enX, desde, z],
      [enX, desde - 1.6 * baja, z],
      { radio: 0.14, arco: 0, tendida: Math.abs(baja) > 0.01 },
      { luz: senalado ? 0.7 : 0, ...alSepararse(lugar) },
    ),
    ...estaca(`${pieza}/estaca`, pieza, [enX - 2.5, y + 0.9, z - 0.35], alSepararse(lugar)),
    cartel(
      `${pieza}/deprisa`,
      pieza,
      [enX - 2.5, y + 0.1, z + 0.3],
      escribir(baja, 3),
      0.95,
      alSepararse(lugar),
    ),
  ];
}

/** El contacto: la almohadilla entre los dos, la barra de lo que lleva empujado y el aro al que tiene que llegar. */
function contacto(lugar: 0 | 1 | 2, { golpes, mira, decimales }: Estado): readonly Solido[] {
  const cual = CONTACTOS[lugar];
  const pieza = `contacto-${cual}`;
  const golpe = golpes[lugar];
  const meta = 3 - lugar;
  const y = alto(lugar) + 0.14;
  const z = delante(lugar);
  const grueso = ENTRE - 0.3;
  const encendido = mira === cual || mira === 'todos';
  const largo = Math.max(golpe * UNO, 0.06);
  const aparte = alSepararse(lugar);
  const enMeta = CERO + meta * UNO;
  const barra = (id: string, donde: V3, mide: V3): Solido =>
    caja(`${pieza}/${id}`, pieza, donde, mide, 'laca', { tono: 0.35, ...aparte });
  return [
    {
      id: `${pieza}/almohadilla`,
      pieza,
      forma: 'cilindro',
      en: [0, alto(lugar) + 0.02, 0],
      mide: [3.4, ENTRE - 0.04, 3.4],
      material: 'resina',
      tono: 0.3,
      luz: encendido ? 0.45 : 0,
      ...aparte,
    },
    {
      id: `${pieza}/varilla`,
      pieza,
      forma: 'hilo',
      en: [1.2, y + grueso / 2, 0.6],
      hasta: [CERO, y + grueso / 2, z],
      radio: 0.16,
      material: 'aluminio',
      ...aparte,
    },
    caja(`${pieza}/tope`, pieza, [CERO - 0.14, y - 0.1, z], [0.28, grueso + 0.4, 1.9], 'aluminio', aparte),
    caja(`${pieza}/barra`, pieza, [CERO + largo / 2, y, z], [largo, grueso, 1.3], 'cobre', {
      luz: encendido ? 0.55 : 0,
      ...aparte,
    }),
    ...(lugar === 0 ? [] : estaca(`${pieza}/estaca`, pieza, [enMeta, y - 0.1, z], aparte)),
    barra('aro-abajo', [enMeta, y - 0.24, z], [0.22, 0.16, HOLGURA + 0.32]),
    barra('aro-arriba', [enMeta, y + grueso + 0.12, z], [0.22, 0.16, HOLGURA + 0.32]),
    barra('aro-detras', [enMeta, y - 0.24, z - HOLGURA / 2 - 0.08], [0.22, grueso + 0.52, 0.16]),
    barra('aro-delante', [enMeta, y - 0.24, z + HOLGURA / 2 + 0.08], [0.22, grueso + 0.52, 0.16]),
    cartel(`${pieza}/meta`, pieza, [enMeta + 1.15, y - 0.08, z + 0.9], String(meta), 0.95, aparte),
    cartel(
      `${pieza}/lleva`,
      pieza,
      [CERO + Math.max(largo / 2, 1.5), y + grueso + 0.06, z + 0.6],
      escribir(golpe, decimales),
      1,
      aparte,
    ),
  ];
}

const GRADA = CERO + 3 * UNO + 4.7;
/** Las tres fichas de lo guardado, en una grada: cada una a la altura de su contacto. */
function guardado({ mira, puestos }: Estado): readonly Solido[] {
  const fichas = ACABA.golpes.map((golpe, lugar) => {
    const id = `guardado/${String(lugar)}`;
    // Al llegar a su contacto se mete en la barra, que crece lo que ella dice.
    return lugar < puestos
      ? caja(id, 'lo-guardado', [CERO + 0.6, alto(lugar) + 0.35, delante(lugar)], [0.9, 0.1, 0.9], 'papel')
      : cartel(id, 'lo-guardado', [GRADA, alto(lugar) + 0.5, delante(lugar) + 0.7], escribir(golpe, 3), 1, {
          luz: mira === 'guardado' ? 0.4 : 0,
          ...alSepararse(lugar),
        });
  });
  const gradas = [0, 1, 2].map((lugar) =>
    caja(
      `guardado/grada-${String(lugar)}`,
      'lo-guardado',
      [GRADA, 0, delante(lugar)],
      [4.3, alto(lugar) + 0.46, ESCALON - 0.04],
      'electrodo',
      { tono: -0.2, ...alSepararse(lugar) },
    ),
  );
  return [...gradas, ...fichas];
}

const SUELO = 0.6;
const solidosDe = (estado: Estado): readonly Solido[] => [
  caja('suelo', 'suelo', [4.6, -SUELO, 0.6], [28.6, SUELO, 9.6], 'ceramica', { tono: -0.1 }),
  ...([0, 1, 2] as const).flatMap((lugar) => [...contacto(lugar, estado), ...disco(lugar, estado)]),
  ...guardado(estado),
];
const { pose } = conCamara(solidosDe(REPOSO), { grados: -12, altura: 28 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-1, pose, solidos: solidosDe(estado) });
