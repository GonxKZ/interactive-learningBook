/** Las situaciones preparadas de la mesa. Cada una deja descubrir una cosa. */
import type { Escenario, Final } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Categoria } from '../comun/conversiones.ts';
import { CASILLAS, estudiarExpresion } from './clasificar.ts';
import type { EstudioDeExpresion } from './clasificar.ts';
import { ejecucionDe, instanteEn } from './ejecutar.ts';
import type { Instante, ObjetoVisto } from './ejecutar.ts';
import type { Accion, Configuracion, Estado } from './modelo.ts';

export type Escena = Escenario<Configuracion, Estado, Accion>;

// ─── Lo que se mira en cada final ───────────────────────────────────────────────────────────────

const SIN_EXPRESION = estudiarExpresion('', '');

const estudioDe = ({ estado }: Final<Estado>): EstudioDeExpresion =>
  estado.actividad === 'clasificar' ? estudiarExpresion(estado.cabecera, estado.expresion) : SIN_EXPRESION;

const categoriaDe = (final: Final<Estado>): Categoria | null => {
  const { raiz, juicios } = estudioDe(final);
  return raiz === null ? null : (juicios.get(raiz.id)?.categoria ?? null);
};

/** Cuántos argumentos de la llamada caen en cada casilla. */
function argumentosPorCasilla(final: Final<Estado>): Readonly<Record<Categoria, number>> {
  const { raiz, juicios } = estudioDe(final);
  const argumentos = raiz?.clase === 'llamada' ? raiz.argumentos : [];
  const cuantos = (categoria: Categoria): number =>
    argumentos.filter(({ id }) => juicios.get(id)?.categoria === categoria).length;
  return { lvalue: cuantos('lvalue'), xvalue: cuantos('xvalue'), prvalue: cuantos('prvalue') };
}

/** De las dos `f`, la que recibe `int&` y la que recibe `int&&`, la que ha elegido la llamada. */
function versionElegida(final: Final<Estado>): '&' | '&&' | null {
  const { raiz, juicios } = estudioDe(final);
  const tipo = raiz === null ? undefined : juicios.get(raiz.id)?.elegida?.tipo;
  const parametro = tipo?.clase === 'funcion' ? tipo.parametros[0]?.tipo : undefined;
  if (parametro?.clase !== 'referencia') return null;
  return parametro.valor === 'lvalue' ? '&' : '&&';
}

const siCompila = (final: Final<Estado>): 'sí' | 'no' => (estudioDe(final).fallo === null ? 'sí' : 'no');

const VACIO: Instante = { objetos: new Map(), referencias: new Map(), copias: 0, movimientos: 0, linea: 0 };

const instanteDe = ({ estado }: Final<Estado>): Instante =>
  estado.actividad === 'ejecutar' ? instanteEn(ejecucionDe(estado), estado.hechos) : VACIO;

const objetosT = (final: Final<Estado>): readonly ObjetoVisto[] =>
  [...instanteDe(final).objetos.values()].filter(({ objeto }) => objeto.tipo === 'T');

const variable = (final: Final<Estado>, nombre: string): ObjetoVisto | undefined =>
  [...instanteDe(final).objetos.values()].find(({ objeto }) => objeto.nombre === nombre);

const valorDe = (final: Final<Estado>, nombre: string): number => variable(final, nombre)?.valor ?? NaN;

const usaUnMuerto = ({ estado }: Final<Estado>): boolean =>
  estado.actividad === 'ejecutar' && ejecucionDe(estado).sucesos.some(({ clase }) => clase === 'indefinido');

const movimientos = (final: Final<Estado>): number => instanteDe(final).movimientos;
const enPalabras = (numero: number): string =>
  numero === 0 ? 'ningún movimiento' : numero === 1 ? 'un movimiento' : `${numero} movimientos`;

/** La posición de una respuesta en la lista, o -1 si el motor da otra cosa: la construcción se para. */
const cual = (opciones: readonly string[], respuesta: string): number => opciones.indexOf(respuesta);

// ─── Las escenas ────────────────────────────────────────────────────────────────────────────────

const DOS_FUNCIONES = 'void f(int&);\nvoid f(int&&);\nextern int&& r;';
const CON_BITS = 'struct S { int n; int b : 3; int c : 5; };\nextern S s;';
const LAS_VEINTE = [
  'i',
  '42',
  '"abc"',
  'i++',
  '++i',
  'i = 3',
  '*p',
  '&i',
  'a[0]',
  'r',
  'std::move(r)',
  's.m',
  'S{}.m',
  'std::move(s).m',
  'g()',
  '(c ? i : 1)',
  '(c ? i : i)',
  'nullptr',
  'i + 1',
  '(i, r)',
].join(', ');

export const escenas: readonly [Escena, ...Escena[]] = [
  {
    id: 'dos-preguntas',
    titulo: 'Dos preguntas para una expresión',
    invitacion:
      'Clasifica `std::move(s).n` de dentro hacia fuera. En cada trozo hay dos preguntas: si tiene identidad y si permite que lo vacíen.',
    configuracion: {
      actividad: 'clasificar',
      cabecera: 'struct S { int n; };\nextern S s;',
      expresion: 'std::move(s).n',
    },
    horizonte: 8,
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿Qué es `std::move(s).n`, si `n` es un miembro corriente de `s`?',
      opciones: ['Un lvalue', 'Un xvalue', 'Un prvalue'],
      correcta: ([final]) => CASILLAS.findIndex((casilla) => casilla === categoriaDe(final)),
      explicacion: ([final]) =>
        `Es un ${categoriaDe(final) ?? 'error'}. \`s\` a secas es un lvalue, y \`s.n\` también. Con \`std::move\` delante, el permiso para vaciar el objeto alcanza a sus miembros: siguen teniendo identidad, y ahora se les puede quitar lo que llevan dentro.`,
    },
    fotogramas: [0, 1, 2, 3],
  },
  {
    id: 'clasificar-expresiones',
    titulo: 'Veinte expresiones',
    invitacion:
      'Veinte expresiones seguidas, como argumentos de una llamada que no hace nada. Elige una y contesta sus dos preguntas antes de pulsarla. Lo que da `decltype((e))` sale al lado.',
    configuracion: {
      actividad: 'clasificar',
      cabecera:
        'struct S { int m; };\nvoid veinte(...);\nint&& g();\nextern int i;\nextern int* p;\nextern int a[3];\nextern int&& r;\nextern S s;\nextern bool c;',
      expresion: `veinte(${LAS_VEINTE})`,
    },
    horizonte: 60,
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿Cuántas de las veinte son lvalues?',
      opciones: ['6', '8', '10', '12'],
      correcta: ([final]) => cual(['6', '8', '10', '12'], String(argumentosPorCasilla(final).lvalue)),
      explicacion: ([final]) => {
        const { lvalue, xvalue, prvalue } = argumentosPorCasilla(final);
        return `${lvalue} lvalues, ${xvalue} xvalues y ${prvalue} prvalues. Entre los lvalues hay tres que engañan: \`"abc"\`, que es un literal y a la vez un array guardado en memoria; \`++i\`, que devuelve la propia \`i\` ya sumada, cuando \`i++\` devuelve el número de antes; y \`r\`, que se declaró con \`&&\` y tiene nombre.`;
      },
    },
    fotogramas: [0, 5, 20, 40],
  },
  {
    id: 'la-referencia-que-es-un-lvalue',
    titulo: 'Una `int&&` con nombre',
    invitacion:
      'Hay dos versiones de `f`, una para lvalues y otra para rvalues. Mira cuál se elige al pasarle `r`, que se declaró como `int&&`.',
    configuracion: { actividad: 'clasificar', cabecera: DOS_FUNCIONES, expresion: 'f(r)' },
    comparar: {
      rotulos: ['`f(r)`', '`f(std::move(r))`'],
      configuracion: { actividad: 'clasificar', cabecera: DOS_FUNCIONES, expresion: 'f(std::move(r))' },
    },
    horizonte: 6,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿A qué versión llaman `f(r)` y `f(std::move(r))`, si `r` es de tipo `int&&`?',
      opciones: ['Las dos a `f(int&&)`', '`f(r)` a `f(int&)` y la otra a `f(int&&)`', 'Las dos a `f(int&)`'],
      correcta: ([una, otra]) =>
        cual(['&& y &&', '& y &&', '& y &'], `${versionElegida(una) ?? ''} y ${versionElegida(otra) ?? ''}`),
      explicacion: ([una, otra]) =>
        `\`f(r)\` llama a \`f(int${versionElegida(una) ?? ''})\` y \`f(std::move(r))\`, a \`f(int${versionElegida(otra) ?? ''})\`. El tipo con el que se declaró \`r\` cuenta a qué se pudo ligar cuando nació. La expresión \`r\` es el nombre de algo que se puede volver a usar en la línea siguiente, y eso es un lvalue. Si \`r\` se vaciara con solo nombrarla, nadie podría usarla dos veces.`,
    },
    fotogramas: [0, 1, 2],
  },
  {
    id: 'un-lvalue-sin-direccion',
    titulo: 'El lvalue que no tiene dirección',
    invitacion:
      '`s.n` es un `int` entero y `s.b`, uno de tres bits. Los dos son lvalues. Prueba a ponerles un `&` delante.',
    configuracion: { actividad: 'clasificar', cabecera: CON_BITS, expresion: '&s.n' },
    comparar: {
      rotulos: ['`&s.n`', '`&s.b`'],
      configuracion: { actividad: 'clasificar', cabecera: CON_BITS, expresion: '&s.b' },
    },
    horizonte: 8,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuáles de las dos compilan, si `s.n` y `s.b` son lvalues?',
      opciones: ['Las dos', 'Solo `&s.n`', 'Ninguna'],
      correcta: ([una, otra]) =>
        cual(['sí y sí', 'sí y no', 'no y no'], `${siCompila(una)} y ${siCompila(otra)}`),
      explicacion: ([una, otra]) =>
        `\`&s.n\` ${siCompila(una) === 'sí' ? 'compila' : 'no compila'} y \`&s.b\` ${siCompila(otra) === 'sí' ? 'compila' : 'no compila'}. \`s.b\` tiene identidad: se lee, se cambia y se vuelve a usar. Pero ocupa tres bits dentro de un byte que comparte con otros, y un puntero solo sabe señalar bytes. Por lo mismo, tampoco se le puede ligar una \`int&\`. Una \`const int&\` sí se liga, y a lo que se liga es a una copia de su valor.`,
    },
    fotogramas: [0, 1, 2, 3],
  },
  {
    id: 'move-no-mueve',
    titulo: 'Llamar a `std::move` y nada más',
    invitacion:
      'En un programa se llama a `std::move(a)` y no se hace nada con lo que devuelve. En el otro, con eso se construye `b`. Sigue a `a` en los dos.',
    configuracion: { actividad: 'ejecutar', lineas: 'T a(5);\nstd::move(a);', modo: 'cpp23' },
    comparar: {
      rotulos: ['Solo la llamada', 'Alguien la aprovecha'],
      configuracion: { actividad: 'ejecutar', lineas: 'T a(5);\nT b = std::move(a);', modo: 'cpp23' },
    },
    horizonte: 8,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuánto vale `a.n` al final de cada programa?',
      opciones: ['5 y 5', '5 y 0', '0 y 0'],
      correcta: ([una, otra]) =>
        cual(['5 y 5', '5 y 0', '0 y 0'], `${valorDe(una, 'a')} y ${valorDe(otra, 'a')}`),
      explicacion: ([una, otra]) =>
        `${valorDe(una, 'a')} y ${valorDe(otra, 'a')}. \`std::move\` es un \`static_cast<T&&>\` con un nombre corto: cambia la categoría de la expresión y no genera ninguna instrucción. Quien mueve es el constructor \`T(T&&)\`, y en el primer programa nadie lo llama.`,
    },
    fotogramas: [0, 1, 2, 3],
  },
  {
    id: 'move-de-un-const',
    titulo: 'El `std::move` que acaba en copia',
    invitacion: 'Los dos programas piden mover `a`. En uno, `a` es `const`. Mira qué constructor se llama.',
    configuracion: { actividad: 'ejecutar', lineas: 'const T a(5);\nT b = std::move(a);', modo: 'cpp23' },
    comparar: {
      rotulos: ['`a` es `const`', '`a` no es `const`'],
      configuracion: { actividad: 'ejecutar', lineas: 'T a(5);\nT b = std::move(a);', modo: 'cpp23' },
    },
    horizonte: 8,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Qué pasa con `T b = std::move(a);` cuando `a` es `const`?',
      opciones: ['No compila', 'Mueve igual', 'Copia sin avisar'],
      correcta: ([una]) => {
        const como = variable(una, 'b')?.como;
        return como === 'copia' ? 2 : como === 'movimiento' ? 1 : 0;
      },
      explicacion: ([una, otra]) =>
        `Con \`const\` hay ${instanteDe(una).copias} copia y ${enPalabras(movimientos(una))}; sin él, ${instanteDe(otra).copias === 0 ? 'ninguna copia' : 'una copia'} y ${enPalabras(movimientos(otra))}. \`std::move(a)\` es un xvalue de tipo \`const T\`. El constructor \`T(T&&)\` no lo admite, porque podría cambiarlo, y \`T(const T&)\` sí. El compilador elige el que vale y no dice nada.`,
    },
    fotogramas: [0, 1, 2, 3],
  },
  {
    id: 'ligar-o-asignar',
    titulo: 'Qué cambia `r = x;`',
    invitacion: '`r` es una referencia a `n`. Mira qué objeto cambia en la última línea.',
    configuracion: {
      actividad: 'ejecutar',
      lineas: 'int n = 1;\nint x = 7;\nint& r = n;\nr = x;',
      modo: 'cpp23',
    },
    horizonte: 10,
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿Qué hace `r = x;`?',
      opciones: [
        'Escribe un 7 en `n`',
        'Hace que `r` se refiera a `x`',
        'No compila, porque `r` ya tiene objeto',
      ],
      correcta: ([final]) => {
        const n = variable(final, 'n');
        if (instanteDe(final).linea < 4 || n === undefined) return 2;
        return instanteDe(final).referencias.get('r')?.objeto === n.objeto.numero && n.valor === 7 ? 0 : 1;
      },
      explicacion: ([final]) =>
        `\`n\` acaba valiendo ${valorDe(final, 'n')}, y \`r\` sigue ligada a ella. El \`=\` de \`int& r = n;\` liga, y el de \`r = x;\` asigna, aunque se escriban igual. Una referencia se liga una vez, al nacer, y desde entonces todo lo que se le haga se le hace al objeto que hay detrás.`,
    },
    fotogramas: [0, 2, 3, 4],
  },
  {
    id: 'el-objeto-que-nunca-se-copio',
    titulo: 'Cuatro sitios para un solo objeto',
    invitacion:
      '`T a = T(T(crear()));` parece pasar un objeto de mano en mano. Cuenta cuántos nacen hoy y cuántos nacían antes de C++17 si el compilador no se ahorraba ninguno.',
    configuracion: { actividad: 'ejecutar', lineas: 'T a = T(T(crear()));', modo: 'cpp23' },
    comparar: {
      rotulos: ['C++23', 'C++14 sin ahorrar'],
      configuracion: { actividad: 'ejecutar', lineas: 'T a = T(T(crear()));', modo: 'cpp14-sin-elidir' },
    },
    horizonte: 16,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuántos objetos de tipo `T` nacen en C++23?',
      opciones: ['1', '2', '3', '5'],
      correcta: ([hoy]) => cual(['1', '2', '3', '5'], String(objetosT(hoy).length)),
      explicacion: ([hoy, antes]) =>
        `Hoy, ${objetosT(hoy).length}. Antes, ${objetosT(antes).length}, con ${enPalabras(movimientos(antes))}. Desde C++17 un prvalue no es un objeto, y sí la manera de hacer uno. \`crear()\` y las dos \`T(…)\` se pasan esa manera de una a otra hasta que \`a\` necesita nacer, y entonces nace directamente en su sitio. Por eso compila aunque \`T\` no se pueda copiar ni mover.`,
    },
    fotogramas: [0, 1, 2],
  },
  {
    id: 'cuanto-vive-el-temporal',
    titulo: 'La vida que alarga una referencia',
    invitacion:
      'Las dos veces se liga `r` a lo que sale de `crear()`. En la segunda, por el camino hay una función que devuelve una referencia. Mira cuándo muere el temporal.',
    configuracion: {
      actividad: 'ejecutar',
      lineas: 'const T& r = crear();\nint n = r.n;',
      modo: 'cpp23',
    },
    comparar: {
      rotulos: ['Directo', 'A través de una función'],
      configuracion: {
        actividad: 'ejecutar',
        lineas: 'const T& r = laMisma(crear());\nint n = r.n;',
        modo: 'cpp23',
      },
    },
    horizonte: 10,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿En cuál de los dos programas sigue vivo el objeto cuando se lee `r.n`?',
      opciones: ['Solo en el primero', 'Solo en el segundo', 'En los dos', 'En ninguno'],
      correcta: ([una, otra]) => (usaUnMuerto(una) ? (usaUnMuerto(otra) ? 3 : 1) : usaUnMuerto(otra) ? 0 : 2),
      explicacion: ([una, otra]) =>
        `${usaUnMuerto(una) ? 'En el primero ya ha muerto' : 'En el primero vive hasta que se cierra la llave'}, y en el segundo ${usaUnMuerto(otra) ? 'murió en el `;` de la línea anterior' : 'también'}. Un temporal muere al acabar la expresión en la que nace, salvo si una referencia se liga a él directamente. \`laMisma\` devuelve otra referencia, y las reglas solo miran su tipo: no pueden saber que detrás hay un temporal. GCC sospecha que podría haberlo y avisa, si se compila con \`-Wextra\`.`,
    },
    fotogramas: [0, 1, 2, 3],
  },
  {
    id: 'devolver-con-move',
    titulo: 'El `std::move` que sobra al devolver',
    invitacion:
      '`nueva` acaba en `return x;` y `conMove`, en `return std::move(x);`. Cuenta los movimientos de cada una.',
    configuracion: { actividad: 'ejecutar', lineas: 'T a = nueva();', modo: 'cpp23' },
    comparar: {
      rotulos: ['`return x;`', '`return std::move(x);`'],
      configuracion: { actividad: 'ejecutar', lineas: 'T a = conMove();', modo: 'cpp23' },
    },
    horizonte: 8,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuántos movimientos hace cada una?',
      opciones: ['1 y 1', '1 y 0', '0 y 1', '0 y 0'],
      correcta: ([una, otra]) =>
        cual(['1 y 1', '1 y 0', '0 y 1', '0 y 0'], `${movimientos(una)} y ${movimientos(otra)}`),
      explicacion: ([una, otra]) =>
        `\`return x;\` ${movimientos(una) === 0 ? 'no hace' : 'hace'} ${enPalabras(movimientos(una))}, y \`return std::move(x);\` hace ${enPalabras(movimientos(otra))}. Si lo que se devuelve es el nombre de una variable de la función, el compilador puede construirla ya en el sitio de quien llama, y GCC y Clang lo hacen. \`std::move(x)\` ya no es un nombre, así que ese permiso se pierde. Los dos compiladores avisan de ello con \`-Wall\`.`,
    },
    fotogramas: [0, 1, 2],
  },
  {
    id: 'libre',
    titulo: 'Tu expresión',
    invitacion:
      'Escribe una expresión con estos nombres, o cambia también los nombres. La mesa la clasifica trozo a trozo y prueba a ligarle las cuatro referencias.',
    configuracion: {
      actividad: 'clasificar',
      cabecera:
        'struct S { int n; int& izq() &; int&& der() &&; };\nS crear();\nS& laMisma(S&);\nextern S s;\nextern const S cs;\nextern int i;\nextern int* p;',
      expresion: 'crear().der()',
    },
    horizonte: 40,
    fotogramas: [0, 2, 4, 6],
  },
];
