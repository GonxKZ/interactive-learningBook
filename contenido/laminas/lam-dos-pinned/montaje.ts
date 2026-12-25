/**
 * Dos mesas con la misma grúa. En la de Rust la maneja el resto del programa, y mueve valores entre direcciones. En la de
 * CUDA la maneja el sistema operativo, y mueve páginas entre marcos. Fijar algo es quitarle a la grúa la manera de
 * cogerlo: `Pin` guarda el asa, y `cudaMallocHost` clava la página.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const RECORRIDOS = {
  'lo-que-se-mueve': ['programa', 'lo-que-no-da', 'sistema', 'paginas'],
} as const;
type Pieza =
  | (typeof RECORRIDOS)['lo-que-se-mueve'][number]
  | 'de-rust'
  | 'direccion'
  | 'de-cuda'
  | 'tarjeta'
  | 'trozo-de-paso';

export interface Estado {
  /** Si cada grúa se ha llevado ya lo suyo. Lo fijado no se mueve. */
  readonly movido: { readonly valor: boolean; readonly pagina: boolean };
  readonly toca: Pieza | null;
}
export const REPOSO: Estado = { movido: { valor: false, pagina: false }, toca: null };
export const estadoDelPaso = ((nombre, paso) => {
  const toca = suPaso(RECORRIDOS[suRecorrido(RECORRIDOS, nombre)], paso);
  return { movido: { valor: toca === 'programa', pagina: toca === 'sistema' }, toca };
}) satisfies EstadoDelPaso<Estado>;

/* ---- Lo que tienen las dos mesas ---- */

const SUELO = 0.8;
const MESA = { ancho: 21.6, fondo: 14.4 } as const;
const CENTRO = { rust: -11.2, cuda: 11.2 } as const;
/** La fila por la que se mueven las cosas, y lo alto de cada grúa. */
const FILA = 1.4;
const ALTO = 10.4;

type Cual = keyof typeof CENTRO;
const mesa = (cual: Cual, pieza: Pieza, rotulo: string): readonly Solido[] => {
  const x = CENTRO[cual];
  return [
    caja(`mesa-${cual}`, pieza, [x, 0, 0], [MESA.ancho, SUELO, MESA.fondo], 'carton', { canto: 0.2 }),
    tarjeta(
      `mesa-${cual}/rotulo`,
      pieza,
      // Apoyado en el borde de la mesa, sin asomar por encima de lo que lleva.
      [x, 0.55, MESA.fondo / 2 + 1.15],
      { renglones: [rotulo], cuerpo: 1.35, letra: 'interfaz', grosor: 0.25, ancho: 13 },
      { giro: [28, 0, 0] },
    ),
  ];
};

/** Dos postes, una viga con su dueño escrito, y un carro del que cuelga el gancho. */
function grua(
  cual: Cual,
  pieza: 'programa' | 'sistema',
  { en, baja, dueno, luz }: { en: number; baja: number; dueno: string; luz: number },
): readonly Solido[] {
  const x = CENTRO[cual];
  const media = MESA.ancho / 2 - 0.7;
  const gancho: V3 = [en, baja, FILA];
  return [
    ...[-media, media].map((dx, i) =>
      caja(`grua-${cual}/poste-${String(i)}`, pieza, [x + dx, SUELO, FILA], [0.7, ALTO, 0.7], 'tungsteno', {
        luz: luz * 0.4,
      }),
    ),
    caja(`grua-${cual}/viga`, pieza, [x, SUELO + ALTO, FILA], [2 * media + 0.7, 0.8, 0.9], 'tungsteno', {
      luz: luz * 0.4,
    }),
    tarjeta(
      `grua-${cual}/dueno`,
      pieza,
      [x, SUELO + ALTO - 0.2, FILA + 0.75],
      { renglones: [dueno], cuerpo: 1.35, letra: 'interfaz', grosor: 0.25 },
      { giro: [64, 0, 0], luz },
    ),
    caja(`grua-${cual}/carro`, pieza, [en, SUELO + ALTO - 0.8, FILA], [1.8, 0.8, 1.5], 'oro', { luz }),
    {
      id: `grua-${cual}/cable`,
      pieza,
      forma: 'hilo',
      en: [en, SUELO + ALTO - 0.8, FILA],
      hasta: gancho,
      radio: 0.09,
      material: 'tungsteno',
      luz,
    },
    {
      id: `grua-${cual}/gancho`,
      pieza,
      forma: 'esfera',
      en: gancho,
      mide: [0.8, 0.8, 0.8],
      material: 'oro',
      luz,
    },
  ];
}

/* ---- Rust ---- */

const HUECOS = 8;
const PASO = 2.45;
/** El centro de una dirección de la fila. */
const enLaFila = (i: number): number => CENTRO.rust + (i - (HUECOS - 1) / 2) * PASO;
const ALTO_VALOR = 1.8;
/** El valor ocupa tres sitios: en el primero lleva la dirección, y en los otros dos, aquello a lo que señala. */
const EN_SU_SITIO = 1;
const MOVIDO = 5;

/** El asa por la que se coge un valor. Lleva su nombre al pie mientras nadie la ha puesto. */
function asa([x, y, z]: V3, luz: number, puesta: boolean): readonly Solido[] {
  const mas: Mas = { luz };
  return [
    ...[-1.1, 1.1].map((dx, i) =>
      caja(`asa/pata-${String(i)}`, 'lo-que-no-da', [x + dx, y, z], [0.45, 1, 0.45], 'oro', mas),
    ),
    caja('asa/barra', 'lo-que-no-da', [x, y + 1, z], [2.65, 0.45, 0.45], 'oro', mas),
    ...(puesta
      ? []
      : [
          tarjeta(
            'asa/nombre',
            'lo-que-no-da',
            [x, SUELO, z + 1.9],
            { renglones: ['&mut'], cuerpo: 1.2, grosor: 0.2 },
            mas,
          ),
        ]),
  ];
}

function rust({ movido, toca }: Estado): readonly Solido[] {
  const lugar = movido.valor ? MOVIDO : EN_SU_SITIO;
  const luz = (pieza: Pieza): number => (toca === pieza ? 1 : 0);
  const [cabeza, cuerpo] = [enLaFila(lugar - 1), enLaFila(lugar + 0.5)];
  const senalado: V3 = [
    enLaFila(EN_SU_SITIO + 1),
    movido.valor ? SUELO + 0.2 : SUELO + 0.2 + ALTO_VALOR,
    FILA - 0.8,
  ];
  const rota = movido.valor ? 1 : 0;
  // Lo que queda en las tres direcciones de las que ha salido el valor: su huella, con sus dos colores.
  const huella = movido.valor
    ? [
        caja(
          'huella/direccion',
          'de-rust',
          [enLaFila(EN_SU_SITIO - 1), SUELO + 0.2, FILA],
          [PASO - 0.2, 0.06, 4.4],
          'cobre',
          { tono: -0.25 },
        ),
        caja(
          'huella/datos',
          'de-rust',
          [enLaFila(EN_SU_SITIO + 0.5), SUELO + 0.2, FILA],
          [2 * PASO - 0.2, 0.06, 4.4],
          'papel',
        ),
      ]
    : [];
  return [
    ...mesa('rust', 'de-rust', 'direcciones del programa'),
    {
      id: 'direcciones',
      pieza: 'de-rust',
      forma: 'caja',
      en: [enLaFila(0), SUELO, FILA],
      mide: [PASO - 0.2, 0.2, 5],
      material: 'aluminio',
      copias: { cuantas: [HUECOS, 1, 1], paso: [PASO, 1, 1] },
    },
    ...huella,
    caja(
      'valor/direccion',
      'direccion',
      [cabeza, SUELO + 0.2, FILA],
      [PASO - 0.2, ALTO_VALOR, 4.4],
      'cobre',
      {
        luz: rota,
      },
    ),
    caja('valor/datos', 'direccion', [cuerpo, SUELO + 0.2, FILA], [2 * PASO - 0.2, ALTO_VALOR, 4.4], 'papel'),
    ...flecha(
      'hacia-si-mismo',
      'direccion',
      [cabeza, SUELO + 0.2 + ALTO_VALOR, FILA - 0.8],
      senalado,
      { arco: movido.valor ? 3 : 1.5, radio: 0.16 },
      { luz: rota },
    ),
    // Con el asa puesta la grúa puede cogerlo. `Pin` se la queda.
    ...asa(
      movido.valor ? [cuerpo, SUELO + 0.2 + ALTO_VALOR, FILA + 0.6] : [enLaFila(6), SUELO, 3.6],
      luz('lo-que-no-da'),
      movido.valor,
    ),
    tarjeta(
      'el-puntero',
      'de-rust',
      [enLaFila(2.1), SUELO, 5.1],
      { renglones: [movido.valor ? '&mut T' : 'Pin<&mut T>'], cuerpo: 1.35, ancho: 11, grosor: 0.45 },
      { luz: toca === 'lo-que-no-da' ? 0.5 : 0 },
    ),
    // Una referencia es una dirección. Si el valor se va, se queda mirando a donde estaba, igual que la que lleva dentro.
    ...flecha(
      'del-puntero-al-valor',
      'de-rust',
      [enLaFila(2.1) - 3.8, SUELO + 0.45, 4.5],
      [
        enLaFila(EN_SU_SITIO - 1),
        movido.valor ? SUELO + 0.26 : SUELO + 1.2,
        FILA + (movido.valor ? 1.6 : 2.2),
      ],
      { arco: 0.8, radio: 0.13 },
      { luz: 0 },
    ),
    ...grua('rust', 'programa', {
      en: movido.valor ? cuerpo : enLaFila(5),
      baja: movido.valor ? SUELO + ALTO_VALOR + 1.1 : SUELO + ALTO - 4.2,
      dueno: 'el programa',
      luz: luz('programa'),
    }),
  ];
}

/* ---- CUDA ---- */

const MARCOS = 6;
const ANCHO_MARCO = 3.25;
const enElMarco = (i: number): number => CENTRO.cuda + (i - (MARCOS - 1) / 2) * ANCHO_MARCO;
const PAGINA = { alto: 0.7, fondo: 4 } as const;

/** Una página en su marco y, si está fijada, con sus dos clavos. */
function pagina(
  id: string,
  pieza: Pieza | null,
  marco: number,
  {
    material,
    luz = 0,
    clavada,
    y = SUELO + 0.2,
  }: { material: Material; luz?: number; clavada: boolean; y?: number },
): readonly Solido[] {
  const x = enElMarco(marco);
  return [
    caja(id, pieza, [x, y, FILA], [ANCHO_MARCO - 0.55, PAGINA.alto, PAGINA.fondo], material, { luz }),
    ...[-1.3, 1.3].flatMap((dz, i): readonly Solido[] => {
      const sube = clavada ? 0 : 5;
      const mas = { ...(pieza !== null && { pieza }), material: 'estaño', luz } as const;
      const enY = y + PAGINA.alto + sube;
      return clavada
        ? [
            {
              ...mas,
              id: `${id}/clavo-${String(i)}`,
              forma: 'cilindro',
              en: [x, enY, FILA + dz],
              mide: [0.28, 0.7, 0.28],
            },
            {
              ...mas,
              id: `${id}/cabeza-${String(i)}`,
              forma: 'cilindro',
              en: [x, enY + 0.7, FILA + dz],
              mide: [1.15, 0.3, 1.15],
            },
          ]
        : [];
    }),
  ];
}

function cuda({ movido, toca }: Estado): readonly Solido[] {
  const luz = (pieza: Pieza): number => (toca === pieza ? 1 : 0);
  const donde = movido.pagina ? 4 : 1;
  const TARJETA: V3 = [CENTRO.cuda - 2.6, SUELO, -4.4];
  const PASO_FIJO: V3 = [CENTRO.cuda + 6.6, SUELO, -4.2];
  const alMarco = (i: number): V3 => [enElMarco(i), SUELO + 0.2 + PAGINA.alto, FILA - 1.7];
  return [
    ...mesa('cuda', 'de-cuda', 'marcos de la memoria'),
    {
      id: 'marcos',
      pieza: 'de-cuda',
      forma: 'caja',
      en: [enElMarco(0), SUELO, FILA],
      mide: [ANCHO_MARCO - 0.2, 0.2, 5],
      material: 'silicio',
      copias: { cuantas: [MARCOS, 1, 1], paso: [ANCHO_MARCO, 1, 1] },
    },
    ...pagina('pagina-a', 'paginas', 0, { material: 'cobre', clavada: !movido.pagina, luz: luz('paginas') }),
    ...pagina('pagina-b', 'paginas', donde, {
      material: 'cobre',
      clavada: !movido.pagina,
      luz: movido.pagina ? 1 : luz('paginas'),
    }),
    // Una página de otro programa. Si el marco queda libre, el sistema se lo da.
    ...pagina('pagina-ajena', null, movido.pagina ? 1 : 3, { material: 'plastico', clavada: false }),
    ...pagina('pagina-corriente', null, 5, { material: 'papel', clavada: false }),

    // La tarjeta lee de un marco, y no sabe de quién es lo que hay en él.
    caja('placa', 'tarjeta', TARJETA, [13, 0.5, 3.6], 'laca', { canto: 0.15 }),
    caja('chip', 'tarjeta', [TARJETA[0], SUELO + 0.5, TARJETA[2]], [3.4, 0.7, 2.6], 'silicio'),
    ...[-4.6, 4.6].map((dx, i) =>
      caja(
        `memoria-${String(i)}`,
        'tarjeta',
        [TARJETA[0] + dx, SUELO + 0.5, TARJETA[2]],
        [2.2, 0.5, 2.4],
        'plastico',
      ),
    ),
    ...[0, 1].flatMap((i) =>
      flecha(
        `lee-del-marco-${String(i)}`,
        'tarjeta',
        [TARJETA[0] - 1 + i * 2, SUELO + 1.2, TARJETA[2] + 1],
        alMarco(i),
        { arco: 1.8, radio: 0.16 },
        { luz: movido.pagina && i === 1 ? 1 : luz('paginas') * 0.6 },
      ),
    ),
    caja('trozo-de-paso', 'trozo-de-paso', PASO_FIJO, [3.2, 0.9, 3], 'electrodo'),
    ...[-0.9, 0.9].map((dx, i): Solido => ({
      id: `trozo-de-paso/clavo-${String(i)}`,
      pieza: 'trozo-de-paso',
      forma: 'cilindro',
      en: [PASO_FIJO[0] + dx, SUELO + 0.9, PASO_FIJO[2] + 0.6],
      mide: [0.8, 0.45, 0.8],
      material: 'estaño',
    })),
    ...flecha(
      'copia-de-mas',
      'trozo-de-paso',
      alMarco(5),
      [PASO_FIJO[0] + 0.4, SUELO + 0.9, PASO_FIJO[2] + 1.2],
      { arco: 1.4, radio: 0.13, material: 'estaño' },
      { luz: 0 },
    ),
    ...flecha(
      'del-paso-a-la-tarjeta',
      'trozo-de-paso',
      [PASO_FIJO[0] - 1.6, SUELO + 0.6, PASO_FIJO[2]],
      [TARJETA[0] + 6.4, SUELO + 0.6, TARJETA[2]],
      { arco: 0.6, radio: 0.13, material: 'estaño' },
      { luz: 0 },
    ),
    // El puntero del programa sigue a la página allá donde vaya.
    tarjeta(
      'el-puntero-de-la-cpu',
      'paginas',
      [enElMarco(2.5), SUELO, 5.1],
      { renglones: ['p'], cuerpo: 1.35, ancho: 3.4, grosor: 0.45 },
      { luz: movido.pagina ? 0.5 : luz('paginas') * 0.5 },
    ),
    ...flecha(
      'p-senala',
      'paginas',
      [enElMarco(2.5) + (movido.pagina ? 1.4 : -1.4), SUELO + 0.45, 4.6],
      [enElMarco(donde), SUELO + 0.7, FILA + PAGINA.fondo / 2],
      { arco: 0.7, radio: 0.13 },
      { luz: movido.pagina ? 0.8 : luz('paginas') },
    ),
    ...grua('cuda', 'sistema', {
      en: movido.pagina ? enElMarco(donde) : enElMarco(3.4),
      baja: movido.pagina ? SUELO + 0.9 : SUELO + ALTO - 4.2,
      dueno: 'el sistema',
      luz: luz('sistema'),
    }),
  ];
}

const APARTE: Partial<Record<string, V3>> = {
  programa: [0, 1.5, 0],
  sistema: [0, 1.5, 0],
  'lo-que-no-da': [0, 0.8, 1.6],
  direccion: [0, 1, 0],
  paginas: [0, 1, 0.6],
  tarjeta: [0, 0.8, -1.6],
  'trozo-de-paso': [0, 1.4, -1],
};
const solidosDe = (estado: Estado): readonly Solido[] =>
  [...rust(estado), ...cuda(estado)].map((solido): Solido => {
    const aparte = APARTE[solido.pieza ?? ''];
    return aparte === undefined ? solido : { aparte, ...solido };
  });

const { pose } = conCamara(solidosDe(REPOSO), { grados: -10, altura: 34 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
