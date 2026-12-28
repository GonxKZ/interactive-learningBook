/**
 * Una regla de milisegundos entre dos orillas, la de Madrid al fondo y la de Bogotá delante, con un pie de rey en cada
 * una. Entre las dos mordazas cae la hora de verdad, que es la ventana que corre por la regla. La marca es una clavija:
 * Madrid no contesta hasta que la mordaza de atrás ha llegado a la suya, y el canal del fondo mide lo mismo que se abren
 * las mordazas, que es lo que hay que esperar. Quien lee es el listón de delante, que se acaba en el 10.
 *
 * Las marcas y las esperas son las que da `confirma`, de `ejemplos/transacciones-distribuidas/relojes`, con un reloj que
 * va lo que se dice en cada caso.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Lo que contesta un reloj: la hora más temprana y la más tardía que puede ser. */
type Intervalo = readonly [temprana: number, tardia: number];

/** Lo que se equivoca un reloj como mucho, hacia cada lado. */
const MARGEN = 4;
const pregunta = (hora: number, adelanta: number, margen = MARGEN): Intervalo => [
  hora + adelanta - margen,
  hora + adelanta + margen,
];

export interface Estado {
  /** La hora de verdad, en milisegundos. */
  readonly hora: number;
  readonly madrid: Intervalo;
  /** Lo que se equivoca como mucho el reloj de Madrid, si no son 4 ms. Se espera el doble. */
  readonly margen?: number;
  /** Se apaga la máquina que confirmaba, y luego sigue con ello otra de las que tienen copia. */
  readonly madridEsta?: 'apagada' | 'en otra copia';
  /** `null`, si en Bogotá todavía no ha pasado nada. */
  readonly bogota: Intervalo | null;
  readonly marcas: Readonly<Record<'primera' | 'segunda', number | null>>;
  /** Cuánto se ha esperado, o `null` si no se piensa esperar. */
  readonly espera: number | null;
  readonly contestado: boolean;
  /** Lo que está pasando, que es lo que se enciende. */
  readonly ahora: 'espera' | 'respuesta' | 'llamada' | null;
  /** Quién ve cada marca, si es que alguien está leyendo. */
  readonly lee: { readonly primera?: boolean; readonly segunda?: boolean } | null;
}

/** Los dos relojes van adelantados un milisegundo, y ninguna de las dos máquinas lo sabe. */
const ANTES: Estado = {
  hora: 0,
  madrid: pregunta(0, 1),
  bogota: null,
  marcas: { primera: null, segunda: null },
  espera: 0,
  contestado: false,
  ahora: null,
  lee: null,
};
const MARCADA: Estado = { ...ANTES, marcas: { primera: 5, segunda: null } };
const ESPERADO: Estado = { ...MARCADA, hora: 8, madrid: pregunta(8, 1), espera: 8, ahora: 'espera' };
const CONTESTADO: Estado = { ...ESPERADO, contestado: true, ahora: 'respuesta' };
const LLAMAN: Estado = { ...CONTESTADO, ahora: 'llamada' };
const EN_BOGOTA: Estado = { ...LLAMAN, hora: 9, bogota: pregunta(9, 1), ahora: null };
const HECHAS: Estado = { ...EN_BOGOTA, marcas: { primera: 5, segunda: 14 } };
/** En el papel, el pie de rey de Madrid está donde puso su marca. */
export const REPOSO: Estado = { ...HECHAS, madrid: ANTES.madrid };

const SIN_ESPERAR: Estado = { ...MARCADA, espera: null, contestado: true, ahora: 'respuesta' };
/** Y si el reloj de Bogotá fuera un milisegundo atrasado, que también cabe en el margen. */
const DEMASIADO_PRONTO: Estado = { ...SIN_ESPERAR, hora: 1, bogota: pregunta(1, -1), ahora: null };
const AL_REVES: Estado = { ...DEMASIADO_PRONTO, marcas: { primera: 5, segunda: 4 } };

/** Bogotá empieza otra cuando Madrid todavía no ha contestado. */
const A_LA_VEZ: Estado = { ...MARCADA, hora: 1, madrid: pregunta(1, 1), espera: 1, ahora: 'espera' };
const EMPIEZA_LA_OTRA: Estado = { ...A_LA_VEZ, bogota: pregunta(1, -1), ahora: null };

const A_MEDIAS: Estado = { ...MARCADA, hora: 4, madrid: pregunta(4, 1), espera: 4 };
/** Pasan segundos hasta que otra copia se hace cargo, y la hora se sale de la regla. */
const OTRA_COPIA: Estado = {
  ...MARCADA,
  hora: 17.5,
  espera: null,
  contestado: true,
  madridEsta: 'en otra copia',
  ahora: 'respuesta',
};

/** El reloj de Bogotá va nueve milisegundos atrasado y sigue diciendo que como mucho son cuatro. */
const ESTROPEADO: Estado = { ...CONTESTADO, hora: 9, bogota: pregunta(9, -9), ahora: null };

/** Recién puesto en hora el margen es de 1 ms, y crece 0,2 cada segundo: a los 15 son 4, y a los 20, 5. */
function conMargen(margen: number, adelanta: number): Estado {
  const madrid = pregunta(0, adelanta, margen);
  return { ...ANTES, madrid, margen, marcas: { primera: madrid[1], segunda: null } };
}

/** Con la regla de Madrid, la segunda se contesta en el 17. Quien lee llega después, y ya no cabe en la regla. */
const PIDE: Estado = { ...REPOSO, hora: 17.5, lee: {} };

export const estadoDelPaso = pasosDe({
  'el-orden': [ANTES, MARCADA, ESPERADO, CONTESTADO, LLAMAN, EN_BOGOTA, HECHAS],
  'sin-esperar': [SIN_ESPERAR, DEMASIADO_PRONTO, AL_REVES],
  leer: [PIDE, { ...PIDE, lee: { primera: true } }, { ...PIDE, lee: { primera: true, segunda: false } }],
  'crece-el-margen': [conMargen(1, 0), conMargen(4, 1), conMargen(5, 1)],
  'a-la-vez': [A_LA_VEZ, EMPIEZA_LA_OTRA, { ...EMPIEZA_LA_OTRA, marcas: { primera: 5, segunda: 4 } }],
  'se-apaga-madrid': [{ ...A_MEDIAS, madridEsta: 'apagada' }, OTRA_COPIA],
  'reloj-estropeado': [CONTESTADO, ESTROPEADO, { ...ESTROPEADO, marcas: { primera: 5, segunda: 4 } }],
  'leer-antes-de-tiempo': [
    { ...A_MEDIAS, lee: {} },
    { ...PIDE, lee: { primera: true, segunda: false } },
  ],
}) satisfies EstadoDelPaso<Estado>;

/* — La regla ————————————————————————————————————————————————————————————————— */

const PRIMERO = -4;
const ULTIMO = 15;
/** Lo que ocupa un milisegundo. */
const MS = 2;
const enX = (ms: number): number => (ms - (PRIMERO + ULTIMO) / 2) * MS;
/** De un borde a otro de la regla y de las dos orillas. */
const LARGO = (ULTIMO - PRIMERO) * MS + 3.2;
const BORDE = LARGO / 2;
const ENCIMA = 1.2;
const signo = (ms: number): string => String(ms).replace('-', '−');

function regla({ hora, marcas, lee }: Estado): readonly Solido[] {
  const ms = Array.from({ length: ULTIMO - PRIMERO + 1 }, (_, i) => PRIMERO + i);
  // Debajo de una clavija no se escribe: el número lo lleva ella.
  const escritos = ms.filter((uno) => uno !== marcas.primera && uno !== marcas.segunda);
  const ventana: Mas = { luz: lee === null ? 1 : 0 };
  return [
    caja('regla', 'hora', [0, 0, 0], [LARGO, ENCIMA, 4.4], 'papel', {
      impresos: escritos.map((uno) => letra(signo(uno), 1.3, [enX(uno), 0], { letra: 'interfaz' })),
    }),
    ...[-1, 1].flatMap((lado): readonly Solido[] => [
      {
        id: `rayas-${lado === 1 ? 'delante' : 'detras'}`,
        pieza: 'hora',
        forma: 'caja',
        en: [enX(PRIMERO), ENCIMA, lado * 1.8],
        mide: [0.12, 0.05, 0.7],
        material: 'tungsteno',
        copias: { cuantas: [ms.length, 1, 1], paso: [MS, 0, 0] },
      },
      // La ventana de una regla de cálculo: rodea el número sin taparlo.
      caja(
        `ventana-${lado === 1 ? 'delante' : 'detras'}`,
        'hora',
        [enX(hora), 0, lado * 2.4],
        [2.1, ENCIMA + 0.35, 0.36],
        'dato',
        ventana,
      ),
      caja(
        `ventana-${lado === 1 ? 'derecha' : 'izquierda'}`,
        'hora',
        [enX(hora) + lado * 0.97, ENCIMA + 0.05, 0],
        [0.16, 0.3, 4.6],
        'dato',
        ventana,
      ),
    ]),
  ];
}

/* — Las dos orillas ——————————————————————————————————————————————————————————— */

interface Orilla {
  readonly pieza: 'primera' | 'segunda';
  /** Hacia dónde queda: −1 al fondo, 1 delante. */
  readonly hacia: -1 | 1;
  /** Desde el centro de la regla: dónde empieza y dónde acaba, por dónde corre el pie de rey y dónde va lo demás. */
  readonly desde: number;
  readonly hasta: number;
  readonly calibre: number;
  readonly fondo: number;
  /** Dónde espera la clavija a que haya marca. */
  readonly clavija: V3;
  /** Dónde se guarda el pie de rey hasta que se pregunta la hora: cerrado y sin tocar la regla. */
  readonly guardado: { readonly en: number; readonly atras: number };
}
const SUELO = 0.5;
const MADRID: Orilla = {
  pieza: 'primera',
  hacia: -1,
  desde: 2.95,
  hasta: 10.8,
  calibre: 4.25,
  fondo: 8.55,
  clavija: [enX(5) + 2.4, SUELO, -4.4],
  guardado: { en: 0, atras: 0 },
};
const BOGOTA: Orilla = {
  pieza: 'segunda',
  hacia: 1,
  desde: 4.65,
  hasta: 10.2,
  calibre: 5.95,
  fondo: 8.6,
  clavija: [-6.4, SUELO, 8.6],
  guardado: { en: 6, atras: 3.2 },
};
/** Al separarse, cada orilla se va con todo lo que lleva encima. */
const seAparta = ({ hacia }: Orilla): Mas => ({ aparte: [0, 0, hacia * 3], turno: 0.7 });

const orilla = (una: Orilla): Solido =>
  caja(
    `orilla-${una.pieza}`,
    una.pieza,
    [0, 0, (una.hacia * (una.desde + una.hasta)) / 2],
    [LARGO, SUELO, una.hasta - una.desde],
    una.hacia === 1 ? 'laca' : 'carton',
    seAparta(una),
  );

/** Lo que está apagado se queda sin color. */
const sinColor = (apagada: boolean) =>
  apagada ? ({ material: 'carton', tono: -0.3 } as const) : ({ material: 'papel', tono: 0 } as const);

function nombre(una: Orilla, renglones: readonly string[], ancho: number, apagada = false): Solido {
  const { material, tono } = sinColor(apagada);
  return tarjeta(
    `nombre-${una.pieza}`,
    una.pieza,
    [-BORDE + 0.5 + ancho / 2, SUELO, una.hacia * una.fondo],
    { renglones, cuerpo: 1.4, ancho, grosor: 0.4, material, letra: 'interfaz' },
    { ...seAparta(una), tono },
  );
}
const QUIEN_EN_MADRID = {
  sigue: ['Madrid', 'transfiere'],
  apagada: ['Madrid', 'apagada'],
  'en otra copia': ['otra copia', 'contesta'],
} as const;

/** Lo que tiene que medir la barra para que quepa «de −3 a 5» sin que las mordazas lo tapen. */
const CABE_ENTERO = 8;

/** El pie de rey: dos mordazas que llegan a la regla y la barra que las une, con lo que contesta el reloj. */
function calibre(una: Orilla, intervalo: Intervalo | null, apagada = false): readonly Solido[] {
  const { pieza, hacia, guardado } = una;
  const suya = `${pieza}/intervalo`;
  const material = apagada ? 'carton' : 'aluminio';
  const mas: Mas = { aparte: [0, 1.2, hacia * 0.4], turno: 0.3, tono: apagada ? -0.3 : 0 };
  const [temprana, tardia] = intervalo ?? [guardado.en, guardado.en + 0.5];
  const atras = intervalo === null ? guardado.atras : 0;
  // Las de delante se quedan algo más lejos: vistas desde aquí taparían el número por debajo.
  const [punta, cola] = [(hacia === 1 ? 1.6 : 0.95) + atras, una.calibre + 1 + atras];
  const dice = `${signo(temprana)} a ${signo(tardia)}`;
  // Con un milisegundo de margen las mordazas están tan juntas que solo caben los dos números.
  const rotulo =
    (tardia - temprana) * MS < CABE_ENTERO
      ? letra(dice, 0.85, [0, 0], { letra: 'interfaz' })
      : letra(`de ${dice}`, 1.4, [0, 0], { letra: 'interfaz' });
  return [
    ...([temprana, tardia] as const).map((ms, i) =>
      caja(
        `mordaza-${i === 0 ? 'temprana' : 'tardia'}-${pieza}`,
        suya,
        [enX(ms), ENCIMA + 0.05, (hacia * (punta + cola)) / 2],
        [0.4, 0.75, cola - punta],
        material,
        mas,
      ),
    ),
    caja(
      `barra-${pieza}`,
      suya,
      [enX((temprana + tardia) / 2), SUELO, hacia * (una.calibre + atras)],
      [(tardia - temprana) * MS, 0.95, 2],
      material,
      {
        ...mas,
        impresos: intervalo === null ? [] : [rotulo],
      },
    ),
  ];
}

/** Si alguien lee, solo queda encendida la que ve, y a media luz la que aún no ha mirado. */
function luzDeLaMarca(ms: number | null, lee: Estado['lee'], pieza: Orilla['pieza']): number {
  if (ms === null) return 0;
  if (lee === null) return 1;
  const seVe = lee[pieza];
  return seVe === undefined ? 0.2 : Number(seVe);
}

/** Una clavija con su número en la cabeza. Hasta que hay marca espera en su orilla, sin nada escrito. */
function marca({ marcas, lee }: Estado, { pieza, clavija }: Orilla): readonly Solido[] {
  const suya = `${pieza}/marca`;
  const ms = marcas[pieza];
  const [x, y, z] = ms === null ? clavija : [enX(ms), ENCIMA, 0];
  // La que se ve se levanta, y la que no se queda hundida.
  const seVe = lee?.[pieza];
  const alto = seVe === undefined ? 0.2 : seVe ? 0.9 : 0.05;
  const mas: Mas = { luz: luzDeLaMarca(ms, lee, pieza), aparte: [0, 3.4, 0], turno: 0 };
  return [
    {
      id: `clavija-${pieza}`,
      pieza: suya,
      forma: 'cilindro',
      en: [x, y, z],
      mide: [0.8, alto, 0.8],
      material: 'cobre',
      ...mas,
    },
    {
      id: `cabeza-${pieza}`,
      pieza: suya,
      forma: 'cilindro',
      en: [x, y + alto, z],
      mide: [1.76, 0.4, 1.76],
      material: 'papel',
      impresos: ms === null ? [] : [letra(signo(ms), 1.35, [0, 0], { letra: 'interfaz' })],
      ...mas,
    },
  ];
}

/* — Lo que hay al fondo de Madrid: la espera y la respuesta ——————————————————————— */

/** Lo que pone en el canal: lo que hay que esperar o, a medias, lo que falta. Se escribe donde aún no se ha llegado. */
function rotuloDelCanal(van: number | null, total: number): string {
  if (van === null) return 'sin esperar';
  if (van > 0) return `quedan ${String(total - van)}`;
  return total < MARGEN ? `${String(total)} ms` : `esperar ${String(total)} ms`;
}

function espera({ espera: van, contestado, ahora, margen = MARGEN }: Estado): readonly Solido[] {
  const z = -MADRID.fondo;
  const mas = seAparta(MADRID);
  const [ancho, grueso] = [5.8, 0.7];
  const total = 2 * margen;
  const lleva = van ?? 0;
  const desde = MADRID.desde + 0.1;
  const rotulo = (texto: string, corrido = 0) =>
    letra(texto, 1.4, [corrido, 0], { letra: 'interfaz', tinta: 'claro' });
  return [
    // El canal mide lo que hay que esperar, a la escala de la regla y enfrente de los mismos números.
    caja('canal', 'primera/espera', [enX(total / 2), SUELO, z], [total * MS, 0.35, 2.8], 'resina', {
      ...mas,
      impresos: lleva < total ? [rotulo(rotuloDelCanal(van, total), (lleva * MS) / 2)] : [],
    }),
    ...(
      [
        ['principio', 0],
        ['final', total],
      ] as const
    ).map(([cual, ms]) =>
      caja(
        `linea-del-${cual}`,
        'primera/espera',
        [enX(ms), SUELO, (z + 1.4 - desde) / 2],
        [0.14, 0.06, -(z + 1.4) - desde],
        'cobre',
        mas,
      ),
    ),
    caja(
      'esperado',
      'primera/espera',
      [enX(lleva / 2), SUELO + (lleva > 0 ? 0.35 : 0.1), z],
      // Sin haber esperado nada se queda dentro del canal, donde no se ve.
      [Math.max(0.1, lleva * MS), lleva > 0 ? 0.5 : 0.05, 2.3],
      'papel',
      {
        ...mas,
        luz: ahora === 'espera' ? 1 : 0,
        // En menos de 2 ms no cabe lo que se lleva esperado.
        impresos:
          lleva < 2
            ? []
            : [
                letra(lleva < total ? `${String(lleva)} ms` : `esperar ${String(total)} ms`, 1.4, [0, 0], {
                  letra: 'interfaz',
                }),
              ],
      },
    ),
    // Boca abajo hasta que se contesta.
    caja(
      'respuesta',
      'primera/respuesta',
      [enX(total) + 1 + ancho / 2, contestado ? SUELO : SUELO + grueso, z],
      [ancho, grueso, 3],
      'papel',
      {
        ...mas,
        giro: [contestado ? 0 : 180, 0, 0],
        luz: ahora === 'respuesta' ? 1 : 0,
        impresos: [letra('hecho', 1.7, [0, 0], { letra: 'interfaz' })],
      },
    ),
  ];
}

/* — La llamada —————————————————————————————————————————————————————————————————— */

function llamada({ ahora }: Estado): readonly Solido[] {
  const x = BORDE - 2.6;
  const llaman = ahora === 'llamada';
  // Los dos teléfonos y su cable van siempre juntos.
  const mas: Mas = { aparte: [0, 2.6, 0], turno: 0.2 };
  const descuelga: Mas = { ...mas, luz: llaman ? 1 : 0 };
  const telefono = ({ pieza, hacia, fondo }: Orilla): readonly Solido[] => {
    const z = hacia * fondo;
    const y = SUELO + (llaman ? 2.4 : 1.15);
    return [
      caja(`telefono-${pieza}`, 'llamada', [x, SUELO, z], [2.7, 0.8, 2.6], 'resina', mas),
      {
        id: `disco-${pieza}`,
        pieza: 'llamada',
        forma: 'cilindro',
        en: [x, SUELO + 0.8, z + 0.5],
        mide: [1.4, 0.14, 1.4],
        material: 'papel',
        ...mas,
      },
      caja(`auricular-${pieza}`, 'llamada', [x, y, z - 0.75], [3.2, 0.45, 0.7], 'resina', descuelga),
      ...[-1, 1].map((lado) =>
        caja(
          `auricular-${pieza}-${lado === 1 ? 'derecha' : 'izquierda'}`,
          'llamada',
          [x + lado * 1.25, y - 0.35, z - 0.75],
          [0.75, 0.4, 0.85],
          'resina',
          descuelga,
        ),
      ),
    ];
  };
  return [
    ...telefono(MADRID),
    ...telefono(BOGOTA),
    {
      id: 'cable',
      pieza: 'llamada',
      forma: 'hilo',
      en: [x + 1.35, SUELO + 0.4, -MADRID.fondo],
      hasta: [x + 1.35, SUELO + 0.4, BOGOTA.fondo],
      radio: 0.13,
      arco: 3.4,
      material: 'cobre',
      ...descuelga,
    },
  ];
}

/* — Quien lee ——————————————————————————————————————————————————————————————————— */

/** Entre el 10, que entra, y el 11. */
const HASTA = 10.5;

/** Todo lo que hay a la izquierda de su tope entra en lo que lee. */
function lectura({ lee }: Estado): readonly Solido[] {
  const largo = enX(HASTA) + BORDE;
  const mas: Mas = { luz: lee === null ? 0 : 1, aparte: [0, 0, 0.6], turno: 0.5 };
  return [
    caja('liston', 'lectura', [enX(HASTA) - largo / 2, 0, 3.65], [largo, 0.8, 1.5], 'electrodo', {
      ...mas,
      // Donde no llega ninguna mordaza de Bogotá, que le pasan por encima.
      impresos: [letra('leer a la hora 10', 1.3, [largo / 2 - 21, 0], { letra: 'interfaz' })],
    }),
    caja('tope', 'lectura', [enX(HASTA) + 0.15, 0, 3.65], [0.4, 1.7, 1.5], 'cobre', mas),
    caja('corte', 'lectura', [enX(HASTA), ENCIMA, 0.3], [0.12, 0.06, 5], 'cobre', mas),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...regla(estado),
  orilla(MADRID),
  orilla(BOGOTA),
  nombre(MADRID, QUIEN_EN_MADRID[estado.madridEsta ?? 'sigue'], 7.8, estado.madridEsta === 'apagada'),
  nombre(BOGOTA, ['Bogotá retira'], 12),
  ...calibre(MADRID, estado.madrid, estado.madridEsta === 'apagada'),
  ...calibre(BOGOTA, estado.bogota),
  ...marca(estado, MADRID),
  ...marca(estado, BOGOTA),
  ...espera(estado),
  ...llamada(estado),
  ...lectura(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidos(REPOSO), { grados: -12, altura: 46 }).pose;

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
