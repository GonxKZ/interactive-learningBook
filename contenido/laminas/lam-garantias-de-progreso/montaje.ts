/**
 * Cuatro cajas, una dentro de otra. La de fuera es la más larga, y cada una asoma por la izquierda un trozo que las de
 * dentro no tienen. En ese trozo están los mismos tres hilos, con lo que comparten delante. El que acaba levanta un cartel, y
 * el que se para está tumbado.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import {
  caja,
  carrete,
  conCamara,
  dePie,
  enCuesta,
  flecha,
  letra,
  pasosDe,
} from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const PROMESAS = [
  { id: 'cualquiera', nombre: ['cualquier', 'estructura'] },
  { id: 'cualquiera/sin-obstruccion', nombre: ['sin', 'obstrucción'] },
  { id: 'cualquiera/sin-obstruccion/sin-cerrojos', nombre: ['sin', 'cerrojos'] },
  { id: 'cualquiera/sin-obstruccion/sin-cerrojos/sin-esperas', nombre: ['sin', 'esperas'] },
] as const;
const HILOS = ['a', 'b', 'c'] as const;

/** Cómo le va a un hilo: se ha parado, tiene cogido el cerrojo, lo intenta otra vez o acaba. */
type Va = 'parado' | 'parado-con-el-cerrojo' | 'intenta' | 'acaba';
type Tres = readonly [a: Va, b: Va, c: Va];

export interface Estado {
  /** De la caja de fuera a la de dentro. */
  readonly cajas: readonly [Tres, Tres, Tres, Tres];
  /** La caja que se mira, contando desde la de fuera. */
  readonly mira: number | null;
}

const UNO_SE_PARA: Estado['cajas'] = [
  ['parado-con-el-cerrojo', 'intenta', 'intenta'],
  ['parado', 'parado', 'acaba'],
  ['parado', 'acaba', 'intenta'],
  ['parado', 'acaba', 'acaba'],
];
const NADIE_SE_PARA: Estado['cajas'] = [
  ['acaba', 'intenta', 'intenta'],
  ['intenta', 'intenta', 'intenta'],
  ['intenta', 'acaba', 'intenta'],
  ['acaba', 'acaba', 'acaba'],
];

export const REPOSO: Estado = { cajas: UNO_SE_PARA, mira: null };
const deFueraADentro = (cajas: Estado['cajas']): readonly Estado[] =>
  PROMESAS.map((_, mira) => ({ cajas, mira }));
export const estadoDelPaso = pasosDe<Estado>({
  'uno-se-para': deFueraADentro(UNO_SE_PARA),
  'nadie-se-para': deFueraADentro(NADIE_SE_PARA),
}) satisfies EstadoDelPaso<Estado>;

/* ---- Las medidas ---- */

/** Lo que asoma cada caja, y lo que se mete una dentro de otra por los demás lados. */
const ASOMA = 9.4;
const HOLGURA = 0.65;
const PARED = 0.25;
const CAJA = { alto: 0.95, fondo: 11.4 } as const;
const LARGO = PROMESAS.length * ASOMA + 1.2;
const DERECHA = LARGO / 2;
const ENTRE_HILOS = 2.95;
const CARRETE = { ancho: 2.4, alto: 1.7 } as const;
const CARTEL = { ancho: 2.8, alto: 1.4, sube: 2.3 } as const;
/** Desde el centro de la caja, a lo hondo. */
const Z = { carteles: -3.9, hilos: -1.7, letreros: 9.3 } as const;
/** Lo que sube cada caja al sacarlas. */
const SALE = 2.4;

const izquierdaDe = (cual: number): number => -LARGO / 2 + cual * ASOMA;
const sueloDe = (cual: number): number => (cual + 1) * PARED;
const centroDe = (cual: number): number => izquierdaDe(cual) + (ASOMA + 0.3) / 2;
/** Lo que comparten se apoya en cuesta contra la pared de delante, que en cada caja está un poco más atrás. */
const COMPARTEN = { ancho: 7.6, grueso: 0.5, fondo: 2 } as const;
const apoyoDe = (cual: number): number => CAJA.fondo / 2 - cual * HOLGURA - PARED - 0.8;

/* ---- Una caja ---- */

/** El suelo y las cuatro paredes. Está abierta por arriba. */
function lasParedes(
  cual: number,
  izquierda: number,
  derecha: number,
  pieza: string,
  mas: Mas,
): readonly Solido[] {
  const suelo = cual * PARED;
  const fondo = CAJA.fondo - 2 * cual * HOLGURA;
  const [ancho, centro] = [derecha - izquierda, (derecha + izquierda) / 2];
  const pared = (lado: string, en: V3, mide: V3): Solido =>
    caja(`${lado}-${String(cual)}`, pieza, en, mide, 'carton', { tono: 0.12 * cual - 0.2, ...mas });
  return [
    pared('suelo', [centro, suelo, 0], [ancho, PARED, fondo]),
    ...[-1, 1].flatMap((lado) => [
      pared(
        lado < 0 ? 'izquierda' : 'derecha',
        [centro + (lado * (ancho - PARED)) / 2, suelo + PARED, 0],
        [PARED, CAJA.alto, fondo],
      ),
      pared(
        lado < 0 ? 'atras' : 'delante',
        [centro, suelo + PARED, (lado * (fondo - PARED)) / 2],
        [ancho - 2 * PARED, CAJA.alto, PARED],
      ),
    ]),
  ];
}

function laCaja(estado: Estado, cual: number): readonly Solido[] {
  const { id, nombre } = PROMESAS[cual] ?? PROMESAS[0];
  const tres = estado.cajas[cual] ?? UNO_SE_PARA[0];
  const alMirarla = estado.mira === cual;
  const luzSi = (vale: boolean): number => (alMirarla && vale ? 1 : 0);
  const mas: Mas = { aparte: [0, cual * SALE, 0], turno: cual / PROMESAS.length };
  const izquierda = izquierdaDe(cual);
  const derecha = DERECHA - cual * HOLGURA;
  const x = centroDe(cual);
  const suelo = sueloDe(cual);
  const conCerrojo = cual === 0;
  return [
    ...lasParedes(cual, izquierda, derecha, id, mas),
    enCuesta(
      caja(
        `comparten-${String(cual)}`,
        id,
        [x, suelo + 0.4, apoyoDe(cual)],
        [COMPARTEN.ancho, COMPARTEN.grueso, COMPARTEN.fondo],
        conCerrojo ? 'oro' : 'resina',
        {
          impresos: [
            letra(conCerrojo ? 'cerrojo' : 'lo de todos', 1.25, [0, 0], {
              ...{ letra: 'interfaz', tinta: conCerrojo ? 'tinta' : 'claro' },
            }),
          ],
          ...mas,
        },
      ),
    ),
    ...HILOS.flatMap((hilo, lugar): readonly Solido[] => {
      const va = tres[lugar] ?? 'parado';
      const quieto = va === 'parado' || va === 'parado-con-el-cerrojo';
      const sitio: V3 = [x + (lugar - 1) * ENTRE_HILOS, suelo, Z.hilos];
      const suyo = `${hilo}-${String(cual)}`;
      // En la de fuera, solo llega quien tiene el cerrojo. Los demás se quedan a las puertas.
      const llega = !conCerrojo || va === 'parado-con-el-cerrojo' || va === 'acaba';
      const hasta: V3 = [
        x + (lugar - 1) * 2.5,
        suelo + (llega ? 1.75 : 2),
        apoyoDe(cual) - (llega ? 1.65 : 2.9),
      ];
      const acaba = va === 'acaba';
      return [
        ...carrete(
          suyo,
          id,
          hilo.toUpperCase(),
          sitio,
          { ...CARRETE, cuerpo: 1.75, tumbado: quieto },
          { ...(quieto && { tono: -0.3 }), luz: luzSi(acaba), ...mas },
        ),
        // Quien lo tiene cogido o lo intenta tiene un cordel hasta lo que comparten.
        ...(va === 'parado'
          ? []
          : flecha(
              `cordel-${suyo}`,
              id,
              [
                sitio[0] + (quieto ? 0.8 : 0),
                suelo + (quieto ? 0.5 : 1.2),
                Z.hilos + (quieto ? CARRETE.alto : CARRETE.ancho) / 2 - 0.1,
              ],
              hasta,
              { arco: 0.45, radio: 0.1 },
              { luz: luzSi(va === 'parado-con-el-cerrojo'), ...mas },
            )),
        // El cartel espera detrás del hilo, en el suelo, y sube cuando acaba.
        dePie(
          `cartel-${suyo}`,
          id,
          [sitio[0], suelo + (acaba ? CARTEL.sube : 0), Z.carteles],
          [CARTEL.ancho, acaba ? CARTEL.alto : 0.5, 0.2],
          'papel',
          {
            renglones: [acaba ? 'acaba' : ''],
            ...{ cuerpo: 1.2, letra: 'interfaz', echada: 20 },
            luz: luzSi(acaba),
            ...mas,
          },
        ),
        caja(
          `palo-${suyo}`,
          id,
          [sitio[0], suelo, Z.carteles - 0.35],
          [0.2, acaba ? CARTEL.sube + 0.4 : 0.3, 0.12],
          'aluminio',
          mas,
        ),
      ];
    }),
    dePie(`letrero-${String(cual)}`, id, [x - 0.15, 0, Z.letreros], [ASOMA - 0.3, 3.3, 0.3], 'papel', {
      renglones: nombre,
      ...{ cuerpo: 1.35, letra: 'interfaz', echada: 38 },
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => PROMESAS.flatMap((_, cual) => laCaja(estado, cual));

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 38 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
