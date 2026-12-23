/** Las situaciones preparadas de la mesa. Cada una deja descubrir una cosa. */
import type { Escenario, Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { textoDe } from '../comun/frase.ts';
import { bytesDe, escribirTipo } from '../comun/tipos.ts';
import type { Tipo } from '../comun/tipos.ts';
import { objetosDelTexto } from './asignar.ts';
import { textoEscrito } from './escribir.ts';
import { estudiar, ultimoNombre } from './estudio.ts';
import type { NombreEstudiado } from './estudio.ts';
import { falloDe, materiaDe } from './leer.ts';
import type { Accion, Configuracion, Estado } from './modelo.ts';
import { codigo } from './modelo.ts';
import { piezasQuitables } from './quitar.ts';

export type Escena = Escenario<Configuracion, Estado, Accion>;

/** Lo que declara el texto del estado final. En la actividad de escribir, el texto es el que ha salido. */
function nombresDe({ estado }: Final<Estado>): readonly NombreEstudiado[] {
  const texto = estado.actividad === 'escribir' ? `extern ${textoEscrito(estado)}` : estado.texto;
  return estudiar(texto, estado.actividad === 'escribir' ? 'cpp' : estado.lenguaje).nombres;
}

const tipoDe = ({ declarado }: NombreEstudiado): Tipo | null => declarado.lectura.tipo;
const escrito = (tipo: Tipo | null): string => (tipo === null ? 'ninguno' : codigo(escribirTipo(tipo)));
const ultimo = (final: Final<Estado>): Tipo | null => nombresDe(final).at(-1)?.declarado.lectura.tipo ?? null;
const bytesDelUltimo = (final: Final<Estado>): number => {
  const tipo = ultimo(final);
  return tipo === null ? 0 : (bytesDe(tipo) ?? 0);
};

/** Capas de cada nombre que son de una clase: cuántos de ellos son punteros, o arrays. */
const cuantosSon = (final: Final<Estado>, clase: Tipo['clase']): number =>
  nombresDe(final).filter((nombre) => tipoDe(nombre)?.clase === clase).length;

const lasDos = (uno: boolean, otro: boolean): number => (uno && otro ? 2 : uno ? 0 : otro ? 1 : 3);

export const escenas: readonly [Escena, ...Escena[]] = [
  {
    id: 'puntero-y-nombre',
    titulo: 'De quién es el asterisco',
    invitacion:
      'Deja que el analizador lea `int *p;` paso a paso. Fíjate en el momento en que lee el `*` y en el momento en que lo usa.',
    configuracion: { actividad: 'analizar', lenguaje: 'cpp', texto: 'int *p;' },
    comparar: {
      rotulos: ['Pegado al nombre', 'Pegado al tipo'],
      configuracion: { actividad: 'analizar', lenguaje: 'cpp', texto: 'int* p;' },
    },
    horizonte: 12,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cambia algo para el compilador si se escribe `int* p;` y no `int *p;`?',
      opciones: [
        'Sí: con el `*` pegado a `int`, el tipo base es `int*`',
        'No: el árbol y el tipo son los mismos',
      ],
      correcta: ([uno, otro]) => (escrito(ultimo(uno)) === escrito(ultimo(otro)) ? 1 : 0),
      explicacion: ([uno, otro]) =>
        `En las dos sale ${escrito(ultimo(uno))}${escrito(ultimo(uno)) === escrito(ultimo(otro)) ? '' : ` y ${escrito(ultimo(otro))}`}. El analizador trabaja con símbolos, y los espacios ya no están cuando empieza. Quien escribe \`int* p\` quiere decir que \`p\` es un puntero, y acierta, pero el \`*\` sigue siendo del declarador: se nota en cuanto hay un segundo nombre.`,
    },
    fotogramas: [0, 2, 4, 6],
  },
  {
    id: 'tres-punteros-o-tres-arrays',
    titulo: 'Tres nombres detrás de un asterisco',
    invitacion:
      'Una declaración con tres nombres. Mira qué hereda cada uno del anterior cuando el analizador pasa una coma.',
    configuracion: { actividad: 'analizar', lenguaje: 'cpp', texto: 'int* a, b, c;' },
    comparar: {
      rotulos: ['Con un asterisco', 'Con unos corchetes'],
      configuracion: { actividad: 'analizar', lenguaje: 'cpp', texto: 'int a[3], b, c;' },
    },
    horizonte: 20,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuántos punteros declara `int* a, b, c;` y cuántos arrays declara `int a[3], b, c;`?',
      opciones: ['Tres punteros y tres arrays', 'Tres punteros y un array', 'Un puntero y un array'],
      correcta: ([punteros, arrays]) => {
        const deCada = [cuantosSon(punteros, 'puntero'), cuantosSon(arrays, 'array')];
        return deCada[0] === 3 ? (deCada[1] === 3 ? 0 : 1) : 2;
      },
      explicacion: ([punteros, arrays]) =>
        `${nombresDe(punteros)
          .map(({ frase }) => textoDe(frase))
          .join('; ')}. En la otra, ${nombresDe(arrays)
          .map(({ frase }) => textoDe(frase))
          .join(
            '; ',
          )}. Nadie espera que los corchetes de \`a[3]\` alcancen a \`b\`, y con el \`*\` pasa lo mismo: cada nombre lleva su propio declarador y del resto solo comparte el tipo base (\`[dcl.decl.general]\` ¶3).`,
    },
    fotogramas: [0, 5, 8, 12],
  },
  {
    id: 'asterisco-segun-el-nombre',
    titulo: 'La misma línea, dos significados',
    invitacion:
      'La última línea es `T * x;` en los dos programas. Mira qué hace con ella el analizador según lo que haya leído antes.',
    configuracion: { actividad: 'analizar', lenguaje: 'cpp', texto: 'using T = int;\nT * x;' },
    comparar: {
      rotulos: ['`T` es un tipo', '`T` es una variable'],
      configuracion: { actividad: 'analizar', lenguaje: 'cpp', texto: 'int T = 2, x = 3;\nT * x;' },
    },
    horizonte: 20,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿En cuál de los dos programas declara algo la línea `T * x;`?',
      opciones: ['Solo cuando `T` es un tipo', 'Solo cuando `T` es una variable', 'En los dos', 'En ninguno'],
      correcta: ([tipo, variable]) => lasDos(ultimaDeclara(tipo), ultimaDeclara(variable)),
      explicacion: ([tipo, variable]) =>
        `Con \`T\` como alias, ${ultimaDeclara(tipo) ? `la línea declara \`x\`, de tipo ${escrito(ultimo(tipo))}` : 'la línea no declara nada'}. Con \`T\` como variable, ${ultimaDeclara(variable) ? 'también declara algo' : 'es una multiplicación cuyo resultado se tira'}. Los símbolos son los mismos, así que mirarlos no basta: el compilador tiene que recordar qué nombra cada identificador mientras lee.`,
    },
    fotogramas: [0, 5, 8, 11],
  },
  {
    id: 'el-parentesis-que-lo-cambia-todo',
    titulo: 'Con paréntesis y sin ellos',
    invitacion: 'Lee las dos declaraciones del nombre hacia fuera. Solo se diferencian en unos paréntesis.',
    configuracion: { actividad: 'leer', lenguaje: 'cpp', recetas: false, texto: 'extern int *a[3];' },
    comparar: {
      rotulos: ['Sin paréntesis', 'Con paréntesis'],
      configuracion: { actividad: 'leer', lenguaje: 'cpp', recetas: false, texto: 'extern int (*a)[3];' },
    },
    horizonte: 6,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuántos bytes ocupa `a` en `int *a[3]` y cuántos en `int (*a)[3]`, en x86-64?',
      opciones: ['24 y 24', '24 y 8', '12 y 8', '8 y 24'],
      correcta: ([sin, con]) =>
        ['24 y 24', '24 y 8', '12 y 8', '8 y 24'].indexOf(`${bytesDelUltimo(sin)} y ${bytesDelUltimo(con)}`),
      explicacion: ([sin, con]) =>
        `Sin paréntesis, ${fraseUltima(sin)}: ${bytesDelUltimo(sin)} bytes. Con ellos, ${fraseUltima(con)}: ${bytesDelUltimo(con)} bytes, los de una dirección. Los corchetes se pegan al nombre antes que el \`*\`, y los paréntesis están para que el \`*\` llegue primero.`,
    },
    fotogramas: [0, 1, 2, 3],
  },
  {
    id: 'del-nombre-hacia-fuera',
    titulo: 'Del nombre hacia fuera',
    invitacion:
      'Busca el nombre y elige qué pieza se lee después, y después, hasta llegar a `const int`. Si te adelantas, la mesa te dice qué regla te lo impide.',
    configuracion: {
      actividad: 'leer',
      lenguaje: 'cpp',
      recetas: false,
      texto: 'int const *(*crear(int))(double);',
    },
    horizonte: 8,
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿Qué es `crear`?',
      opciones: ['Un puntero a una función', 'Una función', 'Un puntero a `const int`'],
      correcta: ([final]) => ['puntero', 'funcion'].indexOf(ultimo(final)?.clase ?? ''),
      explicacion: ([final]) =>
        `Pegado al nombre está \`(int)\`, y a la derecha se lee antes que a la izquierda. ${mayuscula(fraseUltima(final))}. El \`*\` que parece ir con \`crear\` se lee después de sus parámetros.`,
    },
    fotogramas: [0, 1, 3, 5],
  },
  {
    id: 'una-funcion-que-devuelve-un-puntero-a-funcion',
    titulo: 'La firma de `signal`',
    invitacion:
      'Así declara la biblioteca de C la función `signal`. Léela del nombre hacia fuera y después mira la misma con un alias.',
    configuracion: {
      actividad: 'analizar',
      lenguaje: 'cpp',
      texto: 'void (*signal(int sig, void (*func)(int)))(int);',
    },
    comparar: {
      rotulos: ['Como está en C', 'Con un alias'],
      configuracion: {
        actividad: 'analizar',
        lenguaje: 'cpp',
        texto: 'using Manejador = void (*)(int);\nManejador signal(int sig, Manejador func);',
      },
    },
    horizonte: 40,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Qué devuelve `signal`?',
      opciones: ['Nada: lo primero que pone es `void`', 'Un `int`', 'Un puntero a una función'],
      correcta: ([final]) =>
        ['fundamental', '', 'puntero'].indexOf(loQueDevuelve(final)?.clase ?? 'fundamental'),
      explicacion: ([sinAlias, conAlias]) =>
        `Devuelve ${escrito(loQueDevuelve(sinAlias))}. El \`void\` del principio es lo que devuelve la función a la que apunta ese puntero. Con el alias la línea se lee de un vistazo y el tipo de \`signal\` ${escrito(ultimo(sinAlias)) === escrito(ultimo(conAlias)) ? 'es exactamente el mismo' : `pasa a ser ${escrito(ultimo(conAlias))}`}.`,
    },
    fotogramas: [0, 4, 17, 24],
  },
  {
    id: 'const-a-que-lado',
    titulo: 'Tres sitios para un `const`',
    invitacion: 'El mismo `const` en tres sitios. Lee las tres líneas y compara los tipos que salen.',
    configuracion: {
      actividad: 'analizar',
      lenguaje: 'cpp',
      texto: 'extern const int *p;\nextern int const *q;\nextern int *const r;',
    },
    horizonte: 40,
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿Cuál de los tres nombres es de un tipo distinto de los otros dos?',
      opciones: ['`p`', '`q`', '`r`', 'Ninguno: los tres son iguales'],
      correcta: ([final]) => {
        const [p, q, r] = nombresDe(final).map((nombre) => escrito(tipoDe(nombre)));
        if (p === q && q === r) return 3;
        return p === q ? 2 : p === r ? 1 : 0;
      },
      explicacion: ([final]) =>
        `${nombresDe(final)
          .map((nombre) => `\`${nombre.declarado.nombre}\` es ${escrito(tipoDe(nombre))}`)
          .join(
            ', ',
          )}. Entre los especificadores, el \`const\` califica al \`int\` y da igual a qué lado esté. Detrás del \`*\` califica al puntero: ese ya no puede apuntar a otro sitio, pero deja cambiar el \`int\`.`,
    },
    fotogramas: [0, 7, 15, 23],
  },
  {
    id: 'que-capa-es-const',
    titulo: 'Qué candado cierra cada `const`',
    invitacion:
      'Desde `p` se llega a tres objetos. Prueba a escribir en cada uno, y después cambia el `const` de sitio.',
    configuracion: { actividad: 'asignar', lenguaje: 'cpp', texto: 'extern int *const *p;' },
    comparar: {
      rotulos: ['`int *const *p`', '`const int **p`'],
      configuracion: { actividad: 'asignar', lenguaje: 'cpp', texto: 'extern const int **p;' },
    },
    horizonte: 6,
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿Qué línea deja de compilar con `int *const *p`?',
      opciones: ['`p = …;`', '`*p = …;`', '`**p = …;`'],
      correcta: ([final]) => cerrados(final)[0] ?? -1,
      explicacion: ([final]) => {
        const objetos = objetosDelFinal(final);
        const cerrado = objetos.find((uno) => uno.cerrado !== null);
        return `${codigo(cerrado?.expresion ?? 'p')} es ${escrito(cerrado?.tipo ?? null)}, y ahí está el \`const\`. Cada \`*\` lleva a un objeto distinto, y un \`const\` cierra solo uno. Al leer «puntero constante» se piensa en \`p\`, que es el nombre que se ve, y aquí el que no puede cambiar es el siguiente.`;
      },
    },
    fotogramas: [0, 1, 2, 3],
  },
  {
    id: 'donde-falla-de-derecha-a-izquierda',
    titulo: 'La receta de derecha a izquierda',
    invitacion:
      'Hay quien enseña a leer las declaraciones de derecha a izquierda. Aplícala junto al método del compilador en estas dos líneas.',
    configuracion: { actividad: 'leer', lenguaje: 'cpp', recetas: true, texto: 'extern int *a[3];' },
    comparar: {
      rotulos: ['`int *a[3]`', '`int (*a)[3]`'],
      configuracion: { actividad: 'leer', lenguaje: 'cpp', recetas: true, texto: 'extern int (*a)[3];' },
    },
    horizonte: 6,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿En cuál de las dos líneas acierta la receta de derecha a izquierda?',
      opciones: ['Solo en `int *a[3]`', 'Solo en `int (*a)[3]`', 'En las dos', 'En ninguna'],
      correcta: ([sin, con]) =>
        lasDos(acierta('derecha-a-izquierda', sin), acierta('derecha-a-izquierda', con)),
      explicacion: ([sin, con]) =>
        `En la primera ${acierta('derecha-a-izquierda', sin) ? 'dice lo mismo que el compilador' : 'se equivoca'}. En la segunda ${acierta('derecha-a-izquierda', con) ? 'también acierta' : 'se salta los paréntesis y lee los corchetes antes que el `*`, así que da la misma frase para dos tipos distintos'}. De derecha a izquierda también se lee antes el corchete que está más lejos del nombre, así que la receta falla otra vez en \`int m[2][3]\`. En las declaraciones más corrientes no hay ni paréntesis que agrupen ni dos corchetes seguidos, y por eso parece que funciona.`,
    },
    fotogramas: [0, 1, 2, 3],
  },
  {
    id: 'donde-falla-la-espiral',
    titulo: 'La receta de la espiral',
    invitacion:
      'La espiral da vueltas alrededor del nombre: derecha, izquierda, derecha. Mira dónde se separa del compilador cuando hay dos corchetes seguidos.',
    configuracion: { actividad: 'leer', lenguaje: 'cpp', recetas: true, texto: 'extern int *m[2];' },
    comparar: {
      rotulos: ['Una dimensión', 'Dos dimensiones'],
      configuracion: { actividad: 'leer', lenguaje: 'cpp', recetas: true, texto: 'extern int *m[2][3];' },
    },
    horizonte: 6,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿En cuál de las dos líneas acierta la espiral?',
      opciones: ['Solo en `int *m[2]`', 'Solo en `int *m[2][3]`', 'En las dos', 'En ninguna'],
      correcta: ([una, dos]) => lasDos(acierta('espiral', una), acierta('espiral', dos)),
      explicacion: ([una, dos]) =>
        `Con una dimensión ${acierta('espiral', una) ? 'coincide con el compilador' : 'se equivoca'}. Con dos, ${acierta('espiral', dos) ? 'también' : 'después de `[2]` gira a la izquierda y lee el `*`, cuando aún quedaba `[3]` pegado al nombre'}. Para el compilador, ${fraseUltima(dos)}, y ocupa ${bytesDelUltimo(dos)} bytes. La espiral diría «un array de 2 punteros a arrays de 3 \`int\`», que ocuparía 16.`,
    },
    fotogramas: [0, 1, 2, 3],
  },
  {
    id: 'de-la-frase-al-codigo',
    titulo: 'De la frase al código',
    invitacion:
      'Escribe la declaración que dice la frase, una capa cada vez y empezando por la que va pegada al nombre. Prueba también a encadenar algo imposible.',
    configuracion: {
      actividad: 'escribir',
      nombre: 'p',
      pedido: {
        capas: [
          { clase: 'puntero', cv: [] },
          { clase: 'array', limite: 3 },
        ],
        base: 'int',
      },
    },
    comparar: {
      rotulos: ['Un puntero a un array', 'Un array de punteros'],
      configuracion: {
        actividad: 'escribir',
        nombre: 'p',
        pedido: {
          capas: [
            { clase: 'array', limite: 3 },
            { clase: 'puntero', cv: [] },
          ],
          base: 'int',
        },
      },
    },
    horizonte: 6,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuál de las dos frases necesita paréntesis al escribirla?',
      opciones: ['La del puntero a un array', 'La del array de punteros', 'Las dos', 'Ninguna'],
      correcta: ([puntero, array]) => lasDos(llevaParentesis(puntero), llevaParentesis(array)),
      explicacion: ([puntero, array]) =>
        `Una sale ${codigo(textoFinal(puntero))} y la otra, ${codigo(textoFinal(array))}. Hacen falta cuando después de un puntero viene un array o una función: \`[3]\` se pega al nombre con más fuerza que \`*\`, y sin paréntesis la frase se daría la vuelta.`,
    },
    fotogramas: [0, 1, 2, 3],
  },
  {
    id: 'puntero-a-miembro',
    titulo: 'Punteros que no guardan una dirección',
    invitacion:
      'Dos punteros a miembros de `S`: uno a un dato y otro a una función. Mira qué ocupa cada uno cuando su tipo esté completo.',
    configuracion: {
      actividad: 'analizar',
      lenguaje: 'cpp',
      texto:
        'struct S { int n; int leer(double) const; };\nint S::*dato = &S::n;\nint (S::*metodo)(double) const = &S::leer;',
    },
    horizonte: 60,
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿Cuántos bytes ocupan `dato` y `metodo` en x86-64 con Linux?',
      opciones: ['4 y 8', '8 y 8', '8 y 16'],
      correcta: ([final]) => ['4 y 8', '8 y 8', '8 y 16'].indexOf(bytesDeLosDosUltimos(final).join(' y ')),
      explicacion: ([final]) => {
        const [dato = 0, metodo = 0] = bytesDeLosDosUltimos(final);
        return `Ocupan ${dato} y ${metodo}. \`dato\` guarda a qué distancia del principio de un \`S\` está \`n\`, y por eso no vale nada sin un objeto: se usa como \`s.*dato\`. \`metodo\` guarda dos cosas, la función y cuánto hay que mover \`this\` antes de llamarla, porque con herencia múltiple el objeto puede empezar en otro sitio.`;
      },
    },
    fotogramas: [0, 14, 24, 38],
  },
  {
    id: 'que-entra-en-el-tipo',
    titulo: 'Qué entra en el tipo de una función',
    invitacion:
      'Quita piezas de esta declaración, una cada vez, y mira cuáles cambian el tipo. Antes de cada una, di qué va a pasar.',
    configuracion: {
      actividad: 'quitar',
      lenguaje: 'cpp',
      texto: 'static int f(const int a, const char *b, double c = 1.5) noexcept;',
    },
    horizonte: 12,
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿Cuál de estas cuatro piezas cambia el tipo de `f` al quitarla?',
      opciones: [
        '`static`',
        'El `const` de `const int a`',
        'El `const` de `const char *b`',
        'El valor por omisión `= 1.5`',
      ],
      correcta: ([final]) => {
        const cambian = piezasDelFinal(final);
        return ['static', 'const int a', 'const char *b', '= 1.5'].findIndex((trozo) =>
          cambian.some(({ cambia, desde }) => cambia && desde === textoFinal(final).indexOf(trozo)),
        );
      },
      explicacion: ([final]) => {
        const cambian = piezasDelFinal(final).filter(({ cambia }) => cambia);
        return `Entran en el tipo ${cambian.length} de las ${piezasDelFinal(final).length} piezas que se pueden quitar. El \`const\` de \`a\` califica a la copia que recibe la función, y a quien llama le da igual: la norma lo borra al formar el tipo (\`[dcl.fct]\` ¶5). El de \`b\` habla de los caracteres de quien llama, y ese sí cuenta. Desde C++17 también entra \`noexcept\`.`;
      },
    },
    fotogramas: [0, 2, 4, 7],
  },
  {
    id: 'la-misma-doble-ampersand',
    titulo: 'Dos `T&&` que no significan lo mismo',
    invitacion:
      'La función recibe `T&& x` en los dos programas. Cambia de sitio la palabra `template` y lee la frase que sale.',
    configuracion: {
      actividad: 'analizar',
      lenguaje: 'cpp',
      texto: 'struct Caja { template <class T> void meter(T&& x); };',
    },
    comparar: {
      rotulos: ['La función es la plantilla', 'La clase es la plantilla'],
      configuracion: {
        actividad: 'analizar',
        lenguaje: 'cpp',
        texto: 'template <class T> struct Caja { void meter(T&& x); };',
      },
    },
    horizonte: 40,
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿En cuál de los dos programas acepta `meter` tanto un lvalue como un rvalue?',
      opciones: [
        'Solo cuando la función es la plantilla',
        'Solo cuando la clase es la plantilla',
        'En los dos',
        'En ninguno',
      ],
      correcta: ([funcion, clase]) => lasDos(reenvia(funcion), reenvia(clase)),
      explicacion: ([funcion, clase]) =>
        `En la primera, ${fraseUltima(funcion)}. En la segunda, ${fraseUltima(clase)}. Una referencia de reenvío necesita que \`T\` se deduzca en esa misma llamada (\`[temp.deduct.call]\` ¶3). Cuando la plantilla es la clase, \`T\` ya está decidido al crear la \`Caja\`, y \`T&&\` solo admite un rvalue.`,
    },
    fotogramas: [0, 6, 14, 18],
  },
  {
    id: 'libre',
    titulo: 'Cualquier declaración',
    invitacion:
      'Escribe la que quieras, en C o en C++, y elige qué hacer con ella: verla analizar, leerla tú, desmontarla o probar en qué objetos se puede escribir.',
    configuracion: { actividad: 'analizar', lenguaje: 'cpp', texto: 'char *const (*(*tabla[4])(int))[8];' },
    horizonte: 200,
    fotogramas: [0, 6, 12, 17],
  },
];

// ─── Lo que preguntan las escenas ───────────────────────────────────────────────────────────────

const mayuscula = (texto: string): string => texto.replace(/^\p{Ll}/u, (letra) => letra.toUpperCase());

function fraseUltima(final: Final<Estado>): string {
  const nombre = nombresDe(final).at(-1);
  return nombre === undefined ? 'no se declara nada' : textoDe(nombre.frase);
}

function textoFinal({ estado }: Final<Estado>): string {
  return estado.actividad === 'escribir' ? textoEscrito(estado) : estado.texto;
}

const llevaParentesis = (final: Final<Estado>): boolean => textoFinal(final).includes('(');

function ultimaDeclara({ estado }: Final<Estado>): boolean {
  if (estado.actividad === 'escribir') return true;
  return estudiar(estado.texto, estado.lenguaje).analisis.sentencias.at(-1)?.clase === 'declaracion';
}

function loQueDevuelve(final: Final<Estado>): Tipo | null {
  const tipo = ultimo(final);
  return tipo?.clase === 'funcion' ? tipo.devuelve : null;
}

function acierta(receta: 'derecha-a-izquierda' | 'espiral', { estado }: Final<Estado>): boolean {
  const materia = estado.actividad === 'leer' ? materiaDe(estado) : null;
  return materia !== null && falloDe(receta, materia) === null;
}

const objetosDelFinal = ({ estado }: Final<Estado>) =>
  estado.actividad === 'asignar' ? objetosDelTexto(estado.texto, estado.lenguaje) : [];

const cerrados = (final: Final<Estado>): number[] =>
  objetosDelFinal(final).flatMap(({ cerrado }, posicion) => (cerrado === null ? [] : [posicion]));

const bytesDeLosDosUltimos = (final: Final<Estado>): number[] =>
  nombresDe(final)
    .slice(-2)
    .map((nombre) => {
      const tipo = tipoDe(nombre);
      return tipo === null ? 0 : (bytesDe(tipo) ?? 0);
    });

const piezasDelFinal = ({ estado }: Final<Estado>) =>
  estado.actividad === 'escribir' ? [] : piezasQuitables(estudiar(estado.texto, estado.lenguaje));

/** ¿Dice la frase que alguno de sus parámetros es una referencia de reenvío? */
const reenvia = (final: Final<Estado>): boolean => fraseUltima(final).includes('de reenvío');

/** Lo que ha leído el lector hasta ahora sobre el último nombre, para las pruebas. */
export const fraseFinal = (estado: Estado): string => fraseUltima({ estado, terminada: true });

export const nombreFinal = (estado: Estado): NombreEstudiado | null =>
  estado.actividad === 'escribir' ? null : ultimoNombre(estudiar(estado.texto, estado.lenguaje));
