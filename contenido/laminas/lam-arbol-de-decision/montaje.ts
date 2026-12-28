/**
 * El árbol, con la primera pregunta al fondo y las hojas delante. Los tres números van de pie sobre la pregunta en la que
 * se está, y el más alto es el mayor. Se adelantan los dos que se comparan, que siempre son vecinos, y con un no se
 * cambian de sitio. Lo que una respuesta descarta se queda gris y pegado al papel.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, sitiosDelArbol } from '#dominio/montaje/formas.ts';
import type { Rama } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const LETRAS = ['a', 'b', 'c'] as const;
type Letra = (typeof LETRAS)[number];
type Trio = Readonly<Record<Letra, number>>;

/** Cómo llegan los tres a cada pregunta, qué dos se comparan y adónde se va con cada respuesta. */
const PREGUNTAS = {
  primera: { fila: 'abc', pareja: ['a', 'b'], si: 'si', no: 'no' },
  si: { fila: 'abc', pareja: ['b', 'c'], si: 'abc', no: 'si-no' },
  no: { fila: 'bac', pareja: ['a', 'c'], si: 'bac', no: 'no-no' },
  'si-no': { fila: 'acb', pareja: ['a', 'c'], si: 'acb', no: 'cab' },
  'no-no': { fila: 'bca', pareja: ['b', 'c'], si: 'bca', no: 'cba' },
} as const satisfies Readonly<
  Record<string, { fila: string; pareja: readonly [Letra, Letra]; si: string; no: string }>
>;
type Pregunta = keyof typeof PREGUNTAS;
const esPregunta = (id: string): id is Pregunta => id in PREGUNTAS;
const HOJAS = ['abc', 'acb', 'cab', 'bac', 'bca', 'cba'] as const;

/** Si no se puede hacer una tercera pregunta, se quita y en su sitio hay que poner una hoja. Se pone la del sí. */
const EN_SU_LUGAR: ReadonlyMap<string, string> = new Map([
  ['si-no', 'acb'],
  ['no-no', 'bca'],
]);

export interface Estado {
  readonly trio: Trio;
  /** Cuántas preguntas se han contestado ya. */
  readonly contestadas: number;
  /** Las que se pueden hacer como mucho. */
  readonly tope: 2 | 3;
  /** De dos números va antes el menor. De dos horas, la que tiene a la otra a menos de medio reloj por delante. */
  readonly son: 'numeros' | 'horas';
  readonly enciende: boolean;
}

const HORAS = 12;
const vaAntes = (una: number, otra: number, son: Estado['son']): boolean =>
  son === 'numeros' ? una < otra : una !== otra && (otra - una + HORAS) % HORAS < HORAS / 2;

/** Adónde llevan las dos respuestas de una pregunta. */
function salidasDe(id: Pregunta, tope: Estado['tope']): { readonly si: string; readonly no: string } {
  const cual = (a: string): string => (tope === 2 ? (EN_SU_LUGAR.get(a) ?? a) : a);
  const { si, no } = PREGUNTAS[id];
  return { si: cual(si), no: cual(no) };
}

/** Por dónde baja un trío: las preguntas que le tocan y, al final, su hoja. */
function bajada({ trio, tope, son }: Estado): readonly string[] {
  const visto: string[] = [];
  let aqui = 'primera';
  while (esPregunta(aqui)) {
    visto.push(aqui);
    const [una, otra] = PREGUNTAS[aqui].pareja;
    const { si, no } = salidasDe(aqui, tope);
    aqui = vaAntes(trio[una], trio[otra], son) ? si : no;
  }
  return [...visto, aqui];
}

/** Una pregunta con todo lo que hay debajo. */
const debajoDe = (id: string, tope: Estado['tope']): readonly string[] =>
  esPregunta(id) ? [id, ...Object.values(salidasDe(id, tope)).flatMap((una) => debajoDe(una, tope))] : [id];

const TRES: Trio = { a: 47, b: 61, c: 52 };
export const REPOSO: Estado = { trio: TRES, contestadas: 0, tope: 3, son: 'numeros', enciende: false };

const de = (a: number, b: number, c: number, mas: Partial<Estado> = {}): Estado => ({
  ...REPOSO,
  enciende: true,
  trio: { a, b, c },
  ...mas,
});
/** Un paso por pregunta, y uno más para la hoja. */
const deArribaAbajo = (estado: Estado): readonly Estado[] =>
  bajada(estado).map((_, i) => ({ ...estado, contestadas: i }));
const CON_DOS = de(47, 61, 52, { tope: 2 });
const A_LAS_DIEZ = de(10, 2, 6, { son: 'horas' });

export const estadoDelPaso = pasosDe({
  'tres-preguntas': deArribaAbajo(de(47, 61, 52)),
  'dos-preguntas': deArribaAbajo(de(52, 47, 61)),
  'ya-en-orden': deArribaAbajo(de(47, 52, 61)),
  'al-reves': deArribaAbajo(de(61, 52, 47)),
  'el-ultimo-el-primero': deArribaAbajo(de(52, 61, 47)),
  'el-primero-el-ultimo': deArribaAbajo(de(61, 47, 52)),
  'dos-iguales': deArribaAbajo(de(47, 47, 61)),
  'quedarse-en-dos': [...deArribaAbajo(CON_DOS), de(52, 61, 47, { tope: 2, contestadas: 2 })],
  'una-que-se-contradice': [
    ...deArribaAbajo(A_LAS_DIEZ),
    { ...A_LAS_DIEZ, trio: { a: 2, b: 6, c: 10 }, contestadas: 2 },
  ],
}) satisfies EstadoDelPaso<Estado>;

const rama = (id: string): Rama => {
  if (!esPregunta(id)) return { id };
  const { si, no } = PREGUNTAS[id];
  return { id, hijos: [rama(si), rama(no)] };
};
const SITIOS = sitiosDelArbol(rama('primera'), { entreHojas: 6.4, entreNiveles: 6.8 });
const CARTEL = { ancho: 5.9, grueso: 0.7, pregunta: 4.6, hoja: 3.6, descartado: 0.2 } as const;
/** Lo que va del centro de un cartel a su borde de delante, o al de detrás. */
const medio = (id: string): number => (esPregunta(id) ? CARTEL.pregunta : CARTEL.hoja) / 2;
/** Las dos salidas de una pregunta, a la izquierda y a la derecha de su borde. */
const SALIDA = 1.75;

/** Una hoja puesta en lugar de una pregunta va a su sitio. */
function sitioDe(id: string, tope: Estado['tope']): V3 {
  const quitada = tope === 2 ? [...EN_SU_LUGAR].find(([, hoja]) => hoja === id)?.[0] : undefined;
  return SITIOS.get(quitada ?? id) ?? [0, 0, 0];
}

function nodos(estado: Estado): readonly Solido[] {
  const { contestadas, tope, enciende } = estado;
  const camino = bajada(estado);
  const aqui = camino[contestadas] ?? 'primera';
  const siguen = new Set([...camino.slice(0, contestadas), ...debajoDe(aqui, tope)]);
  const quedan = [...Object.keys(PREGUNTAS), ...HOJAS].filter((id) => tope === 3 || !EN_SU_LUGAR.has(id));
  return quedan.map((id) => {
    const alli = medio(id);
    const sigue = siguen.has(id);
    return caja(
      `nodo-${id}`,
      id,
      sitioDe(id, tope),
      [CARTEL.ancho, sigue ? CARTEL.grueso : CARTEL.descartado, 2 * alli],
      !sigue ? 'aluminio' : esPregunta(id) ? 'carton' : 'papel',
      {
        tono: sigue ? 0 : -0.4,
        luz: enciende && aqui === id ? 1 : 0,
        // La mitad de atrás queda libre, porque ahí se ponen de pie los tres números.
        impresos: esPregunta(id)
          ? [
              letra(PREGUNTAS[id].pareja.join('<'), 2.4, [0, 0.2]),
              letra('sí', 1.4, [-SALIDA, alli - 0.75], { letra: 'interfaz' }),
              letra('no', 1.4, [SALIDA, alli - 0.75], { letra: 'interfaz' }),
            ]
          : [letra(Array.from(id).join(' '), 1.8, [0, 0.95])],
      },
    );
  });
}

/** De cada pregunta salen dos ramas, una por respuesta. Se encienden las que se han andado. */
function ramas(estado: Estado): readonly Solido[] {
  const { contestadas, tope, enciende } = estado;
  const andado = bajada(estado).slice(0, contestadas + 1);
  return debajoDe('primera', tope)
    .filter(esPregunta)
    .flatMap((id) =>
      Object.values(salidasDe(id, tope)).flatMap((a) => {
        const [[x0, , z0], [x1, , z1]] = [sitioDe(id, tope), sitioDe(a, tope)];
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
}

const FICHA = { ancho: 1.88, grueso: 0.35, alto: 2.7, escalon: 0.42 } as const;

/** Los tres números, en el orden en el que llegan a cada sitio. En una hoja se adelantan los tres. */
function numeros(estado: Estado): readonly Solido[] {
  const { trio, contestadas, tope } = estado;
  const id = bajada(estado)[contestadas] ?? 'primera';
  const [x, y, z] = sitioDe(id, tope);
  const [fila, pareja]: readonly [string, readonly Letra[]] = esPregunta(id)
    ? [PREGUNTAS[id].fila, PREGUNTAS[id].pareja]
    : [id, LETRAS];
  return LETRAS.map((cual) => {
    // Más atrás taparían la respuesta por la que se ha bajado.
    const delante = pareja.includes(cual);
    const menores = new Set(LETRAS.map((otra) => trio[otra]).filter((otro) => otro < trio[cual])).size;
    const alto = FICHA.alto + menores * FICHA.escalon;
    return caja(
      `numero-${cual}`,
      null,
      [
        x + (fila.indexOf(cual) - 1) * 1.95,
        y + CARTEL.grueso + alto / 2,
        z - medio(id) + (esPregunta(id) ? (delante ? 1.15 : 0.45) : 1.45),
      ],
      [FICHA.ancho, FICHA.grueso, alto],
      delante ? 'dato' : 'papel',
      {
        giro: [90, 0, 0],
        luz: delante ? 0.5 : 0,
        impresos: [
          letra(String(trio[cual]), 1.45, [0, alto / 2 - 1.95]),
          letra(cual, 1.3, [0, alto / 2 - 0.7]),
        ],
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
const POSE = conCamara(solidosDe(REPOSO), { grados: -8, altura: 48 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
