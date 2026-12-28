/** Los oficios del atlas, cada uno con una línea en la que el símbolo hace eso. */
import type { Problema, Simbolo } from './estado.ts';

export interface Linea {
  readonly codigo: string;
  /** El símbolo, o los dos trozos si se abre y se cierra. Se buscan en este orden, cada uno detrás del anterior. */
  readonly simbolo: readonly string[];
  /** Lo que va delante del símbolo en la línea, si sale antes otro igual. */
  readonly detrasDe?: string;
  /** En qué hay que fijarse para contestar a cada pregunta, por orden. Vacío, si es que no hay nada. */
  readonly pistas: readonly string[];
}

export interface Oficio extends Linea {
  readonly hace: string;
  readonly seLee: string;
  /** El nodo que le da Clang en su árbol. */
  readonly nodo: string;
}

const oficio = (
  codigo: string,
  simbolo: string | readonly string[],
  pistas: readonly string[],
  hace: string,
  seLee: string,
  nodo: string,
  detrasDe = '',
): Oficio => ({
  codigo,
  simbolo: typeof simbolo === 'string' ? [simbolo] : simbolo,
  detrasDe,
  pistas,
  hace,
  seLee,
  nodo,
});

const [CORCHETES, PARENTESIS, LLAVES, ANGULOS] = [
  ['[', ']'],
  ['(', ')'],
  ['{', '}'],
  ['<', '>'],
] as const;

export const OFICIOS = {
  asterisco_puntero: oficio(
    'int* p;',
    '*',
    ['int'],
    'Declara un puntero',
    'p es un puntero a int',
    'VarDecl',
  ),
  asterisco_producto: oficio('n * 7', '*', ['n', '7'], 'Multiplica', 'n por 7', 'BinaryOperator'),
  asterisco_sobrecargado: oficio(
    'a * b',
    '*',
    ['a', 'b'],
    'Llama a la función `operator*` de esa clase',
    'a por b, como lo entienda la clase',
    'CXXOperatorCallExpr',
  ),
  asterisco_indireccion: oficio(
    '*p = 5;',
    '*',
    ['', 'p'],
    'Va adonde señala un puntero',
    'lo que hay donde señala p',
    'UnaryOperator',
  ),
  asterisco_this: oficio(
    'return *this;',
    '*',
    ['return', 'this'],
    'Da el propio objeto',
    'este objeto',
    'CXXThisExpr',
  ),

  ampersand_referencia: oficio(
    'int& alias = n;',
    '&',
    ['int'],
    'Declara una referencia',
    'alias es otro nombre de n',
    'VarDecl',
  ),
  ampersand_bits: oficio(
    'n & 10',
    '&',
    ['n'],
    'Deja los bits que comparten dos números',
    'los bits comunes de n y 10',
    'BinaryOperator',
  ),
  ampersand_direccion: oficio('p = &n;', '&', ['='], 'Da la dirección', 'la dirección de n', 'UnaryOperator'),
  ampersand_captura: oficio(
    '[&](int m) { n += m; }',
    '&',
    ['['],
    'Deja que la lambda use las variables de fuera',
    'usando lo de fuera tal como está',
    'LambdaExpr',
  ),
  ampersand_calificador: oficio(
    'void usar() &;',
    '&',
    ['usar()'],
    'Dice que solo se puede llamar con un objeto que tenga nombre',
    'usar, para uno con nombre',
    'CXXMethodDecl',
  ),

  dobles_logico: oficio(
    'n > 0 && n < 10',
    '&&',
    ['n > 0'],
    'Pregunta si las dos cosas son ciertas',
    'n es mayor que 0 y además menor que 10',
    'BinaryOperator',
  ),
  dobles_rvalue: oficio(
    'int&& temporal = 40 + 2;',
    '&&',
    ['int', 'int'],
    'Declara una referencia que acepta algo que está de paso',
    'temporal es una referencia de rvalue a int',
    'VarDecl',
  ),
  dobles_reenvio: oficio(
    'void entregar(T&& nota);',
    '&&',
    ['T', 'T'],
    'Acepta cualquier objeto y recuerda cómo ha llegado',
    'nota, venga como venga',
    'ParmVarDecl',
  ),
  dobles_calificador: oficio(
    'void usar() &&;',
    '&&',
    ['usar()'],
    'Dice que solo se puede llamar con un objeto que está de paso',
    'usar, para uno de paso',
    'CXXMethodDecl',
  ),

  angulos_comparar: oficio('a < b', '<', ['a', '<'], 'Compara', 'a es menor que b', 'BinaryOperator'),
  angulos_desplazar: oficio(
    'a >> 2',
    '>>',
    ['a', '>>', 'a'],
    'Mueve los bits de un entero',
    'a, dos sitios a la derecha',
    'BinaryOperator',
  ),
  angulos_sobrecargado: oficio(
    'std::cout << n;',
    '<<',
    ['std::cout', '<<', 'std::cout'],
    'Llama a la función `operator<<` de esa clase',
    'n, a std::cout',
    'CXXOperatorCallExpr',
  ),
  angulos_argumentos: oficio(
    'std::vector<int> v;',
    ANGULOS,
    ['std::vector'],
    'Encierra los argumentos de una plantilla',
    'un vector de int',
    'VarDecl',
  ),
  angulos_parametros: oficio(
    'template <typename T>',
    ANGULOS,
    ['template'],
    'Encierra los parámetros de una plantilla',
    'para cualquier tipo T',
    'TemplateTypeParmDecl',
  ),
  angulos_con_template: oficio(
    'caja.template multiplicar<3>(n)',
    ANGULOS,
    ['template multiplicar'],
    'Encierra los argumentos de una plantilla que se ha anunciado antes',
    'la plantilla multiplicar de caja, con un 3',
    'CXXDependentScopeMemberExpr',
  ),

  corchetes_array: oficio(
    'int notas[3];',
    CORCHETES,
    ['notas'],
    'Declara un array',
    'notas es un array de tres int',
    'VarDecl',
  ),
  corchetes_indice: oficio(
    'notas[1]',
    CORCHETES,
    ['notas', '1'],
    'Elige un elemento',
    'la nota 1',
    'ArraySubscriptExpr',
  ),
  corchetes_varios_indices: oficio(
    'tablero[1, 2]',
    CORCHETES,
    ['tablero', '1, 2'],
    'Elige con dos índices, si la clase lo permite',
    'la casilla de la fila 1 y la columna 2',
    'CXXOperatorCallExpr',
  ),
  corchetes_lambda: oficio(
    '[](int a, int b) { return a + b; }',
    CORCHETES,
    ['', '[]'],
    'Empieza una lambda',
    'una función que recibe dos int',
    'LambdaExpr',
  ),
  corchetes_atributo: oficio(
    '[[nodiscard]] int doble(int n);',
    ['[[', ']]'],
    ['', '[['],
    'Añade un atributo',
    'quien llame a doble debería usar lo que devuelve',
    'WarnUnusedResultAttr',
  ),
  corchetes_ligadura: oficio(
    'auto [clave, valor] = par;',
    CORCHETES,
    ['auto'],
    'Reparte un objeto en varios nombres',
    'llama clave y valor a las dos partes del par',
    'DecompositionDecl',
  ),
  corchetes_new: oficio(
    'new int[4]',
    CORCHETES,
    ['new int'],
    'Pide sitio para varios objetos',
    'cuatro int nuevos',
    'CXXNewExpr',
  ),

  parentesis_llamar: oficio(
    'triple(a)',
    PARENTESIS,
    ['triple'],
    'Llama a una función',
    'triple de a',
    'CallExpr',
  ),
  parentesis_agrupar: oficio(
    '(a + 1) * 2',
    PARENTESIS,
    ['', 'a + 1'],
    'Agrupa',
    'a más 1, todo por 2',
    'ParenExpr',
  ),
  parentesis_molde: oficio(
    '(int)3.9',
    PARENTESIS,
    ['', 'int'],
    'Convierte, como en C',
    '3,9 convertido en int',
    'CStyleCastExpr',
  ),
  parentesis_declarar: oficio(
    'int triple(int n);',
    PARENTESIS,
    ['triple', 'int n'],
    'Declara una función',
    'triple recibe un int y devuelve un int',
    'FunctionDecl',
  ),
  parentesis_inicializar: oficio(
    'int a(2);',
    PARENTESIS,
    ['a', '2'],
    'Da el primer valor',
    'a empieza en 2',
    'VarDecl',
  ),
  parentesis_sentencia: oficio(
    'if (toca) usar(2);',
    PARENTESIS,
    ['if'],
    'Encierra lo que decide si se hace algo, o cuántas veces',
    'si toca',
    'IfStmt',
  ),
  parentesis_sin_nombre: oficio(
    'int(3.9)',
    PARENTESIS,
    ['int'],
    'Convierte, o crea un objeto sin nombre',
    'un int hecho con 3,9',
    'CXXFunctionalCastExpr',
  ),
  parentesis_decltype: oficio(
    'decltype((a)) alias = a;',
    PARENTESIS,
    ['decltype('],
    'Pregunta por la expresión, y no por el nombre',
    'el tipo de la expresión a',
    'VarDecl',
    'decltype(',
  ),
  parentesis_requires: oficio(
    'requires(T a, T b) { a + b; }',
    PARENTESIS,
    ['requires'],
    'Presenta objetos imaginarios con los que probar',
    'suponiendo un a y un b de tipo T',
    'RequiresExpr',
  ),

  llaves_bloque: oficio(
    'if (toca) { usar(2); }',
    LLAVES,
    ['if (toca)'],
    'Encierra un bloque de sentencias',
    'si toca, todo esto',
    'CompoundStmt',
  ),
  llaves_inicializar: oficio(
    'std::vector<int> v{3, 1};',
    LLAVES,
    ['v'],
    'Da los valores con los que empieza algo',
    'v empieza con un 3 y un 1',
    'InitListExpr',
  ),
  llaves_clase: oficio(
    'struct Pieza { int fila; };',
    LLAVES,
    ['struct Pieza'],
    'Encierra los miembros de una clase',
    'una pieza tiene una fila',
    'CXXRecordDecl',
  ),
  llaves_enumeracion: oficio(
    'enum class Palo { oros, copas };',
    LLAVES,
    ['enum class Palo'],
    'Encierra los nombres de una enumeración',
    'un palo es oros o copas',
    'EnumDecl',
  ),
  llaves_funcion: oficio(
    'int doble(int n) { return 2 * n; }',
    LLAVES,
    ['(int n)'],
    'Encierra lo que hace una función',
    'y lo que hace es esto',
    'CompoundStmt',
  ),
  llaves_espacio: oficio(
    'namespace taller { int piezas; }',
    LLAVES,
    ['namespace taller'],
    'Encierra declaraciones que comparten apellido',
    'dentro de taller',
    'NamespaceDecl',
  ),
  llaves_requisitos: oficio(
    'requires(T t) { t.nombre; }',
    LLAVES,
    ['requires(T t)'],
    'Encierra lo que tiene que compilar',
    'tiene que tener un nombre',
    'RequiresExpr',
  ),

  puntos_herencia: oficio(
    'struct Peon : Pieza {};',
    ':',
    ['struct Peon'],
    'Dice de qué clase se parte',
    'Peon parte de Pieza',
    'CXXRecordDecl',
  ),
  puntos_subyacente: oficio(
    'enum class Palo : char {};',
    ':',
    ['enum class Palo'],
    'Dice con qué tipo se guarda la enumeración',
    'Palo, guardado en un char',
    'EnumDecl',
  ),
  puntos_miembros: oficio(
    'Pieza(int f) : fila{f} {}',
    ':',
    ['Pieza(int f)'],
    'Empieza los miembros de un constructor',
    'con fila empezando en f',
    'CXXCtorInitializer',
  ),
  puntos_bits: oficio(
    'unsigned movido : 1;',
    ':',
    ['unsigned movido'],
    'Dice cuántos bits ocupa un miembro',
    'movido, de un bit',
    'FieldDecl',
  ),
  puntos_etiqueta: oficio(
    'case 1: return 10;',
    ':',
    ['case 1'],
    'Marca un sitio al que saltar',
    'si es 1, desde aquí',
    'CaseStmt',
  ),
  puntos_acceso: oficio(
    'public: int fila;',
    ':',
    ['public'],
    'Dice quién puede usar los miembros que siguen',
    'desde aquí, para todos',
    'AccessSpecDecl',
  ),
  puntos_recorrer: oficio(
    'for (int nota : notas) suma += nota;',
    ':',
    ['for (int nota'],
    'Separa el elemento de lo que se recorre',
    'para cada nota de notas',
    'CXXForRangeStmt',
  ),
  puntos_condicional: oficio(
    'a > b ? a : b',
    ':',
    ['? a'],
    'Separa el valor del sí y el del no',
    'y si no, b',
    'ConditionalOperator',
  ),

  apellido_calificar: oficio(
    'archivos::abrir();',
    '::',
    ['archivos'],
    'Dice dónde buscar el nombre',
    'el abrir de archivos',
    'NestedNameSpecifier',
  ),
  apellido_global: oficio(
    '::turno = 1;',
    '::',
    [''],
    'Lo busca fuera de todo',
    'el turno global',
    'NestedNameSpecifier',
  ),

  flecha_miembro: oficio(
    'p->x',
    '->',
    ['p', 'p'],
    'Llega a un miembro a través de un puntero',
    'la x de lo que señala p',
    'MemberExpr',
  ),
  flecha_sobrecargada: oficio(
    'prestado->x',
    '->',
    ['prestado', 'prestado'],
    'Llama a `operator->`, que da el puntero',
    'la x de lo que hay detrás de prestado',
    'CXXOperatorCallExpr',
  ),
  flecha_retorno: oficio(
    'auto media(int a, int b) -> double;',
    '->',
    ['(int a, int b)', 'auto'],
    'Dice qué devuelve la función',
    'recibe dos int y devuelve un double',
    'FunctionDecl',
  ),
  flecha_guia: oficio(
    'Par(char const*, char const*) -> Par<std::string>;',
    '->',
    ['(char const*, char const*)', 'Par'],
    'Dice con qué tipo rellenar la plantilla',
    'con dos textos, un Par de string',
    'CXXDeductionGuideDecl',
  ),
  flecha_requisito: oficio(
    '{ t.size() } -> std::convertible_to<std::size_t>;',
    '->',
    ['{ t.size() }'],
    'Dice qué tiene que dar esa expresión',
    'y tiene que dar algo que valga como tamaño',
    'CompoundRequirement',
  ),

  suspensivos_como_en_c: oficio(
    'int sumar(int cuantos, ...);',
    '...',
    [','],
    'Acepta más argumentos, sin mirarlos',
    'y lo que venga detrás',
    'FunctionDecl',
  ),
  suspensivos_catch: oficio(
    'catch (...) {}',
    '...',
    ['catch ('],
    'Atrapa cualquier excepción',
    'sea lo que sea',
    'CXXCatchStmt',
  ),
  suspensivos_paquete: oficio(
    'void f(Ts... valores);',
    '...',
    ['Ts', 'valores'],
    'Junta varios parámetros en un nombre',
    'un valor de cada tipo',
    'ParmVarDecl',
  ),
  suspensivos_tipos: oficio(
    'std::tuple<Ts...> todos;',
    '...',
    ['Ts', '>'],
    'Repite el tipo para cada uno',
    'una tupla con todos esos tipos',
    'VarDecl',
  ),
  suspensivos_indexar: oficio(
    'Ts...[0] primero(Ts... valores);',
    '...',
    ['Ts', '[0]'],
    'Coge uno del paquete',
    'el primero de los tipos',
    'FunctionDecl',
  ),
  suspensivos_contar: oficio(
    'sizeof...(valores)',
    '...',
    ['sizeof'],
    'Cuenta los que hay',
    'cuántos valores',
    'SizeOfPackExpr',
  ),
  suspensivos_plegar: oficio(
    '(valores + ...)',
    '...',
    ['+'],
    'Pone el operador entre todos',
    'la suma de los valores',
    'CXXFoldExpr',
  ),
  suspensivos_expandir: oficio(
    'sumar(2 * valores...)',
    '...',
    ['2 * valores'],
    'Repite la expresión para cada uno',
    'el doble de cada valor',
    'PackExpansionExpr',
  ),
} as const satisfies Readonly<Record<string, Oficio>>;
export type IdOficio = keyof typeof OFICIOS;

/** A donde se llega si no cuadra ninguno. */
export const FUERA = 'fuera';

export type Destino = Pregunta | IdOficio | typeof FUERA;

/** Una pregunta de la clave. Cada respuesta lleva a otra pregunta, a un oficio o fuera del atlas. */
export interface Pregunta {
  readonly pregunta: string;
  readonly respuestas: readonly { readonly dice: string; readonly sigue: Destino }[];
}

const pregunta = (texto: string, ...respuestas: readonly (readonly [string, Destino])[]): Pregunta => ({
  pregunta: texto,
  respuestas: respuestas.map(([dice, sigue]) => ({ dice, sigue })),
});

const IZQUIERDA = '¿Qué tiene justo a la izquierda?';
const DERECHA = '¿Y a la derecha?';
const DENTRO = '¿Qué hay dentro?';

export const CLAVE: Readonly<Record<Simbolo, Pregunta>> = {
  asterisco: pregunta(
    IZQUIERDA,
    ['Un tipo', 'asterisco_puntero'],
    [
      'Un valor',
      pregunta(
        '¿Qué son los dos que une?',
        ['Números', 'asterisco_producto'],
        ['Alguno es de una clase', 'asterisco_sobrecargado'],
      ),
    ],
    [
      'Nada de eso',
      pregunta(DERECHA, ['La palabra `this`', 'asterisco_this'], ['Otro puntero', 'asterisco_indireccion']),
    ],
  ),
  ampersand: pregunta(
    IZQUIERDA,
    ['Un tipo', 'ampersand_referencia'],
    ['Un valor', 'ampersand_bits'],
    ['Un corchete que se abre', 'ampersand_captura'],
    ['Los paréntesis de una función', 'ampersand_calificador'],
    ['Nada de eso', 'ampersand_direccion'],
  ),
  dobles: pregunta(
    IZQUIERDA,
    ['Un valor', 'dobles_logico'],
    [
      'Un tipo',
      pregunta(
        '¿Qué tipo es?',
        ['Uno que ya se conoce', 'dobles_rvalue'],
        ['La `T` de esa plantilla, o `auto`', 'dobles_reenvio'],
      ),
    ],
    ['Los paréntesis de una función', 'dobles_calificador'],
    ['Nada de eso', FUERA],
  ),
  angulos: pregunta(
    IZQUIERDA,
    [
      'Un valor',
      pregunta(
        '¿Cuántos van juntos?',
        ['Uno', 'angulos_comparar'],
        [
          'Dos iguales',
          pregunta(
            '¿Qué es ese valor?',
            ['Un entero', 'angulos_desplazar'],
            ['Un objeto, como `std::cout`', 'angulos_sobrecargado'],
          ),
        ],
      ),
    ],
    ['El nombre de una plantilla', 'angulos_argumentos'],
    ['La palabra `template`', 'angulos_parametros'],
    ['Un nombre con `template` delante', 'angulos_con_template'],
    ['Nada de eso', FUERA],
  ),
  corchetes: pregunta(
    IZQUIERDA,
    ['Un nombre que se presenta', 'corchetes_array'],
    [
      'Un valor',
      pregunta(DENTRO, ['Un índice', 'corchetes_indice'], ['Varios, con comas', 'corchetes_varios_indices']),
    ],
    ['La palabra `auto`', 'corchetes_ligadura'],
    ['`new` y un tipo', 'corchetes_new'],
    [
      'Nada de eso',
      pregunta('¿Cuántos se abren?', ['Uno', 'corchetes_lambda'], ['Dos seguidos', 'corchetes_atributo']),
    ],
  ),
  parentesis: pregunta(
    IZQUIERDA,
    ['Algo que se puede llamar', 'parentesis_llamar'],
    [
      'Un nombre que se presenta',
      pregunta(DENTRO, ['Tipos, o nada', 'parentesis_declarar'], ['Valores', 'parentesis_inicializar']),
    ],
    ['`if`, `while`, `for` o `switch`', 'parentesis_sentencia'],
    ['Un tipo', 'parentesis_sin_nombre'],
    ['El otro paréntesis de `decltype`', 'parentesis_decltype'],
    ['La palabra `requires`', 'parentesis_requires'],
    ['Nada de eso', pregunta(DENTRO, ['Una cuenta', 'parentesis_agrupar'], ['Un tipo', 'parentesis_molde'])],
  ),
  llaves: pregunta(
    IZQUIERDA,
    ['`if (…)`, `for (…)`, `else`, o nada', 'llaves_bloque'],
    ['Un tipo, un nombre nuevo, un `=` o un `return`', 'llaves_inicializar'],
    ['`struct` o `class`, y un nombre', 'llaves_clase'],
    ['`enum`, y un nombre', 'llaves_enumeracion'],
    ['Los paréntesis de una función', 'llaves_funcion'],
    ['`namespace`, y un nombre', 'llaves_espacio'],
    ['`requires` y sus paréntesis', 'llaves_requisitos'],
    ['Nada de eso', FUERA],
  ),
  puntos: pregunta(
    IZQUIERDA,
    ['Un `?` y un valor', 'puntos_condicional'],
    ['`case`, `default` o un nombre suelto', 'puntos_etiqueta'],
    ['`public`, `protected` o `private`', 'puntos_acceso'],
    ['`struct` o `class`, y un nombre', 'puntos_herencia'],
    ['`enum`, y un nombre', 'puntos_subyacente'],
    ['Los paréntesis de un constructor', 'puntos_miembros'],
    ['`for (` y una variable', 'puntos_recorrer'],
    ['Un miembro, con su tipo', 'puntos_bits'],
    ['Nada de eso', FUERA],
  ),
  apellido: pregunta(IZQUIERDA, ['Un nombre', 'apellido_calificar'], ['Nada', 'apellido_global']),
  flecha: pregunta(
    IZQUIERDA,
    [
      'Un valor',
      pregunta(
        '¿Qué es?',
        ['Un puntero', 'flecha_miembro'],
        ['Un objeto de una clase', 'flecha_sobrecargada'],
      ),
    ],
    [
      'Los paréntesis de una función',
      pregunta(
        '¿Cómo empieza?',
        ['Por `auto`, o por unos corchetes', 'flecha_retorno'],
        ['Por el nombre de una plantilla', 'flecha_guia'],
      ),
    ],
    ['Una llave que se cierra', 'flecha_requisito'],
    ['Nada de eso', FUERA],
  ),
  suspensivos: pregunta(
    IZQUIERDA,
    ['Una coma, entre los parámetros', 'suspensivos_como_en_c'],
    ['`catch (`', 'suspensivos_catch'],
    [
      'Un tipo, o `typename`',
      pregunta(
        DERECHA,
        ['Un nombre', 'suspensivos_paquete'],
        ['Un corchete que se abre', 'suspensivos_indexar'],
        ['`>`, `)` o una coma', 'suspensivos_tipos'],
      ),
    ],
    ['La palabra `sizeof`', 'suspensivos_contar'],
    ['Un operador, o solo un paréntesis', 'suspensivos_plegar'],
    ['Un valor de un paquete', 'suspensivos_expandir'],
    ['Nada de eso', FUERA],
  ),
};

export const SE_ESCRIBE: Readonly<Record<Simbolo, string>> = {
  asterisco: '*',
  ampersand: '&',
  dobles: '&&',
  angulos: '< >',
  corchetes: '[ ]',
  parentesis: '( )',
  llaves: '{ }',
  puntos: ':',
  apellido: '::',
  flecha: '->',
  suspensivos: '...',
};

/** Las líneas que hay que identificar, con el oficio que tiene en ellas el símbolo señalado y cómo se leen enteras. */
export const LINEAS: Readonly<Record<Problema, Linea & { readonly es: IdOficio; readonly seLee: string }>> = {
  'primer-asterisco': {
    codigo: 'n * *p',
    simbolo: ['*'],
    pistas: ['n', '*p'],
    es: 'asterisco_producto',
    seLee: 'n por lo que hay donde señala p',
  },
  'segundo-asterisco': {
    codigo: 'n * *p',
    simbolo: ['*'],
    detrasDe: 'n * ',
    pistas: ['*', 'p'],
    es: 'asterisco_indireccion',
    seLee: 'n por lo que hay donde señala p',
  },
  vacia: {
    codigo: 'std::string vacia();',
    simbolo: PARENTESIS,
    pistas: ['vacia', '()'],
    es: 'parentesis_declarar',
    seLee: 'vacia no recibe nada y devuelve un string',
  },
  tres: {
    codigo: "std::string tres(3, 'a');",
    simbolo: PARENTESIS,
    pistas: ['tres', "3, 'a'"],
    es: 'parentesis_inicializar',
    seLee: 'tres empieza con tres letras a',
  },
};
