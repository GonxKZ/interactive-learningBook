/** Las escenas de la mesa. Las respuestas salen de lo que hace el motor. */
import type { Escenario } from '../../nucleo/motor.ts';
import { pasosDe } from './estado.ts';
import type { Estado, Resultado } from './estado.ts';
import type { Accion } from './sucesos.ts';
import type { Configuracion } from './tipos.ts';

export type EscenarioDePuentes = Escenario<Configuracion, Estado, Accion>;

/** Cuántos métodos con ese nombre tiene la última clase, puentes incluidos. */
const cuantosHay = (estado: Estado, nombre: string): number =>
  pasosDe(estado).filter(
    (paso) => (paso.que === 'metodo' ? paso.metodo.metodo.nombre : paso.puente.nombre) === nombre,
  ).length;

const NUMEROS = ['ninguno', 'uno', 'dos', 'tres'];

const mensajeDe = (resultado: Resultado | undefined): string =>
  resultado?.acaba === 'mal' ? resultado.mensaje : '';

const borradoYPuente: EscenarioDePuentes = {
  id: 'java-borrado-y-puente',
  titulo: 'El método que nadie ha escrito',
  invitacion:
    'Una caja que sabe compararse con otras. `javac` la compila método a método. Compara lo que escribes tú con lo que queda en `Caja.class`.',
  configuracion: {
    programa: 'caja',
    puentes: true,
    lineas: [
      { como: 'generica', metodo: 'compareTo', argumento: 'caja' },
      { como: 'propia', metodo: 'dame' },
    ],
  },
  horizonte: 11,
  fotogramas: [0, 2, 3, 6],
  prediccion: {
    pregunta: '¿Cuántos métodos `compareTo` tendrá `Caja.class`, si en `Caja` hay escrito uno?',
    opciones: ['Ninguno', 'Uno', 'Dos', 'Tres'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => cuantosHay(estado, 'compareTo'),
    explicacion: ([{ estado }]) =>
      `Tiene ${NUMEROS[cuantosHay(estado, 'compareTo')] ?? 'más'}. Al borrar los tipos, tu método se queda en \`compareTo(Caja)\`, pero \`Comparable\` pide un \`compareTo(Object)\`. Quien ordena una lista llama a ese segundo y no sabe nada de cajas. \`javac\` lo escribe por ti, marcado con \`ACC_BRIDGE\` y \`ACC_SYNTHETIC\`: comprueba que le llega una \`Caja\` y llama al tuyo. Lo mismo pasa al volver de \`dame\`: el compilado solo dice que devuelve un \`Comparable\`, y quien llama comprueba que es un \`Integer\`.`,
  },
};

const DE_ENTEROS: Configuracion = {
  programa: 'nodo-de-enteros',
  puentes: true,
  lineas: [{ como: 'generica', metodo: 'poner', argumento: 'entero' }],
};

const elPuente: EscenarioDePuentes = {
  id: 'el-puente',
  titulo: 'Si nadie pusiera el puente',
  invitacion:
    '`NodoDeEnteros` hereda de `Nodo<Integer>` y además suma lo que guarda. Se usa con una variable de tipo `Nodo<Integer>`. En la segunda historia, `javac` no añade ningún puente. Mira cuánto vale `suma` al final.',
  configuracion: DE_ENTEROS,
  comparar: {
    rotulos: ['Con el puente', 'Sin el puente'],
    configuracion: { ...DE_ENTEROS, puentes: false },
  },
  horizonte: 8,
  fotogramas: [0, 4, 6, 8],
  prediccion: {
    pregunta: '¿Qué haría `nodo.poner(42)` sin el puente?',
    opciones: [
      'Lo mismo: guardar el 42 y sumarlo',
      'Guardar el 42 sin sumarlo',
      'Pararse con un error',
      'No compilaría',
    ],
    segun: 'las-dos-historias',
    correcta: ([{ estado: con }, { estado: sin }]) => {
      const [resultado] = sin.resultados;
      if (resultado?.acaba === 'sin-compilar') return 3;
      if (resultado?.acaba !== 'bien') return 2;
      return sin.cuenta === con.cuenta ? 0 : 1;
    },
    explicacion: ([{ estado: con }, { estado: sin }]) =>
      `Con el puente, \`suma\` acaba en ${con.cuenta}; sin él, en ${sin.cuenta}. La línea busca \`poner(Object)\`, y \`NodoDeEnteros\` solo tiene \`poner(Integer)\`. La máquina virtual no ve que uno sustituya al otro, sube a \`Nodo\` y ejecuta el del padre. No salta ningún error: el programa hace otra cosa. Con una interfaz como \`Comparable\` sería distinto: arriba no hay ningún método al que ir, y saltaría un \`AbstractMethodError\`. Por eso \`javac\` añade el puente siempre que borrar los tipos separa dos métodos que en el código eran el mismo.`,
  },
};

const DE_TEXTOS: Configuracion = {
  programa: 'nodo',
  puentes: true,
  lineas: [
    { como: 'cruda', metodo: 'poner', argumento: 'entero' },
    { como: 'propia', metodo: 'dame' },
  ],
};

const errorTardio: EscenarioDePuentes = {
  id: 'el-error-llega-tarde',
  titulo: 'El error llega tarde',
  invitacion:
    'Un nodo de textos. La primera línea lo usa con una variable de tipo `Nodo`, sin decir de qué, y le mete un 42. La segunda saca un `String`. En la segunda historia, el objeto es un `NodoDeTextos`.',
  configuracion: DE_TEXTOS,
  comparar: {
    rotulos: ['Un `Nodo<String>`', 'Un `NodoDeTextos`'],
    configuracion: { ...DE_TEXTOS, programa: 'nodo-de-textos' },
  },
  horizonte: 11,
  fotogramas: [0, 5, 8],
  prediccion: {
    pregunta: '¿En qué línea salta el error con el `Nodo<String>`?',
    opciones: ['En la que mete el 42', 'En la que saca el texto', 'En ninguna: el 42 se queda dentro'],
    segun: 'las-dos-historias',
    correcta: ([{ estado }]) => {
      const cual = estado.resultados.findIndex(({ acaba }) => acaba === 'mal');
      return cual === -1 ? 2 : cual;
    },
    explicacion: ([{ estado: nodo }, { estado: deTextos }]) =>
      `El 42 entra sin que nadie proteste: el campo \`valor\` ha quedado como \`Object\`. Al sacarlo, \`javac\` había puesto un \`checkcast String\` en la segunda línea, y ahí salta \`${mensajeDe(nodo.resultados[1])}\`. La línea que falla no ha hecho nada malo, y la culpable puede estar en otro archivo. A eso se le llama contaminar el montón. \`javac\` avisó en la primera línea de que no podía comprobarla. Con \`NodoDeTextos\` el fallo sale en su sitio, porque el puente comprueba lo que entra: \`${mensajeDe(deTextos.resultados[0])}\`.`,
  },
};

const libre: EscenarioDePuentes = {
  id: 'libre',
  titulo: 'Mesa libre',
  invitacion:
    'Elige las clases, declara la variable como quieras y escribe tus líneas. Prueba a quitar los puentes, o a meter un texto donde va un número.',
  configuracion: {
    programa: 'nodo-de-textos',
    puentes: true,
    lineas: [
      { como: 'propia', metodo: 'poner', argumento: 'texto' },
      { como: 'generica', metodo: 'poner', argumento: 'entero' },
      { como: 'cruda', metodo: 'poner', argumento: 'entero' },
      { como: 'generica', metodo: 'dame' },
    ],
  },
  horizonte: 18,
  fotogramas: [0, 4, 8],
};

export const escenarios: readonly [EscenarioDePuentes, ...EscenarioDePuentes[]] = [
  borradoYPuente,
  elPuente,
  errorTardio,
  libre,
];
