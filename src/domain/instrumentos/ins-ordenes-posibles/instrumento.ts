import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Finales, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { motor } from './motor.ts';
import { salidaDe } from './ordenes.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

const loQueSale = ({ estado }: Final<Estado>): string => salidaDe(estado) ?? 'nada';
/** Las respuestas distintas de todos los finales. */
const respuestas = (finales: Finales<Estado>): readonly string[] =>
  [...new Set(finales.map(loQueSale))].toSorted();

/** Si en alguna historia se ha llamado a `g` sin pedir el `A`, con él sin dueño y con él ya guardado. */
const cuandoSeLlamaAG = (finales: Finales<Estado>): readonly [boolean, boolean, boolean] => {
  const hay = (pedido: boolean, entregado: boolean): boolean =>
    finales.some(
      ({ estado: { hechas } }) =>
        hechas.includes('pedir') === pedido && hechas.includes('entregar') === entregado,
    );
  return [hay(false, false), hay(true, false), hay(true, true)];
};

const INCREMENTOS = ['«2 3»', '«3 2»', '«3 3»'] as const;
const CASILLA = ['Un 0', 'Un 1'] as const;

export const mesaDeOrdenes: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-ordenes-posibles',
    titulo: 'Los órdenes que permite la norma',
    resumen:
      'Una línea de C++ partida en los trozos que se evalúan. En cada paso eliges cuál va, entre los que podrían ir, y ves qué respuestas siguen siendo posibles.',
    representa: [
      'A quién tiene que esperar cada trozo de la línea, en C++14 y desde C++17.',
      'Que una llamada a una función no se mezcla con nada de fuera.',
      'Que desde C++17 cada argumento se evalúa entero antes de empezar otro.',
    ],
    omite: [
      'Por qué cada compilador elige el orden que elige. De los dos se enseña lo que dieron al probarlos, sin optimizar.',
      'Lo que pasa de verdad cuando el comportamiento es indefinido. Aquí se sigue contando, y un programa puede hacer cualquier otra cosa.',
      'Las evaluaciones que se hacen a la vez en instrucciones distintas. El modelo las pone una detrás de otra.',
    ],
    fuentes: [
      { recurso: NORMA, lugar: '§6.9.1, párrs. 7 a 11' },
      { recurso: NORMA, lugar: '§7.6.1.3, párrs. 7 y 8' },
      { recurso: '07-paper-2016-sutter-p0145r3-eval-order', lugar: 'pp. 3 y 4' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'dos-incrementos',
      titulo: 'Dos incrementos en una llamada',
      invitacion:
        '`i` vale 1 y la línea es `ver(++i, ++i);`. Cada argumento son dos trozos, sumar 1 y copiar lo que valga. Elige cuál va en cada paso y busca todas las respuestas.',
      configuracion: { expresion: 'dos-incrementos', edicion: 'cpp17' },
      comparar: {
        rotulos: ['C++17', 'C++14'],
        configuracion: { expresion: 'dos-incrementos', edicion: 'cpp14' },
      },
      horizonte: 5,
      prediccion: {
        segun: 'todas-las-historias',
        pregunta: '¿Cuál de estas respuestas no permite la norma desde C++17?',
        opciones: INCREMENTOS,
        correcta: (finales) => {
          const salen = respuestas(finales);
          return INCREMENTOS.findIndex((opcion) => !salen.includes(opcion.slice(1, -1)));
        },
        explicacion: (finales) =>
          `Pueden salir ${respuestas(finales)
            .map((una) => `«${una}»`)
            .join(
              ' y ',
            )}. Para que los dos parámetros valgan 3 hay que sumar dos veces antes de copiar ninguno, y eso es mezclar los dos argumentos. Hasta C++14 se podía, y además el comportamiento era indefinido.`,
      },
      fotogramas: [0, 1, 2, 3, 5],
    },
    {
      id: 'dos-recursos',
      titulo: 'Un objeto sin dueño',
      invitacion:
        '`g` lanza una excepción. Si cuando la lanza hay un `A` que nadie ha guardado todavía, se pierde. Busca un orden en el que pase.',
      configuracion: { expresion: 'dos-recursos', edicion: 'cpp17' },
      comparar: {
        rotulos: ['C++17', 'C++14'],
        configuracion: { expresion: 'dos-recursos', edicion: 'cpp14' },
      },
      horizonte: 3,
      prediccion: {
        segun: 'todas-las-historias',
        pregunta: '¿Cuándo se puede llamar a `g` desde C++17?',
        opciones: [
          'Solo antes de pedir el `A`',
          'Solo cuando el `A` ya tiene dueño',
          'Antes de pedirlo o cuando ya tiene dueño',
          'En cualquier momento',
        ],
        correcta: (finales) => {
          const [antes, enMedio, despues] = cuandoSeLlamaAG(finales);
          if (enMedio) return 3;
          return antes && despues ? 2 : antes ? 0 : 1;
        },
        explicacion: (finales) =>
          `El primer argumento va entero, así que quedan ${finales.length === 2 ? 'dos momentos' : `${finales.length} momentos`}, antes de empezarlo y después de acabarlo. En C++14 también se podía en medio, con el \`new\` hecho y el \`unique_ptr\` sin hacer, y ese \`A\` no lo liberaba nadie.`,
      },
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'puntos-y-premio',
      titulo: 'Leer y llamar',
      invitacion:
        '`puntos` vale 1. La función `premio` lo pone a 10 y devuelve 100. Los dos lados del `+` pueden ir en cualquier orden, y la suma, siempre después.',
      configuracion: { expresion: 'puntos', edicion: 'cpp17' },
      horizonte: 3,
      prediccion: {
        segun: 'todas-las-historias',
        pregunta: '¿Cuántas respuestas distintas permite la norma?',
        opciones: ['Una', 'Dos', 'Tres', 'Cualquiera'],
        correcta: (finales) => respuestas(finales).length - 1,
        explicacion: (finales) =>
          `Son ${respuestas(finales).length}, ${respuestas(finales).join(' y ')}. No hay más, porque la llamada va entera, antes o después de leer \`puntos\`. Clang da una y GCC la otra.`,
      },
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'una-casilla',
      titulo: 'Contar o crear',
      invitacion:
        'El mapa empieza vacío. El lado izquierdo crea la casilla 0 y el derecho cuenta cuántas hay. Mira quién va antes en cada edición.',
      configuracion: { expresion: 'casilla', edicion: 'cpp17' },
      comparar: {
        rotulos: ['C++17', 'C++14'],
        configuracion: { expresion: 'casilla', edicion: 'cpp14' },
      },
      horizonte: 3,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Qué se guarda en la casilla con C++17?',
        opciones: CASILLA,
        correcta: ([final]) => (loQueSale(final) === '{0: 0}' ? 0 : 1),
        explicacion: ([final]) =>
          `Queda \`${loQueSale(final)}\`. En una asignación, el lado derecho acaba antes de empezar el izquierdo, así que se cuenta con el mapa todavía vacío. En C++14 podía ir antes el otro lado, y entonces se guarda un 1.`,
      },
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'dos-llamadas',
      titulo: 'Tu propia línea',
      invitacion:
        'Elige qué une las dos llamadas, qué devuelven y con qué edición se compila. Cada función escribe su letra. Al final de la línea se ve qué dio cada compilador.',
      configuracion: { expresion: 'suma-numeros', edicion: 'cpp17' },
      horizonte: 3,
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'tres-llamadas',
      titulo: 'El árbol y el orden',
      invitacion:
        'Cada función escribe su letra y devuelve un entero. El producto necesita los valores de `b` y `c`, y nadie ha dicho que haya que llamarlas antes que a `a`.',
      configuracion: { expresion: 'tres-llamadas', edicion: 'cpp17' },
      horizonte: 5,
      prediccion: {
        segun: 'todas-las-historias',
        pregunta: '¿Cuántas maneras hay de que salgan las tres letras?',
        opciones: ['1', '2', '4', '6'],
        correcta: (finales) => ['1', '2', '4', '6'].indexOf(String(respuestas(finales).length)),
        explicacion: (finales) =>
          `Hay ${respuestas(finales).length}, todas las que se pueden formar con tres letras. La cuenta da siempre 14. El árbol dice qué se multiplica y qué se suma, y no a quién se llama primero.`,
      },
      fotogramas: [0, 1, 2, 3, 4, 5],
    },
  ],
};

export default registrar(mesaDeOrdenes);
