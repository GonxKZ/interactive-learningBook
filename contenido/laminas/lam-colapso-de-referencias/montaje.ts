/**
 * Un muro de ladrillo. Un `&` es un ladrillo de alto y dos, `&&`. A la izquierda está lo que trae el tipo y detrás lo que se
 * le pone, y de cada uno sale un cordel a su altura. En cada casilla se levanta hasta el cordel que pasa más bajo, así que
 * solo la de `&&` con `&&` llega a dos ladrillos.
 *
 * A la derecha, los tres sitios donde pasa. Debajo de cada tarjeta hay un papel con lo que el nombre no deja ver.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const SIGNOS = ['una', 'dos'] as const;
type Signo = (typeof SIGNOS)[number];
const SITIOS = [
  { id: 'plantilla', titulo: 'una plantilla', codigo: 'void f(T&&)' },
  { id: 'alias', titulo: 'un alias', codigo: 'Una&&' },
  { id: 'decltype', titulo: 'un tipo copiado', codigo: 'decltype(otra)&&' },
] as const;
type Sitio = (typeof SITIOS)[number]['id'];
type Pareja = readonly [dentro: Signo, fuera: Signo];

export interface Estado {
  /** Las casillas que ya se han levantado, en el orden del recorrido. */
  readonly levantadas: number;
  /** La pareja de la que se habla: sus dos cordeles se tensan. */
  readonly pareja: Pareja | null;
  /** En qué sitios se ve lo que esconde el nombre. */
  readonly abiertos: readonly Sitio[];
  readonly luz: readonly string[];
}

const PAREJAS: readonly Pareja[] = [
  ['una', 'una'],
  ['una', 'dos'],
  ['dos', 'una'],
  ['dos', 'dos'],
];
const idDe = ([dentro, fuera]: Pareja): string => {
  const corto = { una: 'uno', dos: 'dos' } as const;
  return `queda/${corto[dentro]}-${corto[fuera]}`;
};
const TODOS = SITIOS.map(({ id }) => id);

export const REPOSO: Estado = { levantadas: PAREJAS.length, pareja: null, abiertos: [], luz: [] };

export const estadoDelPaso = pasosDe<Estado>({
  'las-cuatro': [
    { ...REPOSO, levantadas: 0, luz: ['dentro/una', 'dentro/dos'] },
    { ...REPOSO, levantadas: 0, luz: ['fuera/una', 'fuera/dos'] },
    ...PAREJAS.map((pareja, i): Estado => ({ ...REPOSO, levantadas: i + 1, pareja, luz: [idDe(pareja)] })),
  ],
  'los-tres-sitios': [
    ...SITIOS.map(({ id }): Estado => ({ ...REPOSO, abiertos: [id], luz: [`sitios/${id}`] })),
    { ...REPOSO, abiertos: TODOS, luz: PAREJAS.map(idDe) },
  ],
}) satisfies EstadoDelPaso<Estado>;

const LADRILLOS: Readonly<Record<Signo, number>> = { una: 1, dos: 2 };
const LADRILLO = 1;
/** La junta. Sin ella no se podrían contar. */
const JUNTA = 0.08;
const SUELO = 0.4;

const CASILLA = { ancho: 5.4, fondo: 3.1 } as const;
const X: Readonly<Record<Signo, number>> = { una: -5.6, dos: 0.6 };
/** La fila más alta va detrás, y así no tapa a la otra. */
const Z: Readonly<Record<Signo, number>> = { una: 3.5, dos: -0.4 };
const DENTRO = { x: -13.8, ancho: 9.2 } as const;
const FUERA = { z: -4.6 } as const;
const DE_LOS_SITIOS = { x: 14.2, ancho: 13.4, fondo: 3.5, z: [-4.4, -0.2, 4] } as const;

const DE_DENTRO: Mas = { aparte: [-2.4, 0, 0.4], turno: 0.2 };
const DE_FUERA: Mas = { aparte: [0, 0.6, -2.4], turno: 0.2 };
const DEL_MURO: Mas = { aparte: [0, 0, 0.4], turno: 0.4 };
const DE_SITIOS: Mas = { aparte: [2.6, 0, 0.2], turno: 0.2 };

const alturaDe = (signo: Signo): number => SUELO + LADRILLOS[signo] * LADRILLO;

/** Unos ladrillos, uno encima de otro. El de arriba lleva escrito qué es. */
const pila = (
  id: string,
  [x, z]: readonly [number, number],
  {
    cuantos,
    ancho,
    fondo,
    texto,
    cuerpo,
  }: { cuantos: number; ancho: number; fondo: number; texto: string; cuerpo: number },
  mas: Mas,
): readonly Solido[] =>
  Array.from({ length: cuantos }, (_, i): Solido =>
    caja(
      `${id}/ladrillo-${String(i)}`,
      id,
      [x, SUELO + i * LADRILLO, z],
      [ancho, LADRILLO - JUNTA, fondo],
      'ceramica',
      {
        tono: i % 2 === 0 ? 0 : 0.12,
        impresos: i === cuantos - 1 ? [letra(texto, cuerpo)] : [],
        ...mas,
      },
    ),
  );

const enciende = ({ luz }: Estado, pieza: string): number => (luz.includes(pieza) ? 0.9 : 0);

/**
 * Cada cordel recorre el costado de lo suyo, a su altura, y pasa por encima de las casillas. Cuando se habla de una, los
 * dos que la deciden se tensan y son parte de ella, para que en el papel se vean también los nombres de los que salen.
 */
function cordeles(estado: Estado): readonly Solido[] {
  const { pareja } = estado;
  const casilla = pareja === null ? null : idDe(pareja);
  const hasta = X.dos + CASILLA.ancho / 2 + 0.9;
  const delante = Math.max(Z.una, Z.dos) + CASILLA.fondo / 2 + 0.9;
  return SIGNOS.flatMap((signo): readonly Solido[] => {
    const y = alturaDe(signo);
    const enFila = Z[signo] - CASILLA.fondo / 2 - 0.15;
    const enColumna = X[signo] + CASILLA.ancho / 2 + 0.12;
    const cordel = (
      id: string,
      pieza: string,
      [en, fin]: readonly [V3, V3],
      tenso: boolean,
      mas: Mas,
    ): readonly Solido[] => [
      {
        id,
        pieza: tenso && casilla !== null ? casilla : pieza,
        forma: 'hilo',
        en,
        hasta: fin,
        radio: tenso ? 0.1 : 0.05,
        arco: 0,
        material: 'cobre',
        luz: tenso ? 0.8 : 0,
        ...mas,
      },
      {
        id: `${id}/estaca`,
        pieza,
        forma: 'cilindro',
        en: [fin[0], 0, fin[2]],
        mide: [0.3, y + 0.15, 0.3],
        material: 'carton',
        tono: -0.4,
        ...mas,
      },
    ];
    return [
      ...cordel(
        `dentro/${signo}/cordel`,
        `dentro/${signo}`,
        [
          [DENTRO.x - DENTRO.ancho / 2, y, enFila],
          [hasta, y, enFila],
        ],
        pareja?.[0] === signo,
        DE_DENTRO,
      ),
      ...cordel(
        `fuera/${signo}/cordel`,
        `fuera/${signo}`,
        [
          [enColumna, y, FUERA.z - CASILLA.fondo / 2],
          [enColumna, y, delante],
        ],
        pareja?.[1] === signo,
        DE_FUERA,
      ),
    ];
  });
}

function muro(estado: Estado): readonly Solido[] {
  const { levantadas, pareja } = estado;
  const deLaPareja = (signo: Signo, lado: 0 | 1): number => (pareja?.[lado] === signo ? 0.35 : 0);
  const centro: V3 = [(X.una + X.dos) / 2, 0, (Z.una + Z.dos) / 2];
  return [
    caja('dentro', 'dentro', [DENTRO.x, 0, centro[2]], [DENTRO.ancho + 0.6, SUELO, 7.6], 'carton', {
      tono: -0.3,
      ...DE_DENTRO,
    }),
    caja('fuera', 'fuera', [centro[0], 0, FUERA.z], [12.2, SUELO, CASILLA.fondo + 0.6], 'carton', {
      tono: -0.3,
      ...DE_FUERA,
    }),
    caja('queda', 'queda', centro, [12.2, SUELO, 7.6], 'carton', { ...DEL_MURO }),
    ...SIGNOS.flatMap((signo) => [
      ...pila(
        `dentro/${signo}`,
        [DENTRO.x, Z[signo]],
        {
          cuantos: LADRILLOS[signo],
          ancho: DENTRO.ancho,
          fondo: CASILLA.fondo,
          texto: signo === 'una' ? 'T = int&' : 'T = int&&',
          cuerpo: 1.4,
        },
        { luz: Math.max(enciende(estado, `dentro/${signo}`), deLaPareja(signo, 0)), ...DE_DENTRO },
      ),
      ...pila(
        `fuera/${signo}`,
        [X[signo], FUERA.z],
        {
          cuantos: LADRILLOS[signo],
          ancho: CASILLA.ancho,
          fondo: CASILLA.fondo,
          texto: signo === 'una' ? 'T&' : 'T&&',
          cuerpo: 1.6,
        },
        { luz: Math.max(enciende(estado, `fuera/${signo}`), deLaPareja(signo, 1)), ...DE_FUERA },
      ),
    ]),
    ...PAREJAS.slice(0, levantadas).flatMap(([dentro, fuera]) => {
      const cuantos = Math.min(LADRILLOS[dentro], LADRILLOS[fuera]);
      const id = idDe([dentro, fuera]);
      return pila(
        id,
        [X[fuera], Z[dentro]],
        { cuantos, ...CASILLA, texto: cuantos === 1 ? 'int&' : 'int&&', cuerpo: 1.5 },
        { luz: enciende(estado, id), ...DEL_MURO },
      );
    }),
    ...cordeles(estado),
  ];
}

/** Lo que hay de verdad debajo del nombre: un `&` que ya venía y los dos que se escriben. */
const LO_QUE_ESCONDE = 'int& &&';

function sitios(estado: Estado): readonly Solido[] {
  const { x, ancho, fondo } = DE_LOS_SITIOS;
  const casilla: V3 = [X.dos + CASILLA.ancho / 2, SUELO + LADRILLO - 0.3, Z.una];
  return [
    caja('sitios', 'sitios', [x, 0, -0.2], [ancho + 0.8, SUELO, 13], 'carton', { tono: -0.3, ...DE_SITIOS }),
    ...SITIOS.flatMap(({ id, titulo, codigo }, i): readonly Solido[] => {
      const pieza = `sitios/${id}`;
      const z = DE_LOS_SITIOS.z[i] ?? 0;
      const abierto = estado.abiertos.includes(id);
      const luz = enciende(estado, pieza);
      const papel: V3 = abierto ? [x, SUELO + 0.6, z + 0.95] : [x, SUELO + 0.05, z];
      return [
        caja(
          `${pieza}/tarjeta`,
          pieza,
          [x, SUELO + 0.3, abierto ? z - 0.8 : z],
          [ancho, 0.25, abierto ? 1.8 : fondo],
          'papel',
          {
            luz,
            impresos: abierto
              ? [letra(codigo, 1.2)]
              : [letra(titulo, 1.3, [0, -0.78], { letra: 'interfaz' }), letra(codigo, 1.2, [0, 0.82])],
            ...DE_SITIOS,
          },
        ),
        caja(`${pieza}/debajo`, pieza, papel, [ancho, 0.2, abierto ? 1.7 : fondo - 0.4], 'papel', {
          tono: -0.2,
          luz: abierto ? Math.max(luz, 0.4) : 0,
          impresos: abierto ? [letra(LO_QUE_ESCONDE, 1.3)] : [],
          ...DE_SITIOS,
        }),
        ...(abierto
          ? flecha(
              `${pieza}/hilo`,
              pieza,
              [x - ancho / 2, SUELO + 0.7, z + 0.9],
              casilla,
              { arco: 0.5 },
              { luz: Math.max(luz, 0.4), ...DE_SITIOS },
            )
          : []),
      ];
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [...muro(estado), ...sitios(estado)];

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 45 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
