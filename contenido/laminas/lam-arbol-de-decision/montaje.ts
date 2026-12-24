/**
 * El árbol, con la primera pregunta al fondo y las hojas delante. Los tres números van de pie sobre la pregunta en la que
 * se está: se adelantan los dos que se comparan. Al llegar a una hoja ya están en orden.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, sitiosDelArbol } from '#dominio/montaje/formas.ts';
import type { Rama } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const LETRAS = ['a', 'b', 'c'] as const;
type Letra = (typeof LETRAS)[number];
type Trio = Readonly<Record<Letra, number>>;

/** Qué dos se comparan en cada pregunta, y adónde se va si la primera va antes o si no. */
const PREGUNTAS = {
  primera: { pareja: ['a', 'b'], si: 'si', no: 'no' },
  si: { pareja: ['b', 'c'], si: 'abc', no: 'si-no' },
  no: { pareja: ['a', 'c'], si: 'bac', no: 'no-no' },
  'si-no': { pareja: ['a', 'c'], si: 'acb', no: 'cab' },
  'no-no': { pareja: ['b', 'c'], si: 'bca', no: 'cba' },
} as const satisfies Readonly<Record<string, { pareja: readonly [Letra, Letra]; si: string; no: string }>>;
type Pregunta = keyof typeof PREGUNTAS;
const esPregunta = (id: string): id is Pregunta => id in PREGUNTAS;
const HOJAS = ['abc', 'acb', 'cab', 'bac', 'bca', 'cba'] as const;

export interface Estado {
  readonly trio: Trio;
  /** Cuántas preguntas se han contestado ya. */
  readonly contestadas: number;
  readonly enciende: boolean;
}

/** Por dónde baja un trío: las preguntas que le tocan y, al final, su hoja. */
function bajada(trio: Trio): readonly string[] {
  const visto: string[] = [];
  let aqui = 'primera';
  while (esPregunta(aqui)) {
    visto.push(aqui);
    const { pareja, si, no }: (typeof PREGUNTAS)[Pregunta] = PREGUNTAS[aqui];
    aqui = trio[pareja[0]] < trio[pareja[1]] ? si : no;
  }
  return [...visto, aqui];
}

const TRES: Trio = { a: 47, b: 61, c: 52 };
const DOS: Trio = { a: 52, b: 47, c: 61 };
export const REPOSO: Estado = { trio: TRES, contestadas: 0, enciende: false };

const pasosPara = (trio: Trio): readonly Estado[] =>
  bajada(trio).map((_, i) => ({ trio, contestadas: i, enciende: true }));
export const estadoDelPaso = pasosDe({
  'tres-preguntas': pasosPara(TRES),
  'dos-preguntas': pasosPara(DOS),
}) satisfies EstadoDelPaso<Estado>;

const rama = (id: string): Rama => {
  if (!esPregunta(id)) return { id };
  const { si, no } = PREGUNTAS[id];
  return { id, hijos: [rama(si), rama(no)] };
};
const SITIOS = sitiosDelArbol(rama('primera'), { entreHojas: 6.4, entreNiveles: 6.4 });
const sitioDe = (id: string): V3 => SITIOS.get(id) ?? [0, 0, 0];
const CARTEL = { ancho: 5.9, grueso: 0.7, pregunta: 4.6, hoja: 3.6 } as const;
/** Lo que va del centro de un cartel a su borde de delante, o al de detrás. */
const medio = (id: string): number => (esPregunta(id) ? CARTEL.pregunta : CARTEL.hoja) / 2;
/** Las dos salidas de una pregunta, a la izquierda y a la derecha de su borde. */
const SALIDA = 1.75;

const nodos = ({ trio, contestadas, enciende }: Estado): readonly Solido[] => {
  const camino = bajada(trio);
  return [...Object.keys(PREGUNTAS), ...HOJAS].map((id) => {
    const alli = medio(id);
    return caja(
      `nodo-${id}`,
      id,
      sitioDe(id),
      [CARTEL.ancho, CARTEL.grueso, 2 * alli],
      esPregunta(id) ? 'carton' : 'papel',
      {
        luz: enciende && camino[contestadas] === id ? 1 : 0,
        // La mitad de atrás queda libre, porque ahí se ponen de pie los tres números.
        impresos: esPregunta(id)
          ? [
              letra(`¿${PREGUNTAS[id].pareja.join('<')}?`, 1.7, [0, 0.15]),
              letra('sí', 1.4, [-SALIDA, alli - 0.75], { letra: 'interfaz' }),
              letra('no', 1.4, [SALIDA, alli - 0.75], { letra: 'interfaz' }),
            ]
          : [letra(Array.from(id).join(' '), 1.8, [0, 0.7])],
        aparte: [0, 0.8, 0],
        turno: 0.4,
      },
    );
  });
};

/** De cada pregunta salen dos ramas, una por respuesta. Se encienden las que se han andado. */
const ramas = ({ trio, contestadas, enciende }: Estado): readonly Solido[] => {
  const andado = bajada(trio).slice(0, contestadas + 1);
  return Object.entries(PREGUNTAS).flatMap(([id, { si, no }]) =>
    [si, no].flatMap((a) => {
      const [x0, , z0] = sitioDe(id);
      const [x1, , z1] = sitioDe(a);
      const va = enciende && andado.includes(id) && andado.includes(a);
      return flecha(
        `rama-${id}-${a}`,
        null,
        [x0 + Math.sign(x1 - x0) * SALIDA, 0.4, z0 + medio(id)],
        [x1, 0.5, z1 - medio(a) - 0.25],
        { arco: 0.2, radio: va ? 0.18 : 0.1 },
        { luz: va ? 1 : 0 },
      );
    }),
  );
};

/** Los tres números. En una pregunta se adelantan los dos que se comparan, y en una hoja van ordenados. */
function numeros({ trio, contestadas }: Estado): readonly Solido[] {
  const id = bajada(trio)[contestadas] ?? 'primera';
  const [x, , z] = sitioDe(id);
  const pareja: readonly Letra[] = esPregunta(id) ? PREGUNTAS[id].pareja : [];
  const enOrden: readonly string[] = esPregunta(id) ? LETRAS : Array.from(id);
  return LETRAS.map((cual) => {
    // En una hoja se adelantan los tres. Más atrás taparían la respuesta por la que se ha bajado.
    const delante = pareja.includes(cual) || pareja.length === 0;
    return caja(
      `numero-${cual}`,
      null,
      [x + (enOrden.indexOf(cual) - 1) * 1.95, CARTEL.grueso + 1.2, z - medio(id) + (delante ? 1.15 : 0.45)],
      [1.85, 0.35, 2.4],
      'dato',
      {
        giro: [90, 0, 0],
        luz: delante ? 0.8 : 0.2,
        impresos: [letra(cual, 1.05, [0, -0.6]), letra(String(trio[cual]), 1.35, [0, 0.5])],
      },
    );
  });
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...nodos(estado),
  ...ramas(estado),
  ...numeros(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -8, altura: 44 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
