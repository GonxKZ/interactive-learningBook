/** Las situaciones preparadas de la mesa. Cada una deja descubrir una cosa. */
import type { Escenario, Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { codigo } from '../comun/citas.ts';
import { tiposDeLosParametros } from '../comun/deduccion.ts';
import type { Deduccion } from '../comun/deduccion.ts';
import { escribirValor } from '../comun/huecos.ts';
import { escribirTipo } from '../comun/tipos.ts';
import type { Tipo } from '../comun/tipos.ts';
import { casillasDe, juntaDos } from './colapsar.ts';
import type { Casilla } from './colapsar.ts';
import { condicionesDe, estudioDe } from './hechos.ts';
import type { Accion, Configuracion, Estado } from './modelo.ts';

export type Escena = Escenario<Configuracion, Estado, Accion>;

// ─── Lo que se mira en cada final ───────────────────────────────────────────────────────────────

/** La plantilla que se queda con la llamada o, si solo hay una, esa aunque no valga. */
function laSuya({ estado }: Final<Estado>): Deduccion | null {
  if (estado.actividad !== 'encajar') return null;
  const { linea } = estudioDe(estado);
  if (linea.clase !== 'deduccion') return null;
  const { candidatas, eleccion } = linea;
  return candidatas[eleccion.clase === 'una' ? eleccion.cual : 0] ?? null;
}

/** Lo que acaba habiendo en un hueco, sin espacios delante de `&`: así se escribe en las opciones. */
function enElHueco(final: Final<Estado>, nombre: string): string {
  const relleno = laSuya(final)?.rellenos.find(({ hueco }) => hueco.nombre === nombre);
  return relleno === undefined ? 'nada' : pegado(escribirValor(relleno.valor));
}

/** De qué tipo queda el primer parámetro, o la primera variable. */
function elPrimero(final: Final<Estado>): string {
  const suya = laSuya(final);
  const tipo = suya === null ? undefined : tiposDeLosParametros(suya)[0];
  return tipo === undefined ? 'nada' : pegado(escribirTipo(tipo));
}

/** El tipo que se copia con `decltype(auto)`. */
function elCopiado({ estado }: Final<Estado>): string {
  const linea = estado.actividad === 'encajar' ? estudioDe(estado).linea : null;
  return linea?.clase === 'copia' ? pegado(escribirTipo(linea.tipo)) : 'nada';
}

/** Lo que devuelve la función elegida: en una plantilla de clase, la clase entera. */
function loQueSale(final: Final<Estado>): string {
  const tipo = laSuya(final)?.tipo?.devuelve ?? null;
  return tipo === null ? 'nada' : pegado(escribirTipo(tipo));
}

const pegado = (texto: string): string => texto.replace(/ (?=[&*])/gu, '');

/** Lo que dice cada pareja de un hueco en el que no se ponen de acuerdo. */
const losDichos = (final: Final<Estado>): readonly string[] =>
  laSuya(final)?.discrepancia?.dichos.map(({ valor }) => codigo(escribirValor(valor))) ?? [];

/** De las casillas que juntan dos referencias, las que se quedan en `&&`. */
const lasDeDoble = ({ estado }: Final<Estado>): readonly Casilla[] =>
  estado.actividad === 'colapsar'
    ? casillasDe(estado)
        .filter(juntaDos)
        .filter(({ queda }) => queda.clase === 'referencia' && queda.valor === 'rvalue')
    : [];

const ampersands = (tipo: Tipo): string =>
  tipo.clase !== 'referencia' ? 'nada' : tipo.valor === 'lvalue' ? '`&`' : '`&&`';

const porQueFalla = (final: Final<Estado>): string => laSuya(final)?.fallo?.clase ?? 'nada';

/** Las condiciones que no se cumplen y no tienen otra dentro: las que hay que arreglar. */
const lasQueFallan = (final: Final<Estado>): readonly string[] => {
  const suya = laSuya(final);
  return suya === null
    ? []
    : condicionesDe(suya).flatMap(({ condicion }) =>
        condicion.estado === 'falla' && condicion.dentro.every(({ estado }) => estado !== 'falla')
          ? [condicion.texto]
          : [],
      );
};

/** La posición de una respuesta en la lista, o -1 si el motor da otra cosa: la construcción se para. */
const cual = (opciones: readonly string[], respuesta: string): number => opciones.indexOf(respuesta);

// ─── Las escenas ────────────────────────────────────────────────────────────────────────────────

const encajar = (cabecera: string, linea: string) => ({ actividad: 'encajar', cabecera, linea }) as const;

const SUMABLE =
  'template <class T> concept Sumable = requires (T a, T b) { { a + b } -> std::same_as<T>; };\ntemplate <Sumable T> T suma(T a, T b);';
const CAJA = 'template <class T> struct Caja { T valor; Caja(T v); };';
const YO = 'struct Nota { int n; template <class Yo> void leer(this Yo&& yo); };';
const RECIPIENTE = [
  'template <class T> concept Recipiente = requires (T t) {',
  '  t.cuantos();',
  '  typename T::elemento;',
  '  { t.cuantos() } -> std::same_as<unsigned long>;',
  '  requires std::integral<typename T::elemento>;',
  '};',
  'template <Recipiente T> void guardar(T t);',
].join('\n');

export const escenas: readonly [Escena, ...Escena[]] = [
  {
    id: 'el-molde',
    titulo: 'Lo que queda en el hueco',
    invitacion:
      'El parámetro es un patrón de cartón con un hueco, `T`. Bájalo sobre el tipo de `nombre` y mira qué parte tapa el cartón y qué parte asoma.',
    configuracion: encajar(
      'template <class T> void f(const T* x);\nextern const char* const nombre;',
      'f(nombre);',
    ),
    horizonte: 12,
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿Qué vale `T` en `f(nombre)`?',
      opciones: ['`char`', '`const char`', '`const char*`', '`const char* const`'],
      correcta: ([final]) =>
        cual(['char', 'const char', 'const char*', 'const char* const'], enElHueco(final, 'T')),
      explicacion: ([final]) =>
        `${codigo(`T = ${enElHueco(final, 'T')}`)}. El último \`const\` se cae antes de empezar, porque \`x\` es una copia del puntero. El \`*\` coincide con el del patrón, y el \`const\` que queda ya lo pone él. Lo que no está escrito en el patrón es lo que va en \`T\`.`,
    },
    fotogramas: [0, 1, 2, 3, 4],
  },
  {
    id: 'encajar-p-con-a',
    titulo: 'Un patrón con dos huecos',
    invitacion:
      'El parámetro es un puntero a función, y los huecos están en sitios distintos. El patrón baja por las capas como cuando se lee la declaración: primero el `*`, luego los paréntesis.',
    configuracion: encajar(
      'template <class R, class A> void f(R (*x)(const A&));\ndouble media(const int&);',
      'f(media);',
    ),
    horizonte: 16,
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿Qué vale `A` en `f(media)`?',
      opciones: ['`int`', '`const int`', '`const int&`'],
      correcta: ([final]) => cual(['int', 'const int', 'const int&'], enElHueco(final, 'A')),
      explicacion: ([final]) =>
        `${codigo(`A = ${enElHueco(final, 'A')}`)} y ${codigo(`R = ${enElHueco(final, 'R')}`)}. El \`const\` y el \`&\` están escritos en el patrón y también en \`media\`, así que se tapan. Si en el patrón pusiera solo \`A\`, el hueco se quedaría con \`const int&\` entero.`,
    },
    fotogramas: [0, 2, 4, 6],
  },
  {
    id: 'lo-que-auto-tira',
    titulo: 'Lo que `auto` tira',
    invitacion:
      '`auto` es el hueco de un patrón que no se ve. En la primera línea la variable es una copia. En la segunda lleva un `&`.',
    configuracion: encajar('extern const int& limite;', 'auto a = limite;'),
    comparar: {
      rotulos: ['`auto a = limite;`', '`auto& a = limite;`'],
      configuracion: encajar('extern const int& limite;', 'auto& a = limite;'),
    },
    horizonte: 8,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿De qué tipo es `a` en cada línea?',
      opciones: [
        '`const int&` en las dos',
        '`int` en la primera y `int&` en la segunda',
        '`int` en la primera y `const int&` en la segunda',
      ],
      correcta: ([una, otra]) =>
        cual(['const int& const int&', 'int int&', 'int const int&'], `${elPrimero(una)} ${elPrimero(otra)}`),
      explicacion: ([una, otra]) =>
        `${codigo(elPrimero(una))} y ${codigo(elPrimero(otra))}. \`limite\` es una referencia, y al usarla se habla de lo que hay detrás, un \`const int\`: el \`&\` se queda fuera en las dos líneas. La copia es una variable nueva, que puede cambiar aunque el original no, y el \`const\` sobra. Con \`&\` no hay copia. Si \`auto\` tirara el \`const\`, por \`a\` se podría cambiar \`limite\`, y por eso se lo queda.`,
    },
    fotogramas: [0, 1, 2, 3],
  },
  {
    id: 'patron-alrededor-de-auto',
    titulo: 'Un patrón alrededor de `auto`',
    invitacion:
      'Alrededor de `auto` cabe todo lo que cabe alrededor de un tipo. Aquí hay dos variables en la misma línea, cada una con su patrón y las dos con el mismo hueco.',
    configuracion: encajar('extern const int tope;', 'const auto n = 3, *p = &tope;'),
    horizonte: 12,
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿Qué pone el compilador donde dice `auto`?',
      opciones: [
        '`int` para las dos',
        '`int` para `n` y `const int` para `p`',
        'No compila: una es un número y la otra, un puntero',
      ],
      correcta: ([final]) => (porQueFalla(final) !== 'nada' ? 2 : enElHueco(final, 'auto') === 'int' ? 0 : 1),
      explicacion: ([final]) =>
        `${codigo(`auto = ${enElHueco(final, 'auto')}`)}, y vale para las dos. El \`const\` está escrito delante y es de las dos. El \`*\` es solo de \`p\`. Cada variable se deduce por su lado y al final tienen que haber dicho lo mismo.`,
    },
    fotogramas: [0, 2, 4, 5],
  },
  {
    id: 'los-parentesis-que-cuentan',
    titulo: 'Los paréntesis que cuentan',
    invitacion:
      '`decltype(auto)` no usa ningún patrón: copia el tipo de lo que hay detrás del `=`. Las dos líneas se distinguen en un par de paréntesis.',
    configuracion: encajar('extern int i;', 'decltype(auto) a = i;'),
    comparar: {
      rotulos: ['`decltype(auto) a = i;`', '`decltype(auto) a = (i);`'],
      configuracion: encajar('extern int i;', 'decltype(auto) a = (i);'),
    },
    horizonte: 4,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿De qué tipo es `a` en cada línea?',
      opciones: ['`int` en las dos', '`int&` en las dos', '`int` en la primera y `int&` en la segunda'],
      correcta: ([una, otra]) =>
        cual(['int int', 'int& int&', 'int int&'], `${elCopiado(una)} ${elCopiado(otra)}`),
      explicacion: ([una, otra]) =>
        `${codigo(elCopiado(una))} y ${codigo(elCopiado(otra))}. Un nombre a secas vale el tipo con el que se declaró. Con paréntesis ya no se pregunta por el nombre: es una expresión, y como es un lvalue lleva un \`&\`. En una función que devuelve \`decltype(auto)\`, \`return (x);\` da una referencia a una variable que está a punto de morir.`,
    },
    fotogramas: [0, 1, 2],
  },
  {
    id: 'la-referencia-que-lo-acepta-todo',
    titulo: 'La referencia que lo acepta todo',
    invitacion:
      '`T&&` parece pedir algo que se pueda vaciar, y sin embargo acepta también `i`. Fíjate en qué vale `T` cada vez.',
    configuracion: encajar('template <class T> void f(T&& x);\nextern int i;', 'f(i);'),
    comparar: {
      rotulos: ['`f(i)`', '`f(3)`'],
      configuracion: encajar('template <class T> void f(T&& x);\nextern int i;', 'f(3);'),
    },
    horizonte: 10,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Qué vale `T` en `f(i)` y en `f(3)`?',
      opciones: ['`int` y `int`', '`int&` y `int`', '`int&` y `int&&`', '`f(i)` no compila'],
      correcta: ([una, otra]) =>
        porQueFalla(una) !== 'nada'
          ? 3
          : cual(['int int', 'int& int', 'int& int&&'], `${enElHueco(una, 'T')} ${enElHueco(otra, 'T')}`),
      explicacion: ([una, otra]) =>
        `${codigo(`T = ${enElHueco(una, 'T')}`)} y ${codigo(`T = ${enElHueco(otra, 'T')}`)}. Cuando \`&&\` va pegado a un hueco y llega un lvalue, el hueco se queda con una referencia. Al ponerla delante de \`&&\` quedan dos seguidas, y si una de las dos es \`&\`, se quedan en \`&\`. El parámetro acaba siendo ${codigo(elPrimero(una))}, que sí se liga a \`i\`.`,
    },
    fotogramas: [0, 1, 2, 3, 4],
  },
  {
    id: 'colapsar-referencias',
    titulo: 'Dos referencias seguidas',
    invitacion:
      'Cada fila es lo que vale `T`, y cada columna, cómo se escribe el parámetro. Antes de destapar una casilla, di en qué se queda.',
    configuracion: { actividad: 'colapsar', tipo: 'int' },
    horizonte: 9,
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿Cuántas de las cuatro casillas que juntan dos referencias se quedan en `&&`?',
      opciones: ['Ninguna', 'Una', 'Dos', 'Las cuatro'],
      correcta: ([final]) => cual(['0', '1', '2', '4'], String(lasDeDoble(final).length)),
      explicacion: ([final]) => {
        const quedan = lasDeDoble(final);
        const cuales = quedan.map(
          ({ vale, parametro }) => `${ampersands(vale)} con ${ampersands(parametro)}`,
        );
        return `${quedan.length === 1 ? 'Una' : quedan.length}: la que junta ${cuales.join(' y ')}. En cuanto una de las dos es \`&\`, gana. Con eso se entiende por qué un parámetro \`T&\` siempre acaba siendo \`&\`, y por qué un \`T&&\` puede acabar siendo cualquiera de los dos.`;
      },
    },
    fotogramas: [0, 3, 6, 9],
  },
  {
    id: 'el-array-que-llega-entero',
    titulo: 'El array que llega entero',
    invitacion:
      '`dias` es un array de siete. La primera plantilla recibe un valor. La segunda, una referencia a un array de `N` elementos, y `N` también es un hueco.',
    configuracion: encajar('template <class T> void f(T x);\nextern int dias[7];', 'f(dias);'),
    comparar: {
      rotulos: ['`void f(T x)`', '`void f(T (&x)[N])`'],
      configuracion: encajar('template <class T, int N> void f(T (&x)[N]);\nextern int dias[7];', 'f(dias);'),
    },
    horizonte: 12,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuál de las dos sabe cuántos elementos tiene `dias`?',
      opciones: ['Solo la primera', 'Solo la segunda', 'Las dos', 'Ninguna'],
      correcta: ([una, otra]) => {
        const [primera, segunda] = [elPrimero(una).includes('[7]'), elPrimero(otra).includes('[7]')];
        return primera ? (segunda ? 2 : 0) : segunda ? 1 : 3;
      },
      explicacion: ([una, otra]) =>
        `La primera recibe ${codigo(elPrimero(una))}: un array no se pasa por valor, así que llega la dirección de su primer elemento y el 7 se pierde. La segunda recibe ${codigo(elPrimero(otra))}, con ${codigo(`N = ${enElHueco(otra, 'N')}`)}. El número de elementos es parte del tipo del array, y lo que es parte del tipo se puede deducir.`,
    },
    fotogramas: [0, 1, 2, 4],
  },
  {
    id: 'dos-respuestas-para-la-misma-t',
    titulo: 'Dos respuestas para la misma `T`',
    invitacion:
      'Los dos parámetros usan el mismo hueco, y los argumentos son de tipos distintos. Empieza por la pareja que quieras: ninguna mira a la otra.',
    configuracion: encajar('template <class T> T mayor(T a, T b);', 'mayor(1, 2.5);'),
    horizonte: 10,
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿Qué hace el compilador con `mayor(1, 2.5)`?',
      opciones: ['Pone `double`, que sirve para los dos', 'Pone `int`, que es el primero', 'No compila'],
      correcta: ([final]) =>
        porQueFalla(final) !== 'nada' ? 2 : cual(['double', 'int'], enElHueco(final, 'T')),
      explicacion: ([final]) => {
        const [una = 'nada', otra = 'nada'] = losDichos(final);
        return `${porQueFalla(final) === 'nada' ? 'Compila' : 'No compila'}. Una pareja dice ${una} y la otra, ${otra}, y el compilador no busca un tipo que valga para las dos. Se arregla escribiéndolo, \`mayor<double>(1, 2.5)\`: entonces no hay nada que deducir, y el 1 se convierte.`;
      },
    },
    fotogramas: [0, 1, 2, 3],
  },
  {
    id: 'el-parametro-que-no-opina',
    titulo: 'El parámetro que no opina',
    invitacion:
      'Es la misma llamada con un cambio en la plantilla: el segundo parámetro es `std::type_identity_t<T>`, que da el mismo `T`. Mira si esa pareja llega a decir algo.',
    configuracion: encajar(
      'template <class T> void poner(T a, std::type_identity_t<T> b);',
      'poner(2.5, 1);',
    ),
    comparar: {
      rotulos: ['`std::type_identity_t<T> b`', '`T b`'],
      configuracion: encajar('template <class T> void poner(T a, T b);', 'poner(2.5, 1);'),
    },
    horizonte: 12,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuáles de las dos compilan?',
      opciones: ['Las dos', 'Solo la de `std::type_identity_t<T>`', 'Solo la de `T b`', 'Ninguna'],
      correcta: ([una, otra]) =>
        cual(
          ['sí sí', 'sí no', 'no sí', 'no no'],
          [una, otra].map((final) => (porQueFalla(final) === 'nada' ? 'sí' : 'no')).join(' '),
        ),
      explicacion: ([una]) =>
        `Solo la primera, con ${codigo(`T = ${enElHueco(una, 'T')}`)}. Por dentro, \`std::type_identity_t<T>\` es \`std::type_identity<T>::type\`, y el compilador no va hacia atrás para buscar qué \`T\` da ese tipo. De ahí no se deduce nada. Decide el primer argumento y el segundo se convierte. Sirve para elegir qué argumento manda.`,
    },
    fotogramas: [0, 1, 2, 4],
  },
  {
    id: 'por-que-no-encaja',
    titulo: 'La letra que no se puede sumar',
    invitacion:
      '`Sumable` pide que `a + b` compile y que dé un `T`. Prueba con dos letras y abre la condición hasta el final.',
    configuracion: encajar(SUMABLE, "suma('a', 'b');"),
    horizonte: 12,
    prediccion: {
      segun: 'esta-historia',
      pregunta: "¿Por qué no se puede llamar a `suma('a', 'b')`?",
      opciones: [
        'Porque `a + b` no compila con dos `char`',
        'Porque `a + b` da un `int`',
        'Sí se puede llamar',
      ],
      correcta: ([final]) => {
        const fallan = lasQueFallan(final);
        if (porQueFalla(final) !== 'condicion' || fallan.length === 0) return 2;
        return fallan.some((texto) => texto.includes('same_as')) ? 1 : 0;
      },
      explicacion: ([final]) =>
        `\`T = char\` se deduce sin problemas, y \`a + b\` compila. Lo que falla es ${codigo(lasQueFallan(final)[0] ?? '')}: al sumar, los tipos más pequeños que \`int\` se convierten en \`int\`, y el resultado ya no es un \`char\`. El error señala la condición y no una línea perdida dentro de \`suma\`.`,
    },
    fotogramas: [0, 3, 4, 5],
  },
  {
    id: 'que-comprueba-cada-requisito',
    titulo: 'Las cuatro cosas que puede pedir un `requires`',
    invitacion:
      '`Recipiente` pide cuatro cosas de cuatro maneras: que algo compile, que un tipo exista, que algo dé cierto tipo y que una condición sea verdad. `Pila` cumple casi todas.',
    configuracion: encajar(
      `${RECIPIENTE}\nstruct Pila { using elemento = double; unsigned long cuantos() const; };\nextern Pila p;`,
      'guardar(p);',
    ),
    horizonte: 20,
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿Cuál de las cuatro no se cumple con `Pila`?',
      opciones: [
        '`t.cuantos();`',
        '`typename T::elemento;`',
        '`{ t.cuantos() } -> std::same_as<unsigned long>;`',
        '`requires std::integral<typename T::elemento>;`',
      ],
      correcta: ([final]) => {
        const [falla = ''] = lasQueFallan(final);
        return ['t.cuantos()', 'typename', 'same_as', 'std::integral'].findIndex((trozo) =>
          falla.startsWith(trozo),
        );
      },
      explicacion: ([final]) =>
        `No se cumple ${lasQueFallan(final).map(codigo).join(' ni ')}: \`Pila\` guarda \`double\`, y un \`double\` no es un entero. Fíjate en el \`requires\` de delante. Sin él, solo se pediría que la pregunta se pueda hacer, y para eso basta con que \`T::elemento\` exista. Con él se pide que la respuesta sea sí.`,
    },
    fotogramas: [0, 3, 6, 9],
  },
  {
    id: 'la-guia-que-falta',
    titulo: 'La caja que guarda un puntero',
    invitacion:
      '`Caja c("hola");` no dice de qué es la caja. En el primer programa solo hay un constructor. En el segundo, alguien ha escrito además una guía.',
    configuracion: encajar(CAJA, 'Caja c("hola");'),
    comparar: {
      rotulos: ['Sin guía', 'Con guía'],
      configuracion: encajar(`${CAJA}\nCaja(const char*) -> Caja<std::string>;`, 'Caja c("hola");'),
    },
    horizonte: 20,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Qué es `c` en cada programa?',
      opciones: [
        'Una `Caja<std::string>` en los dos',
        'Una `Caja<const char*>` y una `Caja<std::string>`',
        'Una `Caja<char[5]>` y una `Caja<std::string>`',
      ],
      correcta: ([una, otra]) =>
        cual(
          [
            'Caja<std::string> Caja<std::string>',
            'Caja<const char*> Caja<std::string>',
            'Caja<char[5]> Caja<std::string>',
          ],
          `${loQueSale(una)} ${loQueSale(otra)}`,
        ),
      explicacion: ([una, otra]) =>
        `${codigo(loQueSale(una))} y ${codigo(loQueSale(otra))}. El constructor recibe un \`T\` por valor, y un texto entre comillas es un array: llega como puntero. La guía recibe lo mismo y no es una plantilla, así que gana. Después, la caja se construye con sus constructores de siempre.`,
    },
    fotogramas: [0, 2, 4, 6],
  },
  {
    id: 'yo-mismo-como-parametro',
    titulo: 'Yo mismo, como parámetro',
    invitacion:
      '`leer` recibe su propio objeto escrito a la vista, con `this`. Es un parámetro como los demás, así que también se deduce.',
    configuracion: encajar(`${YO}\nextern const Nota fija;`, 'fija.leer();'),
    comparar: {
      rotulos: ['`fija.leer()`', '`Nota{1}.leer()`'],
      configuracion: encajar(`${YO}\nextern const Nota fija;`, 'Nota{1}.leer();'),
    },
    horizonte: 10,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Qué vale `Yo` en `fija.leer()` y en `Nota{1}.leer()`?',
      opciones: ['`Nota` y `Nota`', '`const Nota&` y `Nota`', '`const Nota&` y `Nota&&`'],
      correcta: ([una, otra]) =>
        cual(
          ['Nota Nota', 'const Nota& Nota', 'const Nota& Nota&&'],
          `${enElHueco(una, 'Yo')} ${enElHueco(otra, 'Yo')}`,
        ),
      explicacion: ([una, otra]) =>
        `${codigo(`Yo = ${enElHueco(una, 'Yo')}`)} y ${codigo(`Yo = ${enElHueco(otra, 'Yo')}`)}. Es la regla de \`T&&\`, aplicada al objeto. Antes de C++23 había que escribir el mismo método hasta cuatro veces, con \`&\`, \`const &\`, \`&&\` y \`const &&\` detrás de los paréntesis. Ahora basta una plantilla.`,
    },
    fotogramas: [0, 1, 2, 4],
  },
  {
    id: 'libre',
    titulo: 'Tu plantilla',
    invitacion:
      'Escribe arriba una plantilla y unas variables, y abajo una llamada, una línea con `auto` o un objeto de una plantilla de clase.',
    configuracion: encajar(
      'template <class T, class... Resto> void f(const T& primero, Resto&&... demas);\nextern int i;\nextern const double d;',
      'f("hola", i, d, 3);',
    ),
    horizonte: 40,
    fotogramas: [0, 3, 6, 9],
  },
];
