/** Leer con vuelta atrás, con apuntes y sin ellos. La gramática es la del capítulo. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor, ver } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

/** Cuántas veces se ha leído el número de dentro. */
const alLeerElUno = (estado: Estado): number =>
  ver(estado).casillas.find(({ regla, letra }) => regla === 'atomo' && letra === estado.texto.indexOf('1'))
    ?.hecha ?? 0;

export const mesaDelPeg: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-peg-y-memoizacion',
    titulo: 'Volver a leer lo ya leído',
    resumen: 'Un texto leído con una gramática PEG, con apuntes y sin ellos, regla a regla.',
    representa: [
      'Cada casilla es una regla en una letra. Dentro pone cuántas veces se ha hecho y en qué letra se ha quedado.',
      'Las cuentas son las del programa del capítulo, con la misma gramática.',
    ],
    omite: [
      'El árbol que se va haciendo. Aquí solo se cuenta el trabajo.',
      'Lo que ocupa cada apunte en la memoria, y que hay que guardarlos hasta el final.',
      'Las veces que se mira una letra. Se cuentan las reglas, que son lo que se repite.',
    ],
    fuentes: [{ recurso: '06-2004-ford-parsing-expression-grammars', lugar: '§1, pág. 2' }],
  },
  motor,
  escenarios: [
    {
      id: 'parentesis-dentro-de-parentesis',
      titulo: 'Un `1` entre paréntesis',
      invitacion:
        'Las dos leen lo mismo con las mismas reglas. Una apunta lo que da cada regla y la otra no. Mira cuál acaba antes.',
      configuracion: { texto: '(1)', conApuntes: false },
      comparar: {
        rotulos: ['Sin apuntes', 'Con apuntes'],
        configuracion: { texto: '(1)', conApuntes: true },
      },
      preparacion: [],
      horizonte: 210,
      // La primera vuelta, cuando la otra acaba, a la mitad y al final.
      fotogramas: [1, 16, 104, 207],
      prediccion: {
        pregunta: '¿Cuántas veces se lee el `1` sin apuntes?',
        opciones: ['Una', 'Ocho', 'Sesenta y cuatro'],
        segun: 'las-dos-historias',
        correcta: ([sin]) => [1, 8, 64].indexOf(alLeerElUno(sin.estado)),
        explicacion: ([sin, con]) =>
          `Tres reglas leen dos veces lo que tienen debajo, así que el paréntesis se abre ocho veces. Dentro pasa lo mismo, y el \`1\` se lee ${alLeerElUno(sin.estado)} veces. Con apuntes se lee ${alLeerElUno(con.estado) === 1 ? 'una' : `${alLeerElUno(con.estado)} veces`}.`,
      },
    },
  ],
};

export default registrar(mesaDelPeg);
