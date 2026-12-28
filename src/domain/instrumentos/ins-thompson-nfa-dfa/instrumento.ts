import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { leerExpresion } from './expresion.ts';
import type { Expresion } from './expresion.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

/** Una expresión escrita aquí. Si está mal, la mesa no arranca. */
function leida(texto: string): Expresion {
  const una = leerExpresion(texto);
  if ('error' in una) throw new Error(`${texto}: ${una.error}`);
  return una.expresion;
}

const ENTEROS = leida('0|[1-9](_?[0-9])*');

export const mesaDeThompson: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-thompson-nfa-dfa',
    titulo: 'De una expresión a un autómata',
    resumen:
      'Una expresión regular se convierte en un autómata, trozo a trozo. Después se lee un texto con él, y las listas de estados por las que se pasa son los estados de otro autómata, que es una tabla.',
    representa: [
      'La construcción de Thompson, con un trozo por operación, y los estados numerados como en el capítulo.',
      'Que al leer se está en varios estados a la vez, y que las listas distintas son pocas.',
      'Que la tabla del determinista se puede ir rellenando mientras se lee, y lo que ya está no se vuelve a calcular.',
    ],
    omite: [
      'Juntar los estados que no se distinguen. La tabla que sale no es siempre la más pequeña.',
      'Tener varias reglas a la vez, como en un analizador léxico. Aquí hay una expresión sola.',
      'Los `^` de dentro de los corchetes, que serían casi todas las letras que hay.',
    ],
    fuentes: [
      { recurso: '05-1968-thompson-regular-expression-search-algorithm', lugar: 'pp. 419 a 422' },
      { recurso: '06-2010-mogensen-basics-of-compiler-design', lugar: '§2.4 a §2.6' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'de-la-expresion-al-automata',
      titulo: 'Un trozo por operación',
      invitacion:
        'Primero se monta un trozo por cada operación, y los de dentro van antes. Después se lee `12_3`, y se encienden los estados en los que se podría estar.',
      configuracion: { expresion: ENTEROS, texto: '12_3', sinTabla: true },
      horizonte: 60,
      fotogramas: [5, 8, 10, 11, 12, 14],
    },
    {
      id: 'cada-lista-una-fila',
      titulo: 'Cada lista, una fila',
      invitacion:
        'El autómata ya está montado. Se vuelve a leer `12_3`, y cada lista que no había salido se apunta en una fila. Después se rellena lo que falte.',
      configuracion: { expresion: ENTEROS, texto: '12_3' },
      // Los diez trozos.
      preparacion: Array.from({ length: 10 }, () => ({ tipo: 'sigue' as const })),
      horizonte: 60,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántas listas distintas pueden salir con los enteros, por mucho que se lea?',
        opciones: [
          'Cuatro, las que salen con `12_3`',
          'Cinco',
          'Diecisiete, una por cada estado',
          'Cada vez más, según lo largo que sea el texto',
        ],
        correcta: ([{ estado }]) => {
          const cual = [4, 5, 17].indexOf(estado.filas.length);
          return cual === -1 ? 3 : cual;
        },
        explicacion: ([{ estado }]) =>
          `Son ${String(estado.filas.length)}. Con \`12_3\` salen cuatro, y la otra es la de después de un cero, que ya no puede seguir. Todas las casillas de la tabla llevan a una de esas filas o a ningún sitio, así que no puede aparecer otra.`,
      },
      fotogramas: [1, 2, 3, 5, 6, 16],
    },

    {
      id: 'una-a-y-una-letra-detras',
      titulo: 'Una `a` y una letra detrás',
      invitacion:
        'Aquí valen los textos que tienen una `a` en el penúltimo sitio. Prueba a poner otra letra detrás, o escribe tu expresión.',
      configuracion: { expresion: leida('(a|b)*a(a|b)'), texto: 'abab' },
      horizonte: 60,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántos estados tendrá el determinista, si el de Thompson tiene diecisiete?',
        opciones: ['Cuatro', 'Cinco', 'Diecisiete', 'Muchos más'],
        correcta: ([{ estado }]) => {
          const cual = [4, 5, 17].indexOf(estado.filas.length);
          return cual === -1 ? 3 : cual;
        },
        explicacion: ([{ estado }]) =>
          `Son ${String(estado.filas.length)}, uno por cada lista que puede salir. Cuatro son las cuatro maneras de acabar, \`aa\`, \`ab\`, \`ba\` y \`bb\`. El quinto es el principio, antes de leer nada.`,
      },
      fotogramas: [0, 9, 10, 12, 14, 19],
    },
  ],
};

export default registrar(mesaDeThompson);
