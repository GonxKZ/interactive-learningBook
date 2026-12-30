/**
 * Dos alturas y, entre ellas, una pared hecha de puertas.
 *
 * Abajo y delante están los programas, en el nivel 3. Arriba y detrás, el núcleo, en el nivel 0. La pared que los separa
 * es la tabla de vectores: 256 puertas en filas de 32, con las 32 que se reserva Intel en la de arriba. A su izquierda,
 * fuera de la tabla, está la única puerta por la que entra `syscall`. La bola que brilla es lo que está haciendo el
 * procesador. Para subir tiene que cruzar la pared, y con cada puerta se lleva un aro de oro: el permiso del nivel 0.
 *
 * Ejes: x a la derecha, y hacia arriba, z hacia quien mira. La cara de la pared está en z = 0.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

type Instruccion = 'syscall' | 'hlt' | 'jmp' | 'add' | 'mov' | 'int 14';
/** Las puertas de la tabla por las que se entra en los recorridos. */
export type Puerta = '8' | '13' | '14' | 'reloj';
/** Por dónde va el procesador. */
type Sitio = 'arranque' | 'instruccion' | 'puerta-de-peticiones' | 'entrada' | 'pared' | 'puerta' | 'rutina';

export interface Estado {
  readonly instruccion: Instruccion;
  /** Lo que ejecuta el procesador cuando no es del programa, sino del núcleo. */
  readonly delNucleo: string | null;
  readonly va: Sitio;
  readonly nivel: 0 | 3;
  /** Lo que ya ha escrito el arranque. */
  readonly tabla: boolean;
  readonly idtr: boolean;
  readonly lstar: boolean;
  /** Si hay ya un programa en el nivel 3. */
  readonly programa: boolean;
  /** Si el procesador ha devuelto la instrucción sin ejecutarla. */
  readonly rechazada: boolean;
  /** La puerta que se ha abierto. */
  readonly puerta: Puerta | null;
  /** El número de la que se ha buscado en la tabla y no se abre. */
  readonly llama: number | null;
  /** Si se está mirando qué nivel pide esa puerta. */
  readonly comparado: boolean;
  /** Si el salto a una dirección del núcleo está apuntando, se ha topado con la pared o no lo hay. */
  readonly salto: 'no' | 'apunta' | 'topa';
  /** Si `syscall` ha dejado la vuelta en `rcx` y en `r11`. */
  readonly enRegistros: boolean;
  /** Las banderas que están apagadas, por su sitio. */
  readonly bajas: readonly number[];
  /** Si se ha apuntado lo que hay que recordar de lo que se interrumpe. */
  readonly guardado: boolean;
  /** Dónde cae: en la pila del núcleo, fuera de ella porque ya no cabe, o en la pila aparte. */
  readonly seApunta: 'pila' | 'fuera' | 'aparte';
  /** Cuántos escalones de la pila del núcleo estaban ya ocupados. */
  readonly deAntes: 0 | 1 | 6;
  readonly pila: 'programa' | 'nucleo';
  /** Si los tres trozos de la dirección se han juntado. */
  readonly direccionJunta: boolean;
  readonly senal: boolean;
  readonly suenaElReloj: boolean;
  /** Si la página que buscaba el programa ya se ha traído del disco. */
  readonly traida: boolean;
  /** Si `IDTR` dice que la tabla no mide nada. */
  readonly sinPuertas: boolean;
  readonly recorrido: string | null;
  readonly paso: number;
}

/** Todo preparado, y un programa a punto de pedir algo. */
export const REPOSO: Estado = {
  instruccion: 'syscall',
  delNucleo: null,
  va: 'instruccion',
  nivel: 3,
  tabla: true,
  idtr: true,
  lstar: true,
  programa: true,
  rechazada: false,
  puerta: null,
  llama: null,
  comparado: false,
  salto: 'no',
  enRegistros: false,
  bajas: [],
  guardado: false,
  seApunta: 'pila',
  deAntes: 0,
  pila: 'programa',
  direccionJunta: false,
  senal: false,
  suenaElReloj: false,
  traida: false,
  sinPuertas: false,
  recorrido: null,
  paso: 0,
};

type Cambio = Partial<Omit<Estado, 'recorrido' | 'paso'>>;
const SIN_NADA: Cambio = {
  va: 'arranque',
  nivel: 0,
  tabla: false,
  idtr: false,
  lstar: false,
  programa: false,
  pila: 'nucleo',
};
const EN_LA_PILA: Cambio = { guardado: true, pila: 'nucleo' };

const BANDERAS = 8;
const LA_DE_INTERRUPCIONES = 3;
/** Las que `syscall` apaga, y las que siguen apagadas cuando el núcleo vuelve a admitir interrupciones. */
const MARCADAS: readonly number[] = [1, LA_DE_INTERRUPCIONES, 6];
const CON_INTERRUPCIONES = MARCADAS.filter((una) => una !== LA_DE_INTERRUPCIONES);

/** El núcleo, atendiendo una petición. */
const DENTRO: Cambio = {
  instruccion: 'syscall',
  va: 'entrada',
  nivel: 0,
  enRegistros: true,
  bajas: CON_INTERRUPCIONES,
  pila: 'nucleo',
};

/** Qué cambia en cada paso de cada recorrido. Lo que no se dice sigue como estaba. */
const CAMBIOS = {
  preparar: [
    SIN_NADA,
    { tabla: true },
    { idtr: true },
    { lstar: true },
    { programa: true, nivel: 3, va: 'instruccion', instruccion: 'add', pila: 'programa' },
  ],
  pedir: [
    { instruccion: 'syscall' },
    { nivel: 0, enRegistros: true },
    { va: 'puerta-de-peticiones' },
    { bajas: MARCADAS },
    { va: 'entrada', pila: 'nucleo' },
  ],
  volver: [
    { ...DENTRO, deAntes: 1 },
    { pila: 'programa', bajas: MARCADAS, deAntes: 0, delNucleo: 'mov' },
    { va: 'instruccion', instruccion: 'add', nivel: 3, delNucleo: 'sysret' },
    { enRegistros: false, bajas: [], delNucleo: null },
  ],
  tropezar: [
    { instruccion: 'hlt' },
    { rechazada: true },
    { va: 'puerta', puerta: '13' },
    { nivel: 0 },
    EN_LA_PILA,
    { va: 'rutina', senal: true },
  ],
  colarse: [
    { instruccion: 'jmp', salto: 'apunta' },
    { va: 'pared', salto: 'topa' },
    { va: 'puerta', puerta: '14', salto: 'no' },
    { ...EN_LA_PILA, nivel: 0, direccionJunta: true },
    { va: 'rutina', senal: true },
  ],
  interrumpir: [
    { instruccion: 'add', suenaElReloj: true },
    { va: 'puerta', puerta: 'reloj' },
    { nivel: 0 },
    EN_LA_PILA,
    { va: 'rutina', suenaElReloj: false },
  ],
  arreglar: [
    { instruccion: 'mov' },
    { va: 'puerta', puerta: '14', rechazada: true },
    { ...EN_LA_PILA, nivel: 0 },
    { va: 'rutina', traida: true },
    { va: 'instruccion', puerta: null, nivel: 3, guardado: false, pila: 'programa' },
    { rechazada: false },
  ],
  'llamar-con-int': [
    { instruccion: 'int 14' },
    { va: 'puerta', llama: 14 },
    { comparado: true },
    { ...EN_LA_PILA, puerta: '13', llama: null, comparado: false, nivel: 0 },
    { va: 'rutina', senal: true },
  ],
  esperar: [
    { ...DENTRO, va: 'puerta-de-peticiones', bajas: MARCADAS, pila: 'programa' },
    { suenaElReloj: true },
    { va: 'entrada', bajas: CON_INTERRUPCIONES, pila: 'nucleo', deAntes: 1, delNucleo: 'sti' },
    { va: 'puerta', puerta: 'reloj' },
    { guardado: true },
    { va: 'rutina', suenaElReloj: false },
  ],
  'sin-sitio': [
    { ...DENTRO, deAntes: 6, delNucleo: 'call' },
    { va: 'puerta', puerta: '14' },
    { guardado: true, seApunta: 'fuera' },
    { puerta: '8' },
    { seApunta: 'aparte' },
    { va: 'rutina' },
  ],
  'sin-tabla': [
    { ...DENTRO, sinPuertas: true, delNucleo: 'lidt' },
    { delNucleo: 'int3' },
    { va: 'puerta', llama: 13 },
    { llama: 8 },
    { ...SIN_NADA, llama: null, delNucleo: null, sinPuertas: false, enRegistros: false, bajas: [] },
  ],
} as const satisfies Readonly<Record<string, readonly Cambio[]>>;

function enOrden(recorrido: keyof typeof CAMBIOS): readonly Estado[] {
  const cambios: readonly Cambio[] = CAMBIOS[recorrido];
  return cambios.map((_, paso) => ({
    ...REPOSO,
    ...cambios.slice(0, paso + 1).reduce<Cambio>((todo, uno) => ({ ...todo, ...uno }), {}),
    recorrido,
    paso,
  }));
}

const PASOS: Readonly<Record<keyof typeof CAMBIOS, readonly Estado[]>> = {
  preparar: enOrden('preparar'),
  pedir: enOrden('pedir'),
  tropezar: enOrden('tropezar'),
  colarse: enOrden('colarse'),
  interrumpir: enOrden('interrumpir'),
  volver: enOrden('volver'),
  arreglar: enOrden('arreglar'),
  'llamar-con-int': enOrden('llamar-con-int'),
  esperar: enOrden('esperar'),
  'sin-sitio': enOrden('sin-sitio'),
  'sin-tabla': enOrden('sin-tabla'),
};

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

/* ---- Medidas ---- */

/** Lo alto que está el nivel 0. */
const ALTO = 9;
const TERRAZA = 1.6;
const DADO = 1;
/** Lo que está unido por un hilo sube lo mismo al separarse, para que ninguno se suelte. */
const VUELO = 3.4;
const JUNTO: V3 = [0, VUELO, 0];
/** Lo que va encima de una tarjeta sube un poco más y se adelanta, para no tapar su nombre. */
const ENCIMA: V3 = [0, VUELO + 1, 1.2];
/** Lo que está en una bandeja con el título detrás sube menos que lo demás, y así el título se sigue leyendo. */
const BAJO_EL_TITULO: V3 = [0, VUELO - 0.6, 1.2];
/** Lo que está escrito en un registro, por lo mismo. */
const EN_EL_REGISTRO: V3 = [0, VUELO + 0.4, 1.2];

const FILA_DE_INSTRUCCIONES = 8.9;
/** Las que cualquier programa puede ejecutar comparten la última tarjeta. */
const LA_CUARTA = { x: 3.2, ancho: 6.6, pieza: 'nivel-3' } as const;
const INSTRUCCIONES: Readonly<
  Record<Instruccion, { readonly x: number; readonly ancho: number; readonly pieza: string }>
> = {
  syscall: { x: -21.9, ancho: 9, pieza: 'pide' },
  hlt: { x: -12.6, ancho: 6.6, pieza: 'tropieza' },
  jmp: { x: -4.7, ancho: 6.6, pieza: 'salta' },
  add: LA_CUARTA,
  mov: LA_CUARTA,
  'int 14': LA_CUARTA,
};

/** Lo que hay que recordar de un programa para volver a él, en el orden en que se apila. */
export const DEL_PROGRAMA = ['ss', 'rsp', 'rflags', 'cs', 'rip'] as const;
/** `rsp`, el último, al lado de la pila a la que apunta. */
const CASILLAS = ['rcx', 'r11', 'rip', 'cs', 'rflags', 'ss', 'rsp'] as const;
type Casilla = (typeof CASILLAS)[number];
const enCasilla = (cual: Casilla, sobre = 0): V3 => [
  -24.6 + CASILLAS.indexOf(cual) * 3.35,
  TERRAZA + 0.4 + sobre * 0.14,
  14.6,
];
const PILA_DEL_PROGRAMA: V3 = [0.4, TERRAZA, 14.4];

const REGISTRO_X = { cpl: -19.8, lstar: -6.6, fmask: 6.6, idtr: 19.8 } as const;
const REGISTRO_Z = 3.4;
/** Lo que se corre a un lado cada nombre, para que los hilos que van a la pared pasen entre ellos. */
const APARTADO = { lstar: -1.4, fmask: 2.9, idtr: 1.3 } as const;

/** La puerta de `syscall`, la única que no está en la tabla. */
const ARCO = { x: -21.4, ancho: 7, alto: 6.2 } as const;

/** La tabla en la pared: la fila de arriba es la de Intel, más alta, y debajo van las otras siete. */
const PUERTAS_POR_FILA = 32;
const TABLA = { x: 5.6, ancho: 42, primera: -9.42, paso: 1.14, ancha: 0.98 } as const;
const FILA_DE_FALLOS = { base: 6.95, alta: 1.5 } as const;
const FILAS_DE_APARATOS = { base: 5.86, paso: 0.88, alta: 0.74, cuantas: 7 } as const;
/** Un sitio cualquiera de los 224 que se reparten entre los aparatos. */
const LA_DEL_RELOJ = { fila: 3, columna: 22 } as const;

interface Hueco {
  readonly x: number;
  readonly base: number;
  readonly alta: number;
}
/** Una de las 32 primeras, en su sitio, contando desde el cero. */
const huecoDelFallo = (numero: number): Hueco => ({
  x: TABLA.primera + numero * TABLA.paso,
  ...FILA_DE_FALLOS,
});
/** Dónde está en la pared cada puerta que se abre. */
export const huecoDe = (cual: Puerta): Hueco =>
  cual === 'reloj'
    ? {
        x: TABLA.primera + LA_DEL_RELOJ.columna * TABLA.paso,
        base: FILAS_DE_APARATOS.base - LA_DEL_RELOJ.fila * FILAS_DE_APARATOS.paso,
        alta: FILAS_DE_APARATOS.alta,
      }
    : huecoDelFallo(Number(cual));

const ENTRADA = { x: -21.4, z: -6, ancho: 10.4, fondo: 7.4 } as const;
const ARRANQUE = { x: -21.4, z: -13, ancho: 10.4, fondo: 5 } as const;
const RUTINAS = { x: -6.5, z: -8.9, ancho: 17, fondo: 12.6 } as const;
const PANEL = { x: 10.7, z: -8.9, ancho: 15.2, fondo: 12.6 } as const;
const PILA = { x: 23, z: -8.9, ancho: 7.8, fondo: 12.6 } as const;
/** En la misma bandeja, la pila que se guarda aparte, al lado de la puerta que la pide, y la de siempre. */
const PILAS = { aparte: PILA.x - 2.05, pila: PILA.x + 1.75 } as const;
const RUTINA_Z: Readonly<Record<Puerta, number>> = { '8': -11.7, '13': -9.15, '14': -6.6, reloj: -4.05 };
/** En la tarjeta de una rutina, a la derecha del nombre: dónde se para la bola y dónde va su dibujo. */
const EN_LA_RUTINA = { bola: RUTINAS.x + 3.1, dibujo: RUTINAS.x + 6.1 } as const;

/* ---- Piezas de papel ---- */

type Resto = Partial<
  Pick<Solido, 'tono' | 'luz' | 'aparte' | 'turno' | 'giro' | 'impresos' | 'copias' | 'canto'>
>;
const solido =
  (forma: 'caja' | 'cilindro' | 'esfera') =>
  (
    id: string,
    pieza: string | undefined,
    en: V3,
    mide: V3,
    material: Material,
    resto: Resto = {},
  ): Solido => ({
    id,
    ...(pieza === undefined ? {} : { pieza }),
    forma,
    en,
    mide,
    material,
    ...resto,
  });
const caja = solido('caja');
const cilindro = solido('cilindro');

interface Tendido {
  readonly arco?: number;
  readonly radio?: number;
  readonly luz?: number;
  readonly material?: Material;
  /** Sin tender, se queda recogido en su pie: no se ve, y sigue siendo el mismo cuando se tiende. */
  readonly tendido?: boolean;
  /** Lo que se mueve al separarse las piezas, que es lo mismo que se mueve lo que une. */
  readonly aparte?: V3;
}
const hilo = (
  id: string,
  pieza: string | undefined,
  [en, hasta]: readonly [V3, V3],
  { arco = 0, radio = 0.11, luz = 0, material = 'cobre', tendido = true, aparte = JUNTO }: Tendido = {},
): Solido => ({
  id,
  ...(pieza === undefined ? {} : { pieza }),
  forma: 'hilo',
  en: tendido ? en : [en[0], en[1] - 0.5, en[2]],
  hasta: tendido ? hasta : [en[0], en[1] - 0.49, en[2]],
  radio,
  arco: tendido ? arco : 0,
  material,
  luz: tendido ? luz : 0,
  aparte,
  turno: 0.4,
});

const codigo = (
  texto: string,
  cuerpo: number,
  en: Impreso['en'] = [0, 0],
  tinta: Impreso['tinta'] = 'tinta',
): Impreso => ({
  texto,
  en,
  cuerpo,
  tinta,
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

/* ---- Las dos alturas ---- */

const PLANTAS: readonly Solido[] = [
  caja('terraza-del-nivel-3', 'nivel-3', [-8.8, 0, 12], [36.8, TERRAZA, 11], 'carton', {
    tono: 0.15,
    impresos: [letra('Nivel 3', 1.6, [15.1, 3.7])],
  }),
  caja('terraza-de-los-aparatos', 'aparatos', [19.3, 0, 12], [15.8, TERRAZA, 11], 'carton', {
    tono: -0.15,
    impresos: [letra('Los aparatos', 1.1, [-3.6, 3.9])],
  }),
  caja('dado', 'registros', [0, 0, REGISTRO_Z], [54.4, DADO, 5.2], 'silicio', { tono: -0.2 }),
  caja('bloque-del-nivel-0', 'nivel-0', [0, 0, -8.2], [54.4, ALTO, 16.4], 'resina', {
    tono: 0.1,
  }),
  // Su nombre va en una placa: al separarse las piezas sube con las demás, y el arco no lo tapa.
  caja('nombre-del-nivel-0', 'nivel-0', [ARCO.x, ALTO, -1.05], [6.4, 0.04, 1.9], 'resina', {
    tono: 0.1,
    aparte: JUNTO,
    turno: 0.6,
    impresos: [letra('Nivel 0', 1.5, [0, 0], 'claro')],
  }),
];

/* ---- El nivel 3 ---- */

/** Dónde está el programa antes de arrancar: dentro del disco. */
const EN_EL_DISCO: V3 = [21.6, 0.4, 11];

function programa({
  instruccion,
  programa: hay,
  va,
  rechazada,
  enRegistros,
  guardado,
  seApunta,
  deAntes,
  puerta,
  pila,
  suenaElReloj,
  delNucleo,
}: Estado): readonly Solido[] {
  const dentroDelDisco = !hay;
  const donde = (en: V3): V3 => (dentroDelDisco ? EN_EL_DISCO : en);
  const papel = (
    cual: string,
    en: V3,
    luz: number,
    resto: Resto & { readonly pieza?: string } = {},
  ): Solido => {
    const { pieza, ...suyo } = resto;
    // En la pila, cada uno cabe en su escalón.
    return caja(`valor-de-${cual}`, pieza, donde(en), [3.1, 0.14, pieza === undefined ? 2.4 : 1.7], 'papel', {
      tono: 0.35,
      luz,
      aparte: ENCIMA,
      turno: 0.2,
      impresos: [codigo(cual.replace('copia-de-', ''), 0.84)],
      ...suyo,
    });
  };
  /** Los que no caben se quedan en el aire, detrás del último escalón y de dos en dos. */
  const enSuPila = (lugar: number): V3 => {
    const fila = Math.floor(lugar / 2);
    if (seApunta === 'fuera')
      return [PILA.x + (lugar % 2 === 0 ? -1.75 : 1.75), ALTO + 2.4 + fila, -15.6 - fila * 1.2];
    return seApunta === 'aparte' ? enLaPila(lugar, PILAS.aparte) : enLaPila(deAntes + lugar);
  };
  const suPila = seApunta === 'aparte' ? 'ist' : 'pila';
  const conError = guardado && puerta !== 'reloj';
  const texto = (cual: 'syscall' | 'hlt' | 'jmp' | 'add'): string =>
    cual === 'add' && (instruccion === 'mov' || instruccion === 'int 14') ? instruccion : cual;
  return [
    ...(['syscall', 'hlt', 'jmp', 'add'] as const).map((cual): Solido => {
      const { x, ancho, pieza } = INSTRUCCIONES[cual];
      return caja(
        `instruccion-${cual}`,
        pieza,
        donde([x, TERRAZA, FILA_DE_INSTRUCCIONES]),
        [ancho, 0.5, 3.8],
        'papel',
        {
          tono: texto(cual) === instruccion ? 0.4 : 0.1,
          aparte: JUNTO,
          turno: 0.3,
          impresos: [codigo(texto(cual), instruccion === 'int 14' && cual === 'add' ? 1.2 : 1.6, [-0.9, 0])],
        },
      );
    }),
    // Es más ancha que el disco: hasta que hay programa, espera hundida en su sitio.
    caja(
      'bandeja-del-programa',
      'nivel-3',
      [-14.55, hay ? TERRAZA : TERRAZA - 0.4, 14.6],
      [24.2, 0.2, 3.4],
      'oxido',
      { tono: -0.2 },
    ),
    ...CASILLAS.map((cual): Solido =>
      caja(
        `casilla-de-${cual}`,
        undefined,
        donde([enCasilla(cual)[0], TERRAZA + 0.2, 14.6]),
        [3.15, 0.2, 2.6],
        'carton',
        {
          tono: cual === 'rcx' || cual === 'r11' ? -0.3 : 0,
          aparte: JUNTO,
          turno: 0.25,
          impresos: [codigo(cual, 0.84)],
        },
      ),
    ),
    // Lo que se guarda al entrar por la tabla viaja de aquí a la pila del núcleo.
    ...DEL_PROGRAMA.map((cual, lugar) =>
      guardado
        ? papel(cual, enSuPila(lugar), 0.5, {
            pieza: suPila,
            ...(seApunta === 'fuera' ? { giro: [20, 0, lugar % 2 === 0 ? 7 : -7] } : {}),
          })
        : papel(cual, enCasilla(cual, 1), 0),
    ),
    // El código de error lo ponen algunos fallos. Un aparato, no.
    caja(
      'codigo-de-error',
      conError ? suPila : 'registros',
      conError ? enSuPila(DEL_PROGRAMA.length) : [0, 0.3, REGISTRO_Z],
      [3.1, 0.14, 1.7],
      'papel',
      {
        tono: 0.35,
        luz: guardado ? 0.3 : 0,
        // Mientras no hace falta está dentro del procesador, y no sale al separarse las piezas.
        aparte: conError ? ENCIMA : [0, 0, 0],
        turno: 0.2,
        // Si se ha llamado a una puerta sin permiso dice a cuál: su número por 8, más 2.
        impresos: [codigo(instruccion === 'int 14' ? String(14 * 8 + 2) : 'error', 0.84)],
      },
    ),
    // Lo que se guarda al entrar con `syscall` no sale del procesador.
    papel('copia-de-rip', enRegistros ? enCasilla('rcx', 1) : enCasilla('rip'), enRegistros ? 0.7 : 0),
    papel('copia-de-rflags', enRegistros ? enCasilla('r11', 1) : enCasilla('rflags'), enRegistros ? 0.7 : 0),
    ...[0, 1, 2].map((i) =>
      caja(
        `pila-del-programa-${String(i)}`,
        'nivel-3',
        donde([PILA_DEL_PROGRAMA[0], TERRAZA + i * 0.42, PILA_DEL_PROGRAMA[2]]),
        [5, 0.4, 3.2],
        'papel',
        {
          tono: 0.3 - i * 0.2,
          aparte: [0, 1.6 + i * 0.9, 0],
          turno: 0.2,
          impresos: i === 2 ? [letra('pila', 1.1, [0, 0.2])] : [],
        },
      ),
    ),
    // La instrucción que está en marcha. La que no se puede ejecutar vuelve a su sitio.
    caja(
      'en-marcha',
      'registros',
      !hay || rechazada || (va === 'instruccion' && suenaElReloj)
        ? donde([INSTRUCCIONES[instruccion].x, TERRAZA + 0.3, FILA_DE_INSTRUCCIONES])
        : [REGISTRO_X.cpl + 4.2, DADO + 0.5, REGISTRO_Z],
      [3.5, 0.14, 2],
      'papel',
      {
        tono: 0.35,
        luz: 0.4,
        aparte: ENCIMA,
        turno: 0.25,
        impresos: [codigo(delNucleo ?? instruccion, 0.78)],
      },
    ),
    hilo(
      'pila-en-uso',
      pila === 'programa' ? 'nivel-3' : 'pila',
      [
        [enCasilla('rsp')[0] + 1.9, TERRAZA + 0.3, 14.6],
        pila === 'programa'
          ? [PILA_DEL_PROGRAMA[0] - 2.2, TERRAZA + 1.2, 14.6]
          : [seApunta === 'aparte' ? PILAS.aparte : PILAS.pila, ALTO + 0.3, PILA.z + PILA.fondo / 2 - 0.1],
      ],
      { arco: pila === 'programa' ? 0.7 : 2.2, tendido: hay, luz: pila === 'nucleo' ? 0.4 : 0 },
    ),
  ];
}

/* ---- Los aparatos ---- */

const RELOJ: V3 = [15.7, TERRAZA, 10.4];
const DISCO: V3 = [23.4, TERRAZA, 10];

function aparatos({ suenaElReloj }: Estado): readonly Solido[] {
  const esfera = TERRAZA + 1.2;
  const punta = (largo: number, grados: number): V3 => {
    const a = (grados * Math.PI) / 180;
    return [RELOJ[0] + Math.sin(a) * largo, esfera + 0.2, RELOJ[2] - Math.cos(a) * largo];
  };
  const { x, base, alta } = huecoDe('reloj');
  const despacio = { turno: 0.2 } as const;
  return [
    cilindro('caja-del-reloj', 'aparatos', RELOJ, [6.8, 1.2, 6.8], 'laca', {
      aparte: [0, 1.2, 0],
      ...despacio,
    }),
    cilindro('esfera-del-reloj', 'aparatos', [RELOJ[0], esfera, RELOJ[2]], [6, 0.14, 6], 'papel', {
      luz: suenaElReloj ? 0.6 : 0,
      aparte: [0, 2.4, 0],
      ...despacio,
    }),
    ...Array.from({ length: 12 }, (_, i): Solido => {
      const [hx, , hz] = punta(2.5, i * 30);
      return cilindro(`hora-${String(i)}`, 'aparatos', [hx, esfera + 0.14, hz], [0.34, 0.08, 0.34], 'cobre', {
        aparte: [0, 2.4, 0],
        ...despacio,
      });
    }),
    ...(
      [
        ['minutero', 2.3, suenaElReloj ? 0 : -72, 0.13],
        ['horario', 1.5, 0, 0.17],
      ] as const
    ).map(([id, largo, grados, radio]): Solido => ({
      ...hilo(id, 'aparatos', [[RELOJ[0], esfera + 0.2, RELOJ[2]], punta(largo, grados)], {
        radio,
        material: 'laca',
      }),
      aparte: [0, 3.6, 0],
      turno: 0.2,
    })),
    hilo(
      'aviso-del-reloj',
      'aparatos',
      [
        [RELOJ[0] - 1.5, TERRAZA + 0.8, RELOJ[2] - 3.1],
        [x, base + alta / 2, 0.7],
      ],
      { arco: 0.4, luz: suenaElReloj ? 1 : 0, radio: 0.13 },
    ),
    ...[0, 1, 2].map((plato) =>
      cilindro(
        `plato-${String(plato)}`,
        'aparatos',
        [DISCO[0], TERRAZA + 0.35 + plato * 0.6, DISCO[2]],
        [6.4, 0.2, 6.4],
        'aluminio',
        {
          tono: plato * 0.15,
          aparte: [0, 0.6 + plato, 0.6],
          ...despacio,
        },
      ),
    ),
    cilindro('eje-del-disco', 'aparatos', DISCO, [1.5, 2, 1.5], 'electrodo', {
      aparte: [0, 3.4, 0.6],
      ...despacio,
    }),
    caja('red', 'aparatos', [23.4, TERRAZA, 15.3], [6, 1.5, 2.8], 'laca', {
      tono: 0.2,
      aparte: [0, 1.6, 0],
      ...despacio,
    }),
    caja('bocas-de-la-red', 'aparatos', [21.7, TERRAZA + 1.5, 15.3], [1.2, 0.12, 1.3], 'oro', {
      copias: { cuantas: [3, 1, 1], paso: [1.7, 0, 0] },
      aparte: [0, 2.6, 0],
      ...despacio,
    }),
  ];
}

/* ---- Lo que decide el procesador ---- */

function registros({ nivel, lstar, idtr, sinPuertas, bajas, va }: Estado): readonly Solido[] {
  const arriba = DADO + 0.4;
  const tarjeta = (id: keyof typeof REGISTRO_X, titulo: Impreso): Solido =>
    caja(`registro-${id}`, id, [REGISTRO_X[id], DADO, REGISTRO_Z], [12.7, 0.4, 4.4], 'carton', {
      aparte: JUNTO,
      turno: 0.35,
      impresos: [titulo],
    });
  /** El papel con lo que guarda un registro. Hasta que lo escribe el arranque, está con él. */
  const papel = (id: 'lstar' | 'idtr', escrito: boolean, texto: string, sobre: number): Solido =>
    caja(
      `lo-que-dice-${id}`,
      escrito ? id : 'arranque',
      escrito
        ? [REGISTRO_X[id] + APARTADO[id], arriba, REGISTRO_Z + 0.75]
        : [ARRANQUE.x + 1.4, ALTO + 0.5 + sobre * 0.14, ARRANQUE.z + 0.9],
      [9, 0.12, 2],
      'papel',
      { tono: 0.35, aparte: EN_EL_REGISTRO, turno: 0.25, impresos: [codigo(texto, 1.15)] },
    );
  const placa = (cual: 3 | 0): Solido =>
    caja(
      `placa-del-${String(cual)}`,
      `cpl-${String(cual)}`,
      [REGISTRO_X.cpl + (cual === 3 ? -2.3 : 0.7), arriba + 0.16, REGISTRO_Z],
      [2.6, nivel === cual ? 0.5 : 0.14, 3],
      'papel',
      {
        tono: nivel === cual ? 0.4 : -0.3,
        luz: nivel === cual ? 0.5 : 0,
        aparte: ENCIMA,
        turno: 0.25,
        impresos: [codigo(String(cual), 1.5, [0, -0.4]), codigo(cual === 3 ? '11' : '00', 0.75, [0, 0.95])],
      },
    );
  return [
    tarjeta('cpl', codigo('CPL', 1.15, [-5.3, 0])),
    tarjeta('lstar', codigo('IA32_LSTAR', 1.1, [APARTADO.lstar, -1.25])),
    tarjeta('fmask', codigo('IA32_FMASK', 1.1, [APARTADO.fmask, -1.25])),
    tarjeta('idtr', codigo('IDTR', 1.15, [APARTADO.idtr, -1.25])),
    // El marco de oro se corre de un número al otro.
    caja(
      'marco-del-nivel',
      'cpl',
      [REGISTRO_X.cpl + (nivel === 3 ? -2.3 : 0.7), arriba, REGISTRO_Z],
      [3, 0.16, 3.4],
      'oro',
      { aparte: [0, VUELO + 0.5, 0.6], turno: 0.3 },
    ),
    placa(3),
    placa(0),
    papel('lstar', lstar, 'entrada', 1),
    papel('idtr', idtr, sinPuertas ? 'tabla · 0' : 'tabla · 256', 2),
    ...Array.from({ length: BANDERAS }, (_, i): Solido => {
      const baja = bajas.includes(i);
      return caja(
        `bandera-${String(i)}`,
        'fmask',
        [REGISTRO_X.fmask + (i - (BANDERAS - 1) / 2) * 1.4, arriba, REGISTRO_Z + 0.65],
        [1.2, baja ? 0.1 : 0.5, 1.4],
        'papel',
        {
          tono: baja ? -0.6 : 0.3,
          aparte: EN_EL_REGISTRO,
          turno: 0.25,
          impresos: i === LA_DE_INTERRUPCIONES ? [codigo('IF', 0.8)] : [],
        },
      );
    }),
    // Las marcas las pone también el arranque.
    ...MARCADAS.map((i, lugar) =>
      cilindro(
        `marca-${String(lugar)}`,
        lstar ? 'fmask' : 'arranque',
        lstar
          ? [REGISTRO_X.fmask + (i - (BANDERAS - 1) / 2) * 1.4, arriba, REGISTRO_Z + 1.78]
          : [ARRANQUE.x + 0.2 + lugar * 1.2, ALTO + 0.5, ARRANQUE.z + 0.9],
        [0.7, 0.2, 0.7],
        'oro',
        { luz: bajas.includes(i) ? 0.7 : 0, aparte: EN_EL_REGISTRO, turno: 0.25 },
      ),
    ),
    hilo(
      'de-lstar-a-la-entrada',
      'lstar',
      [
        [REGISTRO_X.lstar - 6, arriba, REGISTRO_Z - 1.8],
        [ARCO.x + ARCO.ancho / 2 + 0.3, 2.9, 0.95],
      ],
      { arco: 0.2, tendido: lstar, luz: va === 'puerta-de-peticiones' ? 0.8 : 0.1 },
    ),
    hilo(
      'de-idtr-a-la-tabla',
      'idtr',
      [
        [REGISTRO_X.idtr + 6, arriba, REGISTRO_Z - 1.8],
        [TABLA.x + TABLA.ancho / 2 - 0.4, 5.4, 0.4],
      ],
      { arco: 1, tendido: idtr && !sinPuertas, luz: 0.1 },
    ),
  ];
}

/* ---- La pared ---- */

const LAS_QUE_SE_ABREN = ['8', '13', '14', 'reloj'] as const satisfies readonly Puerta[];
/** La puerta que se dibuja por dentro: la que se abre, la que se busca o, si no hay ninguna, la de muestra. */
const miradaDe = ({ puerta, llama }: Estado): Puerta =>
  puerta ?? LAS_QUE_SE_ABREN.find((cual) => cual === String(llama)) ?? '14';
const PIEZA_DE: Readonly<Record<Puerta, string>> = {
  '8': 'puerta',
  '13': 'puerta-13',
  '14': 'puerta-14',
  reloj: 'puertas-de-aparatos',
};

function pared(estado: Estado): readonly Solido[] {
  const { tabla, puerta: abierta, lstar } = estado;
  const dePie = [90, 0, 0] as const;
  /** Una tira de puertas iguales, con la dirección que lleva escrita cada una. */
  const tira = (
    id: string,
    pieza: string,
    desde: number,
    cuantas: V3,
    { base, alta }: { readonly base: number; readonly alta: number },
    material: Material,
    menos?: V3,
  ): readonly Solido[] => {
    const copias = {
      cuantas,
      paso: [TABLA.paso, -FILAS_DE_APARATOS.paso, 0],
      ...(menos === undefined ? {} : { menos }),
    } as const;
    const x = TABLA.primera + desde * TABLA.paso;
    return [
      caja(`puertas-${id}`, pieza, [x, base, 0.5], [TABLA.ancha, alta, 0.24], material, {
        copias,
        aparte: JUNTO,
        turno: 0.5,
      }),
      caja(
        `direcciones-${id}`,
        pieza,
        [x, base + alta * 0.36, tabla ? 0.66 : 0.1],
        [0.62, alta * 0.3, 0.12],
        'papel',
        {
          copias,
          tono: 0.3,
          aparte: [0, VUELO, 0.4],
          turno: 0.45,
        },
      ),
    ];
  };
  return [
    caja('panel-de-la-tabla', 'idt', [TABLA.x, 0.4, 0.18], [TABLA.ancho, 8.4, 0.36], 'laca', {
      tono: -0.2,
      aparte: [0, VUELO - 1.4, 0],
      turno: 0.6,
    }),
    caja('remate-de-la-tabla', 'idt', [TABLA.x, ALTO, -0.9], [TABLA.ancho, 0.35, 1.9], 'carton', {
      tono: 0.3,
      aparte: JUNTO,
      turno: 0.6,
      // A la izquierda, donde no lo cruza ningún hilo que suba de una puerta.
      impresos: [letra('tabla de vectores', 1.6, [-13.2, 0])],
    }),
    caja('rotulo-de-los-fallos', 'idt', [-12.6, FILA_DE_FALLOS.base + 0.75, 0.4], [5, 0.1, 1.5], 'laca', {
      giro: dePie,
      tono: -0.2,
      aparte: JUNTO,
      turno: 0.5,
      impresos: [codigo('0–31', 1.45, [0, 0], 'claro')],
    }),
    caja('rotulo-de-los-aparatos', 'puertas-de-aparatos', [-12.6, 3.6, 0.4], [5, 0.1, 5.6], 'laca', {
      giro: dePie,
      tono: -0.2,
      aparte: JUNTO,
      turno: 0.5,
      impresos: [codigo('32–255', 1.3, [0, 0], 'claro')],
    }),
    ...tira('de-fallos', 'puerta', 0, [8, 1, 1], FILA_DE_FALLOS, 'estaño'),
    ...tira('de-mas-fallos', 'puerta', 9, [4, 1, 1], FILA_DE_FALLOS, 'estaño'),
    ...tira('de-otros-fallos', 'puerta', 15, [PUERTAS_POR_FILA - 15, 1, 1], FILA_DE_FALLOS, 'estaño'),
    ...tira(
      'de-aparatos',
      'puertas-de-aparatos',
      0,
      [PUERTAS_POR_FILA, FILAS_DE_APARATOS.cuantas, 1],
      FILAS_DE_APARATOS,
      'cobre',
      [LA_DEL_RELOJ.columna, LA_DEL_RELOJ.fila, 0],
    ),
    ...LAS_QUE_SE_ABREN.flatMap((cual): readonly Solido[] => {
      const { x, base, alta } = huecoDe(cual);
      const seAbre = abierta === cual;
      const angulo = seAbre ? 105 : 0;
      const a = (angulo * Math.PI) / 180;
      const medio = TABLA.ancha / 2;
      return [
        caja(
          `boca-${cual}`,
          PIEZA_DE[cual],
          [x, base, 0.38],
          [TABLA.ancha, alta, 0.08],
          seAbre ? 'dato' : 'laca',
          {
            luz: seAbre ? 1 : 0,
            aparte: JUNTO,
            turno: 0.5,
          },
        ),
        // Gira sobre su canto izquierdo.
        caja(
          `puerta-${cual}`,
          PIEZA_DE[cual],
          [x - medio + Math.cos(a) * medio, base + alta / 2, 0.44 + Math.sin(a) * medio],
          [TABLA.ancha, 0.24, alta],
          cual === 'reloj' ? 'cobre' : 'papel',
          {
            giro: [90, -angulo, 0],
            tono: cual === 'reloj' ? 0.3 : 0.2,
            aparte: JUNTO,
            turno: 0.5,
            // Abierta se ve de canto, y el número ya no se puede leer.
            impresos: cual === 'reloj' || seAbre ? [] : [codigo(cual, 0.72)],
          },
        ),
      ];
    }),
    // La puerta de `syscall`. Se queda cerrada hasta que hay una dirección a la que saltar.
    caja('hueco-de-la-entrada', 'entrada', [ARCO.x, 0.6, 0.1], [ARCO.ancho, ARCO.alto, 0.2], 'dato', {
      luz: estado.va === 'puerta-de-peticiones' ? 0.9 : 0.25,
      aparte: JUNTO,
      turno: 0.5,
    }),
    caja(
      'hoja-de-la-entrada',
      'entrada',
      [ARCO.x, 0.6, lstar ? -0.8 : 0.35],
      [ARCO.ancho, ARCO.alto, 0.4],
      'laca',
      {
        aparte: JUNTO,
        turno: 0.5,
      },
    ),
    ...[-1, 1].map((lado) =>
      caja(
        `jamba-${lado < 0 ? 'izquierda' : 'derecha'}`,
        'entrada',
        [ARCO.x + lado * (ARCO.ancho / 2 + 0.3), 0.6, 0.45],
        [0.6, ARCO.alto, 0.9],
        'oro',
        {
          aparte: JUNTO,
          turno: 0.5,
        },
      ),
    ),
    caja('dintel', 'entrada', [ARCO.x, 0.6 + ARCO.alto, 0.45], [ARCO.ancho + 1.2, 0.7, 0.9], 'oro', {
      aparte: JUNTO,
      turno: 0.5,
    }),
  ];
}

/* ---- El nivel 0 ---- */

/** Los cinco valores y el código de error. */
const ESCALONES = DEL_PROGRAMA.length + 1;
/** Un escalón por cada cosa que se apila. Lo último queda detrás y más alto. */
const enLaPila = (lugar: number, x: number = PILAS.pila): V3 => [
  x,
  ALTO + 0.55 + lugar * 0.3,
  -5.1 - lugar * 1.8,
];

function nucleo(estado: Estado): readonly Solido[] {
  const { puerta, comparado, direccionJunta, senal, instruccion, guardado, seApunta, deAntes, traida, va } =
    estado;
  const mirada = miradaDe(estado);
  const arriba = ALTO + 0.5;
  const rutina = (cual: Puerta, texto: string): Solido =>
    caja(`rutina-${cual}`, 'rutinas', [RUTINAS.x, ALTO + 0.3, RUTINA_Z[cual]], [15.8, 0.5, 2.35], 'carton', {
      tono: va === 'rutina' && puerta === cual ? 0.4 : 0.1,
      aparte: BAJO_EL_TITULO,
      turno: 0.45,
      impresos: [codigo(texto, 1.25, [-2.3, 0])],
    });
  /** Los bytes de una puerta, de cuatro en cuatro, como los dibuja el manual. */
  const enElPanel = (columna: number, fila: number, cuantos = 1): V3 => [
    PANEL.x + (columna + cuantos / 2 - 2) * 3.55,
    ALTO + 0.4,
    PANEL.z - 2.9 + fila * 2.5,
  ];
  const byte = (
    id: string,
    pieza: string,
    texto: string,
    [columna, fila, cuantos]: V3,
    resto: Resto = {},
    alta = 0.3,
  ): Solido =>
    caja(id, pieza, enElPanel(columna, fila, cuantos), [cuantos * 3.55 - 0.2, alta, 2.3], 'papel', {
      tono: 0.1,
      aparte: BAJO_EL_TITULO,
      turno: 0.35,
      impresos: [codigo(texto, 0.86)],
      ...resto,
    });
  /** Los tres trozos de la dirección, que se salen de la puerta y se ponen en fila. */
  const trozo = (id: string, texto: string, en: V3, bytes: number, enFila: number): Solido =>
    caja(
      `trozo-${id}`,
      'destino',
      direccionJunta ? [PANEL.x + enFila * 1.86, ALTO + 2.2, PANEL.z + 0.6] : enElPanel(...en),
      direccionJunta ? [bytes * 1.86 - 0.12, 0.4, 2.4] : [bytes * 3.55 - 0.2, 0.3, 2.3],
      'papel',
      { tono: 0.4, luz: 0.25, aparte: BAJO_EL_TITULO, turno: 0.35, impresos: [codigo(texto, 0.86)] },
    );
  const { x: puertaX, base, alta } = huecoDe(mirada);
  const instruccionX = INSTRUCCIONES[instruccion].x;
  return [
    caja(
      'tarjeta-del-arranque',
      'arranque',
      [ARRANQUE.x, ALTO, ARRANQUE.z],
      [ARRANQUE.ancho, 0.5, ARRANQUE.fondo],
      'carton',
      {
        tono: 0.2,
        aparte: JUNTO,
        turno: 0.45,
        impresos: [letra('arranque', 1.35, [1.3, -1.3])],
      },
    ),
    cilindro('boton', 'arranque', [ARRANQUE.x - 3.4, arriba, ARRANQUE.z], [2.8, 0.5, 2.8], 'laca', {
      aparte: ENCIMA,
      turno: 0.3,
    }),
    caja(
      'raya-del-boton',
      'arranque',
      [ARRANQUE.x - 3.4, arriba + 0.5, ARRANQUE.z - 0.4],
      [0.3, 0.12, 1.3],
      'oro',
      {
        aparte: ENCIMA,
        turno: 0.3,
      },
    ),
    caja(
      'tarjeta-de-la-entrada',
      'entrada',
      [ENTRADA.x, ALTO, ENTRADA.z],
      [ENTRADA.ancho, 0.5, ENTRADA.fondo],
      'carton',
      {
        tono: 0.2,
        aparte: JUNTO,
        turno: 0.45,
        impresos: [codigo('entrada', 1.4, [-0.8, 2.5])],
      },
    ),
    // La valla de las comprobaciones, y detrás, lo que se puede pedir.
    ...[-1, 1].map((lado) =>
      cilindro(
        `poste-${lado < 0 ? 'izquierdo' : 'derecho'}`,
        'entrada',
        [ENTRADA.x + lado * 4.4, arriba, ENTRADA.z + 0.6],
        [0.6, 1.6, 0.6],
        'oro',
        {
          aparte: ENCIMA,
          turno: 0.3,
        },
      ),
    ),
    caja('valla', 'entrada', [ENTRADA.x, arriba + 0.9, ENTRADA.z + 0.6], [8.6, 0.4, 0.3], 'oro', {
      aparte: ENCIMA,
      turno: 0.3,
    }),
    caja(
      'lo-que-se-puede-pedir',
      'entrada',
      [ENTRADA.x - 3.6, arriba, ENTRADA.z - 2.6],
      [1.2, 0.35, 1.3],
      'estaño',
      {
        copias: { cuantas: [6, 1, 2], paso: [1.44, 0, 1.6] },
        aparte: ENCIMA,
        turno: 0.3,
      },
    ),
    caja(
      'bandeja-de-las-rutinas',
      'rutinas',
      [RUTINAS.x, ALTO, RUTINAS.z],
      [RUTINAS.ancho, 0.3, RUTINAS.fondo],
      'carton',
      {
        tono: -0.2,
        aparte: [0, VUELO - 1, 0],
        turno: 0.6,
        impresos: [letra('rutinas', 1.3, [-5.6, -5.55])],
      },
    ),
    rutina('8', '8 fallo doble'),
    rutina('13', '13 protección'),
    rutina('14', '14 página'),
    rutina('reloj', 'reloj'),
    ...[0, 1].map((i) =>
      caja(
        `dibujo-de-la-8-${String(i)}`,
        'rutinas',
        [EN_LA_RUTINA.dibujo - 0.4 + i * 0.8, ALTO + 0.8 + i * 0.2, RUTINA_Z['8'] + 0.2 - i * 0.4],
        [1.8, 0.3, 1.4],
        'laca',
        { tono: i * 0.4, aparte: ENCIMA, turno: 0.3 },
      ),
    ),
    caja(
      'pagina-del-disco',
      traida ? 'rutinas' : 'aparatos',
      traida ? [EN_LA_RUTINA.dibujo, ALTO + 1.6, RUTINA_Z['14']] : [DISCO[0], TERRAZA + 0.1, DISCO[2]],
      [3.3, 0.2, 2.1],
      'papel',
      {
        tono: 0.4,
        luz: traida ? 0.6 : 0,
        aparte: traida ? ENCIMA : [0, 0, 0],
        turno: 0.2,
        // En el disco está debajo de los platos, y no hay quien lo lea.
        impresos: traida ? [codigo('página', 0.84)] : [],
      },
    ),
    caja(
      'dibujo-de-la-13',
      'rutinas',
      [EN_LA_RUTINA.dibujo, ALTO + 0.8, RUTINA_Z['13']],
      [2.6, 0.4, 1.7],
      'laca',
      { aparte: ENCIMA, turno: 0.3 },
    ),
    ...[0, 1, 2].map((i) =>
      caja(
        `dibujo-de-la-14-${String(i)}`,
        'rutinas',
        [EN_LA_RUTINA.dibujo - 0.1 + i * 0.12, ALTO + 0.8 + i * 0.18, RUTINA_Z['14'] - i * 0.06],
        [2.7, 0.14, 1.7],
        'papel',
        {
          tono: i * 0.15,
          aparte: ENCIMA,
          turno: 0.3,
        },
      ),
    ),
    cilindro(
      'dibujo-del-reloj',
      'rutinas',
      [EN_LA_RUTINA.dibujo, ALTO + 0.8, RUTINA_Z.reloj],
      [2, 0.4, 2],
      'laca',
      { aparte: ENCIMA, turno: 0.3 },
    ),
    // La señal sale de la rutina y cae sobre el programa.
    caja(
      'senal',
      'rutinas',
      senal
        ? [instruccionX, TERRAZA + 1.6, FILA_DE_INSTRUCCIONES]
        : [RUTINAS.x, ALTO + 0.4, RUTINA_Z[mirada]],
      senal ? [9.4, 0.4, 3.2] : [6, 0.3, 2],
      'laca',
      {
        aparte: senal ? ENCIMA : BAJO_EL_TITULO,
        turno: 0.2,
        impresos: senal ? [codigo(instruccion === 'jmp' ? 'SIGSEGV' : 'señal', 1.7, [0, 0], 'claro')] : [],
      },
    ),
    caja(
      'panel-de-la-puerta',
      'puerta',
      [PANEL.x, ALTO, PANEL.z],
      [PANEL.ancho, 0.4, PANEL.fondo],
      'carton',
      {
        tono: -0.1,
        aparte: [0, VUELO - 1, 0],
        turno: 0.6,
        impresos: [letra(mirada === 'reloj' ? 'puerta del reloj' : `puerta ${mirada}`, 1.3, [-1.6, -5.2])],
      },
    ),
    trozo('bajo', '15…0', [0, 0, 2], 2, 3),
    byte('selector', 'puerta', 'selector', [2, 0, 2]),
    byte('que-pila', 'ist', mirada === '8' ? 'IST 1' : 'IST 0', [0, 1, 1], { tono: 0.3 }),
    // Al compararlo con el nivel del que llama, se levanta de los demás.
    byte(
      'quien-llama',
      'dpl',
      'DPL 0',
      [1, 1, 1],
      { tono: 0.3, luz: comparado ? 0.9 : 0 },
      comparado ? 1.5 : 0.3,
    ),
    trozo('medio', '31…16', [2, 1, 2], 2, 1),
    trozo('alto', '63…32', [0, 2, 4], 4, -2),
    byte('reservado', 'puerta', 'reservado', [0, 3, 4], { tono: -0.3 }),
    // Del hueco de la pared a la misma puerta en grande.
    hilo(
      'de-la-pared-al-panel',
      'puerta',
      [
        [puertaX, base + alta, 0.7],
        [PANEL.x - 4, ALTO + 0.4, PANEL.z + 6.2],
      ],
      { arco: 1.6, luz: puerta === null ? 0 : 0.7 },
    ),
    hilo(
      'de-la-direccion-a-la-rutina',
      'destino',
      [
        direccionJunta
          ? [PANEL.x - 7.4, ALTO + 2.4, PANEL.z + 0.6]
          : [PANEL.x - 7, ALTO + 0.6, PANEL.z + 2.1],
        [RUTINAS.x + 7.8, ALTO + 0.7, RUTINA_Z[mirada]],
      ],
      {
        arco: 0.9,
        luz: direccionJunta || va === 'rutina' ? 1 : 0.1,
        radio: 0.14,
        aparte: BAJO_EL_TITULO,
      },
    ),
    hilo(
      'de-la-puerta-a-la-pila',
      'ist',
      // Por la raya que hay entre las dos primeras filas del panel, sin cruzar lo que llevan escrito.
      [
        [PANEL.x - 5.3, ALTO + 0.7, PANEL.z - 1.65],
        seApunta === 'aparte'
          ? [PILAS.aparte - 1.7, ALTO + 0.9, PANEL.z - 1.65]
          : [PILA.x - PILA.ancho / 2 + 0.2, ALTO + 0.5, PANEL.z - 1.65],
      ],
      { arco: seApunta === 'aparte' ? 0.2 : 0, luz: guardado ? 0.6 : 0, aparte: BAJO_EL_TITULO },
    ),
    caja('bandeja-de-la-pila', 'pila', [PILA.x, ALTO, PILA.z], [PILA.ancho, 0.3, PILA.fondo], 'carton', {
      tono: 0.2,
      aparte: JUNTO,
      turno: 0.6,
      impresos: [letra('aparte', 0.95, [-2.05, 5.25]), letra('pila', 1.2, [1.75, 5.25])],
    }),
    ...(['pila', 'aparte'] as const).flatMap((cual) =>
      Array.from({ length: ESCALONES }, (_, lugar): Solido => {
        const [x, y, z] = enLaPila(lugar, PILAS[cual]);
        return caja(
          cual === 'pila' ? `escalon-${String(lugar)}` : `escalon-aparte-${String(lugar)}`,
          cual === 'pila' ? 'pila' : 'ist',
          [x, ALTO + 0.3, z],
          [3.6, y - ALTO - 0.3, 1.8],
          cual === 'pila' ? 'oxido' : 'estaño',
          {
            tono: -0.2 + (lugar % 2) * 0.12,
            aparte: JUNTO,
            turno: 0.55,
          },
        );
      }),
    ),
    // Lo que el núcleo ya tenía en su pila. Si no hay nada, está escondido en la bandeja.
    ...Array.from({ length: ESCALONES }, (_, lugar): Solido => {
      const [x, y, z] = enLaPila(lugar);
      const hay = lugar < deAntes;
      return caja(
        `de-antes-${String(lugar)}`,
        'pila',
        [x, hay ? y : ALTO + 0.1, z],
        [3.1, 0.14, 1.7],
        'carton',
        {
          tono: 0.1,
          aparte: hay ? ENCIMA : JUNTO,
          turno: hay ? 0.2 : 0.6,
          impresos: hay ? [codigo('antes', 0.84)] : [],
        },
      );
    }),
  ];
}

/* ---- Por dónde va el procesador ---- */

/** El sitio de la bola, y si está al otro lado de la pared. */
const sitioDe = (estado: Estado): V3 => {
  const { va, instruccion, llama } = estado;
  const { x, base, alta } = llama === null ? huecoDe(miradaDe(estado)) : huecoDelFallo(llama);
  switch (va) {
    case 'arranque':
      return [ARRANQUE.x - 3.4, ALTO + 1, ARRANQUE.z + 1.2];
    case 'instruccion':
      return [
        INSTRUCCIONES[instruccion].x + INSTRUCCIONES[instruccion].ancho / 2 - 1,
        TERRAZA + 0.5,
        FILA_DE_INSTRUCCIONES + 0.9,
      ];
    case 'puerta-de-peticiones':
      return [ARCO.x, 2.6, 1.6];
    case 'entrada':
      return [ENTRADA.x + 3.9, ALTO + 0.5, ENTRADA.z + 2.5];
    case 'pared':
      return [-12.7, 4.6, 1.5];
    case 'puerta':
      return [x + 0.1, base + alta / 2 - 0.5, 1.4];
    case 'rutina':
      return [EN_LA_RUTINA.bola, ALTO + 0.8, RUTINA_Z[miradaDe(estado)]];
  }
};

function porDondeVa(estado: Estado): readonly Solido[] {
  const { va, nivel, salto, instruccion, delNucleo } = estado;
  const [x, y, z] = sitioDe(estado);
  const enLaPared = va === 'puerta';
  const grande = enLaPared ? 1.1 : 1.7;
  // El núcleo también puede fallar, y a él también lo interrumpen. Su instrucción está entre los registros.
  const salida: V3 =
    delNucleo === null
      ? sitioDe({ ...estado, va: 'instruccion' })
      : [REGISTRO_X.cpl + 4.2, DADO + 0.3, REGISTRO_Z - 1];
  const cruza = va === 'puerta' || va === 'rutina';
  const [enLaPuertaX, enLaPuertaY] = sitioDe({ ...estado, va: 'puerta' });
  const enLaPuerta: V3 = [enLaPuertaX - 0.1, enLaPuertaY + 0.5, 0.7];
  return [
    // El permiso para tocarlo todo. En el nivel 3 se queda debajo del número 0.
    cilindro(
      'permiso',
      nivel === 0 ? 'nivel-0' : 'cpl-0',
      nivel === 0 ? [x, y - 0.06, z] : [REGISTRO_X.cpl + 0.7, DADO + 0.44, REGISTRO_Z],
      nivel === 0 ? [grande * 1.6, 0.18, grande * 1.6] : [2.2, 0.08, 2.2],
      'oro',
      { luz: nivel === 0 ? 0.35 : 0, aparte: JUNTO, turno: 0.4 },
    ),
    {
      id: 'bola',
      pieza: nivel === 0 ? 'nivel-0' : 'nivel-3',
      forma: 'esfera',
      en: [x, y + 0.1, z],
      mide: [grande, grande, grande],
      material: 'dato',
      luz: 1,
      aparte: JUNTO,
      turno: 0.4,
    },
    // El camino que ha hecho: del programa a la pared, y de la pared a la rutina.
    hilo('camino-hasta-la-pared', undefined, [[salida[0], salida[1] + 0.8, salida[2]], enLaPuerta], {
      arco: 0.2,
      tendido: cruza,
      luz: 0.8,
      material: 'oro',
    }),
    hilo(
      'camino-hasta-la-rutina',
      undefined,
      [enLaPuerta, [EN_LA_RUTINA.bola, ALTO + 1.6, RUTINA_Z[miradaDe(estado)]]],
      {
        arco: 3.4,
        tendido: va === 'rutina',
        luz: 0.8,
        material: 'oro',
      },
    ),
    // A dónde querría saltar: detrás de la valla. La pared no lo deja pasar.
    hilo(
      'salto-al-nucleo',
      'salta',
      [
        [INSTRUCCIONES.jmp.x + 0.4, TERRAZA + 0.6, FILA_DE_INSTRUCCIONES - 1.4],
        salto === 'topa' ? [-12.7, 5.4, 0.6] : [ENTRADA.x + 2.4, ALTO + 0.9, ENTRADA.z - 2],
      ],
      { arco: salto === 'topa' ? 0.8 : 4, tendido: salto !== 'no', luz: 0.8, radio: 0.13 },
    ),
    hilo(
      'salto-de-la-peticion',
      undefined,
      [
        [INSTRUCCIONES.syscall.x + 2, TERRAZA + 0.6, FILA_DE_INSTRUCCIONES - 1.6],
        [ARCO.x, 3.4, 0.9],
      ],
      {
        arco: 0.8,
        tendido: instruccion === 'syscall' && (va === 'puerta-de-peticiones' || va === 'entrada'),
        luz: 0.8,
        material: 'oro',
      },
    ),
  ];
}

/** La pieza de la que se habla lleva la luz entera, y las que ya se han visto, un rastro. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos.slice(0, paso + 1) ?? [];
  return new Map(pasos.map(({ pieza }, lugar) => [pieza, lugar === paso ? 0.8 : 0.12]));
}

/** Lo que no se enciende aunque se hable de su pieza: es la única señal oscura que manda el núcleo. */
const APAGADOS: ReadonlySet<string> = new Set(['senal']);

export function montaje(estado: Estado): Montaje {
  const luz = luces(estado);
  const conLuz = (uno: Solido): Solido => {
    const suya = uno.pieza === undefined || APAGADOS.has(uno.id) ? undefined : luz.get(uno.pieza);
    return suya === undefined ? uno : { ...uno, luz: Math.max(suya, uno.luz ?? 0) };
  };
  return {
    metros: 0.01,
    pose: { mira: [0, 4, 0], distancia: 112, grados: -14, altura: 40 },
    solidos: [
      ...PLANTAS,
      ...programa(estado),
      ...aparatos(estado),
      ...registros(estado),
      ...pared(estado),
      ...nucleo(estado),
      ...porDondeVa(estado),
    ].map(conLuz),
  };
}
