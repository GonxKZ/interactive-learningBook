/**
 * Dos orillas y un muro con una sola puerta.
 *
 * Al fondo, en alto, está el programa, y a su lado los aparatos. En medio, los seis registros del salto. Delante, al
 * otro lado del muro, el núcleo. La bola que brilla es lo que está haciendo el procesador, y el hilo que la sujeta sale
 * de `pc`. Todo lo que se copia viaja: la dirección pasa de `pc` a `sepc`, el motivo va de quien lo causa a `scause`,
 * y los 31 registros del programa cruzan el muro hasta el trapframe y vuelven.
 *
 * Ejes: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

/** Las tres instrucciones del programa. Cada historia le pasa a una. */
type Instruccion = 'peticion' | 'fallo' | 'cualquiera';
type Destino = 'syscall' | 'vmfault' | 'devintr' | 'cierre';
/** Por dónde va el procesador. */
export type Sitio = 'instruccion' | 'la-de-despues' | 'uservec' | 'usertrap' | Destino | 'preparar-vuelta';

export interface Estado {
  readonly instruccion: Instruccion;
  readonly va: Sitio;
  /** Lo que hay en `sepc`: lo de una entrada anterior, la dirección de esta, la de otro programa o la repuesta. */
  readonly sepc: 'antigua' | 'copiada' | 'de-otro' | 'repuesta';
  /** Si el motivo ha llegado a `scause`. */
  readonly motivo: boolean;
  /** Si el procesador tiene ya los permisos del núcleo. */
  readonly nivel: boolean;
  /** Dónde están los 31 registros del programa. */
  readonly registros: 'procesador' | 'trapframe';
  /** Si la dirección de vuelta está guardada también en el trapframe. */
  readonly vuelta: boolean;
  /** La puerta que hay en `stvec`: la de los programas o la del propio núcleo. */
  readonly puerta: 'uservec' | 'kernelvec';
  /** Lo que contesta la petición: sin hacer, en el hueco de `a0` o ya en el programa. */
  readonly respuesta: boolean;
  /** Si la dirección que lee el programa es de memoria que pidió. Si no, apunta fuera. */
  readonly pedida: boolean;
  readonly paginaPuesta: boolean;
  readonly suenaElReloj: boolean;
  readonly entraOtro: boolean;
  readonly cerrado: boolean;
  /** El paso del que se habla, para saber qué se enciende. */
  readonly recorrido: string | null;
  readonly paso: number;
}

/** El programa va por la petición y todavía no ha entrado. */
export const REPOSO: Estado = {
  instruccion: 'peticion',
  va: 'instruccion',
  sepc: 'antigua',
  motivo: false,
  nivel: false,
  registros: 'procesador',
  vuelta: false,
  puerta: 'uservec',
  respuesta: false,
  pedida: true,
  paginaPuesta: false,
  suenaElReloj: false,
  entraOtro: false,
  cerrado: false,
  recorrido: null,
  paso: 0,
};

type Cambio = Partial<Omit<Estado, 'recorrido' | 'paso'>>;
/** Lo que hace el procesador él solo, de una vez, y lo primero que hace el núcleo. */
const DENTRO: Cambio = { sepc: 'copiada', motivo: true, nivel: true, va: 'uservec' };
const GUARDADO: Cambio = { registros: 'trapframe' };
const FUERA: Cambio = { nivel: false, registros: 'procesador' };

/** Qué cambia en cada paso de cada recorrido. Lo que no se dice sigue como estaba. */
const CAMBIOS = {
  'una-peticion': [
    {},
    { sepc: 'copiada' },
    { motivo: true },
    { nivel: true },
    { va: 'uservec' },
    GUARDADO,
    { va: 'usertrap', puerta: 'kernelvec' },
    { vuelta: true },
    { va: 'syscall', respuesta: true },
    { va: 'preparar-vuelta', sepc: 'repuesta', puerta: 'uservec' },
    { ...FUERA, va: 'la-de-despues' },
  ],
  'un-fallo-con-arreglo': [
    { instruccion: 'fallo' },
    { sepc: 'copiada' },
    { motivo: true, nivel: true },
    { va: 'uservec', ...GUARDADO },
    { va: 'usertrap', puerta: 'kernelvec', vuelta: true },
    { va: 'vmfault', paginaPuesta: true },
    { ...FUERA, va: 'instruccion', sepc: 'repuesta', puerta: 'uservec' },
  ],
  'un-fallo-sin-arreglo': [
    { instruccion: 'fallo', pedida: false },
    { sepc: 'copiada', motivo: true, nivel: true },
    { ...DENTRO, ...GUARDADO, va: 'usertrap', puerta: 'kernelvec', vuelta: true },
    { va: 'cierre', cerrado: true },
  ],
  'una-interrupcion': [
    { instruccion: 'cualquiera' },
    { suenaElReloj: true },
    { sepc: 'copiada' },
    { motivo: true, nivel: true },
    { va: 'uservec', ...GUARDADO },
    { va: 'usertrap', puerta: 'kernelvec', vuelta: true },
    { va: 'devintr', suenaElReloj: false, entraOtro: true },
    { va: 'uservec', sepc: 'de-otro', puerta: 'uservec' },
    { va: 'preparar-vuelta', sepc: 'repuesta' },
    { ...FUERA, va: 'instruccion', entraOtro: false },
  ],
} as const satisfies Readonly<Record<string, readonly Cambio[]>>;

const PASOS: Readonly<Record<keyof typeof CAMBIOS, readonly Estado[]>> = {
  'una-peticion': enOrden('una-peticion'),
  'un-fallo-con-arreglo': enOrden('un-fallo-con-arreglo'),
  'un-fallo-sin-arreglo': enOrden('un-fallo-sin-arreglo'),
  'una-interrupcion': enOrden('una-interrupcion'),
};

function enOrden(recorrido: keyof typeof CAMBIOS): readonly Estado[] {
  const cambios: readonly Cambio[] = CAMBIOS[recorrido];
  return cambios.map((_, paso) => ({
    ...REPOSO,
    ...cambios.slice(0, paso + 1).reduce<Cambio>((todo, uno) => ({ ...todo, ...uno }), {}),
    recorrido,
    paso,
  }));
}

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

/* ---- Medidas ---- */

const TERRAZA = 3;
const DADO = 1.2;
const SUELO = 0.5;
/** Lo que está unido por un hilo sube lo mismo al separarse, para que ninguno se suelte. */
const VUELO = 3.4;
/** Lo que va encima de una tarjeta sube un poco más y se adelanta, para no tapar su nombre. */
const ENCIMA: V3 = [0, VUELO + 1, 1.3];

const PROGRAMA = { x: -10, z: -10.45, ancho: 34, fondo: 11.1 } as const;
const APARATOS = { x: 18.5, ancho: 17 } as const;
/** Dónde asoma el otro programa. */
const OTRO = { x: -10, z: -18.6 } as const;
const FILA_DE_INSTRUCCIONES = -7.9;
const INSTRUCCION_X: Readonly<Record<Instruccion, number>> = {
  peticion: -22.2,
  fallo: -8.6,
  cualquiera: 1.4,
};
const HUECO_DE_LA_PAGINA: V3 = [3.4, TERRAZA, -13.2];

const PASO_DE_REGISTRO = 8.6;
const REGISTROS = ['sepc', 'pc', 'stvec', 'scause', 'sstatus', 'sscratch'] as const;
type Registro = (typeof REGISTROS)[number];
const FILA_DE_REGISTROS = -1.7;
const registroX = (cual: Registro): number => (REGISTROS.indexOf(cual) - 2.5) * PASO_DE_REGISTRO;
/** Donde se apoya lo que guarda un registro. `sobre` cuenta lo que tiene debajo. */
const enRegistro = (cual: Registro, sobre = 0): V3 => [
  registroX(cual),
  DADO + 0.4 + sobre * 0.14,
  FILA_DE_REGISTROS + 0.75,
];

/** De dónde sale el hilo de un registro: de una esquina, para no tachar su nombre. */
const enLaEsquina = (cual: Registro, lado: -1 | 1, delante = false): V3 => [
  registroX(cual) + lado * 3.6,
  DADO + 0.4,
  FILA_DE_REGISTROS + (delante ? 1.9 : -1.8),
];

const MURO = { z: 2, alto: 2.9, grueso: 0.8 } as const;
const NUCLEO = { z: 9.75, fondo: 14.7, ancho: 54 } as const;
const TRAMPOLIN = { x: -21, ancho: 9.6 } as const;
const TRAPFRAME = { x: -7.6, z: 9.7, ancho: 13.4, fondo: 13 } as const;
const CENTRAL = { x: 5.1, ancho: 9.6 } as const;
const DESTINOS = { x: 18.7, ancho: 13.8, fondo: 3.1 } as const;
const DESTINO_Z: Readonly<Record<Destino, number>> = {
  syscall: 4.7,
  vmfault: 8.2,
  devintr: 11.7,
  cierre: 15.2,
};

/* ---- Piezas de papel ---- */

type Resto = Partial<
  Pick<Solido, 'tono' | 'luz' | 'aparte' | 'turno' | 'giro' | 'impresos' | 'copias' | 'canto'>
>;

const caja = (
  id: string,
  pieza: string,
  en: V3,
  mide: V3,
  material: Material,
  resto: Resto = {},
): Solido => ({
  id,
  pieza,
  forma: 'caja',
  en,
  mide,
  material,
  ...resto,
});
const cilindro = (
  id: string,
  pieza: string,
  en: V3,
  mide: V3,
  material: Material,
  resto: Resto = {},
): Solido => ({
  id,
  pieza,
  forma: 'cilindro',
  en,
  mide,
  material,
  ...resto,
});
const hilo = (
  id: string,
  pieza: string,
  [en, hasta]: readonly [V3, V3],
  {
    arco = 0,
    radio = 0.11,
    material = 'cobre',
    luz = 0,
  }: {
    readonly arco?: number;
    readonly radio?: number;
    readonly material?: Material;
    readonly luz?: number;
  } = {},
): Solido => ({
  id,
  pieza,
  forma: 'hilo',
  en,
  hasta,
  radio,
  arco,
  material,
  luz,
  aparte: [0, VUELO, 0],
  turno: 0.4,
});
/** Un hilo recogido en su pie: no se ve, y sigue siendo el mismo cuando se tiende. */
const recogido = ([x, y, z]: V3): readonly [V3, V3] => [
  [x, y - 0.6, z],
  [x, y - 0.59, z],
];

const codigo = (texto: string, cuerpo: number, en: Impreso['en'] = [0, 0]): Impreso => ({
  texto,
  en,
  cuerpo,
  letra: 'codigo',
});
const letra = (
  texto: string,
  cuerpo: number,
  en: Impreso['en'],
  tinta: Impreso['tinta'] = 'tinta',
): Impreso => ({
  texto,
  en,
  cuerpo,
  tinta,
  letra: 'interfaz',
});

/* ---- El programa y los aparatos ---- */

const CODIGO: Readonly<Record<Instruccion, string>> = { peticion: 'ecall', fallo: 'ld', cualquiera: 'add' };
const INSTRUCCIONES: readonly Instruccion[] = ['peticion', 'fallo', 'cualquiera'];

/** Los 31 que se guardan, de `x1` a `x31`, con el nombre que les da la ABI. `x0` vale siempre cero. */
export const DEL_PROGRAMA =
  'ra sp gp tp t0 t1 t2 s0 s1 a0 a1 a2 a3 a4 a5 a6 a7 s2 s3 s4 s5 s6 s7 s8 s9 s10 s11 t3 t4 t5 t6'.split(' ');

const A0 = DEL_PROGRAMA.indexOf('a0');

const enElProcesador = (i: number): V3 => [
  PROGRAMA.x - PROGRAMA.ancho / 2 + 2 + (i % 16) * 1.55,
  TERRAZA + 0.12,
  i < 16 ? -14.6 : -12.4,
];
/** La primera casilla se queda vacía. Es la de `x0`, que no hace falta guardar. */
const enElTrapframe = (i: number): V3 => [
  TRAPFRAME.x + (((i + 1) % 8) - 3.5) * 1.58,
  SUELO + 0.52,
  TRAPFRAME.z - 3.3 + Math.floor((i + 1) / 8) * 2.02,
];
const HUECO_DE_LA_VUELTA: V3 = [TRAPFRAME.x + 2.5, SUELO + 0.52, TRAPFRAME.z + 5];

const PLANTAS: readonly Solido[] = [
  caja(
    'terraza-del-programa',
    'programa',
    [PROGRAMA.x, 0, PROGRAMA.z],
    [PROGRAMA.ancho, TERRAZA, PROGRAMA.fondo],
    'carton',
    {
      tono: 0.15,
      impresos: [letra('Tu programa', 1, [5.4, 4.85])],
    },
  ),
  caja('bandeja-de-registros', 'programa', [PROGRAMA.x - 3.3, TERRAZA, -13.5], [25.4, 0.12, 4.3], 'oxido', {
    tono: -0.2,
  }),
  caja(
    'terraza-de-los-aparatos',
    'aparatos',
    [APARATOS.x, 0, PROGRAMA.z],
    [APARATOS.ancho, TERRAZA, PROGRAMA.fondo],
    'carton',
    {
      tono: -0.15,
      impresos: [letra('Los aparatos', 1, [0.4, 4.6])],
    },
  ),
  caja('dado', 'procesador', [0, 0, FILA_DE_REGISTROS], [NUCLEO.ancho - 1.4, DADO, 5.6], 'silicio', {
    tono: -0.2,
  }),
  caja('suelo-del-nucleo', 'nucleo', [0, 0, NUCLEO.z], [NUCLEO.ancho, SUELO, NUCLEO.fondo], 'resina', {
    tono: 0.1,
  }),
  // El muro solo se abre por donde pasa el trampolín.
  caja('muro-corto', 'nucleo', [-26.4, 0, MURO.z], [1.2, MURO.alto, MURO.grueso], 'resina'),
  caja('muro-largo', 'nucleo', [5.4, 0, MURO.z], [43.2, MURO.alto, MURO.grueso], 'resina', {
    impresos: [],
  }),
  caja(
    'pagina-del-trampolin',
    'trampolin',
    [TRAMPOLIN.x, SUELO, 9.1],
    [TRAMPOLIN.ancho, 0.35, 14.8],
    'papel',
    { tono: -0.1 },
  ),
  ...[-1, 1].map((lado) =>
    caja(
      `jamba-${lado < 0 ? 'izquierda' : 'derecha'}`,
      'trampolin',
      [TRAMPOLIN.x + lado * 5, SUELO, MURO.z],
      [0.5, 3.2, 1],
      'oro',
    ),
  ),
];

function instrucciones({ instruccion, pedida }: Estado): readonly Solido[] {
  const tarjeta = (cual: Instruccion): Solido =>
    caja(
      `instruccion-${cual}`,
      cual,
      [INSTRUCCION_X[cual], TERRAZA, FILA_DE_INSTRUCCIONES],
      [7.6, 0.5, 3.4],
      'papel',
      {
        tono: cual === instruccion ? 0.4 : 0.1,
        aparte: [0, VUELO, 0],
        turno: 0.3,
        impresos: [codigo(CODIGO[cual], 1.6, [cual === 'peticion' ? -0.8 : 0.5, 0])],
      },
    );
  const [x, y, z] = [INSTRUCCION_X.fallo, TERRAZA + 0.5, FILA_DE_INSTRUCCIONES - 1.2];
  return [
    ...INSTRUCCIONES.map(tarjeta),
    caja(
      'la-de-despues',
      'peticion',
      [INSTRUCCION_X.peticion + 6.6, TERRAZA, FILA_DE_INSTRUCCIONES],
      [3.4, 0.4, 3.4],
      'papel',
      {
        aparte: [0, VUELO, 0],
        turno: 0.3,
        impresos: [codigo('+ 4', 1.1, [0.3, 0.2])],
      },
    ),
    caja('hueco-de-la-pagina', 'fallo', HUECO_DE_LA_PAGINA, [4.8, 0.12, 3.8], 'oxido', {
      impresos: [letra('página', 1.15, [0.2, 0.3])],
      tono: -0.3,
      aparte: [0, VUELO, 0],
      turno: 0.3,
    }),
    // Lo que intenta leer: memoria que pidió, o un sitio que no es de nadie.
    hilo(
      'lo-que-lee',
      'fallo',
      pedida
        ? [
            [x, y, z],
            [HUECO_DE_LA_PAGINA[0] - 2.2, TERRAZA + 0.2, -12],
          ]
        : [
            [x - 2, y, z],
            [x - 1, 4.4, -18.6],
          ],
      {
        arco: 0.3,
        radio: 0.09,
        luz: instruccion === 'fallo' ? 0.6 : 0,
      },
    ),
  ];
}

const RELOJ: V3 = [14.2, TERRAZA, -11.4];
const DISCO: V3 = [22.6, TERRAZA, -11.4];

function aparatos({ suenaElReloj }: Estado): readonly Solido[] {
  const angulo = suenaElReloj ? 0 : -110;
  const punta = (largo: number, grados: number): V3 => {
    const a = (grados * Math.PI) / 180;
    return [RELOJ[0] + Math.sin(a) * largo, TERRAZA + 1.32, RELOJ[2] - Math.cos(a) * largo];
  };
  const centro: V3 = [RELOJ[0], TERRAZA + 1.32, RELOJ[2]];
  const manecilla = (id: string, largo: number, grados: number, radio: number): Solido => ({
    ...hilo(id, 'reloj', [centro, punta(largo, grados)], { radio, material: 'laca' }),
    aparte: [0, 3.6, 0],
    turno: 0.2,
  });
  return [
    cilindro('caja-del-reloj', 'reloj', RELOJ, [7.4, 1, 7.4], 'laca', { aparte: [0, 1.2, 0], turno: 0.2 }),
    cilindro('esfera-del-reloj', 'reloj', [RELOJ[0], TERRAZA + 1, RELOJ[2]], [6.6, 0.14, 6.6], 'papel', {
      luz: suenaElReloj ? 0.5 : 0,
      aparte: [0, 2.4, 0],
      turno: 0.2,
    }),
    ...Array.from({ length: 12 }, (_, i): Solido => {
      const [x, , z] = punta(2.8, i * 30);
      return cilindro(`hora-${String(i)}`, 'reloj', [x, TERRAZA + 1.14, z], [0.36, 0.08, 0.36], 'cobre', {
        aparte: [0, 2.4, 0],
        turno: 0.2,
      });
    }),
    manecilla('minutero', 2.6, angulo, 0.13),
    manecilla('horario', 1.7, 0, 0.17),
    hilo(
      'aviso-del-reloj',
      'reloj',
      [
        [RELOJ[0] - 2.9, TERRAZA + 0.4, -8.6],
        [registroX('scause') + 3.4, DADO + 0.5, -3],
      ],
      {
        arco: 1.2,
        luz: suenaElReloj ? 1 : 0,
      },
    ),
    ...[0, 1, 2].flatMap((plato): readonly Solido[] => [
      cilindro(
        `plato-${String(plato)}`,
        'disco',
        [DISCO[0], TERRAZA + 0.35 + plato * 0.62, DISCO[2]],
        [6.8, 0.2, 6.8],
        'aluminio',
        {
          tono: plato * 0.15,
          aparte: [0, 1 + plato * 1.5, 0],
          turno: 0.2,
        },
      ),
    ]),
    cilindro('eje-del-disco', 'disco', DISCO, [1.6, 2.1, 1.6], 'electrodo', {
      aparte: [0, 5.4, 0],
      turno: 0.2,
    }),
    caja(
      'brazo-del-disco',
      'disco',
      [DISCO[0] + 2.3, TERRAZA + 1.9, DISCO[2] + 2.5],
      [0.5, 0.2, 4.6],
      'aluminio',
      {
        giro: [0, 34, 0],
        tono: 0.4,
        aparte: [0, 5.4, 0],
        turno: 0.2,
      },
    ),
    hilo(
      'aviso-del-disco',
      'disco',
      [
        [DISCO[0] + 2.8, TERRAZA + 0.4, -8.8],
        [registroX('sscratch') + 4.4, DADO + 0.4, -3.6],
      ],
      { arco: 1.2 },
    ),
  ];
}

/* ---- Lo que viaja ---- */

/** Los 31 registros del programa. Cruzan el muro cuando `uservec` los guarda y vuelven cuando `userret` los repone. */
const losDelPrograma = ({ registros, instruccion, va }: Estado): readonly Solido[] =>
  DEL_PROGRAMA.map((nombre, i): Solido => {
    const guardado = registros === 'trapframe';
    const pide = nombre === 'a7' && instruccion === 'peticion' && (va === 'instruccion' || va === 'syscall');
    return caja(
      `registro-${nombre}`,
      guardado ? 'trapframe' : 'programa',
      guardado ? enElTrapframe(i) : enElProcesador(i),
      [1.42, 0.3, 1.86],
      'papel',
      {
        tono: i % 2 === 0 ? 0.25 : 0.05,
        luz: pide ? 0.8 : 0,
        aparte: [0, guardado ? VUELO + 1.4 : 2.2, 0],
        turno: 0.1,
        impresos: [codigo(nombre, nombre.length > 2 ? 0.72 : 0.86)],
      },
    );
  });

/** El nombre de la dirección en la que está el procesador. */
const nombreDe = ({ va, instruccion }: Estado): string => {
  if (va === 'instruccion') return CODIGO[instruccion];
  if (va === 'la-de-despues') return 'ecall + 4';
  if (va === 'preparar-vuelta') return 'prepare…';
  return va === 'cierre' ? 'kill' : va;
};

const sitioDe = ({ va, instruccion }: Estado): V3 => {
  switch (va) {
    case 'instruccion':
      return [
        INSTRUCCION_X[instruccion] + (INSTRUCCION_X[instruccion] < registroX('pc') ? 2.9 : -2.9),
        TERRAZA + 0.5,
        FILA_DE_INSTRUCCIONES + 0.7,
      ];
    case 'la-de-despues':
      return [INSTRUCCION_X.peticion + 6.6, TERRAZA + 0.4, FILA_DE_INSTRUCCIONES + 1];
    case 'uservec':
      return [TRAMPOLIN.x, SUELO + 0.8, 4.4];
    case 'usertrap':
      return [CENTRAL.x - 3.4, SUELO + 0.5, 8.9];
    case 'preparar-vuelta':
      return [CENTRAL.x - 3.4, SUELO + 0.5, 15.1];
    case 'syscall':
    case 'vmfault':
    case 'devintr':
    case 'cierre':
      return [DESTINOS.x - 6, SUELO + 0.5, DESTINO_Z[va]];
  }
};

/** El número que dice el motivo. El del reloj lleva además a 1 el bit de las interrupciones. */
const MOTIVO: Readonly<Record<Instruccion, string>> = { peticion: '8', fallo: '13', cualquiera: '5' };

/** Dónde está un papelito que viaja, y de quién es mientras está ahí. */
interface Parada {
  readonly pieza: string;
  readonly en: V3;
}
const guardadoEn = (cual: Registro, sobre: number): Parada => ({ pieza: cual, en: enRegistro(cual, sobre) });
/** Debajo de la instrucción que lo causa, o dentro del reloj, donde no se ve hasta que sale. */
const dondeNaceElMotivo = (instruccion: Instruccion): Parada =>
  instruccion === 'cualquiera'
    ? { pieza: 'reloj', en: [RELOJ[0], TERRAZA + 0.3, RELOJ[2]] }
    : { pieza: instruccion, en: [INSTRUCCION_X[instruccion], TERRAZA + 0.2, FILA_DE_INSTRUCCIONES] };

/** Un papelito con lo que guarda un registro. Todos son iguales, para que uno pueda esconderse debajo de otro. */
const valor = (id: string, { pieza, en }: Parada, texto: string, luz = 0) =>
  ({
    id,
    pieza,
    forma: 'caja',
    en,
    mide: [6.8, 0.12, 1.7],
    material: 'papel',
    tono: 0.35,
    luz,
    aparte: ENCIMA,
    turno: 0.25,
    impresos: texto === '' ? [] : [codigo(texto, 1.05)],
  }) as const satisfies Solido;

function papelitos(estado: Estado): readonly Solido[] {
  const { instruccion, sepc, motivo, vuelta, puerta, registros, entraOtro } = estado;
  const enElNucleo = estaDentro(estado);
  const origen = CODIGO[instruccion];
  const deVuelta = instruccion === 'peticion' ? 'ecall + 4' : origen;
  const guardados = registros === 'trapframe';
  // Las copias esperan debajo de aquello de lo que se copian, un poco más abajo cada una.
  const copia = (sobre: number): Parada => guardadoEn(sepc === 'antigua' ? 'pc' : 'sepc', sobre);
  const enElHueco = (bajo: number): Parada => ({
    pieza: 'trapframe',
    en: [HUECO_DE_LA_VUELTA[0], HUECO_DE_LA_VUELTA[1] - bajo, HUECO_DE_LA_VUELTA[2]],
  });
  const enElOtro: Parada = { pieza: 'programa', en: [OTRO.x, 0.6, entraOtro ? OTRO.z : PROGRAMA.z] };
  const repuesta = sepc === 'repuesta';
  const salto = enElNucleo ? guardadoEn('pc', 1) : guardadoEn('stvec', -0.5);
  const reserva: Parada = guardados
    ? guardadoEn('sscratch', 0)
    : { pieza: 'programa', en: [enElProcesador(A0)[0], TERRAZA + 0.13, enElProcesador(A0)[2]] };
  return [
    valor('valor-de-pc', guardadoEn('pc', 0), enElNucleo ? '' : nombreDe(estado)),
    valor('valor-de-stvec', guardadoEn('stvec', 0), puerta),
    // El salto es esto: la dirección que había en `stvec` pasa a `pc`.
    valor('el-salto', salto, enElNucleo ? nombreDe(estado) : puerta, enElNucleo ? 0.5 : 0),
    valor('copia-de-pc', copia(-0.5), origen, sepc === 'antigua' ? 0 : 0.5),
    valor(
      'la-de-otro',
      sepc === 'de-otro' ? guardadoEn('sepc', 0.5) : enElOtro,
      'otra',
      sepc === 'de-otro' ? 0.7 : 0,
    ),
    valor(
      'vuelta-guardada',
      vuelta ? enElHueco(0) : copia(-0.7),
      vuelta ? deVuelta : origen,
      vuelta ? 0.5 : 0,
    ),
    valor(
      'vuelta-repuesta',
      repuesta ? guardadoEn('sepc', 1) : vuelta ? enElHueco(0.05) : copia(-0.9),
      repuesta ? deVuelta : origen,
      repuesta ? 0.5 : 0,
    ),
    {
      ...valor(
        'motivo',
        motivo ? guardadoEn('scause', 0) : dondeNaceElMotivo(instruccion),
        MOTIVO[instruccion],
        motivo ? 0.6 : 0,
      ),
      // Mientras no sale, sube con lo que lo tapa y sigue sin verse.
      ...(motivo
        ? { en: [registroX('scause') + 1.2, DADO + 0.4, FILA_DE_REGISTROS + 0.75] }
        : { aparte: [0, instruccion === 'cualquiera' ? 1.2 : VUELO, 0] }),
      mide: [4.4, 0.12, 1.7],
    },
    // `a0` deja libre su registro mientras se guardan los demás.
    {
      ...valor('a0-aparte', reserva, guardados ? 'a0' : '', guardados ? 0.4 : 0),
      mide: [guardados ? 2.6 : 1.3, 0.12, 1.7],
      ...(guardados ? {} : { aparte: [0, 2.2, 0] }),
    },
  ];
}

const estaDentro = ({ va }: Estado): boolean => va !== 'instruccion' && va !== 'la-de-despues';

/**
 * De qué esquina de `pc` sale su hilo y cuánto se levanta. Tiene que salvar el muro sin cruzar por delante de ningún
 * nombre, y eso cambia con el sitio al que va.
 */
function vueloDe({ va, instruccion }: Estado): { readonly lado: -1 | 1; readonly arco: number } {
  switch (va) {
    case 'instruccion':
      return { lado: instruccion === 'cualquiera' ? -1 : 1, arco: 0.8 };
    case 'la-de-despues':
      return { lado: 1, arco: 0.8 };
    // El trampolín está en el hueco del muro: no hay que pasar por encima.
    case 'uservec':
      return { lado: -1, arco: 0.5 };
    case 'usertrap':
    case 'cierre':
      return { lado: 1, arco: 2.4 };
    case 'syscall':
      return { lado: 1, arco: 2 };
    case 'preparar-vuelta':
      return { lado: -1, arco: 3.3 };
    case 'vmfault':
    case 'devintr':
      return { lado: -1, arco: 2.6 };
  }
}

/** La bola, su permiso y los tres hilos: por dónde va el procesador, adónde volverá y por dónde se entra. */
function porDondeVa(estado: Estado): readonly Solido[] {
  const { instruccion, sepc, nivel, puerta, va } = estado;
  const dentro = estaDentro(estado);
  const [x, y, z] = sitioDe(estado);
  const apunta = sepc === 'copiada' || sepc === 'repuesta';
  const { lado, arco } = vueloDe(estado);
  const alVolver = sepc === 'repuesta' && instruccion === 'peticion' ? 6.6 : 2.4;
  return [
    // El permiso para tocarlo todo: un aro de oro que se pone la bola al subir de nivel.
    cilindro(
      'permiso',
      'sstatus',
      nivel ? [x, y + 0.02, z] : [registroX('sstatus') + 3, DADO + 0.4, FILA_DE_REGISTROS - 1.2],
      [nivel ? 2.6 : 1.5, 0.16, nivel ? 2.6 : 1.5],
      'oro',
      { luz: nivel ? 0.35 : 0, aparte: [0, VUELO, 0], turno: 0.25 },
    ),
    {
      id: 'bola',
      pieza: 'pc',
      forma: 'esfera',
      en: [x, y + 0.12, z],
      mide: [1.7, 1.7, 1.7],
      material: 'dato',
      luz: 1,
      aparte: [0, VUELO, 0],
      turno: 0.4,
    },
    hilo('hilo-de-pc', 'pc', [enLaEsquina('pc', lado, dentro), [x, y + 1, z]], {
      arco,
      radio: 0.09,
      luz: 0.7,
      material: 'oro',
    }),
    hilo(
      'hilo-de-sepc',
      'sepc',
      apunta
        ? [
            enLaEsquina('sepc', 1),
            [INSTRUCCION_X[instruccion] + alVolver, TERRAZA + 0.45, FILA_DE_INSTRUCCIONES + 1.4],
          ]
        : recogido(enLaEsquina('sepc', 1)),
      { arco: apunta ? 2 : 0, luz: 0.3 },
    ),
    hilo(
      'hilo-de-stvec',
      'stvec',
      [
        enLaEsquina('stvec', -1, true),
        puerta === 'uservec'
          ? [TRAMPOLIN.x + 3.2, SUELO + 0.8, 4.2]
          : [registroX('stvec') - 3.6, MURO.alto, MURO.z],
      ],
      { arco: puerta === 'uservec' ? 1.7 : 0.6, luz: va === 'uservec' ? 0.6 : 0 },
    ),
  ];
}

/* ---- Los registros del salto ---- */

function registros({ instruccion, nivel, motivo }: Estado): readonly Solido[] {
  const esInterrupcion = motivo && instruccion === 'cualquiera';
  return [
    ...REGISTROS.map((cual): Solido =>
      caja(
        `registro-de-${cual}`,
        cual,
        [registroX(cual), DADO, FILA_DE_REGISTROS],
        [7.9, 0.4, 4.4],
        'carton',
        {
          tono: cual === 'pc' ? 0.35 : 0,
          aparte: [0, VUELO, 0],
          turno: 0.35,
          impresos: [codigo(cual, 1.15, [cual === 'sstatus' ? -0.9 : 0, -1.25])],
        },
      ),
    ),
    // El bit más alto de `scause`. Vale 1 si ha sido una interrupción.
    caja(
      'bit-de-interrupcion',
      'scause',
      [registroX('scause') - 2.5, DADO + 0.4, FILA_DE_REGISTROS + 0.75],
      [2, esInterrupcion ? 0.5 : 0.14, 1.7],
      'papel',
      {
        tono: esInterrupcion ? 0.35 : -0.3,
        luz: esInterrupcion ? 0.7 : 0,
        aparte: ENCIMA,
        turno: 0.25,
        impresos: motivo ? [codigo(esInterrupcion ? '1' : '0', 1.05)] : [],
      },
    ),
    // Dos bits que importan aquí. `SPP` dice de dónde se venía; `SIE`, si se admiten interrupciones.
    caja(
      'bit-spp',
      'sstatus',
      [registroX('sstatus') - 1.85, DADO + 0.4, FILA_DE_REGISTROS + 0.75],
      [3.3, 0.14, 1.7],
      'papel',
      {
        tono: 0.35,
        luz: nivel ? 0.5 : 0,
        aparte: ENCIMA,
        turno: 0.25,
        impresos: [codigo('SPP 0', 0.98)],
      },
    ),
    caja(
      'bit-sie',
      'sstatus',
      [registroX('sstatus') + 1.85, DADO + 0.4, FILA_DE_REGISTROS + 0.75],
      [3.3, nivel ? 0.14 : 0.5, 1.7],
      'papel',
      {
        tono: nivel ? -0.5 : 0.35,
        aparte: ENCIMA,
        turno: 0.25,
        impresos: [codigo(nivel ? 'SIE 0' : 'SIE 1', 0.98)],
      },
    ),
  ];
}

/* ---- El núcleo ---- */

/** Una flecha de papel: hacia dentro, la que guarda; hacia fuera, la que repone. */
function flecha(id: string, z: number, haciaDentro: boolean): Solido {
  const s = haciaDentro ? 1 : -1;
  const contorno: readonly (readonly [number, number])[] = [
    [-4.1, -3 * s],
    [4.1, -3 * s],
    [4.1, 1.2 * s],
    [0, 3.2 * s],
    [-4.1, 1.2 * s],
  ];
  return {
    id,
    pieza: id,
    forma: 'hoja',
    en: [TRAMPOLIN.x, SUELO + 0.35, z],
    hoja: {
      contorno: haciaDentro ? contorno : contorno.toReversed(),
      impresos: [codigo(id, 1.35, [0, haciaDentro ? 0.2 : 0.5])],
    },
    grosor: 0.4,
    material: 'carton',
    tono: haciaDentro ? 0.1 : 0.4,
    aparte: [0, VUELO, 0],
    turno: 0.5,
  };
}

const trapframe = (): readonly Solido[] => [
  caja(
    'bandeja-del-trapframe',
    'trapframe',
    [TRAPFRAME.x, SUELO, TRAPFRAME.z],
    [TRAPFRAME.ancho, 0.4, TRAPFRAME.fondo],
    'carton',
    {
      tono: 0.25,
      aparte: [0, VUELO - 0.7, 0],
      turno: 0.6,
      impresos: [codigo('trapframe', 1.1, [-3.2, -5.65]), letra('vuelta', 0.95, [-4.2, 5.05])],
    },
  ),
  caja(
    'casillas-del-trapframe',
    'trapframe',
    [TRAPFRAME.x - 3.5 * 1.58, SUELO + 0.4, TRAPFRAME.z - 3.3],
    [1.46, 0.1, 1.9],
    'oxido',
    {
      tono: -0.2,
      copias: { cuantas: [8, 1, 4], paso: [1.58, 0, 2.02] },
      aparte: [0, VUELO, 0],
      turno: 0.55,
    },
  ),
  caja(
    'casilla-de-la-vuelta',
    'trapframe',
    [HUECO_DE_LA_VUELTA[0], SUELO + 0.4, HUECO_DE_LA_VUELTA[2]],
    [7.1, 0.1, 1.9],
    'oxido',
    {
      tono: -0.2,
      aparte: [0, VUELO, 0],
      turno: 0.55,
    },
  ),
];

const RUEDA: V3 = [CENTRAL.x, SUELO + 0.5, 7.4];

function funciones(estado: Estado): readonly Solido[] {
  const { va, respuesta, registros: donde, paginaPuesta, cerrado, suenaElReloj, instruccion } = estado;
  const elegido = va === 'syscall' || va === 'vmfault' || va === 'devintr' || va === 'cierre' ? va : null;
  const tarjeta = (id: Destino, texto: string): Solido =>
    caja(
      `tarjeta-${id}`,
      id,
      [DESTINOS.x, SUELO, DESTINO_Z[id]],
      [DESTINOS.ancho, 0.5, DESTINOS.fondo],
      'carton',
      {
        tono: elegido === id ? 0.4 : 0.05,
        aparte: [0, VUELO, 0],
        turno: 0.45,
        impresos: [codigo(texto, 1.6, [-1.7, 0])],
      },
    );
  const hacia =
    elegido === null ? [CENTRAL.x, 5.9] : [CENTRAL.x + 4.7, 7.4 + (DESTINO_Z[elegido] - 7.4) * 0.5];
  const a0 = donde === 'trapframe' ? enElTrapframe(A0) : enElProcesador(A0);
  const detalle = { aparte: ENCIMA, turno: 0.3 } as const;
  return [
    caja('tarjeta-usertrap', 'usertrap', [CENTRAL.x, SUELO, 6.7], [CENTRAL.ancho, 0.5, 7], 'carton', {
      tono: 0.2,
      aparte: [0, VUELO, 0],
      turno: 0.45,
      impresos: [codigo('usertrap', 1.35, [0, -2.4])],
    }),
    cilindro('rueda-de-usertrap', 'usertrap', RUEDA, [3.6, 0.5, 3.6], 'cobre', detalle),
    {
      ...hilo(
        'aguja-de-usertrap',
        'usertrap',
        [
          [RUEDA[0], RUEDA[1] + 0.6, RUEDA[2]],
          [hacia[0] ?? 0, RUEDA[1] + 0.6, hacia[1] ?? 0],
        ],
        { radio: 0.2, material: 'laca' },
      ),
      ...detalle,
    },
    ...(['syscall', 'vmfault', 'devintr', 'cierre'] as const).map((id) =>
      hilo(
        `de-usertrap-a-${id}`,
        'usertrap',
        [
          [CENTRAL.x + 4.4, SUELO + 0.5, 7.4],
          [DESTINOS.x - 6.6, SUELO + 0.5, DESTINO_Z[id]],
        ],
        { arco: 0.5, luz: elegido === id ? 1 : 0 },
      ),
    ),
    tarjeta('syscall', 'syscall'),
    caja(
      'tabla-de-peticiones',
      'syscall',
      [DESTINOS.x + 2.2, SUELO + 0.5, DESTINO_Z.syscall - 0.75],
      [0.66, 0.4, 1.1],
      'estaño',
      {
        copias: {
          cuantas: [6, 1, 2],
          paso: [0.8, 0, 1.45],
          luces: Uint8Array.from({ length: 12 }, (_, i) => (i === 7 && va === 'syscall' ? 255 : 0)),
          edicion: va === 'syscall' ? 1 : 0,
        },
        ...detalle,
      },
    ),
    {
      id: 'respuesta',
      pieza: 'syscall',
      forma: 'esfera',
      en: respuesta ? [a0[0], a0[1] + 0.3, a0[2] + 0.1] : [DESTINOS.x + 4, SUELO, DESTINO_Z.syscall],
      mide: respuesta ? [1.1, 1.1, 1.1] : [0.4, 0.4, 0.4],
      material: 'dato',
      luz: respuesta ? 1 : 0,
      aparte: respuesta && donde === 'procesador' ? [0, 2.2, 0] : ENCIMA,
      turno: 0.1,
    },
    tarjeta('vmfault', 'vmfault'),
    ...[0, 1, 2, 3].map((i) =>
      caja(
        `pagina-libre-${String(i)}`,
        'vmfault',
        [DESTINOS.x + 4.3 + i * 0.08, SUELO + 0.5 + i * 0.17, DESTINO_Z.vmfault - i * 0.05],
        [4.4, 0.13, 2.5],
        'papel',
        { tono: i * 0.12, ...detalle },
      ),
    ),
    caja(
      'pagina-nueva',
      'vmfault',
      paginaPuesta
        ? [HUECO_DE_LA_PAGINA[0], TERRAZA + 0.12, HUECO_DE_LA_PAGINA[2]]
        : [DESTINOS.x + 4.6, SUELO + 1.18, DESTINO_Z.vmfault - 0.2],
      [4.4, 0.14, paginaPuesta ? 3.4 : 2.5],
      'papel',
      {
        tono: 0.5,
        luz: paginaPuesta ? 0.6 : 0,
        ...detalle,
        impresos: paginaPuesta ? [letra('página', 1.15, [0.2, 0.3])] : [],
      },
    ),
    tarjeta('devintr', 'devintr'),
    ...(['reloj', 'disco'] as const).map((cual, i) =>
      cilindro(
        `enchufe-${cual}`,
        'devintr',
        [DESTINOS.x + 3.2 + i * 2.4, SUELO + 0.5, DESTINO_Z.devintr],
        [1.7, 0.7, 1.7],
        cual === 'reloj' ? 'laca' : 'aluminio',
        { luz: cual === 'reloj' && va === 'devintr' ? 1 : 0, ...detalle },
      ),
    ),
    tarjeta('cierre', 'cerrar'),
    // La tapa se guarda plegada en su tarjeta y se despliega sobre el programa que se cierra.
    caja(
      'tapa',
      'cierre',
      cerrado
        ? [PROGRAMA.x, TERRAZA + 0.75, FILA_DE_INSTRUCCIONES]
        : [DESTINOS.x + 4.4, SUELO + 0.5, DESTINO_Z.cierre],
      cerrado ? [PROGRAMA.ancho - 1, 0.4, 4.4] : [4.4, 0.5, 2.5],
      'laca',
      { ...detalle, impresos: cerrado ? [letra('cerrado', 2, [0, 0], 'claro')] : [] },
    ),
    caja(
      'tarjeta-preparar-vuelta',
      'preparar-vuelta',
      [CENTRAL.x, SUELO, 13.9],
      [CENTRAL.ancho, 0.5, 5.4],
      'carton',
      {
        tono: 0.2,
        luz: suenaElReloj && instruccion === 'peticion' ? 0.1 : 0,
        aparte: [0, VUELO, 0],
        turno: 0.45,
        impresos: [codigo('prepare_return', 1, [0, -1.5])],
      },
    ),
    caja('llave-de-la-vuelta', 'preparar-vuelta', [CENTRAL.x + 1.4, SUELO + 0.5, 15], [4, 0.35, 0.9], 'oro', {
      ...detalle,
    }),
    cilindro(
      'ojo-de-la-llave',
      'preparar-vuelta',
      [CENTRAL.x + 3.6, SUELO + 0.5, 15],
      [1.8, 0.4, 1.8],
      'oro',
      { ...detalle },
    ),
  ];
}

/** El programa al que se le da el procesador. Sale de detrás de la terraza. */
const elOtro = ({ entraOtro }: Estado): Solido => ({
  id: 'otro-programa',
  forma: 'caja',
  en: [OTRO.x, 0, entraOtro ? OTRO.z : PROGRAMA.z],
  mide: [14, 2.6, 4],
  material: 'carton',
  tono: -0.3,
  impresos: [letra('otro programa', 1.4, [0, 0.4])],
});

/** La pieza de la que se habla lleva la luz entera, y las que ya se han visto, un rastro. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos.slice(0, paso + 1) ?? [];
  return new Map(pasos.map(({ pieza }, lugar) => [pieza, lugar === paso ? 0.8 : 0.12]));
}

export function montaje(estado: Estado): Montaje {
  const luz = luces(estado);
  const conLuz = (solido: Solido): Solido => {
    // La tapa va apagada: es lo único que se cierra en toda la lámina.
    const suya = solido.pieza === undefined || solido.id === 'tapa' ? undefined : luz.get(solido.pieza);
    return suya === undefined ? solido : { ...solido, luz: Math.max(suya, solido.luz ?? 0) };
  };
  return {
    metros: 0.01,
    pose: { mira: [0, 1, 0], distancia: 108, grados: -14, altura: 48 },
    solidos: [
      ...PLANTAS,
      elOtro(estado),
      ...aparatos(estado),
      ...instrucciones(estado),
      ...losDelPrograma(estado),
      ...registros(estado),
      flecha('uservec', 6, true),
      flecha('userret', 13.2, false),
      ...trapframe(),
      ...funciones(estado),
      ...papelitos(estado),
      ...porDondeVa(estado),
    ].map(conLuz),
  };
}
