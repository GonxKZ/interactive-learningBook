import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Estado } from './estado.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Suceso } from './motor.ts';
import { sangrar } from './programa.ts';

const enMain = (...lineas: readonly string[]): string => sangrar(['fn main() {', ...lineas, '}'].join('\n'));
const SOL = 'let a = String::from("sol");';
const MAR = 'let b = String::from("mar");';

export const DOS_VARIABLES = enMain(SOL, MAR);
const UNA_LLAMADA = sangrar(`fn elegir(_uno: String, otro: String) -> String {
otro
}
${enMain(SOL, MAR, 'let c = elegir(a, b);', 'println!("{}", c);')}`);
const TAPAR = enMain(SOL, 'let a = String::from("mar");', 'println!("{}", a);');
const ASIGNAR = enMain('let mut a = String::from("sol");', 'a = String::from("mar");', 'println!("{}", a);');
const UNA_RAMA = enMain('let n = 3;', SOL, 'if n > 2 {', 'drop(a);', '}', MAR);
const YA_NO_TIENE = enMain(SOL, 'let b = a;', 'println!("{}", a);');

/** Los textos que se destruyen, en su orden. */
const destruidos = ({ ejecucion, dados }: Estado): readonly string[] =>
  ejecucion.pasos
    .slice(0, dados)
    .flatMap(({ hechos }) => hechos)
    .flatMap((hecho) => (hecho.que === 'destruye' ? [hecho.valor.dice.replaceAll('"', '')] : []));

/** La línea en la que se destruye un texto. */
const dondeSeDestruye = ({ ejecucion, dados }: Estado, texto: string): number =>
  ejecucion.pasos
    .slice(0, dados)
    .find(({ hechos }) =>
      hechos.some((hecho) => hecho.que === 'destruye' && hecho.valor.dice === `"${texto}"`),
    )?.linea ?? 0;

export const mesaDeLosDuenos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-dueno-y-movimientos',
    titulo: 'De quién es cada valor',
    resumen:
      'Ejecuta un programa de Rust línea a línea y mira qué variable es la dueña de cada valor, cuándo pasa a otra y en qué línea se destruye.',
    representa: [
      'Que asignar, entregar a una función o devolver mueve el valor, y que la variable de la que sale se queda vacía.',
      'Que al cerrarse un bloque se destruye lo que aún tienen sus variables, empezando por la última que se declaró.',
      'Que un programa que lee una variable vacía no compila.',
    ],
    omite: [
      'De Rust se entiende una parte: números, textos, vectores, cajas, estructuras, referencias y funciones sin genéricos.',
      'Un programa que no compila no llega a ejecutarse. Aquí se sigue hasta la línea que lo impide, para ver cómo se ha llegado a ella.',
      'La memoria que se reserva y se devuelve no se dibuja. Destruir un `String` es devolver la suya.',
    ],
    fuentes: [
      { recurso: '10-2026-the-rust-programming-language-print', lugar: '«What Is Ownership?»' },
      { recurso: '10-2026-rust-std-drop', lugar: '«Drop order»' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'dos-variables',
      titulo: 'Dos variables y una llave',
      invitacion:
        'Dos textos, cada uno con su dueña. Al llegar a la llave no queda nadie que los necesite. Toca una línea para moverla, quitarla o poner otra debajo.',
      configuracion: { codigo: DOS_VARIABLES },
      horizonte: 40,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuál se destruye antes al cerrarse la llave?',
        opciones: [
          'El texto de `a`, que se creó antes',
          'El texto de `b`, que se creó después',
          'Los dos a la vez',
        ],
        correcta: ([{ estado }]) =>
          destruidos(estado)[0] === 'sol' ? 0 : destruidos(estado)[0] === 'mar' ? 1 : 2,
        explicacion: ([{ estado }]) =>
          `Primero \`"${destruidos(estado)[0] ?? ''}"\` y después \`"${destruidos(estado)[1] ?? ''}"\`. Se va al revés de como se declararon, porque lo que se declara después puede necesitar lo de antes y al contrario no.`,
      },
      fotogramas: [0, 2, 3, 4],
    },
    {
      id: 'entrar-y-salir',
      titulo: 'Entra en una función y vuelve',
      invitacion:
        'Las dos variables entregan su texto a una función, y la función solo devuelve uno. Fíjate en cuál se destruye dentro y en quién se queda con el otro.',
      configuracion: { codigo: UNA_LLAMADA },
      horizonte: 40,
      fotogramas: [2, 3, 5, 8],
    },
    {
      id: 'tapar-y-asignar',
      titulo: 'Otra `a` o la misma',
      invitacion:
        'Un segundo `let a` crea otra variable y tapa la primera. Una asignación le da otro valor a la misma. En las dos se leerá `"mar"`.',
      configuracion: { codigo: TAPAR },
      comparar: { rotulos: ['Con otro `let`', 'Asignando'], configuracion: { codigo: ASIGNAR } },
      horizonte: 40,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿En cuál de las dos se destruye antes `"sol"`?',
        opciones: [
          'En la primera, en cuanto lo tapan',
          'En la segunda, al asignar',
          'En las dos, en la llave',
        ],
        correcta: ([tapada, asignada]) =>
          destruidos(tapada.estado)[0] === 'sol' ? 0 : destruidos(asignada.estado)[0] === 'sol' ? 1 : 2,
        explicacion: ([tapada, asignada]) =>
          `Al asignar, el valor viejo se queda sin dueña y se destruye en esa misma línea, la ${dondeSeDestruye(asignada.estado, 'sol')}. Tapar no le quita nada a nadie: la primera \`a\` sigue teniendo su texto, aunque ya no haya un nombre para leerlo, y lo destruye en la llave, que es la línea ${dondeSeDestruye(tapada.estado, 'sol')}.`,
      },
      fotogramas: [0, 1, 2, 5],
    },
    {
      id: 'en-una-rama',
      titulo: 'Solo por un camino',
      invitacion:
        'El texto se entrega dentro de un `if`. Con `n` a 3 se entra. Cambia el 3 por un 1 en el programa y mira quién lo destruye entonces.',
      configuracion: { codigo: UNA_RAMA },
      horizonte: 40,
      fotogramas: [1, 2, 4, 6],
    },
    {
      id: 'leer-lo-que-se-fue',
      titulo: 'Leer una variable vacía',
      invitacion:
        'El texto pasa a `b`, y la línea siguiente quiere leer `a`. Al compilador le basta con eso para no hacer el programa.',
      configuracion: { codigo: YA_NO_TIENE },
      horizonte: 40,
      fotogramas: [0, 1, 2, 3],
    },
  ],
};

export default registrar(mesaDeLosDuenos);
