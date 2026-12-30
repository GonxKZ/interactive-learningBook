/**
 * Lo que puede pasar al pedir una dirección, paso a paso.
 *
 * El programa, sus direcciones y lo que hay en cada una son los de los ejemplos del capítulo siguiente, «Del botón de
 * encendido a main»: `preparar`, `paso-en-la-sram` y `mover-la-tabla`, compilados y desensamblados. Las banderas son las de
 * `un-bit`, de este. Los dos accesos a sitios donde no hay nada son los que probó Memfault.
 */

/** Los dos caminos que salen del procesador, y el que no sale: el de los circuitos que lleva dentro. */
export type Camino = 'codigo' | 'sistema';
export type Puerta = Camino | 'dentro';

/** Hasta dónde llega un viaje. */
export type Destino =
  'tabla' | 'programa' | 'variables' | 'pila' | 'tecla' | 'bits' | 'puerto-a' | 'fuera' | 'nadie';

/** Qué cifras se están mirando cuando una dirección se lee cifra a cifra. */
export type Cifras = 1 | 2 | 3 | 'resto';

/** Uno de los dos tableros del procesador: para qué es, qué se hace y la dirección que se pide. */
export interface Tablero {
  readonly titulo: string;
  readonly dice: string;
  readonly direccion: number | null;
  readonly cifras?: Cifras;
  /** Si lo que pone es que ha salido mal. */
  readonly mal?: boolean;
}

export interface Viaje {
  readonly por: Camino;
  readonly a: Destino;
  /** Si trae la respuesta o va con el encargo. */
  readonly vuelve: boolean;
  readonly lleva: string;
  /** Quién lo empieza, si no es el procesador. */
  readonly de?: 'dma';
}

export interface EstadoDelMapa {
  readonly instruccion: Tablero;
  readonly dato: Tablero;
  readonly viajes: readonly Viaje[];
  /** Lo que espera en la puerta del sistema a que quede libre el camino. */
  readonly espera: string | null;
  /** Un letrero al lado del cajón de una dirección. */
  readonly cartel: { readonly direccion: number; readonly texto: string; readonly cifras?: Cifras } | null;
  /** Lo que se mira de la SRAM. Si son dos cosas, van en el orden de sus direcciones, con una raya en medio. */
  readonly enLaSram: string;
  /** El byte de las banderas, y la tecla que se ha pulsado en su alias. */
  readonly bits: number;
  readonly tecla: number | null;
  /** Las patas que están a 1, y la que se ha pulsado en el alias del puerto. */
  readonly patas: readonly number[];
  readonly teclaDelPuerto: number | null;
  readonly conReloj: boolean;
  /** Dónde cree el procesador que está la tabla de vectores, y si se dibuja el hilo hasta ella. */
  readonly vtor: number;
  readonly apunta: boolean;
  /** Un registro del procesador en el que ha quedado apuntado algo de un fallo. */
  readonly guardado: readonly [registro: string, valor: string] | null;
  /** Lo que hace la MPU: nada, tapar los 32 bytes de la dirección 0, guardar la variable o ponerle un tope a la pila. */
  readonly mpu: 'apagada' | 'tapa la 0' | 'guarda pasos' | 'pone un tope';
  /** La puerta que no ha dejado pasar un acceso. */
  readonly cerrada: Puerta | null;
  readonly dma: boolean;
  readonly chip: 'STM32F429' | 'LM3S8962';
  /** Lo que hay soldado fuera del chip. */
  readonly fuera: { readonly que: 'memoria' | 'pantalla'; readonly pone: string } | null;
}

export const REPOSO: EstadoDelMapa = {
  instruccion: { titulo: 'instrucción', dice: 'ldr r0, [r4]', direccion: 0x08000070 },
  dato: { titulo: 'dato', dice: 'lee pasos', direccion: 0x20000020 },
  viajes: [],
  espera: null,
  cartel: null,
  enLaSram: 'pasos 4',
  bits: 0,
  tecla: null,
  patas: [],
  teclaDelPuerto: null,
  conReloj: true,
  vtor: 0,
  apunta: false,
  guardado: null,
  mpu: 'apagada',
  cerrada: null,
  dma: false,
  chip: 'STM32F429',
  fuera: null,
};

/** De cada paso se escribe lo que cambia. Los viajes, los letreros y las puertas cerradas duran solo ese paso. */
const seguidos = (...cambios: readonly Partial<EstadoDelMapa>[]): readonly EstadoDelMapa[] =>
  cambios.reduce<readonly EstadoDelMapa[]>(
    (pasos, cambio) => [
      ...pasos,
      {
        ...(pasos.at(-1) ?? REPOSO),
        viajes: [],
        espera: null,
        cartel: null,
        tecla: null,
        teclaDelPuerto: null,
        guardado: null,
        cerrada: null,
        ...cambio,
      },
    ],
    [],
  );

const pide = (
  titulo: string,
  direccion: number | null,
  dice: string,
  { mal = false }: { mal?: boolean } = {},
): Tablero => ({ titulo, dice, direccion, mal });
const MAL = { mal: true } as const;
const SIN_INSTRUCCION = pide('instrucción', null, '');
const SIN_DATO = pide('dato', null, '');

const va = (por: Camino, a: Destino, lleva = ''): Viaje => ({ por, a, lleva, vuelve: false });
const vuelve = (por: Camino, a: Destino, lleva = ''): Viaje => ({ por, a, lleva, vuelve: true });

const PASOS_EN_LA_SRAM = 0x20000020;
const BANDERAS = 0x20000100;
const [TECLA_0, TECLA_5] = [0x22002000, 0x22002014];
/** La palabra del puerto A en la que está lo que sale por cada pata, y el alias de su bit 5. */
const ODR = 0x40020014;
const TECLA_DE_LA_PATA_5 = 0x42400294;
const VTOR = 0xe000ed08;

const cifraACifra = (cifras: Cifras, texto: string): Partial<EstadoDelMapa> => ({
  dato: { ...pide('dato', ODR, 'una dirección'), cifras },
  cartel: { direccion: ODR, texto, cifras },
});

export const PASOS = {
  'cifra-a-cifra': seguidos(
    { instruccion: SIN_INSTRUCCION, ...cifraACifra(1, 'armario 4') },
    cifraACifra(2, 'cajón 0'),
    cifraACifra(3, 'casilla 0'),
    { ...cifraACifra('resto', 'byte 131 092'), viajes: [va('sistema', 'puerto-a')] },
  ),
  'una-suma-de-una-variable': seguidos(
    {
      instruccion: pide('instrucción', 0x08000070, 'trae dos'),
      dato: SIN_DATO,
      viajes: [vuelve('codigo', 'programa', 'ldr adds')],
    },
    {
      instruccion: pide('instrucción', 0x08000074, 'trae dos'),
      dato: pide('dato', PASOS_EN_LA_SRAM, 'ldr r0, [r4]'),
      viajes: [vuelve('sistema', 'variables', '4'), vuelve('codigo', 'programa', 'cmp str')],
    },
    { instruccion: pide('instrucción', null, 'adds'), dato: pide('dentro', null, 'r1 = 4 + 1') },
    {
      dato: pide('dato', PASOS_EN_LA_SRAM, 'str r1, [r4]'),
      viajes: [va('sistema', 'variables', '5')],
      enLaSram: 'pasos 5',
    },
  ),
  'el-programa-en-la-sram': seguidos(
    {
      instruccion: pide('instrucción', 0x20000034, 'trae ldr'),
      dato: SIN_DATO,
      viajes: [vuelve('sistema', 'variables', 'ldr')],
      enLaSram: 'paso y caja',
    },
    {
      instruccion: pide('instrucción', 0x20000038, 'espera'),
      dato: pide('dato', 0x20000004, 'lee caja'),
      viajes: [vuelve('sistema', 'variables', '1')],
      espera: 'espera',
    },
    {
      instruccion: pide('instrucción', 0x20000038, 'trae cmp'),
      dato: SIN_DATO,
      viajes: [vuelve('sistema', 'variables', 'cmp')],
    },
  ),
  'la-pila-por-delante': seguidos(
    {
      instruccion: SIN_INSTRUCCION,
      dato: pide('pila', 0x20000000, 'guarda r0'),
      viajes: [va('sistema', 'pila', 'r0')],
      enLaSram: 'pila | datos',
    },
    {
      dato: pide('pila', 0x1ffffffc, 'guarda lr'),
      viajes: [va('codigo', 'nadie', 'lr')],
      cartel: { direccion: 0x1ffffffc, texto: 'casilla vacía' },
    },
    { dato: pide('pila', 0x1ffffffc, 'fallo de bus', MAL) },
  ),
  'encender-el-chip': seguidos(
    {
      instruccion: SIN_INSTRUCCION,
      dato: pide('al encender', 0x00000000, 'la pila'),
      viajes: [vuelve('codigo', 'tabla', '0x20002000')],
      enLaSram: 'ruido',
      apunta: true,
    },
    {
      dato: pide('al encender', 0x00000004, 'por dónde'),
      viajes: [vuelve('codigo', 'tabla', '0x0800008D')],
    },
    {
      instruccion: pide('instrucción', 0x0800008c, 'la primera'),
      dato: SIN_DATO,
      viajes: [vuelve('codigo', 'programa', 'arrancar')],
      apunta: false,
    },
  ),
  'un-puntero-nulo': seguidos(
    {
      instruccion: SIN_INSTRUCCION,
      dato: pide('dato', 0x00000000, 'lee *p'),
      viajes: [va('codigo', 'tabla')],
    },
    {
      dato: pide('dato', 0x00000000, '*p = pila'),
      viajes: [vuelve('codigo', 'tabla', '0x20002000')],
    },
  ),
  'leer-donde-no-hay-nada': seguidos(
    {
      instruccion: SIN_INSTRUCCION,
      dato: pide('dato', 0x0badcafe, 'lee ahí'),
      viajes: [va('codigo', 'nadie')],
      cartel: { direccion: 0x0badcafe, texto: 'casilla vacía' },
    },
    {
      dato: pide('dato', 0x0badcafe, 'fallo de bus', MAL),
      guardado: ['BFAR', '0x0BADCAFE'],
    },
  ),
  'escribir-donde-no-hay-nada': seguidos(
    {
      instruccion: pide('instrucción', null, 'la que falla'),
      dato: pide('dato', 0x30000000, 'escribe'),
      viajes: [va('sistema', 'nadie', '8 bytes')],
      cartel: { direccion: 0x30000000, texto: 'casilla vacía' },
    },
    {
      instruccion: pide('instrucción', null, 'la siguiente'),
      viajes: [va('sistema', 'nadie', '8 bytes')],
    },
    {
      instruccion: pide('instrucción', null, 'fallo de bus', MAL),
      dato: SIN_DATO,
      guardado: ['BFAR', 'no vale'],
    },
    {
      instruccion: pide('instrucción', null, 'la que falla', MAL),
      dato: pide('dato', 0x30000000, 'fallo de bus', MAL),
      guardado: ['BFAR', '0x30000000'],
    },
  ),
  'una-bandera-perdida': seguidos(
    {
      instruccion: SIN_INSTRUCCION,
      dato: pide('programa', BANDERAS, 'lee 0x00'),
      viajes: [vuelve('sistema', 'bits', '0x00')],
      enLaSram: 'banderas 0x00',
    },
    {
      dato: pide('interrupción', BANDERAS, 'escribe 0x01'),
      viajes: [va('sistema', 'bits', '0x01')],
      enLaSram: 'banderas 0x01',
      bits: 0x01,
    },
    {
      dato: pide('programa', BANDERAS, 'escribe 0x20'),
      viajes: [va('sistema', 'bits', '0x20')],
      enLaSram: 'banderas 0x20',
      bits: 0x20,
    },
  ),
  'una-bandera-con-su-alias': seguidos(
    {
      instruccion: SIN_INSTRUCCION,
      dato: pide('programa', TECLA_5, 'escribe 1'),
      viajes: [va('sistema', 'tecla', '1')],
      tecla: 5,
      enLaSram: 'banderas 0x00',
    },
    { tecla: 5, bits: 0x20, enLaSram: 'banderas 0x20' },
    {
      dato: pide('interrupción', TECLA_0, 'escribe 1'),
      viajes: [va('sistema', 'tecla', '1')],
      tecla: 0,
      bits: 0x21,
      enLaSram: 'banderas 0x21',
    },
  ),
  'solo-cuenta-un-bit': seguidos(
    {
      instruccion: SIN_INSTRUCCION,
      dato: pide('programa', TECLA_5, 'escribe 0x0E'),
      viajes: [va('sistema', 'tecla', '0x0E')],
      tecla: 5,
      bits: 0x21,
      enLaSram: 'banderas 0x21',
    },
    { tecla: 5, bits: 0x01, enLaSram: 'banderas 0x01' },
    {
      dato: pide('programa', TECLA_5, 'escribe 0xFF'),
      viajes: [va('sistema', 'tecla', '0xFF')],
      tecla: 5,
      bits: 0x21,
      enLaSram: 'banderas 0x21',
    },
    { dato: pide('programa', TECLA_5, 'la lee'), viajes: [vuelve('sistema', 'tecla', '1')], tecla: 5 },
  ),
  'saltar-a-un-periferico': seguidos(
    {
      instruccion: pide('instrucción', 0x40020000, 'salta aquí'),
      dato: SIN_DATO,
      cartel: { direccion: 0x40020000, texto: 'circuitos' },
    },
    {
      instruccion: pide('instrucción', 0x40020000, 'no se puede', MAL),
      cerrada: 'sistema',
    },
  ),
  'encender-una-pata': seguidos(
    {
      instruccion: SIN_INSTRUCCION,
      dato: pide('dato', TECLA_DE_LA_PATA_5, 'escribe 1'),
      cartel: { direccion: TECLA_DE_LA_PATA_5, texto: 'bit 5' },
    },
    { viajes: [va('sistema', 'puerto-a', '1')], teclaDelPuerto: 5 },
    { teclaDelPuerto: 5, patas: [5] },
  ),
  'escribir-la-palabra-entera': seguidos(
    { instruccion: SIN_INSTRUCCION, dato: pide('dato', ODR, 'lee'), patas: [12, 3] },
    {
      dato: pide('dato', ODR, 'escribe'),
      viajes: [va('sistema', 'puerto-a', '0x0020')],
      patas: [5],
    },
    {
      dato: pide('dato', ODR, 'junta el bit'),
      viajes: [va('sistema', 'puerto-a', '0x1028')],
      patas: [12, 5, 3],
    },
  ),
  'sin-reloj': seguidos(
    {
      instruccion: SIN_INSTRUCCION,
      dato: pide('dato', ODR, 'escribe'),
      viajes: [va('sistema', 'puerto-a', '0x0020')],
      conReloj: false,
    },
    { dato: pide('dato', 0x40023830, 'da el reloj'), conReloj: true },
    {
      dato: pide('dato', ODR, 'escribe'),
      viajes: [va('sistema', 'puerto-a', '0x0020')],
      patas: [5],
    },
  ),
  'una-memoria-de-fuera': seguidos(
    {
      instruccion: SIN_INSTRUCCION,
      dato: SIN_DATO,
      fuera: { que: 'memoria', pone: '8 MiB' },
    },
    {
      dato: pide('dato', 0x60000000, 'escribe 7'),
      viajes: [va('sistema', 'fuera', '7')],
      fuera: { que: 'memoria', pone: 'guarda 7' },
    },
  ),
  'una-pantalla-de-fuera': seguidos(
    {
      instruccion: SIN_INSTRUCCION,
      dato: pide('dato', 0xa0000000, 'orden'),
      viajes: [va('sistema', 'fuera', 'borra')],
      chip: 'LM3S8962',
      enLaSram: 'variables',
      fuera: { que: 'pantalla', pone: 'en blanco' },
    },
    {
      dato: pide('dato', 0xa0000004, 'letra'),
      viajes: [va('sistema', 'fuera', 'A')],
      fuera: { que: 'pantalla', pone: 'A' },
    },
  ),
  'mover-la-tabla': seguidos(
    {
      instruccion: SIN_INSTRUCCION,
      dato: pide('tic 3', 0x0000003c, 'al_tic'),
      viajes: [vuelve('codigo', 'tabla', '0x08000071')],
      enLaSram: 'libre',
      apunta: true,
    },
    {
      dato: pide('dato', VTOR, 'str r1, [r0]'),
      vtor: 0x20000000,
      enLaSram: 'otra tabla',
    },
    {
      dato: pide('tic 4', 0x2000003c, 'el_otro_tic'),
      viajes: [vuelve('sistema', 'variables', '0x080000C7')],
    },
  ),
  'sin-privilegios': seguidos(
    { instruccion: SIN_INSTRUCCION, dato: pide('una tarea', VTOR, 'cambia VTOR') },
    { dato: pide('una tarea', VTOR, 'no puede', MAL), cerrada: 'dentro' },
  ),
  'una-region-prohibida': seguidos(
    {
      instruccion: SIN_INSTRUCCION,
      dato: pide('dato', 0xe000eda0, 'una región'),
      mpu: 'tapa la 0',
    },
    {
      dato: pide('dato', 0x00000000, 'lee *p', MAL),
      cerrada: 'codigo',
      guardado: ['MMFAR', '0x00000000'],
    },
    {
      dato: pide('dato', 0x08000000, 'lee la tabla'),
      viajes: [vuelve('codigo', 'tabla', '0x20002000')],
    },
  ),
  'la-pila-llega-al-tope': seguidos(
    {
      instruccion: SIN_INSTRUCCION,
      dato: pide('pila', 0x20000060, 'guarda r4'),
      viajes: [va('sistema', 'pila', 'r4')],
      enLaSram: 'datos | pila',
      mpu: 'pone un tope',
    },
    {
      dato: pide('pila', 0x2000005c, 'guarda r3', MAL),
      cerrada: 'sistema',
      guardado: ['MMFAR', '0x2000005C'],
    },
  ),
  'el-dma-no-pregunta': seguidos(
    {
      instruccion: SIN_INSTRUCCION,
      dato: pide('dato', PASOS_EN_LA_SRAM, 'escribe 9', MAL),
      mpu: 'guarda pasos',
      dma: true,
      cerrada: 'sistema',
      guardado: ['MMFAR', '0x20000020'],
    },
    {
      dato: SIN_DATO,
      viajes: [{ ...va('sistema', 'variables', '9'), de: 'dma' }],
      enLaSram: 'pasos 9',
    },
  ),
  'otro-chip': seguidos(
    { instruccion: SIN_INSTRUCCION, dato: SIN_DATO },
    { chip: 'LM3S8962', enLaSram: 'variables' },
  ),
} as const satisfies Readonly<Record<string, readonly EstadoDelMapa[]>>;
