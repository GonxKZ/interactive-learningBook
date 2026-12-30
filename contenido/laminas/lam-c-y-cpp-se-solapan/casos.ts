/**
 * Lo que hay encima de la mesa en cada paso de cada caso: el programa y, debajo, lo que hace compilado como C y
 * compilado como C++. Lo que sale aquí lo han dicho GCC y G++ 15.2, y está grabado en `ejemplos/c-frente-a-cpp`.
 */
import type { Material } from '#dominio/montaje/montaje.ts';

export type Lenguaje = 'c' | 'cpp';

/** Un nombre apuntado en una lista de nombres o en un archivo objeto. Si hay dos, el segundo tapa al primero. */
export interface Nombre {
  readonly texto: string;
  /** Se ve desde los demás archivos. */
  readonly fuera?: boolean;
  readonly luz?: boolean;
}

export interface Bloque {
  readonly texto?: string;
  /** Lo que pone detrás de él: qué byte es, qué registro o qué archivo. */
  readonly rotulo?: string;
  /** Cuánto ocupa, comparado con los demás. */
  readonly sitios?: number;
  readonly material?: Material;
  readonly luz?: boolean;
  /** Es una bandeja, y estos son los nombres que tiene dentro. */
  readonly nombres?: readonly Nombre[];
  /** A qué bloques sale una flecha desde este, contando desde cero. */
  readonly va?: readonly (readonly [en: Lenguaje, cual: number])[];
}

/** Lo que hace el programa en uno de los dos lenguajes. */
export interface Resultado {
  /** La edición o la opción con la que se compila, si importa. */
  readonly con?: string;
  readonly bloques?: readonly Bloque[];
  /** Para cuántos sitios se deja hueco, si son más de los que se ocupan. */
  readonly sitios?: number;
  /** Los bytes que se han gastado de la pila, y los que se han pedido en otra parte. */
  readonly pila?: { readonly dentro: number; readonly aparte?: number };
  /** Lo que escribe en la pantalla. */
  readonly sale?: readonly string[];
  /** Muere a medias. */
  readonly cae?: boolean;
  /** Lo que contesta el compilador, o el enlazador, cuando no puede. */
  readonly dice?: readonly string[];
  readonly compila?: boolean;
  /** Por qué en este lenguaje no hay nada que probar. */
  readonly nota?: string;
}

export interface Prueba {
  /** De qué se habla en este paso. */
  readonly mira: string;
  /** De qué pieza es el programa. Su tarjeta está ahora en la mesa. Si no es el de ninguna, lo trae una hoja. */
  readonly de?: string;
  readonly programa: readonly string[];
  /** Los renglones del programa de los que se habla, contando desde cero. */
  readonly renglones: readonly number[];
  readonly c: Resultado;
  readonly cpp: Resultado;
}

const enLosDos = (uno: Resultado): Record<Lenguaje, Resultado> => ({ c: uno, cpp: uno });
/** Lo mismo en cada lenguaje, con las flechas dentro de su propia fila. */
const cadaUno = (uno: (lenguaje: Lenguaje) => Resultado): Record<Lenguaje, Resultado> => ({
  c: uno('c'),
  cpp: uno('cpp'),
});

/* Un `int` escrito encima de un `char` ----------------------------------------------------------------- */

const APAGAR = 'void apagar(void *algo) {';
const A_CERO = '    *numero = 0; }';
const LA_MARCA = 'apagar(&luces.marca);';
const CON_UN_PUNTERO_SIN_TIPO = [APAGAR, '    int *numero = algo;', A_CERO, LA_MARCA] as const;
const NO_SE_CONVIERTE: Resultado = { dice: ['invalid conversion', 'from ‘void*’ to ‘int*’'] };
/** Cuatro bytes seguidos. El puntero señala al de la marca. */
const luces = (lenguaje: Lenguaje, bytes: readonly number[], encendidos: number): Resultado => ({
  bloques: [
    { texto: 'numero', sitios: 1.6, material: 'papel', va: [[lenguaje, 1]] },
    ...['marca', 'a', 'b', 'c'].map((rotulo, i) => ({
      texto: String(bytes[i]),
      rotulo,
      luz: i < encendidos,
    })),
  ],
});

/* Un color que no existe ------------------------------------------------------------------------------- */

const COLORES = 'enum color { rojo, verde, azul };';
const conColores = (vale: number, propio: Partial<Bloque> = {}): Resultado => ({
  bloques: [
    ...['rojo', 'verde', 'azul'].map((rotulo, i) => ({
      texto: String(i),
      rotulo,
      material: 'papel' as const,
    })),
    { texto: String(vale), rotulo: 'c', luz: true, ...propio },
  ],
});
/** El 300 en binario son nueve cifras, y en un byte caben ocho. */
const EN_UN_BYTE: Resultado = {
  bloques: [
    { texto: '1', rotulo: 'no cabe', material: 'laca' },
    { texto: '00101100', rotulo: 'un byte', sitios: 2.6, luz: true },
  ],
  sale: ['44'],
};

/* Los miembros, en otro orden --------------------------------------------------------------------------- */

const PUNTO = ['struct punto { int x, y; };', 'struct punto p ='] as const;
const primeroUno = (lenguaje: Lenguaje): Resultado => ({
  bloques: [
    { texto: 'uno()', rotulo: 'primero', luz: true, va: [[lenguaje, 1]] },
    { texto: 'dos()', rotulo: 'después' },
  ],
  sale: ['uno', 'dos'],
});

/* La promesa -------------------------------------------------------------------------------------------- */

const poner = (palabra: string, con: string) =>
  [
    `int poner(int *${palabra} p, int *q)`,
    '{   *p = 1; *q = 2;',
    '    return *p; }',
    `poner(${con})`,
  ] as const;
const LA_MISMA = '&a, &a';
const SIN_LA_PALABRA: Resultado = { dice: ['expected ‘,’ or ‘...’ before ‘p’'] };
/** `q` está entre las dos variables. Si señala a la misma que `p`, la otra se queda como estaba. */
const promesa = (lenguaje: Lenguaje, a: number, b: number, da: number, con?: string): Resultado => ({
  ...(con !== undefined && { con }),
  bloques: [
    { texto: 'p', material: 'papel', va: [[lenguaje, 1]] },
    { texto: String(a), rotulo: 'a', luz: true },
    { texto: 'q', material: 'papel', va: [[lenguaje, b === 0 ? 1 : 3]] },
    { texto: String(b), rotulo: 'b' },
  ],
  sale: [String(da)],
});

/* La pila ------------------------------------------------------------------------------------------------ */

const conN = (n: string) => [`int n = ${n};`, 'int fila[n];', 'fila[0] = 1;'] as const;
const NO_ES_CPP: Resultado = { dice: ['ISO C++ forbids variable', 'length array ‘fila’'] };

/* Las listas de nombres ----------------------------------------------------------------------------------- */

const listas = (conStruct: readonly Nombre[], aSecas: readonly Nombre[]): readonly Bloque[] => [
  { rotulo: 'con struct', nombres: conStruct },
  { rotulo: 'a secas', nombres: aSecas },
];
const unaLista = (...nombres: readonly Nombre[]): readonly Bloque[] => [
  { rotulo: 'una sola lista', nombres },
];

/* Las dos `f` ----------------------------------------------------------------------------------------------- */

const DOS_EFES = ['int f(int n) { return 2 * n; }', 'double f(double n) { return 2 * n; }'] as const;
const CHOCAN: Resultado = { dice: ['conflicting types for ‘f’;', 'have ‘double(double)’'] };
/** La misma elección, escrita a mano en C. */
const LISTA_DE_TIPOS = [
  '#define f(n) _Generic(n, \\',
  '    int: f_int, \\',
  '    double: f_double)(n)',
] as const;
const SIN_LISTAS: Resultado = { dice: ['‘_Generic’ was not', 'declared in this scope'] };
/** Un 2 va a la de los enteros y un 0,75, a la de los decimales. */
const cadaUnoALaSuya = (lenguaje: Lenguaje, entera: string, decimal: string): Resultado => ({
  bloques: [
    { texto: '2', rotulo: 'int', sitios: 0.8, material: 'papel', va: [[lenguaje, 1]] },
    { texto: entera, rotulo: 'f(int)', sitios: 1.5, luz: true },
    { texto: decimal, rotulo: 'f(double)', sitios: 1.5, luz: true },
    { texto: '0.75', rotulo: 'double', material: 'papel', va: [[lenguaje, 2]] },
  ],
  sale: ['4', '1.5'],
});

/* Una constante como tamaño ---------------------------------------------------------------------------------- */

const CUATRO_SITIOS: Resultado = {
  bloques: [0, 1, 2, 3].map((i) => ({ texto: '4 bytes', rotulo: `t[${String(i)}]`, luz: true })),
};
const REDONDEADO: Resultado = {
  bloques: [{ texto: '0.100000001490116…', rotulo: 'lo que se guarda en paso', sitios: 2.5, luz: true }],
};

/* Los registros ------------------------------------------------------------------------------------------------ */

/** Lo que hay en cuatro registros al entrar en `area`. La función solo lee los dos últimos. */
const registros = (valores: readonly string[], da: number, con?: string): Resultado => ({
  ...(con !== undefined && { con }),
  bloques: ['edi', 'esi', 'xmm0', 'xmm1'].map((rotulo, i) => ({
    texto: valores[i] ?? '',
    rotulo,
    luz: i >= 2,
  })),
  sale: [String(da)],
});
const LOS_DOS_DECIMALES = ['', '', '3.0', '4.0'] as const;
const DE_MAS_EN_CPP: Resultado = { dice: ['too many arguments to function', '‘double area()’'] };

/* Los bytes de una letra ----------------------------------------------------------------------------------------- */

const bytes = (...valores: readonly number[]): Resultado => ({
  sitios: 4,
  bloques: valores.map((uno, i) => ({ texto: String(uno), rotulo: `byte ${String(i)}`, luz: true })),
  sale: [String(valores.length)],
});

/* Los archivos objeto ---------------------------------------------------------------------------------------------- */

const objeto = (archivo: string, nombre: Nombre, va?: Bloque['va']): Bloque => ({
  rotulo: archivo,
  nombres: [nombre],
  ...(va !== undefined && { va }),
});
const LIMITE: Nombre = { texto: 'LIMITE' };
const LO_BUSCA: Nombre = { texto: '¿LIMITE?', luz: true };
/** Cada archivo con la suya, que en C se ve desde fuera. */
const cadaUnoLaSuya = (fuera: boolean, propio: Partial<Resultado> = {}): Resultado => ({
  bloques: ['juego.o', 'sala.o'].map((archivo) => objeto(archivo, { ...LIMITE, fuera, luz: true })),
  ...propio,
});
const SALE_BIEN = { sale: ['7 de 10'] } as const;

/* Las instrucciones de una función que no devuelve ------------------------------------------------------------------ */

const SALUDAR = ['int saludar(void) {', '    puts("hola");', '}', 'saludar(); puts("fin");'] as const;
/** Lo que hay en la memoria detrás de `puts("hola")`, y adónde se va desde ahí. */
const detras = (lenguaje: Lenguaje, viene: Bloque, va: number, propio: Partial<Resultado>): Resultado => ({
  bloques: [
    { texto: 'puts', rotulo: 'saludar', va: [[lenguaje, va]] },
    viene,
    { texto: 'puts', rotulo: 'otra', luz: va === 2 },
  ],
  ...propio,
});
const vuelve = (lenguaje: Lenguaje): Resultado =>
  detras(lenguaje, { texto: 'ret', rotulo: 'vuelve', luz: true }, 1, { sale: ['hola', 'fin'] });

/* Un nombre para cada lenguaje ------------------------------------------------------------------------------------- */

const SUMAR = 'int sumar_puntos(int);';
const SOLO_PARA_CPP = `extern "C" ${SUMAR}`;
const EN_LA_BIBLIOTECA: Resultado = {
  bloques: [objeto('marcador.o, compilado como C', { texto: 'sumar_puntos', fuera: true })],
};
const LO_ENCUENTRA: Resultado = {
  bloques: [objeto('juego.o busca', { texto: 'sumar_puntos', luz: true }, [['c', 0]])],
  sale: ['8'],
};

/* Una función en una cabecera ----------------------------------------------------------------------------------------- */

const doble = (palabras: string) => [`${palabras} int doble(int n) {`, '    return 2 * n; }'] as const;
const ARCHIVOS = ['uno.o', 'dos.o'] as const;
const DAN = { sale: ['8', '4'] } as const;
const COPIADA: Resultado = {
  con: '-O2',
  bloques: ARCHIVOS.map((rotulo) => ({ texto: '2 * n', rotulo, luz: true })),
  ...DAN,
};
const DOBLE: Nombre = { texto: 'doble' };
const LA_LLAMA: Nombre = { texto: '¿doble?', luz: true };
/** En C++, una en cada archivo. El enlazador se queda con la primera. */
const DOS_IGUALES: Resultado = {
  con: '-O0',
  bloques: ARCHIVOS.map((archivo, i) => objeto(archivo, { ...DOBLE, fuera: true, luz: i === 0 })),
  ...DAN,
};

/* El valor absoluto ----------------------------------------------------------------------------------------------------- */

const absoluto = (lenguaje: Lenguaje, entra: string, cual: string, usa: string, da: string): Resultado => ({
  bloques: [
    { texto: entra, rotulo: 'le das', material: 'papel', va: [[lenguaje, 1]] },
    { texto: usa, rotulo: `recibe ${cual}`, sitios: 1.3, luz: true },
  ],
  sale: [da],
});

/* ------------------------------------------------------------------------------------------------------------------------ */

/** De cada caso, sus pasos. */
export const CASOS: Readonly<Record<string, readonly Prueba[]>> = {
  'cuatro-bytes': [
    {
      mira: 'solo-c/malloc',
      de: 'solo-c/malloc',
      programa: CON_UN_PUNTERO_SIN_TIPO,
      renglones: [1],
      c: { compila: true },
      cpp: NO_SE_CONVIERTE,
    },
    {
      mira: 'solo-c/malloc',
      de: 'solo-c/malloc',
      programa: CON_UN_PUNTERO_SIN_TIPO,
      renglones: [3],
      c: luces('c', [7, 1, 2, 3], 1),
      cpp: NO_SE_CONVIERTE,
    },
    {
      mira: 'solo-c/malloc',
      de: 'solo-c/malloc',
      programa: CON_UN_PUNTERO_SIN_TIPO,
      renglones: [2],
      c: luces('c', [0, 0, 0, 0], 4),
      cpp: NO_SE_CONVIERTE,
    },
    {
      mira: 'comun/molde',
      de: 'solo-c/malloc',
      programa: [APAGAR, '    int *numero = (int *)algo;', A_CERO, LA_MARCA],
      renglones: [1],
      ...cadaUno((lenguaje) => luces(lenguaje, [0, 0, 0, 0], 4)),
    },
  ],
  'un-seis': [
    {
      mira: 'solo-c/color',
      de: 'solo-c/color',
      programa: [COLORES, 'enum color c = 5;'],
      renglones: [1],
      c: conColores(5, { material: 'laca' }),
      cpp: { dice: ['invalid conversion', 'from ‘int’ to ‘color’'] },
    },
    {
      mira: 'solo-c/color',
      de: 'solo-c/color',
      programa: [COLORES, 'enum color c = 5;', 'c++;'],
      renglones: [2],
      c: conColores(6, { material: 'laca' }),
      cpp: { dice: ['no ‘operator++(int)’', 'declared for postfix ‘++’'] },
    },
    {
      mira: 'solo-c/color',
      de: 'solo-c/color',
      programa: [COLORES, 'enum color c = verde;', 'c = static_cast<color>(c + 1);'],
      renglones: [2],
      c: { dice: ['‘static_cast’ undeclared'] },
      cpp: conColores(2),
    },
    {
      mira: 'solo-c/color',
      de: 'solo-c/color',
      programa: ['enum color : unsigned char {…};', 'enum color c = (enum color)300;'],
      renglones: [1],
      ...enLosDos(EN_UN_BYTE),
    },
  ],
  'escrito-al-reves': [
    {
      mira: 'solo-c/orden',
      de: 'solo-c/orden',
      programa: [...PUNTO, '  {.y = dos(), .x = uno()};'],
      renglones: [2],
      c: primeroUno('c'),
      cpp: {
        dice: ['designator order for field', '‘punto::x’ does not match', 'declaration order in ‘punto’'],
      },
    },
    {
      mira: 'solo-c/orden',
      de: 'solo-c/orden',
      programa: [...PUNTO, '  {.x = uno(), .y = dos()};'],
      renglones: [2],
      ...cadaUno(primeroUno),
    },
    {
      mira: 'solo-c/orden',
      de: 'solo-c/orden',
      programa: ['struct punto { Cosa x, y; };', 'punto p =', "  {.x = Cosa('x'), .y = Cosa('y')};"],
      renglones: [0],
      c: { nota: 'no hay destructores' },
      cpp: {
        bloques: ['nace x', 'nace y', 'muere y', 'muere x'].map((texto, i) => ({
          texto,
          luz: true,
          ...(i < 3 && { va: [['cpp', i + 1] as const] }),
        })),
      },
    },
  ],
  'la-promesa': [
    {
      mira: 'solo-c/restrict',
      de: 'solo-c/restrict',
      programa: poner('restrict', '&a, &b'),
      renglones: [0],
      c: promesa('c', 1, 2, 1),
      cpp: SIN_LA_PALABRA,
    },
    {
      mira: 'solo-c/restrict',
      de: 'solo-c/restrict',
      programa: poner('restrict', LA_MISMA),
      renglones: [1, 3],
      c: promesa('c', 2, 0, 2),
      cpp: SIN_LA_PALABRA,
    },
    {
      mira: 'solo-c/restrict',
      de: 'solo-c/restrict',
      programa: poner('restrict', LA_MISMA),
      renglones: [2],
      c: promesa('c', 2, 0, 1, '-O2'),
      cpp: SIN_LA_PALABRA,
    },
    {
      mira: 'solo-c/restrict',
      de: 'solo-c/restrict',
      programa: poner('__restrict', LA_MISMA),
      renglones: [0],
      ...cadaUno((lenguaje) => promesa(lenguaje, 2, 0, 1, '-O2')),
    },
  ],
  'tres-millones': [
    {
      mira: 'solo-c/variable',
      de: 'solo-c/variable',
      programa: conN('3'),
      renglones: [1],
      c: { pila: { dentro: 12 } },
      cpp: NO_ES_CPP,
    },
    {
      mira: 'solo-c/variable',
      de: 'solo-c/variable',
      programa: conN("2'000'000"),
      renglones: [0],
      c: { pila: { dentro: 8_000_000 } },
      cpp: NO_ES_CPP,
    },
    {
      mira: 'solo-c/variable',
      de: 'solo-c/variable',
      programa: conN("3'000'000"),
      renglones: [0, 1],
      c: { pila: { dentro: 12_000_000 }, cae: true },
      cpp: NO_ES_CPP,
    },
    {
      mira: 'solo-c/variable',
      de: 'solo-c/variable',
      programa: ["int n = 3'000'000;", 'std::vector<int> fila(n);', 'fila[0] = 1;'],
      renglones: [1],
      c: { nota: 'se pide con malloc' },
      cpp: { pila: { dentro: 24, aparte: 12_000_000 } },
    },
  ],
  'dos-listas': [
    {
      mira: 'solo-cpp/punto',
      de: 'solo-cpp/punto',
      programa: ['struct punto { int x, y; };', 'punto p;'],
      renglones: [1],
      c: { bloques: listas([{ texto: 'punto' }], []), dice: ['unknown type', 'name ‘punto’'] },
      cpp: { bloques: unaLista({ texto: 'punto', luz: true }), compila: true },
    },
    {
      mira: 'distinto/mesa',
      de: 'distinto/mesa',
      programa: ['int mesa[99];', 'int main(void) {', '    struct mesa { int sillas; };', '    sizeof(mesa)'],
      renglones: [3],
      c: {
        bloques: listas([{ texto: 'mesa 4' }], [{ texto: 'mesa 396', luz: true }]),
        sale: ['396'],
      },
      cpp: { bloques: unaLista({ texto: 'mesa 396' }, { texto: 'mesa 4', luz: true }), sale: ['4'] },
    },
    {
      mira: 'comun/typedef',
      de: 'solo-cpp/punto',
      programa: ['typedef struct punto {…} punto;', 'punto p;'],
      renglones: [0],
      c: { bloques: listas([{ texto: 'punto' }], [{ texto: 'punto', luz: true }]), compila: true },
      cpp: { bloques: unaLista({ texto: 'punto', luz: true }), compila: true },
    },
    {
      mira: 'comun/typedef',
      de: 'solo-cpp/punto',
      programa: ['typedef struct nodo {', '    nodo *siguiente;', '} nodo;'],
      renglones: [1],
      c: { bloques: listas([{ texto: 'nodo' }], []), dice: ['unknown type', 'name ‘nodo’'] },
      cpp: { bloques: unaLista({ texto: 'nodo', luz: true }), compila: true },
    },
  ],
  'dos-funciones': [
    {
      mira: 'solo-cpp/dos',
      de: 'solo-cpp/dos',
      programa: DOS_EFES,
      renglones: [1],
      c: CHOCAN,
      cpp: {
        bloques: [
          { texto: '_Z1fi', rotulo: 'f(int)', luz: true },
          { texto: '_Z1fd', rotulo: 'f(double)', luz: true },
        ],
      },
    },
    {
      mira: 'solo-cpp/dos',
      de: 'solo-cpp/dos',
      programa: [...DOS_EFES, 'f(2)  f(0.75)'],
      renglones: [2],
      c: CHOCAN,
      cpp: cadaUnoALaSuya('cpp', '_Z1fi', '_Z1fd'),
    },
    {
      mira: 'solo-cpp/dos',
      de: 'solo-cpp/dos',
      programa: [...DOS_EFES, 'f(3L)'],
      renglones: [2],
      c: CHOCAN,
      cpp: {
        bloques: [
          { texto: '_Z1fi', rotulo: 'f(int)' },
          {
            texto: '3L',
            rotulo: 'long',
            sitios: 0.7,
            material: 'papel',
            luz: true,
            va: [
              ['cpp', 0],
              ['cpp', 2],
            ],
          },
          { texto: '_Z1fd', rotulo: 'f(double)' },
        ],
        dice: ['‘f(long int)’', 'is ambiguous'],
      },
    },
    {
      mira: 'solo-cpp/dos',
      de: 'solo-cpp/dos',
      programa: [...LISTA_DE_TIPOS, 'f(2)  f(0.75)'],
      renglones: [0, 1, 2],
      c: cadaUnoALaSuya('c', 'f_int', 'f_double'),
      cpp: SIN_LISTAS,
    },
    {
      mira: 'solo-cpp/dos',
      de: 'solo-cpp/dos',
      programa: [...LISTA_DE_TIPOS, 'f(3L)'],
      renglones: [3],
      c: {
        bloques: [
          { texto: 'f_int', rotulo: 'int' },
          { texto: '3L', rotulo: 'long', sitios: 0.6, material: 'papel', luz: true },
          { texto: 'f_double', rotulo: 'double', sitios: 1.35 },
        ],
        dice: ['not compatible', 'with any', 'association'],
      },
      cpp: SIN_LISTAS,
    },
  ],
  'una-constante': [
    {
      mira: 'solo-cpp/const',
      de: 'solo-cpp/const',
      programa: ['const int N = 4;', 'int t[N];'],
      renglones: [1],
      c: { dice: ['variably modified ‘t’', 'at file scope'] },
      cpp: CUATRO_SITIOS,
    },
    {
      mira: 'comun/constexpr',
      de: 'solo-cpp/const',
      programa: ['constexpr int N = 4;', 'int t[N];'],
      renglones: [0],
      ...enLosDos(CUATRO_SITIOS),
    },
    {
      mira: 'comun/constexpr',
      de: 'solo-cpp/const',
      programa: ['constexpr float paso = 0.1;'],
      renglones: [0],
      c: { dice: ['‘constexpr’ initializer not', 'representable in type of object'] },
      cpp: REDONDEADO,
    },
    {
      mira: 'comun/constexpr',
      de: 'solo-cpp/const',
      programa: ['constexpr float paso = 0.1f;'],
      renglones: [0],
      ...enLosDos(REDONDEADO),
    },
  ],
  area: [
    {
      mira: 'comun/vacio',
      de: 'comun/vacio',
      programa: ['double area();', 'area(3.0, 4.0)'],
      renglones: [1],
      c: registros(LOS_DOS_DECIMALES, 12, 'C17'),
      cpp: DE_MAS_EN_CPP,
    },
    {
      mira: 'comun/vacio',
      de: 'comun/vacio',
      programa: ['double area();', 'area(3, 4)'],
      renglones: [1],
      c: registros(['3', '4', 'restos', 'restos'], 0, 'C17'),
      cpp: DE_MAS_EN_CPP,
    },
    {
      mira: 'comun/vacio',
      de: 'comun/vacio',
      programa: ['double area();', 'area(3, 4)'],
      renglones: [0],
      c: { con: 'C23', dice: ['too many arguments to function', '‘area’; expected 0, have 2'] },
      cpp: DE_MAS_EN_CPP,
    },
    {
      mira: 'comun/vacio',
      de: 'comun/vacio',
      programa: ['double area(double, double);', 'area(3, 4)'],
      renglones: [0],
      ...enLosDos(registros(LOS_DOS_DECIMALES, 12)),
    },
  ],
  'una-cabecera': [
    {
      mira: 'comun/cabecera',
      de: 'comun/cabecera',
      programa: [SUMAR],
      renglones: [0],
      c: EN_LA_BIBLIOTECA,
      /** El nombre que busca C++, en sus cuatro trozos. */
      cpp: {
        bloques: [
          { texto: '_Z', rotulo: 'C++' },
          { texto: '12', rotulo: 'letras', sitios: 0.8 },
          { texto: 'sumar_puntos', rotulo: 'el nombre', sitios: 2.6 },
          { texto: 'i', rotulo: 'int', sitios: 0.8, luz: true },
        ],
      },
    },
    {
      mira: 'comun/cabecera',
      de: 'comun/cabecera',
      programa: [SUMAR],
      renglones: [],
      c: EN_LA_BIBLIOTECA,
      cpp: { dice: ['undefined reference', "to `sumar_puntos(int)'"] },
    },
    {
      mira: 'comun/cabecera',
      de: 'comun/cabecera',
      programa: [SOLO_PARA_CPP],
      renglones: [0],
      c: EN_LA_BIBLIOTECA,
      cpp: LO_ENCUENTRA,
    },
    {
      mira: 'comun/cabecera',
      de: 'comun/cabecera',
      programa: [SOLO_PARA_CPP],
      renglones: [0],
      c: { dice: ['expected identifier or ‘(’', 'before string constant'] },
      cpp: { bloques: [objeto('juego.o busca', { texto: 'sumar_puntos' })], compila: true },
    },
    {
      mira: 'comun/cabecera',
      de: 'comun/cabecera',
      programa: ['#ifdef __cplusplus', 'extern "C"', '#endif', SUMAR],
      renglones: [0, 1, 2],
      c: EN_LA_BIBLIOTECA,
      cpp: LO_ENCUENTRA,
    },
  ],
  'cuanto-ocupa': [
    {
      mira: 'distinto/letra',
      de: 'distinto/letra',
      programa: ["sizeof('a')"],
      renglones: [0],
      c: bytes(97, 0, 0, 0),
      cpp: bytes(97),
    },
    {
      mira: 'distinto/letra',
      programa: ['sizeof(1 == 1)'],
      renglones: [0],
      c: bytes(1, 0, 0, 0),
      cpp: bytes(1),
    },
    {
      mira: 'distinto/letra',
      programa: ['sizeof("a")'],
      renglones: [0],
      ...enLosDos(bytes(97, 0)),
    },
    {
      mira: 'distinto/letra',
      programa: ["char c = 'a';", 'sizeof(c)'],
      renglones: [0],
      ...enLosDos(bytes(97)),
    },
  ],
  'menos-dos-y-medio': [
    {
      mira: 'distinto/abs',
      programa: ['abs(-2)'],
      renglones: [0],
      ...cadaUno((lenguaje) => absoluto(lenguaje, '-2', 'int', '-2', '2')),
    },
    {
      mira: 'distinto/abs',
      de: 'distinto/abs',
      programa: ['abs(-2.5)'],
      renglones: [0],
      c: absoluto('c', '-2.5', 'int', '-2', '2'),
      cpp: absoluto('cpp', '-2.5', 'double', '-2.5', '2.5'),
    },
    {
      mira: 'distinto/abs',
      programa: ['fabs(-2.5)'],
      renglones: [0],
      ...cadaUno((lenguaje) => absoluto(lenguaje, '-2.5', 'double', '-2.5', '2.5')),
    },
  ],
  'dos-archivos': [
    {
      mira: 'distinto/const',
      de: 'distinto/const',
      programa: ['const int LIMITE = 10;'],
      renglones: [0],
      c: cadaUnoLaSuya(true),
      cpp: cadaUnoLaSuya(false),
    },
    {
      mira: 'distinto/const',
      de: 'distinto/const',
      programa: ['const int LIMITE = 10;'],
      renglones: [],
      c: cadaUnoLaSuya(true, { dice: ['multiple', 'definition of', "`LIMITE'"] }),
      cpp: cadaUnoLaSuya(false, SALE_BIEN),
    },
    {
      mira: 'distinto/const',
      de: 'distinto/const',
      programa: ['extern const int LIMITE;', 'const int LIMITE = 10;'],
      renglones: [0],
      c: {
        bloques: [objeto('juego.o', LO_BUSCA, [['c', 1]]), objeto('sala.o', { ...LIMITE, fuera: true })],
        ...SALE_BIEN,
      },
      cpp: {
        bloques: [objeto('juego.o', LO_BUSCA), objeto('sala.o', LIMITE)],
        dice: ['undefined', 'reference to', "`LIMITE'"],
      },
    },
    {
      mira: 'comun/constexpr',
      programa: ['constexpr int LIMITE = 10;'],
      renglones: [0],
      ...enLosDos(cadaUnoLaSuya(false, SALE_BIEN)),
    },
  ],
  'sin-return': [
    {
      mira: 'distinto/return',
      de: 'distinto/return',
      programa: SALUDAR,
      renglones: [2],
      c: vuelve('c'),
      cpp: { nota: '¿y aquí?' },
    },
    {
      mira: 'distinto/return',
      de: 'distinto/return',
      programa: SALUDAR,
      renglones: [2],
      c: vuelve('c'),
      cpp: detras('cpp', { texto: 'ud2', rotulo: 'se para', material: 'laca', luz: true }, 1, {
        con: '-O0',
        sale: ['hola'],
        cae: true,
      }),
    },
    {
      mira: 'distinto/return',
      de: 'distinto/return',
      programa: SALUDAR,
      renglones: [2],
      c: vuelve('c'),
      cpp: detras('cpp', { rotulo: 'nada', material: 'carton' }, 2, {
        con: '-O2',
        sale: ['hola', 'otra'],
        cae: true,
      }),
    },
    {
      mira: 'distinto/return',
      programa: [SALUDAR[0], '    puts("hola"); return 0;', '}', SALUDAR[3]],
      renglones: [1],
      ...cadaUno(vuelve),
    },
  ],
  inline: [
    {
      mira: 'distinto/inline',
      de: 'distinto/inline',
      programa: doble('inline'),
      renglones: [0],
      ...enLosDos(COPIADA),
    },
    {
      mira: 'distinto/inline',
      de: 'distinto/inline',
      programa: doble('inline'),
      renglones: [0],
      c: {
        con: '-O0',
        bloques: ARCHIVOS.map((archivo) => objeto(archivo, LA_LLAMA)),
        dice: ['undefined', 'reference', "to `doble'"],
      },
      cpp: DOS_IGUALES,
    },
    {
      mira: 'distinto/inline',
      programa: [...doble('inline'), 'extern inline int doble(int n);'],
      renglones: [2],
      c: {
        con: '-O0',
        bloques: [
          objeto('uno.o', LA_LLAMA, [['c', 1]]),
          objeto('cuerpo.o', { ...DOBLE, fuera: true, luz: true }),
          objeto('dos.o', LA_LLAMA, [['c', 1]]),
        ],
        ...DAN,
      },
      cpp: DOS_IGUALES,
    },
    {
      mira: 'distinto/inline',
      programa: doble('static inline'),
      renglones: [0],
      ...enLosDos({
        con: '-O0',
        bloques: ARCHIVOS.map((archivo) => objeto(archivo, { ...DOBLE, luz: true })),
        ...DAN,
      }),
    },
  ],
};
