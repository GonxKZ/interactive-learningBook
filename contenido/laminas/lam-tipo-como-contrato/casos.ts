/**
 * Lo que hay encima de la mesa en cada paso de cada caso. Los bytes, los resultados y lo que contestan los compiladores
 * están grabados en `ejemplos/que-es-un-tipo/edad` y en `distinto-cada-vez`.
 */

/** De qué tipo es un valor. De eso sale la forma de su taco. */
export type Tipo =
  'int' | 'short' | 'char' | 'long' | 'bool' | 'unsigned' | 'float' | 'double' | 'texto' | 'dirección';

/** Un valor. */
export interface Taco {
  /** Lo que lleva escrito. Sin nada, el compilador sabe de qué tipo es y todavía no cuánto vale. */
  readonly dice: string;
  readonly de: Tipo;
  /** Lo que se lee delante de él, si no es el nombre de su tipo. */
  readonly pie?: string;
  readonly luz?: boolean;
}
/** Lo que se pone en la fila de delante, de izquierda a derecha. */
export type Ficha =
  | Taco
  | { readonly signo: string }
  | { readonly nombre: string }
  /** Una línea del programa. */
  | { readonly programa: string }
  /** Una instrucción del procesador. */
  | { readonly maquina: string }
  /** Un número en binario, y cuánto vale. De la última cifra se puede decir que se borra. */
  | { readonly cifras: string; readonly pie: string; readonly borra?: boolean; readonly luz?: boolean };

/** La declaración. Lo que falta es lo que el compilador no ha leído todavía, o lo que no se ha escrito. */
export interface Linea {
  readonly externa?: boolean;
  /** Lo que pone en el molde. En Python no hay molde. */
  readonly tipo?: string;
  /** De qué forma es el hueco. Con `auto`, ninguna hasta que se mira el valor. */
  readonly hueco?: Tipo;
  readonly nombre?: string;
  readonly valor?: Taco;
  /** El valor ya está en el molde. */
  readonly dentro?: boolean;
}

/** Lo que hay en la memoria, con lo que el compilador, o Python, tiene apuntado de ello. */
export interface Objeto {
  readonly etiqueta?: string;
  /** Uno por casilla. El que está vacío está reservado y sin escribir. */
  readonly bytes?: readonly string[];
  /** De los que no se enseñan byte a byte, el valor entero y lo que ocupa. */
  readonly taco?: Taco;
  /** Otra declaración con el mismo nombre la tapa. */
  readonly tapada?: boolean;
}

export interface Funcion {
  readonly firma: readonly string[];
  /** Por qué registro recibe, y de qué forma. */
  readonly pide: { readonly registro: string; readonly tipo: Tipo };
  readonly entra?: Taco;
  readonly sale?: Taco;
}

/** Quién contesta, y qué. */
export interface Respuesta {
  readonly quien: string;
  /** No compila, avisa y sigue, o el programa ha escrito algo. */
  readonly clase: 'no' | 'avisa' | 'escribe';
  readonly dice: readonly string[];
}

/** Los tipos de los que se puede enseñar qué dicen. Los de Python llevan su nombre delante. */
export type ConContrato =
  | Exclude<Tipo, 'bool' | 'float' | 'texto' | 'dirección'>
  | 'const char[3]'
  | 'int de Python'
  | 'str de Python';

export interface Escena {
  /** De qué pieza se habla. */
  readonly mira: string;
  readonly linea: Linea;
  /** Lo que dice el atril. Con `auto`, nada hasta que se mira el valor. */
  readonly contrato?: ConContrato | undefined;
  readonly memoria: readonly Objeto[];
  readonly funcion: Funcion;
  readonly fila: readonly Ficha[];
  readonly respuesta?: Respuesta;
}

/* Lo que se repite -------------------------------------------------------------------------------------- */

const programa = (texto: string): Ficha => ({ programa: texto });
const signo = (texto: string): Ficha => ({ signo: texto });
const DA = signo('→');
const de =
  (tipo: Tipo) =>
  (dice: string, mas: Partial<Taco> = {}): Taco => ({ dice, de: tipo, ...mas });
const int = de('int');
const double = de('double');
const texto = de('texto');
const enLuz = { luz: true } as const;

const bytes = (escritos: string): readonly string[] => escritos.split(' ');
const EN_25 = '19 00 00 00';
const edad = (escritos = EN_25): Objeto => ({ etiqueta: 'edad: int', bytes: bytes(escritos) });
const cuatroVacios: Objeto = { etiqueta: 'edad: int', bytes: ['', '', '', ''] };

const declara = (tipo: ConContrato & Tipo, dice: string, mas: Partial<Linea> = {}): Linea => ({
  tipo,
  hueco: tipo,
  nombre: 'edad',
  valor: int(dice),
  ...mas,
});
const VEINTICINCO = declara('int', '25');
const DENTRO: Linea = { ...VEINTICINCO, dentro: true };

const MITAD: Funcion = { firma: ['double mitad(int)'], pide: { registro: 'edi', tipo: 'int' } };
const ESCRITA: Funcion = { ...MITAD, firma: ['double mitad(int n)', '{ return n / 2.0; }'] };

const responde =
  (quien: string, clase: Respuesta['clase']) =>
  (...dice: readonly string[]): Respuesta => ({ quien, clase, dice });
const gcc = responde('GCC no lo compila', 'no');
const escribe = responde('el programa escribe', 'escribe');

const NO_ES_UN_NUMERO = gcc('invalid conversion', 'from ‘const char*’', 'to ‘int’');
const NO_HAY_RESTO = gcc('invalid operands of', 'types ‘double’ and', '‘int’ to binary', '‘operator%’');

export const REPOSO: Escena = {
  mira: 'rechazo',
  linea: VEINTICINCO,
  contrato: 'int',
  memoria: [edad()],
  funcion: MITAD,
  fila: [{ nombre: 'edad' }, signo('='), texto('"veinticinco"', { pie: '' }), signo(';')],
  respuesta: NO_ES_UN_NUMERO,
};

/** Un paso es la línea de siempre con lo que tenga de distinto. Delante no hay nada, y nadie contesta, si no se dice. */
const paso = (mira: string, mas: Partial<Escena> = {}): Escena => ({
  mira,
  linea: DENTRO,
  contrato: 'int',
  memoria: [edad()],
  funcion: MITAD,
  fila: [],
  ...mas,
});

/* La declaración ------------------------------------------------------------------------------------------ */

const SOLO_EL_TIPO: Linea = { tipo: 'int', hueco: 'int' };
const deLaDeclaracion = {
  'una-variable': [
    paso('tipo', { linea: SOLO_EL_TIPO, memoria: [] }),
    paso('nombre', { linea: { ...SOLO_EL_TIPO, nombre: 'edad' }, memoria: [{ etiqueta: 'edad: int' }] }),
    paso('valor', { memoria: [{ etiqueta: 'edad: int' }] }),
    paso('representacion', { memoria: [cuatroVacios] }),
    paso('objeto', { fila: [{ maquina: 'mov DWORD PTR -4[rbp], 25' }] }),
  ],
  'otro-tipo': [
    paso('representacion', {
      linea: declara('short', '25', { dentro: true }),
      contrato: 'short',
      memoria: [{ etiqueta: 'edad: short', bytes: bytes('19 00') }],
    }),
    paso('valores', {
      linea: declara('short', '25', { dentro: true }),
      contrato: 'short',
      memoria: [{ etiqueta: 'edad: short', bytes: bytes('40 9c') }],
      fila: [programa('edad = 40000;'), int('40000'), DA, de('short')('-25536', enLuz)],
      respuesta: escribe('-25536'),
    }),
    paso('objeto', {
      linea: declara('char', '25', { dentro: true }),
      contrato: 'char',
      memoria: [{ etiqueta: 'edad: char', bytes: bytes('19') }],
      fila: [programa('println("«{}»", edad);')],
      respuesta: escribe('«\u2002»'),
    }),
    paso('tipo', {
      linea: declara('double', '25', { dentro: true, valor: double('25') }),
      contrato: 'double',
      memoria: [{ etiqueta: 'edad: double', bytes: bytes('00 00 00 00 00 00 39 40') }],
    }),
    paso('valores', {
      linea: declara('double', '25', { dentro: true, valor: double('25') }),
      contrato: 'double',
      memoria: [{ etiqueta: 'edad: double', bytes: bytes('00 00 00 00 00 80 39 40') }],
      fila: [programa('edad = 25.5;'), double('25.5', enLuz)],
    }),
  ],
  'con-auto': [
    paso('tipo', {
      linea: { tipo: 'auto', nombre: 'edad', valor: int('25') },
      contrato: undefined,
      memoria: [],
    }),
    paso('valor', { linea: { ...DENTRO, tipo: 'auto' } }),
    paso('tipo', {
      linea: { tipo: 'auto', hueco: 'double', nombre: 'peso', valor: double('70.5'), dentro: true },
      contrato: 'double',
      memoria: [{ etiqueta: 'peso: double', bytes: bytes('00 00 00 00 00 a0 51 40') }],
    }),
    paso('objeto', {
      linea: { ...DENTRO, tipo: 'auto' },
      memoria: [edad('1e 00 00 00')],
      fila: [programa('edad = 30.9;'), double('30.9'), DA, int('30', enLuz)],
    }),
    paso('declaracion', {
      linea: { tipo: 'auto', nombre: 'peso' },
      contrato: undefined,
      memoria: [],
      respuesta: gcc('declaration of', '‘auto peso’ has', 'no initializer'),
    }),
  ],
} satisfies Readonly<Record<string, readonly Escena[]>>;

/* El nombre y dónde está lo que nombra ---------------------------------------------------------------------- */

const DE_DENTRO: Objeto = {
  etiqueta: 'edad: const char*',
  taco: texto('"veinticinco"', { pie: '' }),
};
const NOTA: Objeto = { etiqueta: 'nota: int', bytes: bytes('d2 04 00 00') };
const SIN_VALOR: Linea = { ...SOLO_EL_TIPO, nombre: 'edad' };
const EXTERNA: Linea = { ...SIN_VALOR, externa: true };
const EN_PYTHON: Linea = { nombre: 'edad', valor: int('25') };
const dePython = (etiqueta: string | undefined, taco: Taco): Objeto => ({
  taco,
  ...(etiqueta !== undefined && { etiqueta }),
});
const INT_DE_PYTHON = int('25', { pie: 'int, 28 bytes' });

const delNombre = {
  'otra-edad': [
    paso('declaracion', {
      memoria: [edad(), DE_DENTRO],
      fila: [programa('{ const char* edad = "veinticinco";')],
    }),
    paso('nombre', {
      memoria: [{ ...edad(), tapada: true }, DE_DENTRO],
      fila: [programa('println("dentro, {}", edad); }')],
      respuesta: escribe('dentro,', 'veinticinco'),
    }),
    paso('objeto', {
      fila: [programa('println("fuera, {}", edad);')],
      respuesta: escribe('fuera, 25'),
    }),
    paso('rechazo', {
      fila: [programa('int edad = 30;')],
      respuesta: gcc('redeclaration of', '‘int edad’'),
    }),
  ],
  'sin-valor': [
    paso('objeto', { linea: declara('int', '1234', { nombre: 'nota', dentro: true }), memoria: [NOTA] }),
    paso('declaracion', { linea: SIN_VALOR, memoria: [{ ...NOTA, etiqueta: 'edad: int' }] }),
    paso('valor', {
      linea: SIN_VALOR,
      memoria: [{ ...NOTA, etiqueta: 'edad: int' }],
      fila: [programa('println("{}", edad);'), int('1234', enLuz)],
      respuesta: escribe('1234'),
    }),
    paso('rechazo', {
      linea: SIN_VALOR,
      memoria: [{ ...NOTA, etiqueta: 'edad: int' }],
      fila: [programa('println("{}", edad);')],
      respuesta: responde('GCC avisa con -Wall', 'avisa')('‘edad’ is used', 'uninitialized'),
    }),
  ],
  'en-otro-archivo': [
    paso('declaracion', { linea: EXTERNA, memoria: [{ etiqueta: 'edad: int' }] }),
    paso('tipo', {
      linea: EXTERNA,
      memoria: [{ etiqueta: 'edad: int' }],
      fila: [programa('edad / 2'), int(''), signo('/'), int('2'), DA, int('', enLuz)],
    }),
    paso('objeto', {
      linea: EXTERNA,
      fila: [programa('edad / 2'), int('25'), signo('/'), int('2'), DA, int('12', enLuz)],
      respuesta: escribe('edad / 2 da 12'),
    }),
    paso('rechazo', {
      linea: EXTERNA,
      memoria: [{ etiqueta: 'edad: int' }],
      fila: [programa('edad / 2')],
      respuesta: responde('el enlazador no la encuentra', 'no')('undefined reference', 'to `edad’'),
    }),
  ],
  'una-errata': [
    paso('nombre', {
      fila: [programa('edda = 30;')],
      respuesta: gcc('‘edda’ was not', 'declared in this', 'scope; did you', 'mean ‘edad’?'),
    }),
    paso('declaracion', {
      linea: EN_PYTHON,
      contrato: 'int de Python',
      memoria: [dePython('edad', INT_DE_PYTHON), dePython('edda', int('30', { pie: 'int, 28 bytes' }))],
      fila: [programa('edda = 30')],
    }),
    paso('objeto', {
      linea: EN_PYTHON,
      contrato: 'int de Python',
      memoria: [dePython('edad', INT_DE_PYTHON), dePython('edda', int('30', { pie: 'int, 28 bytes' }))],
      fila: [programa('print(edad)')],
      respuesta: escribe('25'),
    }),
  ],
  'en-python': [
    paso('objeto', {
      linea: EN_PYTHON,
      contrato: 'int de Python',
      memoria: [dePython('edad', INT_DE_PYTHON)],
    }),
    paso('nombre', {
      linea: { nombre: 'edad', valor: texto('"veinticinco"') },
      contrato: 'str de Python',
      memoria: [
        dePython(undefined, INT_DE_PYTHON),
        dePython('edad', texto('"veinticinco"', { pie: 'str, 52 bytes' })),
      ],
    }),
    paso('rechazo', {
      linea: { nombre: 'edad', valor: texto('"veinticinco"') },
      contrato: 'str de Python',
      memoria: [
        dePython(undefined, INT_DE_PYTHON),
        dePython('edad', texto('"veinticinco"', { pie: 'str, 52 bytes' })),
      ],
      fila: [programa('print(edad / 2)')],
      respuesta: responde('Python se para ahí', 'no')(
        'unsupported operand',
        'type(s) for /:',
        "'str' and 'int'",
      ),
    }),
  ],
} satisfies Readonly<Record<string, readonly Escena[]>>;

/* Lo que dice el tipo ----------------------------------------------------------------------------------------- */

/** Lo escrito en el programa y, elegido, uno de ellos: su tipo y sus bytes. */
const ESCRITOS: readonly (readonly [taco: Taco, contrato: ConContrato, bytes: string])[] = [
  [int('25'), 'int', EN_25],
  [double('25.0'), 'double', '00 00 00 00 00 00 39 40'],
  [de('char')("'2'"), 'char', '32'],
  [texto('"25"', { pie: 'const char[3]' }), 'const char[3]', '32 35 00'],
  [de('long')('3000000000'), 'long', '00 5e d0 b2 00 00 00 00'],
];
const LO_ESCRITO: readonly Escena[] = ESCRITOS.map(([suyo, contrato, escritos], i) =>
  paso('valor', {
    contrato,
    memoria: [{ etiqueta: `${suyo.dice}: ${suyo.pie ?? suyo.de}`, bytes: bytes(escritos) }],
    fila: ESCRITOS.map(([taco], j) => (i === j ? { ...taco, luz: true } : taco)),
  }),
);

const EL_MAYOR = '2147483647';
const NEGATIVO = declara('int', '-1', { dentro: true });
const CUATRO_FF = 'ff ff ff ff';
const SIN_SIGNO = declara('unsigned', '4294967295', {
  dentro: true,
  valor: de('unsigned')('4294967295'),
});
const deSinSigno: Objeto = { etiqueta: 'edad: unsigned', bytes: bytes(CUATRO_FF) };
const hora = (dice: string, escritos: string): Partial<Escena> => ({
  linea: declara('int', dice, { nombre: 'hora', dentro: true }),
  memoria: [{ etiqueta: 'hora: int', bytes: bytes(escritos) }],
});

const delContrato = {
  'lo-que-trae': LO_ESCRITO,
  'partir-en-dos': [
    paso('operaciones', {
      fila: [programa('edad / 2'), int('25'), signo('/'), int('2'), DA, int('12', enLuz)],
    }),
    paso('operaciones', {
      fila: [programa('edad % 2'), int('25'), signo('%'), int('2'), DA, int('1', enLuz)],
    }),
    paso('valor', {
      fila: [programa('edad / 2.0'), double('25.0'), signo('/'), double('2.0'), DA, double('12.5', enLuz)],
    }),
    paso('operaciones', {
      linea: declara('double', '25', { dentro: true, valor: double('25') }),
      contrato: 'double',
      memoria: [{ etiqueta: 'edad: double', bytes: bytes('00 00 00 00 00 00 39 40') }],
      fila: [programa('edad % 2')],
      respuesta: NO_HAY_RESTO,
    }),
  ],
  'borrar-una-cifra': [
    paso('operaciones', { fila: [{ cifras: '00011001', pie: '25', borra: true }] }),
    paso('operaciones', {
      fila: [
        { cifras: '00011001', pie: '25', borra: true },
        DA,
        { cifras: '00001100', pie: '12', luz: true },
      ],
    }),
    paso('operaciones', {
      linea: declara('int', '-25', { dentro: true }),
      memoria: [edad('e7 ff ff ff')],
      fila: [
        { cifras: '11100111', pie: '-25', borra: true },
        DA,
        { cifras: '11110011', pie: '-13, y tenía que ser -12', luz: true },
      ],
    }),
    paso('operaciones', {
      linea: declara('int', '-25', { dentro: true }),
      memoria: [edad('e7 ff ff ff')],
      fila: [
        { cifras: '11101000', pie: '-25 + 1, que es -24', borra: true },
        DA,
        { cifras: '11110100', pie: '-12', luz: true },
      ],
    }),
  ],
  'la-otra-division': [
    paso('contrato', {
      memoria: [{ etiqueta: 'lo que deja', bytes: bytes('0c 00 00 00') }],
      fila: [{ maquina: 'idiv' }, int('25'), signo('/'), int('2'), DA, int('12', enLuz)],
    }),
    paso('contrato', {
      memoria: [{ etiqueta: 'lo que deja', bytes: bytes('00 00 48 41') }],
      fila: [{ maquina: 'divss' }, int('25'), signo('/'), int('2'), DA, de('float')('12.5', enLuz)],
    }),
    paso('representacion', {
      memoria: [{ etiqueta: 'lo que deja', bytes: bytes('00 00 48 41') }],
      fila: [{ maquina: 'divss' }, int('25'), signo('/'), int('2'), DA, int('1095237632', enLuz)],
    }),
  ],
  'el-mayor': [
    paso('valores', {
      linea: declara('int', EL_MAYOR, { dentro: true }),
      memoria: [edad('ff ff ff 7f')],
    }),
    paso('operaciones', {
      linea: declara('int', EL_MAYOR, { dentro: true }),
      memoria: [edad('ff ff ff 7f')],
      fila: [programa('edad + 1'), int(EL_MAYOR), signo('+'), int('1'), DA, int('-2147483648', enLuz)],
    }),
    paso('contrato', {
      linea: declara('int', EL_MAYOR, { dentro: true }),
      memoria: [edad('ff ff ff 7f')],
      fila: [programa('edad + 1 > edad'), DA, de('bool')('true', enLuz)],
    }),
    paso('contrato', {
      linea: declara('int', EL_MAYOR, { dentro: true }),
      memoria: [edad('ff ff ff 7f')],
      fila: [programa('edad + 1')],
      respuesta: responde('el programa se para ahí', 'no')(
        'signed integer',
        'overflow: 2147483647',
        '+ 1 cannot be',
        "represented in 'int'",
      ),
    }),
    paso('valores', {
      linea: SIN_SIGNO,
      contrato: 'unsigned',
      memoria: [deSinSigno],
      fila: [
        programa('edad + 1'),
        de('unsigned')('4294967295'),
        signo('+'),
        de('unsigned')('1'),
        DA,
        de('unsigned')('0', enLuz),
      ],
    }),
  ],
  'el-reloj': [
    paso('valores', {
      ...hora('0', '00 00 00 00'),
      respuesta: escribe('01/01/1970', '00:00:00'),
    }),
    paso('valores', {
      ...hora(EL_MAYOR, 'ff ff ff 7f'),
      respuesta: escribe('19/01/2038', '03:14:07'),
    }),
    paso('valores', {
      ...hora('-2147483648', '00 00 00 80'),
      respuesta: escribe('13/12/1901', '20:45:52'),
    }),
  ],
  'sin-signo': [
    paso('objeto', { linea: NEGATIVO, memoria: [edad(CUATRO_FF)] }),
    paso('operaciones', {
      linea: NEGATIVO,
      memoria: [edad(CUATRO_FF)],
      fila: [programa('edad < 1'), int('-1'), signo('<'), int('1'), DA, de('bool')('true', enLuz)],
    }),
    paso('tipo', { linea: SIN_SIGNO, contrato: 'unsigned', memoria: [deSinSigno] }),
    paso('operaciones', {
      linea: SIN_SIGNO,
      contrato: 'unsigned',
      memoria: [deSinSigno],
      fila: [
        programa('edad < 1'),
        de('unsigned')('4294967295'),
        signo('<'),
        de('unsigned')('1'),
        DA,
        de('bool')('false', enLuz),
      ],
    }),
  ],
  'los-mismos-bytes': [
    paso('representacion', {
      memoria: [{ etiqueta: 'cuatro bytes', bytes: bytes(EN_25) }],
      fila: [int('25', { pie: 'como int' }), de('float')('3.5e-44', { pie: 'como float', luz: true })],
    }),
    paso('representacion', {
      memoria: [{ etiqueta: 'cuatro bytes', bytes: bytes('00 00 c8 41') }],
      fila: [int('1103626240', { pie: 'como int', luz: true }), de('float')('25', { pie: 'como float' })],
    }),
    paso('representacion', {
      memoria: [{ etiqueta: 'cuatro bytes', bytes: bytes('68 6f 6c 61') }],
      fila: [int('1634496360', { pie: 'como int', luz: true }), texto('hola', { pie: 'como cuatro letras' })],
    }),
  ],
} satisfies Readonly<Record<string, readonly Escena[]>>;

/* Lo que encaja y lo que no --------------------------------------------------------------------------------------- */

const CON_TEXTO = programa('edad = "veinticinco";');
const LAS_LETRAS: Objeto = { etiqueta: '"veinticinco"', bytes: [...Array.from('veinticinco'), '\\0'] };
const deRechazo = {
  'no-encaja': [
    paso('valores', { fila: [CON_TEXTO, texto('"veinticinco"', { pie: 'const char[12]' })] }),
    paso('rechazo', {
      memoria: [LAS_LETRAS],
      fila: [CON_TEXTO, de('dirección')('const char*', { pie: 'dónde empieza', luz: true })],
    }),
    paso('rechazo', {
      fila: [CON_TEXTO, de('dirección')('const char*', { pie: 'dónde empieza' })],
      respuesta: NO_ES_UN_NUMERO,
    }),
    paso('objeto', {
      memoria: [edad('04 80 d1 5e')],
      fila: [CON_TEXTO, int('1590796292', { pie: 'media dirección', luz: true })],
      respuesta: responde('en C, con -fpermissive', 'escribe')('1590796292', '1368231940', '1213140996'),
    }),
  ],
  'con-decimales': [
    paso('valor', { fila: [programa('edad = 25.9;'), double('25.9', enLuz)] }),
    paso('objeto', { fila: [programa('edad = 25.9;'), double('25.9'), DA, int('25', enLuz)] }),
    paso('rechazo', {
      fila: [programa('edad = 25.9;'), double('25.9'), DA, int('25')],
      respuesta: responde('Clang avisa', 'avisa')(
        'implicit conversion',
        "from 'double' to 'int'",
        'changes value',
        'from 25.9 to 25',
      ),
    }),
    paso('rechazo', {
      linea: SOLO_EL_TIPO,
      memoria: [],
      fila: [programa('int edad{25.9};'), double('25.9')],
      respuesta: responde('Clang no lo compila', 'no')(
        "type 'double' cannot",
        "be narrowed to 'int'",
        'in initializer list',
      ),
    }),
    paso('entra', {
      funcion: { ...ESCRITA, entra: int('25'), sale: double('12.5') },
      fila: [programa('mitad(25.9)'), double('25.9'), DA, int('25', enLuz)],
      respuesta: escribe('mitad(25.9)', 'da 12.5'),
    }),
  ],
} satisfies Readonly<Record<string, readonly Escena[]>>;

/* La función ----------------------------------------------------------------------------------------------------------- */

const ENTERA = programa('int entera = mitad(edad);');
const CON_UN_DOUBLE: Funcion = {
  firma: ['double mitad(double n)', '{ return n / 2; }'],
  pide: { registro: 'xmm0', tipo: 'double' },
};
const EN_EDI = int('25', { pie: 'en edi' });
const deLaFuncion = {
  'una-llamada': [
    paso('nombre', { fila: [programa('mitad(edad)'), int('', enLuz)] }),
    paso('entra', { funcion: { ...MITAD, entra: int('') }, fila: [programa('mitad(edad)')] }),
    paso('sale', {
      funcion: { ...MITAD, entra: int(''), sale: double('') },
      fila: [programa('mitad(edad)'), double('', enLuz)],
    }),
    paso('sale', {
      funcion: { ...MITAD, entra: int(''), sale: double('') },
      fila: [programa('sizeof(mitad(edad))'), double('')],
      respuesta: escribe('8'),
    }),
    paso('rechazo', {
      funcion: { ...MITAD, entra: int(''), sale: double('') },
      fila: [programa('mitad(edad) % 2'), double(''), signo('%'), int('2')],
      respuesta: NO_HAY_RESTO,
    }),
  ],
  'al-ejecutarla': [
    paso('objeto', { funcion: ESCRITA, fila: [ENTERA] }),
    paso('entra', { funcion: { ...ESCRITA, entra: int('25') }, fila: [ENTERA] }),
    paso('funcion', {
      funcion: { ...ESCRITA, entra: int('25') },
      fila: [programa('n / 2.0'), double('25.0'), signo('/'), double('2.0'), DA, double('12.5', enLuz)],
    }),
    paso('sale', { funcion: { ...ESCRITA, sale: double('12.5') }, fila: [ENTERA] }),
    paso('valor', {
      funcion: { ...ESCRITA, sale: double('12.5') },
      fila: [ENTERA, double('12.5'), DA, int('12', enLuz)],
    }),
  ],
  'otra-firma': [
    paso('funcion', {
      funcion: CON_UN_DOUBLE,
      fila: [programa('double mitad(int);'), programa('mitad(edad)')],
    }),
    paso('entra', {
      funcion: { ...CON_UN_DOUBLE, entra: double('¿?') },
      fila: [programa('double mitad(int);'), programa('mitad(edad)'), { ...EN_EDI, luz: true }],
    }),
    paso('sale', {
      funcion: { ...CON_UN_DOUBLE, entra: double('¿?'), sale: double('¿?') },
      fila: [programa('double mitad(int);'), programa('mitad(edad)'), EN_EDI],
      respuesta: responde('en C escribe, tres veces', 'escribe')(
        '3.07286e-310',
        '3.43196e-310',
        '3.22787e-310',
      ),
    }),
    paso('rechazo', {
      funcion: { ...CON_UN_DOUBLE, firma: ['double mitad(double n)', '_Z5mitadd'] },
      fila: [programa('mitad(edad)'), programa('_Z5mitadi')],
      respuesta: responde('en C++ no se enlaza', 'no')('undefined reference', 'to `mitad(int)’'),
    }),
  ],
} satisfies Readonly<Record<string, readonly Escena[]>>;

export const CASOS: Readonly<Record<string, readonly Escena[]>> = {
  ...deLaDeclaracion,
  ...delNombre,
  ...delContrato,
  ...deRechazo,
  ...deLaFuncion,
};
