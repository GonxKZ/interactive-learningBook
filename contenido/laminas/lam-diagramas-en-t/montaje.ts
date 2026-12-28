/**
 * Cuatro historias, cada una en su bandeja, hechas con las mismas fichas. Al compilar, la fuente encaja su pie en el
 * brazo izquierdo de quien la compila, y lo que sale nace pegado al derecho, con ese lenguaje en el pie. La fuente es
 * una sola ficha, y se cambia de sitio en cada compilación. Donde ha estado queda su hueco.
 *
 * Los lenguajes que ejecuta una máquina van en cartón, y los que escribe una persona, en papel. El cubo que llevan
 * algunas encima es lo que no debería estar ahí.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';
import { estadoDelPaso as delCaso, FICHAS, HISTORIAS, PUESTOS, REPOSO } from './casos.ts';
import type { Estado, Ficha, Historia, Lugar, Nota } from './casos.ts';

export { REPOSO };
export const estadoDelPaso = delCaso satisfies EstadoDelPaso<Estado>;

/* — Las fichas ——————————————————————————————————————————————————————————————————— */

const CLARO = 0.35;
const SUELO = 0.4;
const CUERPO = 1.7;
const DE_ROTULO = 1.6;
/** «Pascal» y «Fortran» no caben en su brazo con la letra de los demás. */
const cuerpoDe = (texto: string): number => {
  if (texto.length <= 5) return CUERPO;
  return texto.length === 6 ? 1.55 : 1.35;
};
/** Lo que mide cada brazo, y lo mismo el pie. */
const ANCHO = 4.7;
const FONDO = 2.3;
const GRUESO = 0.9;
/** Lo que se separa una ficha de otra. Los tres trozos de una misma van pegados. */
const AIRE = 0.36;

/** Los que se pueden ejecutar tal cual. */
const DE_MAQUINA: ReadonlySet<string> = new Set(['A', 'B', 'M', 'x86', 'ARM']);
const TROZOS = [
  ['de', -0.5, 0],
  ['a', 0.5, 0],
  ['en', 0, 1],
] as const;
/** El sitio y la medida de un trozo, con el aire solo por fuera de la T. */
const trozoDe = (
  cual: 'de' | 'a' | 'en',
  ancho: number,
): { readonly en: readonly [number, number]; readonly mide: readonly [number, number] } => {
  if (cual === 'en') return { en: [0, FONDO - AIRE / 2], mide: [ancho - AIRE, FONDO] };
  const lado = cual === 'de' ? -1 : 1;
  return { en: [(lado * (ancho - AIRE / 2)) / 2, 0], mide: [ancho - AIRE / 2, FONDO - AIRE] };
};

interface Bandeja {
  readonly rotulo: string;
  /** Su esquina de detrás, a la izquierda, y lo que mide en brazos y en renglones. */
  readonly esquina: readonly [x: number, z: number];
  readonly mide: readonly [columnas: number, renglones: number];
  /** Dónde va el rótulo: en un rincón que las fichas dejan libre. */
  readonly rotuloEn: Lugar;
}
const AL_LADO = 1.4;
const DELANTE = 1.4;
const DERECHA = 6.7 * ANCHO + AL_LADO;
const BANDEJAS: Readonly<Record<Historia, Bandeja>> = {
  mudanza: { rotulo: 'BCPL se muda', esquina: [0, 0], mide: [6.7, 4.2], rotuloEn: [5.35, 3.6] },
  caminos: {
    rotulo: 'dos caminos',
    esquina: [0, 4.2 * FONDO + DELANTE],
    mide: [6.7, 4.8],
    rotuloEn: [1.1, 4.3],
  },
  gcc: { rotulo: 'GCC, tres veces', esquina: [DERECHA, 0], mide: [8.2, 5.2], rotuloEn: [6.4, 4.5] },
  pascal: {
    rotulo: 'Pascal',
    esquina: [DERECHA + 3 * ANCHO, 5.2 * FONDO + DELANTE],
    mide: [5.2, 3.2],
    rotuloEn: [4.4, 2.6],
  },
};

type EnLaMesa = readonly [x: number, z: number];
const enLaMesa = (historia: Historia, [columna, renglon]: Lugar): EnLaMesa => {
  const [x, z] = BANDEJAS[historia].esquina;
  return [x + columna * ANCHO, z + renglon * FONDO];
};

const LO_QUE_CUELGA = 1.5;
/**
 * La chapa con la versión va en la punta del brazo izquierdo, y la letra del brazo se aparta. Todas son de la pieza de la
 * que se habla, para que en un teléfono quepan las dos que hay que comparar.
 */
const CHAPA = { ancho: 1.75, fondo: 1.5, letra: 1.35 } as const;
function ficha(
  historia: Historia,
  { id, lugar, ...dice }: Ficha,
  { mira }: Estado,
  mas: Mas,
): readonly Solido[] {
  const [x, z] = enLaMesa(historia, lugar);
  const pieza = dice.ajena === true ? null : `${historia}/${id}`;
  const suyo = `${historia}/${id}${dice.otra === true ? '-otra' : ''}`;
  const seAparta = { de: dice.version === undefined ? 0 : 0.8, a: dice.carga === true ? -0.6 : 0, en: 0 };
  return [
    ...TROZOS.map(([cual]) => {
      const { en, mide } = trozoDe(cual, ANCHO);
      return caja(
        `${suyo}/${cual}`,
        pieza,
        [x + en[0], SUELO, z + en[1]],
        [mide[0], GRUESO, mide[1]],
        DE_MAQUINA.has(dice[cual]) ? 'carton' : 'papel',
        {
          ...mas,
          // Con el cubo o la chapa encima, la letra se aparta.
          impresos: [letra(dice[cual], cuerpoDe(dice[cual]), [seAparta[cual], 0])],
        },
      );
    }),
    ...(dice.carga === true
      ? [
          caja(`${suyo}/carga`, pieza, [x + ANCHO - 0.8, SUELO + GRUESO, z], [0.95, 0.85, 0.95], 'papel', {
            ...mas,
            luz: 1,
          }),
        ]
      : []),
    ...(dice.version === undefined
      ? []
      : [
          caja(
            `${suyo}/version`,
            `${historia}/${mira ?? id}`,
            [x - ANCHO + AIRE + CHAPA.ancho / 2, SUELO + GRUESO, z],
            [CHAPA.ancho, 0.15, CHAPA.fondo],
            'papel',
            { ...mas, luz: 0.45, impresos: [letra(`v${String(dice.version)}`, CHAPA.letra)] },
          ),
        ]),
    ...(dice.cuelga === undefined
      ? []
      : [
          caja(
            `${suyo}/cuelga`,
            pieza,
            [x, SUELO, z + 1.5 * FONDO + LO_QUE_CUELGA / 2],
            [ANCHO - 2 * AIRE, 0.3, LO_QUE_CUELGA],
            'papel',
            { ...mas, luz: 0.45, impresos: [letra(dice.cuelga, 1.4)] },
          ),
        ]),
  ];
}

/* — Las bandejas ————————————————————————————————————————————————————————————————— */

const deAncho = (texto: string): number => texto.length * DE_ROTULO * 0.45 + 0.8;
const entre = (valor: number, menor: number, mayor: number): number =>
  Math.min(Math.max(valor, menor), mayor);

/** Lo que se descubre en un paso. Si se comparan dos, sale una tira hasta el pie de cada una. */
function nota(historia: Historia, { mira, hay = [] }: Estado, { dice, en, une }: Nota): readonly Solido[] {
  const pieza = `${historia}/${mira ?? ''}`;
  const [x, z] = enLaMesa(historia, en);
  const mas: Mas = { aparte: [0, 1.2, 0], turno: 0.7, luz: 0.45 };
  return [
    caja(`${historia}/nota`, pieza, [x, SUELO, z], [deAncho(dice), GRUESO + 0.1, FONDO - 0.5], 'papel', {
      ...mas,
      impresos: [letra(dice, DE_ROTULO)],
    }),
    ...hay
      .filter(({ id }) => une?.includes(id) === true)
      .map(({ id, lugar, cuelga }): Solido => {
        // Va al borde de su pie que queda más cerca, o al de la etiqueta que le cuelga.
        const [pieX, pieZ] = enLaMesa(historia, lugar);
        const borde = ANCHO / 2 - AIRE;
        const delPie = pieZ + 1.5 * FONDO - AIRE / 2;
        const desde = cuelga === undefined ? pieZ + FONDO / 2 : delPie;
        const hasta = cuelga === undefined ? delPie : delPie + LO_QUE_CUELGA;
        return {
          id: `${historia}/tira-${id}`,
          pieza,
          forma: 'hilo',
          en: [x, SUELO + 0.2, z],
          hasta: [entre(x, pieX - borde, pieX + borde), SUELO + 0.2, entre(z, desde, hasta)],
          radio: 0.2,
          material: 'papel',
          ...mas,
        };
      }),
  ];
}

const luzDe = (una: Ficha, { mira, compila, nota: hayNota }: Estado): number => {
  if (compila?.[0] === una) return 0.45;
  // De dos iguales, la que se mira es la que acaba de salir.
  if (compila !== undefined && una.id === mira) return compila[1] === una ? 1 : 0;
  if (una.id === mira) return 1;
  return hayNota?.une?.includes(una.id) === true ? 0.45 : 0;
};

function bandeja(historia: Historia, turno: number, estado: Estado): readonly Solido[] {
  const suya = BANDEJAS[historia];
  const { esquina, mide, rotuloEn } = suya;
  const [ancho, fondo] = [mide[0] * ANCHO, mide[1] * FONDO];
  const suyo = estado.historia === historia ? estado : REPOSO;
  const { hay = FICHAS[historia], rotulo = suya.rotulo } = suyo;
  const [rotuloX, rotuloZ] = enLaMesa(historia, rotuloEn);
  const mas: Mas = { aparte: [0, 1.2, 0], turno: turno * 0.2 };
  return [
    caja(
      historia,
      historia,
      [esquina[0] + ancho / 2, 0, esquina[1] + fondo / 2],
      [ancho, SUELO, fondo],
      'carton',
    ),
    caja(
      `rotulo-${historia}`,
      historia,
      [rotuloX, SUELO, rotuloZ],
      [deAncho(rotulo), 0.06, FONDO - 0.4],
      'carton',
      { tono: CLARO, impresos: [letra(rotulo, DE_ROTULO)] },
    ),
    ...PUESTOS[historia].flatMap((puesto, i) => {
      const [x, z] = enLaMesa(historia, puesto);
      return TROZOS.map(([cual, dx, dz]) =>
        caja(
          `${historia}/puesto-${String(i)}/${cual}`,
          historia,
          [x + dx * ANCHO, SUELO, z + dz * FONDO],
          [ANCHO, 0.04, FONDO],
          'carton',
          { tono: -0.3 },
        ),
      );
    }),
    ...hay.flatMap((una) => ficha(historia, una, suyo, { ...mas, luz: luzDe(una, suyo) })),
    ...(suyo.nota === undefined ? [] : nota(historia, suyo, suyo.nota)),
  ];
}

/* — Cómo se lee una ficha ———————————————————————————————————————————————————————— */

const LEYENDA = { x: DERECHA + 1.35 * ANCHO, z: 5.2 * FONDO + DELANTE + 0.6 * FONDO, ancho: 5.7 } as const;
const DICE = { de: 'lee', a: 'escribe', en: 'está en' } as const;

const leyenda = ({ leyenda: dice = DICE }: Estado): readonly Solido[] => [
  caja('t', 't', [LEYENDA.x, 0, LEYENDA.z + FONDO], [2 * LEYENDA.ancho + 0.8, SUELO, 3.2 * FONDO], 'carton', {
    tono: 0.15,
  }),
  ...TROZOS.map(([cual], turno) => {
    const { en, mide } = trozoDe(cual, LEYENDA.ancho);
    const deMaquina = dice === DICE ? cual !== 'de' : DE_MAQUINA.has(dice[cual]);
    return caja(
      `t/${cual}`,
      `t/${cual}`,
      [LEYENDA.x + en[0], SUELO, LEYENDA.z + en[1]],
      [mide[0], GRUESO, mide[1]],
      deMaquina ? 'carton' : 'papel',
      {
        aparte: [0, 1.2, 0],
        turno: 0.8 + turno * 0.1,
        luz: dice === DICE ? 0 : 0.45,
        impresos: [letra(dice[cual], CUERPO)],
      },
    );
  }),
];

const solidos = (estado: Estado): readonly Solido[] => [
  ...HISTORIAS.flatMap((historia, turno) => bandeja(historia, turno, estado)),
  ...leyenda(estado),
];

const POSE = conCamara(solidos(REPOSO), { grados: 0, altura: 58 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
