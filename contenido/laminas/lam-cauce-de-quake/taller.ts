/** Lo que se hace antes de jugar: el árbol, las listas de lo que se ve desde cada hoja y la luz de una pared. */
import { caja, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Solido } from '#dominio/montaje/montaje.ts';
import { cortesDe, estaMarcada, haLlegado, podado } from './casos.ts';
import type { Estado } from './casos.ts';
import type { Suerte } from './imagen.ts';
import { ALTO, bajaHasta, hojasDe, nodosDe } from './nivel.ts';
import type { Arbol, Nodo } from './nivel.ts';
import { islas } from './regiones.ts';
import type { Fila } from './regiones.ts';
import { ARBOL, MARCO, MESA, guardada, hilo, hiloGuardado, luzDe, nombre, recorte } from './trazos.ts';
import type { Pintura, Planta } from './trazos.ts';

/* — El árbol ——————————————————————————————————————————————————————————————————————————————————————— */

const ENTRE_NIVELES = 1.28;
/**
 * Dónde va cada rama, por el camino que lleva a ella desde la raíz: un 0 es ir al lado de los números mayores, y un 1, al de
 * los menores. El nivel dice cuántos cortes hay por encima.
 */
const SITIOS: ReadonlyMap<string, number> = new Map([
  ['', 8.6],
  ['0', 5.3],
  ['1', 11.9],
  ['00', 3],
  ['01', 7.75],
  ['10', 10.5],
  ['11', 13.22],
  ['000', 1.5],
  ['001', 4.4],
  ['010', 7.25],
  ['011', 10.1],
  ['0110', 8.7],
  ['0111', 11.5],
  ['01110', 10.1],
  ['01111', 12.95],
  ['011100', 8.7],
  ['011101', 11.5],
  ['0111000', 7.3],
  ['0111001', 10.1],
]);
const enElArbol = (camino: string): Planta => [
  ARBOL.x + (SITIOS.get(camino) ?? 0),
  ARBOL.z + 0.72 + camino.length * ENTRE_NIVELES,
];

/** Cada rama del árbol con su camino, y con lo que le ha pasado en el último recorrido. */
interface Rama {
  readonly camino: string;
  readonly arbol: Arbol;
  readonly como: Suerte;
}
/** Quien cuelga de una rama a la que no se ha bajado acaba como ella. */
function ramasDe(estado: Estado): readonly Rama[] {
  const { nivel, marcas, imagen } = estado;
  const { suertes } = imagen.recorrido;
  // El árbol podado repite los nodos, y se reconocen por el trozo del nivel que parten.
  const deVerdad = nodosDe(nivel.arbol);
  const laDe = (arbol: Arbol): Suerte | undefined => {
    const suyo = arbol.clase === 'nodo' ? deVerdad.find(({ marco }) => marco === arbol.marco) : arbol;
    return suyo === undefined ? undefined : suertes.get(suyo);
  };
  const conMarca = (arbol: Arbol): boolean =>
    hojasDe(arbol).some(({ numero }) => estaMarcada(marcas, numero));
  const comoEsta = (arbol: Arbol, arriba: Suerte): Suerte => {
    if (!haLlegado(estado, 'marcas')) return 'mirada';
    if (arriba !== 'mirada') return arriba;
    if (haLlegado(estado, 'recorrido')) return laDe(arbol) ?? 'sin-marca';
    return conMarca(arbol) ? 'mirada' : 'sin-marca';
  };
  const baja = (arbol: Arbol, camino: string, arriba: Suerte): readonly Rama[] => {
    const como = comoEsta(arbol, arriba);
    return [
      { camino, arbol, como },
      ...(arbol.clase === 'nodo'
        ? arbol.hijos.flatMap((hijo, i) => baja(hijo, `${camino}${String(i)}`, como))
        : []),
    ];
  };
  return baja(podado(nivel.arbol), '', 'mirada');
}

/** A las que no se baja se quedan hundidas: en negro, las que no llevan marca, y en marrón, las que caen fuera de la vista. */
const COMO_QUEDA: Readonly<Record<Suerte, { readonly alto: number; readonly pintura: Pintura }>> = {
  mirada: { alto: 0.32, pintura: ['papel', 0.1] },
  fuera: { alto: 0.16, pintura: ['carton', -0.5] },
  'sin-marca': { alto: 0.1, pintura: ['resina', 0.05] },
};
const DE_FONDO = 1.02;
const LETRA_DEL_ARBOL = 1.25;
const [NODO, HOJA, MARCA] = [2.4, 1.05, 1.62];
const nombreDe = ({ eje, en }: Nodo): string => `${eje === 0 ? 'x' : 'y'}${String(en)}`;

function arbol(estado: Estado): readonly Solido[] {
  const { nivel, cortes, marcas, enJuego, ojo } = estado;
  const hechos = cortesDe(nivel.arbol);
  const acabado = cortes === hechos.length;
  const ramas = ramasDe(estado);
  const hechoYa = (marco: Nodo['marco']): boolean =>
    hechos.findIndex((corte) => corte.marco === marco) < cortes;
  /** Una rama existe si ya se ha hecho el corte del que cuelga. */
  const existe = (camino: string): boolean => {
    const madre = ramas.find((rama) => rama.camino === camino.slice(0, -1))?.arbol;
    return camino === '' || (madre?.clase === 'nodo' && hechoYa(madre.marco));
  };
  const { fin, por } = bajaHasta(nivel.arbol, ojo.en);
  const enElCamino = ({ arbol: uno }: Rama): boolean =>
    uno === fin || (uno.clase === 'nodo' && por.some(({ nodo }) => nodo.marco === uno.marco));
  const porAqui = luzDe(estado, 'camino');
  const marcando = luzDe(estado, 'marcas');
  const mas = { aparte: [0, 1.2, 0], turno: 0.3 } as const satisfies Mas;
  return [
    caja(
      'arbol',
      'arbol',
      [ARBOL.x + ARBOL.ancho / 2, 0, ARBOL.z + ARBOL.fondo / 2],
      [ARBOL.ancho, MESA, ARBOL.fondo],
      'plastico',
      { tono: 0.3, luz: 0.12 * luzDe(estado, 'arbol'), turno: 0 },
    ),
    caja('arbol/titulo', 'arbol', [ARBOL.x + 2.5, MESA, ARBOL.z + 6.4], [4.4, 0.06, 1.5], 'resina', {
      impresos: [letra('árbol', 1.35, [0, 0], { tinta: 'claro' })],
      ...mas,
    }),
    enJuego
      ? caja('vuelta', 'marcas', [ARBOL.x + 2.5, MESA, ARBOL.z + 8.75], [4.4, 0.4, 2.7], 'papel', {
          luz: 0.5 * marcando,
          impresos: [letra('vuelta', 1.2, [0, -0.6]), letra(String(marcas.vuelta), 1.3, [0, 0.66])],
          ...mas,
        })
      : guardada('vuelta', 'marcas', [ARBOL.x + 2.5, ARBOL.z + 8.75]),
    ...ramas.flatMap((rama): readonly Solido[] => {
      const { camino, arbol: uno, como } = rama;
      const [x, z] = enElArbol(camino);
      const id = `rama/${camino}`;
      const { alto, pintura } = COMO_QUEDA[como];
      const [material, tono] = pintura;
      const luz = 0.6 * porAqui * Number(enElCamino(rama));
      const seVe = existe(camino);
      const tinta: Pick<Impreso, 'tinta'> = { tinta: como === 'mirada' ? 'tinta' : 'claro' };
      const tarjeta = (dice: string, ancho: number, corrida = 0): Solido =>
        caja(id, 'arbol', [x + corrida, MESA, z], [ancho, alto, DE_FONDO], material, {
          tono,
          luz,
          impresos: dice === '' ? [] : [letra(dice, LETRA_DEL_ARBOL, [0, 0], tinta)],
          ...mas,
        });
      // El hilo va por encima de las dos tarjetas. Si fuera por la mesa, lo taparía el canto de la de arriba.
      const sube = ((): Solido => {
        const madre = ramas.find((otra) => otra.camino === camino.slice(0, -1));
        if (camino === '' || madre === undefined || !seVe) return hiloGuardado(`${id}/hilo`, 'arbol', [x, z]);
        const [mx, mz] = enElArbol(madre.camino);
        const seBaja = como === 'mirada';
        return hilo(
          `${id}/hilo`,
          'arbol',
          [mx + Math.sign(x - mx) * 0.7, MESA + COMO_QUEDA[madre.como].alto, mz + DE_FONDO / 2 - 0.1],
          [x, MESA + alto, z - DE_FONDO / 2 + 0.1],
          seBaja ? 0.09 : 0.05,
          seBaja ? 'cobre' : 'resina',
          { luz, ...mas },
        );
      })();
      if (!seVe)
        return [
          guardada(id, 'arbol', [x, z]),
          sube,
          ...(uno.clase === 'hoja' ? [guardada(`${id}/marca`, 'marcas', [x, z])] : []),
        ];
      if (uno.clase === 'macizo')
        return [
          caja(id, 'arbol', [x, MESA, z], [1.5, alto, DE_FONDO], 'oxido', {
            tono: -0.35,
            ...mas,
          }),
          sube,
        ];
      if (uno.clase === 'nodo') return [tarjeta(hechoYa(uno.marco) ? nombreDe(uno) : '', NODO), sube];
      const suya = marcas.de.get(uno.numero);
      const deAhora = estaMarcada(marcas, uno.numero);
      const conMarca = enJuego && suya !== undefined;
      return [
        tarjeta(acabado ? String(uno.numero) : '', acabado ? HOJA : NODO, acabado ? -MARCA / 2 : 0),
        sube,
        conMarca
          ? caja(
              `${id}/marca`,
              'marcas',
              [x + HOJA / 2, MESA, z],
              [MARCA - 0.08, deAhora ? COMO_QUEDA.mirada.alto : 0.14, DE_FONDO],
              'carton',
              {
                tono: deAhora ? 0.35 : -0.45,
                luz: 0.6 * marcando * Number(deAhora),
                impresos: [
                  letra(String(suya), LETRA_DEL_ARBOL, [0, 0], { tinta: deAhora ? 'tinta' : 'claro' }),
                ],
                ...mas,
              },
            )
          : guardada(`${id}/marca`, 'marcas', [x, z]),
      ];
    }),
  ];
}

/* — Las listas ————————————————————————————————————————————————————————————————————————————————————— */

const LISTAS = { x: 10.6, z: 1.6, ancho: 12.2, fondo: 10.4 } as const;
const ENTRE_FILAS = 1;
const enFila = (i: number): number => 1.88 + i * ENTRE_FILAS;
/** La tira de la izquierda, en la que pone de quién es cada lista, y lo que miden las filas. */
const [TIRA, FILA] = [1.5, 10.3] as const;
/** Un número por hoja, siempre en su columna. */
const enColumna = (hoja: number): number => (hoja - 5) * 1.12;

function listas(estado: Estado): readonly Solido[] {
  const { nivel, filas, marcas, enJuego } = estado;
  const x = LISTAS.x + LISTAS.ancho / 2;
  const fondoDeLasFilas = nivel.hojas.length * ENTRE_FILAS;
  const enMedio = enFila((nivel.hojas.length - 1) / 2);
  const sube = { aparte: [0, 1, 0], turno: 0.4 } as const satisfies Mas;
  return [
    caja(
      'listas',
      'listas',
      [x, 0, LISTAS.z + LISTAS.fondo / 2],
      [LISTAS.ancho, MESA, LISTAS.fondo],
      'carton',
      {
        tono: -0.2,
        luz: MARCO * luzDe(estado, 'listas'),
        turno: 0,
      },
    ),
    nombre(estado, 'listas', 'listas', { en: [LISTAS.x + 2.7, LISTAS.z + 0.7], ancho: 5.1, alto: 1.3 }, sube),
    caja(
      'listas/de-quien',
      'listas',
      [LISTAS.x + 0.15 + TIRA / 2, MESA, LISTAS.z + enMedio],
      [TIRA, 0.2, fondoDeLasFilas - 0.08],
      'resina',
      {
        impresos: nivel.hojas.map(({ numero }, i) =>
          letra(String(numero), 1.2, [0, enFila(i) - enMedio], { tinta: 'claro' }),
        ),
        ...sube,
      },
    ),
    ...nivel.hojas.map(({ numero }, i): Solido => {
      const suya = filas.get(numero) ?? [];
      const deAhora = enJuego ? marcas.hoja === numero : suya.length > 0 && filas.size === 1;
      return caja(
        `lista/${String(numero)}`,
        'listas',
        [LISTAS.x + 0.15 + TIRA + 0.08 + FILA / 2, MESA, LISTAS.z + enFila(i)],
        [FILA, deAhora ? 0.4 : 0.2, 0.92],
        'papel',
        {
          tono: deAhora ? 0.3 : -0.12,
          luz: deAhora ? 0.5 * luzDe(estado, 'fila') : 0,
          impresos: suya.map((hoja) => letra(String(hoja), 1.2, [enColumna(hoja), 0])),
          ...sube,
        },
      );
    }),
  ];
}

/* — La luz de una pared ————————————————————————————————————————————————————————————————————————————— */

const LUZ = { x: 13.35, z: -12, ancho: 9.45, fondo: 5.6 } as const;
/** Lo que ocupa una medida, y la esquina de la de más arriba a la izquierda. */
const MEDIDA: Planta = [0.82, 0.58];
const PRIMERA: Planta = [LUZ.x + (LUZ.ancho - 11 * MEDIDA[0]) / 2, LUZ.z + 0.2];
/** Cada escalón son 16 de los 256 valores que puede tener una medida. */
export const ESCALON = 16;
const ESCALONES = Array.from({ length: 15 }, (_, i) => i + 1);
/** Los trozos sueltos que puede tener un escalón como mucho, en cualquiera de los pasos. Lo vigila una prueba. */
export const SUELTOS = 2;
const ALZA = 0.08;

/** Las medidas que llegan a un valor, en filas de arriba abajo. */
export function lasQueLlegan(medidas: readonly number[], valor: number): readonly Fila[] {
  const cuantas = medidas.length / (ALTO + 1);
  return Array.from({ length: ALTO + 1 }, (_, i): Fila => {
    const suyas = medidas.slice((ALTO - i) * cuantas, (ALTO - i + 1) * cuantas);
    return {
      y0: i,
      y1: i + 1,
      trozos: suyas.flatMap((una, s): Fila['trozos'] => {
        if (una < valor || (suyas[s - 1] ?? -1) >= valor) return [];
        const fin = suyas.findIndex((otra, j) => j > s && otra < valor);
        return [[s, fin === -1 ? cuantas : fin]];
      }),
    };
  });
}

function luz(estado: Estado): readonly Solido[] {
  const { medidas } = estado;
  const x = LUZ.x + LUZ.ancho / 2;
  const [ancho, alto] = [11 * MEDIDA[0], 7 * MEDIDA[1]];
  const enMesa = ([s, t]: readonly [number, number]): Planta => [
    PRIMERA[0] + s * MEDIDA[0],
    PRIMERA[1] + t * MEDIDA[1],
  ];
  return [
    caja('luz', 'luz', [x, 0, LUZ.z + LUZ.fondo / 2], [LUZ.ancho, MESA, LUZ.fondo], 'carton', {
      tono: -0.2,
      luz: MARCO * luzDe(estado, 'luz'),
      turno: 0,
    }),
    nombre(
      estado,
      'luz',
      'luz',
      { en: [x, LUZ.z + LUZ.fondo - 0.62], ancho: LUZ.ancho - 0.2, alto: 1.35 },
      // La caché, que está delante, sube esto mismo.
      { aparte: [0, 0.8, 0], turno: 0.4 },
    ),
    caja('luz/pared', 'luz', [x, MESA, PRIMERA[1] + alto / 2], [ancho + 0.16, 0.06, alto + 0.16], 'resina', {
      turno: 0,
    }),
    ...ESCALONES.flatMap((escalon) => {
      const suyas = medidas === null ? [] : islas(lasQueLlegan(medidas, escalon * ESCALON));
      return Array.from({ length: SUELTOS }, (_, i): Solido => {
        const isla = suyas[i];
        return recorte(
          `luz/${String(escalon)}/${String(i)}`,
          'luz',
          isla === undefined
            ? null
            : {
                contorno: isla.contorno.map(enMesa),
                huecos: isla.huecos.map((hueco) => hueco.map(enMesa)),
                alto: MESA + 0.06 + (escalon - 1) * ALZA,
                grosor: ALZA,
              },
          [x, LUZ.z + 2],
          ['papel', -0.85 + escalon * 0.1],
          { aparte: [0, 0.5 + escalon * 0.12, 0], turno: 0.4 },
        );
      });
    }),
  ];
}

export const taller = (estado: Estado): readonly Solido[] => [
  ...arbol(estado),
  ...listas(estado),
  ...luz(estado),
];
