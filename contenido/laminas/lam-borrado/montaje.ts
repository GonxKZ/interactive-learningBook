/**
 * Cuatro terrazas, una debajo de otra: lo que se escribe, lo que se compila, la línea que usa la caja y la memoria. En verde
 * va lo que hay entre ángulos y cada `T`. Al bajar a `Caja.class` ya no está, y solo se guarda en `Signature`. En negro va lo
 * que pone el compilador en su lugar: la cota, el puente y la comprobación.
 *
 * Abajo hay dos objetos, con un diente por cada byte. En ninguno pone de qué es la caja.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enCuesta, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/* ---- Los pasos ---- */

const RECORRIDOS = {
  'sacar-el-numero': ['uso', 'memoria/caja', 'clase/dato', 'uso/conversion', 'memoria/numero'],
  'ordenar-cajas': ['clase/puente', 'clase/compara', 'clase/dato'],
  'compilar-contra-el-archivo': ['clase/firma', 'uso', 'uso/conversion'],
} as const;
type Recorrido = keyof typeof RECORRIDOS;
export interface Estado {
  readonly toca: (typeof RECORRIDOS)[Recorrido][number] | null;
  /** El número ya está en la variable. */
  readonly sacado: boolean;
}
export const REPOSO: Estado = { toca: null, sacado: true };
export const estadoDelPaso = pasosDe<Estado>({
  'sacar-el-numero': RECORRIDOS['sacar-el-numero'].map((toca) => ({
    toca,
    sacado: toca === 'memoria/numero',
  })),
  'ordenar-cajas': RECORRIDOS['ordenar-cajas'].map((toca) => ({ toca, sacado: true })),
  'compilar-contra-el-archivo': RECORRIDOS['compilar-contra-el-archivo'].map((toca) => ({
    toca,
    sacado: false,
  })),
}) satisfies EstadoDelPaso<Estado>;
const luzDe = (pieza: string, { toca }: Estado): number => (pieza === toca ? 1 : 0);

/* ---- Las terrazas ---- */

const ANCHO = 25.9;
const FONDO = 2;
const [BAJA, DE_TERRAZA] = [0.42, 1] as const;
const TERRAZAS = [
  { pieza: 'fuente', filas: ['archivo', 'metodos'], material: 'carton', tono: 0.15 },
  { pieza: 'clase', filas: ['campo', 'llamadas', 'firma'], material: 'carton', tono: -0.3 },
  { pieza: 'uso', filas: ['linea', 'comprobacion'], material: 'carton', tono: 0.15 },
  { pieza: 'memoria', filas: ['caja', 'numero'], material: 'plastico', tono: 0 },
] as const;
type Fila = (typeof TERRAZAS)[number]['filas'][number];
const FILAS: readonly Fila[] = TERRAZAS.flatMap(({ filas }) => [...filas]);
const DETRAS = (-FILAS.length * FONDO) / 2;
/** Lo que baja cada fila desde la primera: poco dentro de una terraza y más al pasar a la siguiente. */
const cuantoBaja = (fila: Fila): number => {
  const terraza = TERRAZAS.findIndex(({ filas }) => filas.some((una) => una === fila));
  return (FILAS.indexOf(fila) - terraza) * BAJA + terraza * DE_TERRAZA;
};
const PIE = cuantoBaja('numero') + 0.9;
/** Un punto de una fila. `atras` es lo que hay hasta su borde de delante. */
const enLaFila = (fila: Fila, x: number, atras = 0.15): V3 => [
  x,
  PIE - cuantoBaja(fila),
  DETRAS + (FILAS.indexOf(fila) + 1) * FONDO - atras,
];
const lasTerrazas: readonly Solido[] = TERRAZAS.flatMap(({ pieza, filas, material, tono }) =>
  filas.map((fila) => {
    const [x, y, z] = enLaFila(fila, 0, FONDO / 2);
    return caja(`terraza/${fila}`, pieza, [x, 0, z], [ANCHO, y, FONDO], material, { tono });
  }),
);

/* ---- Lo que se lee ---- */

const CUERPO = 1.25;
const ALTO = 1.55;
const INCLINADA = (35 * Math.PI) / 180;
const paraLeer = (texto: string, veces = 1): number =>
  (Array.from(texto).length * 0.62 * CUERPO + 0.2) * veces;
/** Lo de atrás queda más lejos y va algo más grande, para que en un móvil se lea igual. */
const VECES = { archivo: 1.13, metodos: 1.13, campo: 1.1, llamadas: 1.02 } as const;
/** Verde lo que va entre ángulos, y negro lo que pone el compilador. */
const DE_QUE: Readonly<Record<'normal' | 'angulos' | 'puesto', Material>> = {
  normal: 'papel',
  angulos: 'laca',
  puesto: 'resina',
};
interface Ficha extends Mas {
  readonly dice: string;
  readonly es?: keyof typeof DE_QUE;
  readonly veces?: number;
  readonly rotulo?: boolean;
}
/** Todo lo que se lee sube a la vez al separar las piezas, con sus hilos. */
const SUBE: Mas = { aparte: [0, 1.3, 0] };
/** Una ficha en cuesta. `izquierda` es su esquina de delante. */
const ficha = (
  id: string,
  pieza: string,
  [izquierda, y, z]: V3,
  { dice, es = 'normal', veces = 1, rotulo = false, ...mas }: Ficha,
): Solido =>
  enCuesta(
    caja(
      id,
      pieza,
      [izquierda + paraLeer(dice, veces) / 2, y, z],
      [paraLeer(dice, veces) - 0.05, 0.25, ALTO * veces],
      DE_QUE[es],
      {
        impresos: [
          letra(dice, CUERPO * veces, [0, 0], {
            ...(es !== 'normal' && { tinta: 'claro' }),
            ...(rotulo && { letra: 'interfaz' }),
          }),
        ],
        ...SUBE,
        ...mas,
      },
    ),
  );
/** Varias fichas pegadas, como los trozos de un renglón que se va a cortar. */
function renglon(
  id: string,
  pieza: string,
  en: V3,
  trozos: readonly (readonly [dice: string, es?: keyof typeof DE_QUE])[],
  mas: Mas & { readonly veces?: number } = {},
): readonly Solido[] {
  let [izquierda] = en;
  return trozos.map(([dice, es = 'normal'], i) => {
    const suya = ficha(`${id}/${String(i)}`, pieza, [izquierda, en[1], en[2]], { dice, es, ...mas });
    izquierda += paraLeer(dice, mas.veces);
    return suya;
  });
}
/** El borde de arriba de una ficha en cuesta, en `x`, visto desde el de abajo. */
const porArriba = ([x, y, z]: V3, veces = 1): V3 => [
  x,
  y + ALTO * veces * Math.sin(INCLINADA) + 0.12,
  z - ALTO * veces * Math.cos(INCLINADA) - 0.12,
];
const porAbajo = ([x, y, z]: V3): V3 => [x, y + 0.12, z + 0.2];

/* ---- Lo que se escribe y lo que se compila ---- */

const [IZQUIERDA, DERECHA] = [-12.85, 12.85] as const;
const DE_COMPARA = [['compareTo(Caja'], ['<T>', 'angulos'], [')']] as const satisfies readonly (readonly [
  string,
  (keyof typeof DE_QUE)?,
])[];
const COTA = 'T extends Comparable<T>';
const PUENTE = 'compareTo(Object)';
const BORRADA = 'compareTo(Caja)';
/** Las de la primera fila van más atrás, que las de la segunda son grandes y las taparían. */
const AL_FONDO = 0.5;
const DATO = -5.6;
const anchoDeCompara = DE_COMPARA.reduce((van, [dice]) => van + paraLeer(dice, VECES.metodos), 0);

const loEscrito = (estado: Estado): readonly Solido[] => [
  ficha('rotulo/fuente', 'fuente', enLaFila('archivo', IZQUIERDA, AL_FONDO), {
    dice: '.java',
    rotulo: true,
    veces: VECES.archivo,
  }),
  ...renglon(
    'cota',
    'fuente/cota',
    enLaFila('archivo', DERECHA - paraLeer(COTA, VECES.archivo), AL_FONDO),
    [[COTA, 'angulos']],
    {
      veces: VECES.archivo,
      luz: luzDe('fuente/cota', estado),
    },
  ),
  ...renglon('dame', 'fuente/dame', enLaFila('metodos', IZQUIERDA), [['T', 'angulos'], ['dame()']], {
    veces: VECES.metodos,
    luz: luzDe('fuente/dame', estado),
  }),
  ...renglon('compara', 'fuente/compara', enLaFila('metodos', DERECHA - anchoDeCompara), DE_COMPARA, {
    veces: VECES.metodos,
    luz: luzDe('fuente/compara', estado),
  }),
];

const loCompilado = (estado: Estado): readonly Solido[] => [
  ficha('rotulo/clase', 'clase', enLaFila('campo', IZQUIERDA), {
    dice: '.class',
    rotulo: true,
    veces: VECES.campo,
  }),
  ...renglon('dato', 'clase/dato', enLaFila('campo', DATO), [['Comparable', 'puesto'], ['dato']], {
    veces: VECES.campo,
    luz: luzDe('clase/dato', estado),
  }),
  ...renglon('puente', 'clase/puente', enLaFila('llamadas', IZQUIERDA), [[PUENTE, 'puesto']], {
    veces: VECES.llamadas,
    luz: luzDe('clase/puente', estado),
  }),
  ...renglon(
    'borrada',
    'clase/compara',
    enLaFila('llamadas', DERECHA - paraLeer(BORRADA, VECES.llamadas)),
    [[BORRADA]],
    {
      veces: VECES.llamadas,
      luz: luzDe('clase/compara', estado),
    },
  ),
  ...renglon(
    'firma',
    'clase/firma',
    enLaFila('firma', IZQUIERDA),
    [['Signature'], ['T', 'angulos'], ['dame()']],
    { luz: luzDe('clase/firma', estado) },
  ),
];

/* ---- La línea y la memoria ---- */

const LINEA = 'Integer n = caja.dame()';
const COMPRUEBA = 'checkcast Integer';
const NUMERO = '1945';
const laLinea = (estado: Estado): readonly Solido[] => [
  ficha('uso', 'uso', enLaFila('linea', IZQUIERDA), { dice: LINEA, luz: luzDe('uso', estado) }),
  ficha('conversion', 'uso/conversion', enLaFila('comprobacion', DERECHA - paraLeer(COMPRUEBA)), {
    dice: COMPRUEBA,
    es: 'puesto',
    luz: luzDe('uso/conversion', estado),
  }),
  // Es el número del objeto, que llega aquí cuando ya se sabe que es un `Integer`.
  estado.sacado
    ? ficha('sale', 'memoria/numero', enLaFila('linea', IZQUIERDA + paraLeer(LINEA) + 0.6), {
        dice: NUMERO,
        luz: estado.toca === 'memoria/numero' ? 1 : 0,
      })
    : caja('sale', 'memoria/numero', enLaFila('numero', NUMERO_EN + 9, 1.2), [0.4, 0.1, 0.4], 'papel'),
];

const [BYTES, DE_CABECERA, DIENTE] = [16, 12, 0.85] as const;
const DE_OBJETO = BYTES * DIENTE;
const CAJA_EN = IZQUIERDA;
/** El segundo objeto empieza debajo de la referencia del primero. */
const NUMERO_EN = DERECHA - DE_OBJETO - 0.1;
function objeto(
  cual: 'caja' | 'numero',
  x: number,
  {
    nombre,
    campo,
    material,
  }: { readonly nombre: string; readonly campo: string | null; readonly material: Material },
  estado: Estado,
): readonly Solido[] {
  const pieza = `memoria/${cual}`;
  const sangria = campo === null ? 0.15 : 1.3;
  const luz = luzDe(pieza, estado);
  const [, y, z] = enLaFila(cual, x);
  return [
    caja(`${cual}/base`, pieza, [x + DE_OBJETO / 2, y, z - 0.85], [DE_OBJETO + 0.2, 0.2, 1.75], 'estaño', {
      luz,
      ...SUBE,
    }),
    ...Array.from({ length: BYTES }, (_, i) =>
      caja(
        `byte/${cual}/${String(i)}`,
        pieza,
        [x + (i + 0.5) * DIENTE, y + 0.2, z - 0.2],
        [DIENTE - 0.12, 0.25, 0.36],
        i < DE_CABECERA ? 'aluminio' : material,
        { luz, ...SUBE },
      ),
    ),
    ficha(`objeto/${cual}`, pieza, [x + sangria, y + 0.3, z - 0.5], { dice: nombre, luz }),
    ...(campo === null
      ? []
      : [
          ficha(`objeto/${cual}/dato`, pieza, [x + DE_OBJETO - paraLeer(campo) + 0.1, y + 0.3, z - 0.5], {
            dice: campo,
            luz,
          }),
        ]),
  ];
}
const laMemoria = (estado: Estado): readonly Solido[] => [
  ficha('rotulo/memoria', 'memoria', enLaFila('numero', IZQUIERDA), { dice: 'memoria', rotulo: true }),
  ...objeto('caja', CAJA_EN, { nombre: 'Caja', campo: null, material: 'cobre' }, estado),
  ...objeto('numero', NUMERO_EN, { nombre: 'Integer', campo: NUMERO, material: 'oro' }, estado),
];

/* ---- Los hilos ---- */

function losHilos(estado: Estado): readonly Solido[] {
  const { toca } = estado;
  const enLosDos = (uno: string, otro: string): number => (toca === uno || toca === otro ? 1 : 0);
  const hilo = (
    id: string,
    pieza: string,
    de: V3,
    a: V3,
    { arco, luz }: { readonly arco: number; readonly luz: number },
  ): readonly Solido[] => flecha(id, pieza, de, a, { radio: 0.12, arco }, { luz, ...SUBE });
  const deLaReferencia = CAJA_EN + (DE_CABECERA + 2) * DIENTE;
  /** La esquina del segundo objeto, a la izquierda de su nombre. */
  const enLaBase = ((): V3 => {
    const [x, y, z] = enLaFila('numero', NUMERO_EN + 0.6, 1);
    return [x, y + 0.4, z];
  })();
  return [
    ...hilo(
      'va/cota',
      'clase/dato',
      porAbajo(enLaFila('archivo', DATO + 0.8, AL_FONDO)),
      porArriba(enLaFila('campo', DATO + 1.2), VECES.campo),
      { arco: 0.7, luz: 0 },
    ),
    ...hilo(
      'va/compara',
      'clase/compara',
      porAbajo(enLaFila('metodos', DERECHA - 1.6)),
      porArriba(enLaFila('llamadas', DERECHA - 2), VECES.llamadas),
      { arco: 0.7, luz: 0 },
    ),
    ...hilo(
      'va/puente',
      'clase/puente',
      // Por delante de las dos, que por detrás pisaría el campo.
      porAbajo(enLaFila('llamadas', -1.6)),
      porAbajo(enLaFila('llamadas', 2.8)),
      { arco: 0.2, luz: enLosDos('clase/puente', 'clase/compara') },
    ),
    ...hilo('va/referencia', 'memoria/caja', porAbajo(enLaFila('caja', deLaReferencia, -0.05)), enLaBase, {
      arco: 0.35,
      luz: enLosDos('memoria/caja', 'memoria/numero'),
    }),
    ...hilo(
      'va/comprueba',
      'uso/conversion',
      porAbajo(enLaFila('comprobacion', 5.4)),
      porArriba(enLaFila('numero', 4.2, 0.5)),
      { arco: 0.8, luz: luzDe('uso/conversion', estado) },
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...lasTerrazas,
  ...loEscrito(estado),
  ...loCompilado(estado),
  ...laLinea(estado),
  ...laMemoria(estado),
  ...losHilos(estado),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -10, altura: 46 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
