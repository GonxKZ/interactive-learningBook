/**
 * Un taller. Al fondo, el plan: una caja con cuatro troqueles y la mesa de los resultados a medias. Delante, la línea por la
 * que pasan los datos, con cuatro prensas que usan esos troqueles. Y en el borde, una regla de tiempo: lo que ha costado
 * hacer el plan y, al lado y a la misma escala, lo que cuesta cada pasada.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Si se ha pedido el plan, y lo que hay hecho de él. */
  readonly plan: 'pedido' | 'compilado' | 'hecho';
  /** Dónde están los datos: 0 sin entrar, de 1 a 4 en una prensa y 5 fuera. */
  readonly pasan: number;
  /** Las pasadas que lleva hechas la regla de tiempo. */
  readonly pasadas: number;
  readonly enciende: 'programa' | 'kernels' | 'borrador' | 'linea' | 'factores' | 'ultimo' | 'salida' | null;
}

const HECHO: Estado = { plan: 'hecho', pasan: 0, pasadas: 0, enciende: null };
export const REPOSO: Estado = { ...HECHO, pasadas: 6 };

export const estadoDelPaso = pasosDe<Estado>({
  'una-vez-y-muchas': [
    { ...HECHO, plan: 'pedido', enciende: 'programa' },
    { ...HECHO, plan: 'compilado', enciende: 'kernels' },
    { ...HECHO, enciende: 'borrador' },
    { ...HECHO, pasadas: 1, enciende: 'linea' },
    { ...HECHO, pasan: 3, pasadas: 1, enciende: 'factores' },
    { ...HECHO, pasan: 4, pasadas: 1, enciende: 'ultimo' },
    { ...HECHO, pasan: 5, pasadas: 6, enciende: 'salida' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const LINEA_Z = 1.7;
const PLAN_Z = -4.6;
/** Dónde está cada prensa, y encima de ella, al fondo, su troquel. */
const PRENSAS = [-5.1, -1.3, 2.5, 6.3] as const;
const MS = 26 / 194;
const TIEMPO_Z = 6.6;

/** El troquel de un kernel. Los tres que transforman son iguales, y el que recoloca, no. */
const troquel = (id: string, pieza: string, [x, y, z]: V3, cual: number, luz: number): readonly Solido[] => [
  caja(id, pieza, [x, y, z], [2.6, 0.45, 2.2], 'aluminio', { luz, tono: cual === 3 ? -0.35 : 0 }),
  {
    ...(cual === 3
      ? caja(`${id}/dibujo`, pieza, [x - 0.75, y + 0.45, z], [0.4, 0.3, 1.7], 'oro', { luz })
      : caja(`${id}/dibujo`, pieza, [x - 0.75, y + 0.45, z - 0.55], [0.4, 0.3, 0.4], 'oro', { luz })),
    copias: { cuantas: cual === 3 ? [3, 1, 1] : [3, 1, 3], paso: [0.75, 1, 0.55] },
  },
];

function plan({ plan: como, enciende }: Estado): readonly Solido[] {
  const estan = como !== 'pedido';
  const luce = enciende === 'kernels' ? 0.8 : 0;
  const pared = (id: string, en: V3, mide: V3): Solido =>
    caja(`caja/${id}`, 'plan', en, mide, 'carton', { tono: -0.25 });
  return [
    pared('suelo', [2.6, 0, PLAN_Z], [22.6, 0.3, 3.6]),
    pared('fondo', [2.6, 0.3, PLAN_Z - 1.65], [22.6, 0.8, 0.3]),
    pared('izquierda', [-8.55, 0.3, PLAN_Z], [0.3, 0.8, 3.6]),
    pared('derecha', [13.75, 0.3, PLAN_Z], [0.3, 0.8, 3.6]),
    ...PRENSAS.flatMap((x, i) =>
      estan
        ? troquel(`troquel/${String(i)}`, 'plan/kernels', [x, 0.3, PLAN_Z], i, luce)
        : [
            caja(`molde/${String(i)}`, 'plan/kernels', [x, 0.3, PLAN_Z], [2.6, 0.05, 2.2], 'papel', {
              tono: -0.3,
            }),
          ],
    ),
    // La mesa en la que un kernel deja lo que recoge el siguiente.
    caja(
      'borrador',
      'plan/borrador',
      [10.9, 0.3, PLAN_Z],
      [4.8, como === 'hecho' ? 0.5 : 0.05, 2.6],
      'papel',
      {
        luz: enciende === 'borrador' ? 0.8 : 0,
        ...(como === 'hecho' && { impresos: [letra('64 MiB', 1.15)] }),
      },
    ),
  ];
}

function programa({ enciende }: Estado): readonly Solido[] {
  const X = -13.2;
  const [pide, lanza] = [enciende === 'programa', enciende === 'linea' || enciende === 'salida'];
  return [
    caja('zocalo', 'programa', [X, 0, PLAN_Z + 0.4], [4.2, 0.5, 4], 'ceramica'),
    caja('tapa', 'programa', [X, 0.5, PLAN_Z + 0.4], [3.3, 0.4, 3], 'aluminio', {
      luz: pide || lanza ? 0.7 : 0,
      impresos: [letra('CPU', 1.25)],
    }),
    ...flecha(
      'pide-el-plan',
      'programa',
      [X + 1.8, 0.7, PLAN_Z],
      [-8.6, 0.8, PLAN_Z],
      { arco: 0.8, radio: 0.13 },
      {
        luz: pide ? 1 : 0,
      },
    ),
    ...flecha(
      'lanza',
      'programa',
      [X, 0.7, PLAN_Z + 1.8],
      [X + 0.6, 1.15, LINEA_Z - 1.4],
      { arco: 0.6, radio: 0.13 },
      { luz: lanza ? 1 : 0 },
    ),
  ];
}

/** Los números, y el sitio por el que van: antes de la primera prensa, en una de ellas o al otro lado. */
function datos({ pasan, enciende }: Estado): readonly Solido[] {
  const [ENTRA, SALE] = [-11.9, 12.1];
  const x = pasan === 0 ? ENTRA : pasan === 5 ? SALE : (PRENSAS[pasan - 1] ?? 0);
  const enPrensa = pasan >= 1 && pasan <= 4;
  const pieza =
    pasan === 0
      ? 'entrada'
      : pasan === 5
        ? 'salida'
        : pasan === 4
          ? 'ejecucion/ultimo'
          : 'ejecucion/factores';
  return [
    caja('bandeja-de-entrada', 'entrada', [ENTRA, 0, LINEA_Z], [4.4, 0.3, 4], 'ceramica'),
    caja('bandeja-de-salida', 'salida', [SALE, 0, LINEA_Z], [4.4, 0.3, 4], 'ceramica', {
      luz: enciende === 'salida' ? 0.3 : 0,
    }),
    // Una casilla por cada muchos números. Las frecuencias son la mitad y cada una abulta el doble.
    {
      ...caja(
        'numeros',
        pieza,
        enPrensa ? [x - 0.88, 0.5, LINEA_Z - 0.88] : [x - 1.4, 0.3, LINEA_Z - 1.4],
        pasan === 5 ? [0.32, 0.62, 0.32] : enPrensa ? [0.2, 0.2, 0.2] : [0.32, 0.31, 0.32],
        'papel',
        { luz: 0.9, aparte: [0, 0.9, 0], turno: 0.4 },
      ),
      copias:
        pasan === 5
          ? { cuantas: [4, 1, 8], paso: [0.93, 1, 0.4] }
          : { cuantas: [8, 1, 8], paso: enPrensa ? [0.25, 1, 0.25] : [0.4, 1, 0.4] },
    },
    ...cartela('dice-entrada', 'entrada', [ENTRA, 0, LINEA_Z + 2.6], {
      renglones: ['datos'],
      cuerpo: 0.95,
      ancho: 4.4,
    }),
    ...cartela('dice-salida', 'salida', [SALE + 0.3, 0, LINEA_Z + 3.1], {
      renglones: ['frecuencias'],
      cuerpo: 0.95,
      fondo: 1.35,
    }),
  ];
}

/** La línea: cuatro prensas en fila, cada una con el troquel que le da el plan. */
function linea({ plan: como, pasan, enciende }: Estado): readonly Solido[] {
  return [
    caja('cinta', 'ejecucion', [0.1, 0, LINEA_Z], [19.6, 0.3, 2.6], 'plastico', {
      luz: enciende === 'linea' ? 0.35 : 0,
    }),
    ...PRENSAS.flatMap((x, i): readonly Solido[] => {
      const pieza = i === 3 ? 'ejecucion/ultimo' : 'ejecucion/factores';
      const usada = (enciende === 'factores' && i < 3) || (enciende === 'ultimo' && i === 3);
      const luz = usada ? 0.9 : enciende === 'linea' ? 0.5 : 0;
      // Con los datos dentro, la prensa está abierta: se ve lo que entra y el troquel encima.
      const alto = pasan === i + 1 ? 1.5 : 0.95;
      return [
        ...([-1, 1] as const).map((lado) =>
          caja(
            `poste/${String(i)}/${String(lado)}`,
            pieza,
            [x + lado * 1.45, 0.3, LINEA_Z],
            [0.25, 1.9, 0.6],
            'oxido',
          ),
        ),
        caja(`mesa/${String(i)}`, pieza, [x, 0.3, LINEA_Z], [2.5, 0.2, 2.4], 'aluminio'),
        ...(como === 'hecho' ? troquel(`en-la-prensa/${String(i)}`, pieza, [x, alto, LINEA_Z], i, luz) : []),
        // De dónde ha salido el troquel.
        ...flecha(
          `del-plan/${String(i)}`,
          'plan/kernels',
          [x, 0.8, PLAN_Z + 1.2],
          [x, 1.5, LINEA_Z - 1.1],
          { arco: 0.5, radio: 0.09, tendida: como === 'hecho' },
          { luz: enciende === 'linea' ? 1 : 0 },
        ),
      ];
    }),
  ];
}

/** La regla de tiempo. Una pasada mide lo que le toca al lado de los 194 ms del plan. */
function tiempo({ plan: como, pasadas, enciende }: Estado): readonly Solido[] {
  const IZQUIERDA = -14.4;
  const largo = 194 * MS;
  const suyo = 2.3 * MS;
  const pagado = como !== 'pedido';
  return [
    caja('regla-de-tiempo', null, [0, -0.1, TIEMPO_Z], [30, 0.1, 1.7], 'carton', { tono: 0.2 }),
    caja(
      'lo-del-plan',
      'plan',
      [IZQUIERDA + largo / 2, 0, TIEMPO_Z],
      [largo, pagado ? 0.45 : 0.02, 1.2],
      'cobre',
      {
        luz: enciende === 'kernels' ? 0.9 : 0,
        ...(pagado && { impresos: [letra('el plan, 194 ms', 1.15)] }),
      },
    ),
    ...Array.from({ length: 6 }, (_, i) =>
      caja(
        `pasada/${String(i)}`,
        'ejecucion',
        [IZQUIERDA + largo + 0.3 + i * (suyo + 0.12), 0, TIEMPO_Z],
        [suyo, i < pasadas ? 0.45 : 0.02, 1.2],
        'oro',
        { luz: i < pasadas && (enciende === 'linea' || enciende === 'salida') ? 1 : 0 },
      ),
    ),
    ...cartela(
      'dice-pasada',
      'ejecucion',
      [IZQUIERDA + largo + 0.4, -0.1, TIEMPO_Z + 1.7],
      { renglones: ['2,3 ms'], cuerpo: 0.95 },
      { luz: enciende === 'linea' ? 0.8 : 0 },
    ),
  ];
}

export const montaje = (estado: Estado): Montaje =>
  conCamara([...plan(estado), ...programa(estado), ...linea(estado), ...datos(estado), ...tiempo(estado)], {
    grados: -9,
    altura: 43,
  });
