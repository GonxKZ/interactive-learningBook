/**
 * Cada tipo es una forma. Un `int` es cuadrado, un `double` es redondo y un texto es una barra larga. Escribir `int` pone
 * en la línea un molde cuadrado: el 25 entra, y la barra se queda encima. La función tiene dos, uno por el que recibe y otro
 * por el que devuelve, y para saber si una llamada encaja basta con mirarlos.
 *
 * Detrás está lo que se firma al escribir `int`, y a la derecha, los 4 bytes que salen de ahí.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, celdas, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  readonly bytes: 'no' | 'reservados' | 'escritos';
  /** Si el nombre está ya puesto en su sitio de la memoria. */
  readonly nombrado: boolean;
  readonly valor: 'en-la-linea' | 'en-el-molde';
  readonly llamada: 'no' | 'entra' | 'sale';
  readonly texto: 'suelto' | 'se-mira' | 'no-cabe';
  readonly luz: readonly string[];
}

export const REPOSO: Estado = {
  bytes: 'escritos',
  nombrado: true,
  valor: 'en-la-linea',
  llamada: 'no',
  texto: 'suelto',
  luz: [],
};
const AL_EMPEZAR: Estado = { ...REPOSO, bytes: 'no', nombrado: false };

export const estadoDelPaso = pasosDe<Estado>({
  'una-variable': [
    { ...AL_EMPEZAR, luz: ['tipo'] },
    { ...AL_EMPEZAR, bytes: 'reservados', luz: ['representacion'] },
    { ...REPOSO, bytes: 'reservados', luz: ['nombre'] },
    { ...REPOSO, bytes: 'reservados', valor: 'en-el-molde', luz: ['valor'] },
    { ...REPOSO, luz: ['objeto'] },
  ],
  'una-llamada': [
    { ...REPOSO, luz: ['nombre'] },
    { ...REPOSO, llamada: 'entra', luz: ['entra'] },
    { ...REPOSO, llamada: 'sale', luz: ['sale'] },
  ],
  'no-encaja': [
    { ...REPOSO, luz: ['tipo'] },
    { ...REPOSO, texto: 'se-mira', luz: ['valores'] },
    { ...REPOSO, texto: 'no-cabe', luz: ['rechazo'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

const enciende = ({ luz }: Estado, pieza: string): number => (luz.includes(pieza) ? 0.9 : 0);

/** Los tres mandan en lo mismo: lo que cabe en el hueco es lo que admite el tipo. */
const HUECO = 2.7;
const TACO = 2.5;

const LINEA = { x: -9.6, z: 1.4, ancho: 19.4, fondo: 6, y: 0.4 } as const;
const MOLDE: V3 = [-15.9, LINEA.y, LINEA.z - 0.55];
const NOMBRE_EN_LA_LINEA: V3 = [-9, LINEA.y, LINEA.z + 0.3];
const VALOR_EN_LA_LINEA: V3 = [-2.9, LINEA.y, LINEA.z + 0.3];
const MEMORIA = { x: 11.4, z: 1.6 } as const;
const FUNCION = { x: 11.4, z: -6, ancho: 16.2, fondo: 5, alto: 1.8 } as const;
const ENTRA: V3 = [FUNCION.x - 5.2, FUNCION.alto, FUNCION.z - 0.9];
const SALE: V3 = [FUNCION.x + 5.2, FUNCION.alto, FUNCION.z - 0.9];

const DE_LA_LINEA: Mas = { aparte: [-1.5, 0.4, 1.6], turno: 0.3 };
const DEL_CONTRATO: Mas = { aparte: [-1.5, 1.4, -2], turno: 0.1 };
const DE_LA_FUNCION: Mas = { aparte: [1.5, 0.8, -2], turno: 0.1 };
const DE_LA_MEMORIA: Mas = { aparte: [1.5, 0.2, 1.6], turno: 0.4 };

/** Cuatro listones alrededor de un hueco cuadrado. El de delante es más ancho si lleva algo escrito. */
function moldeCuadrado(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  { alto, delante, letrero, luz }: { alto: number; delante: number; letrero?: string; luz: number },
  mas: Mas,
): readonly Solido[] {
  const liston = 0.85;
  const ancho = HUECO + 2 * liston;
  const comun: Mas = { luz, tono: 0.15, ...mas };
  return [
    caja(`${id}/atras`, pieza, [x, y, z - (HUECO + liston) / 2], [ancho, alto, liston], 'resina', comun),
    caja(`${id}/izquierda`, pieza, [x - (HUECO + liston) / 2, y, z], [liston, alto, HUECO], 'resina', comun),
    caja(`${id}/derecha`, pieza, [x + (HUECO + liston) / 2, y, z], [liston, alto, HUECO], 'resina', comun),
    caja(`${id}/delante`, pieza, [x, y, z + (HUECO + delante) / 2], [ancho, alto, delante], 'resina', {
      ...comun,
      impresos: letrero === undefined ? [] : [letra(letrero, 1.5)],
    }),
  ];
}

/** En el sentido de las agujas del reloj, visto desde arriba. */
const circulo = (radio: number): readonly (readonly [number, number])[] =>
  Array.from({ length: 32 }, (_, i) => {
    const angulo = (2 * Math.PI * i) / 32;
    return [radio * Math.cos(angulo), radio * Math.sin(angulo)];
  });

/** Un 25 de verdad: un taco cuadrado, porque es un `int`. */
const taco = (id: string, pieza: string, en: V3, luz: number, mas: Mas): Solido =>
  caja(id, pieza, en, [TACO, 1.9, TACO], 'oro', { luz, impresos: [letra('25', 1.45)], ...mas });

function linea(estado: Estado): readonly Solido[] {
  const { valor } = estado;
  const deValor = enciende(estado, 'valor');
  const [x, y, z] = VALOR_EN_LA_LINEA;
  const signo = (id: string, texto: string, enX: number, enZ = z): Solido =>
    caja(id, 'declaracion', [enX, y, enZ], [1.4, 0.3, 2.2], 'papel', {
      impresos: [letra(texto, 1.5)],
      ...DE_LA_LINEA,
    });
  return [
    caja('linea', 'declaracion', [LINEA.x, 0, LINEA.z], [LINEA.ancho, LINEA.y, LINEA.fondo], 'carton', {
      tono: -0.25,
      luz: enciende(estado, 'declaracion'),
      ...DE_LA_LINEA,
    }),
    ...moldeCuadrado(
      'tipo',
      'tipo',
      MOLDE,
      { alto: 1.3, delante: 2, letrero: 'int', luz: enciende(estado, 'tipo') },
      DE_LA_LINEA,
    ),
    tarjeta(
      'nombre',
      'nombre',
      NOMBRE_EN_LA_LINEA,
      { renglones: ['edad'], cuerpo: 1.5, ancho: 5.6, fondo: 2.6, grosor: 0.5 },
      { luz: enciende(estado, 'nombre'), ...DE_LA_LINEA },
    ),
    signo('igual', '=', -5.2),
    taco(
      'valor',
      'valor',
      valor === 'en-la-linea' ? [x, y, z] : [MOLDE[0], y + 0.05, MOLDE[2]],
      deValor,
      DE_LA_LINEA,
    ),
    signo('punto-y-coma', ';', -0.7, z + 1),
  ];
}

const CLAUSULAS = [
  { id: 'valores', texto: 'valores: enteros de 32 bits' },
  { id: 'operaciones', texto: 'operaciones: + - * / % <' },
  { id: 'representacion', texto: 'representación: 4 bytes' },
] as const;
/** El contrato está en un atril: baja una cláusula cada `PASO` de pendiente. */
const ATRIL = { x: -9.6, y: 4, z: -7.2, grados: 50, paso: 1.75, ancho: 18.8 } as const;
const PENDIENTE = (ATRIL.grados * Math.PI) / 180;
const enElAtril = (cuanto: number, separado = 0): V3 => [
  ATRIL.x,
  ATRIL.y - cuanto * Math.sin(PENDIENTE) + separado * Math.cos(PENDIENTE),
  ATRIL.z + cuanto * Math.cos(PENDIENTE) + separado * Math.sin(PENDIENTE),
];

function contrato(estado: Estado): readonly Solido[] {
  const giro: V3 = [ATRIL.grados, 0, 0];
  return [
    caja(
      'contrato',
      'contrato',
      enElAtril(ATRIL.paso),
      [ATRIL.ancho + 0.8, 0.3, 3 * ATRIL.paso + 0.5],
      'carton',
      { giro, tono: -0.2, luz: enciende(estado, 'contrato'), ...DEL_CONTRATO },
    ),
    caja('contrato/pie', 'contrato', [ATRIL.x, 0, ATRIL.z - 1.1], [ATRIL.ancho, 4.9, 1.3], 'carton', {
      tono: -0.35,
      ...DEL_CONTRATO,
    }),
    ...CLAUSULAS.map(({ id, texto }, i): Solido =>
      caja(id, id, enElAtril(i * ATRIL.paso, 0.3), [ATRIL.ancho, 0.15, 1.6], 'papel', {
        giro,
        luz: enciende(estado, id),
        impresos: [letra(texto, 1.05, [0, 0], { letra: 'interfaz' })],
        ...DEL_CONTRATO,
      }),
    ),
  ];
}

function funcion(estado: Estado): readonly Solido[] {
  const { x, z, ancho, fondo, alto } = FUNCION;
  const { llamada } = estado;
  const [deEntra, deSale] = [enciende(estado, 'entra'), enciende(estado, 'sale')];
  const registro = (pieza: 'entra' | 'sale', texto: string, en: V3, luz: number): Solido =>
    tarjeta(
      `${pieza}/registro`,
      pieza,
      [en[0], en[1], en[2] + 3],
      { renglones: [texto], cuerpo: 1.35, ancho: 5, fondo: 1.7, grosor: 0.15 },
      { luz, ...DE_LA_FUNCION },
    );
  return [
    caja('funcion', 'funcion', [x, 0, z - 0.3], [ancho, alto, fondo + 1.6], 'carton', {
      tono: 0.05,
      luz: enciende(estado, 'funcion'),
      ...DE_LA_FUNCION,
    }),
    caja('funcion/firma', 'funcion', [x, 0.95, z + 3.9], [ancho - 2, 0.2, 2], 'papel', {
      giro: [50, 0, 0],
      luz: enciende(estado, 'funcion'),
      impresos: [letra('double mitad(int)', 1.2)],
      ...DE_LA_FUNCION,
    }),
    ...moldeCuadrado('entra', 'entra', ENTRA, { alto: 0.9, delante: 0.85, luz: deEntra }, DE_LA_FUNCION),
    registro('entra', 'edi', ENTRA, deEntra),
    {
      id: 'sale/molde',
      pieza: 'sale',
      forma: 'hoja',
      en: SALE,
      hoja: { contorno: circulo(HUECO / 2 + 0.85), huecos: [circulo(HUECO / 2)] },
      grosor: 0.9,
      material: 'resina',
      tono: 0.15,
      luz: deSale,
      ...DE_LA_FUNCION,
    },
    registro('sale', 'xmm0', SALE, deSale),
    // Se sabe que es un `double` y todavía no se sabe cuál, así que sale en blanco.
    ...(llamada === 'sale'
      ? [
          {
            id: 'sale/taco',
            pieza: 'sale',
            forma: 'cilindro',
            en: [SALE[0], SALE[1] + 0.1, SALE[2]],
            mide: [TACO, 1.9, TACO],
            material: 'oro',
            luz: deSale,
            ...DE_LA_FUNCION,
          } satisfies Solido,
        ]
      : []),
    ...(llamada === 'no'
      ? []
      : [taco('entra/taco', 'entra', [ENTRA[0], ENTRA[1] + 0.1, ENTRA[2]], deEntra, DE_LA_FUNCION)]),
  ];
}

const BYTES = ['19', '00', '00', '00'] as const;

function memoria(estado: Estado): readonly Solido[] {
  const { bytes, nombrado } = estado;
  const deObjeto = enciende(estado, 'objeto');
  const deLaRepresentacion = enciende(estado, 'representacion');
  const deNombre = enciende(estado, 'nombre');
  return [
    caja(
      'memoria',
      bytes === 'no' ? null : 'objeto',
      [MEMORIA.x, 0, MEMORIA.z + 0.4],
      [16.2, 0.4, 5.2],
      'carton',
      {
        tono: -0.45,
        ...DE_LA_MEMORIA,
      },
    ),
    ...(bytes === 'no'
      ? []
      : celdas(
          'bytes',
          // Al reservarlos todavía no hay objeto. Son los cuatro bytes que pide la representación.
          deLaRepresentacion > 0 ? 'representacion' : 'objeto',
          {
            celdas: BYTES.map((texto) => (bytes === 'escritos' ? { texto } : {})),
            centro: [MEMORIA.x, 0.4, MEMORIA.z - 0.5],
            mide: [3.6, 0.8, 2.6],
            cuerpo: 1.5,
          },
          { luz: Math.max(deObjeto, deLaRepresentacion), ...DE_LA_MEMORIA },
        )),
    ...(nombrado
      ? [
          tarjeta(
            'nombre/etiqueta',
            'nombre',
            [MEMORIA.x - 4.4, 0.4, MEMORIA.z + 1.9],
            { renglones: ['edad: int'], cuerpo: 1.05, ancho: 7, fondo: 1.5, grosor: 0.2 },
            { luz: deNombre, ...DE_LA_MEMORIA },
          ),
          ...flecha(
            'nombre/hilo',
            'nombre',
            [NOMBRE_EN_LA_LINEA[0], LINEA.y + 0.2, LINEA.z + LINEA.fondo / 2 - 0.15],
            [MEMORIA.x - 8.1, 0.6, MEMORIA.z + 1.9],
            { arco: 0.15 },
            { luz: deNombre, ...DE_LA_LINEA },
          ),
        ]
      : []),
  ];
}

/** Un texto es una barra más larga que el hueco: se apoya encima y no baja. Antes se compara, encima del contrato. */
const TEXTO: Readonly<Record<Estado['texto'], V3>> = {
  suelto: [-13.6, 0, LINEA.z + 5],
  'se-mira': [-9.6, 4.9, -8.5],
  'no-cabe': [MOLDE[0] + 1.4, LINEA.y + 1.3, MOLDE[2]],
};

const rechazado = (estado: Estado): Solido =>
  caja('rechazo', 'rechazo', TEXTO[estado.texto], [10.8, 1.3, 1.9], 'plastico', {
    luz: enciende(estado, 'rechazo'),
    impresos: [letra('"veinticinco"', 1.15)],
    aparte: [-1.5, 0, 3],
    turno: 0.6,
  });

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...contrato(estado),
  ...funcion(estado),
  ...linea(estado),
  ...memoria(estado),
  rechazado(estado),
];

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 44 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
