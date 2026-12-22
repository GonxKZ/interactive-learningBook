/** Las escenas de la mesa. Las respuestas salen de lo que hace el motor. */
import type { Escenario } from '../../nucleo/motor.ts';
import { enumerar } from '../comun/frases.ts';
import type { Estado, Franja } from './estado.ts';
import { citar, mensajeDe } from './mensajes.ts';
import { NOMBRES } from './nombres.ts';
import { REGLAS } from './reglas.ts';
import type { Accion } from './sucesos.ts';
import { LENGUAJES } from './tipos.ts';
import type { Configuracion, Lenguaje } from './tipos.ts';

export type EscenarioDeQuejas = Escenario<Configuracion, Estado, Accion>;

/** Lo más que puede durar: escribirla y pasar seis lenguajes por tres momentos. */
const HASTA_EL_FINAL = 19;

const cuales = (cumple: (lenguaje: Lenguaje) => boolean): readonly Lenguaje[] => LENGUAJES.filter(cumple);

const sus = (lenguajes: readonly Lenguaje[]): string =>
  enumerar(lenguajes.map((uno) => NOMBRES[uno].lenguaje));

const seQuejaAl =
  ({ franjas }: Estado, momento: Franja['momento']) =>
  (lenguaje: Lenguaje): boolean =>
    franjas[lenguaje].queja?.momento === momento;

const llega =
  ({ franjas }: Estado) =>
  (lenguaje: Lenguaje): boolean =>
    franjas[lenguaje].salida !== null;

const lineasDelError = ({ configuracion, franjas }: Estado, lenguaje: Lenguaje): number => {
  const { queja } = franjas[lenguaje];
  return queja === null ? 0 : mensajeDe(lenguaje, configuracion, queja).largo;
};

/** El sitio de una cuenta entre las opciones, que van de menos a más. */
const posicion = (cuantos: number, opciones: readonly number[]): number =>
  Math.max(
    0,
    opciones.findLastIndex((una) => cuantos >= una),
  );

const CARTAS_DISTINTAS: Configuracion = { pide: 'comparar', tipo: 'carta', empatan: false };

const falloEscondido: EscenarioDeQuejas = {
  id: 'el-fallo-escondido',
  titulo: 'El fallo escondido',
  invitacion:
    'La función devuelve el mayor de los dos y, si empatan, lo muestra. A `T` solo le pide que se compare: ahí está el fallo. Después se usa con dos cartas distintas, que se comparan y no saben mostrarse. Mira dónde se corta cada tira.',
  configuracion: CARTAS_DISTINTAS,
  horizonte: HASTA_EL_FINAL,
  fotogramas: [1, 7, 10, 11],
  prediccion: {
    pregunta: '¿Cuántos de los seis avisan antes de que nadie use la función?',
    opciones: ['Ninguno', 'Uno', 'Tres', 'Los seis'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => posicion(cuales(seQuejaAl(estado, 'compilar')).length, [0, 1, 3, 6]),
    explicacion: ([{ estado }]) =>
      `Avisan ${sus(cuales(seQuejaAl(estado, 'compilar')))}: comparan lo que la función hace con lo que ha pedido, sin esperar a que alguien la use. ${sus(cuales(seQuejaAl(estado, 'usar')))} se quejan al usarla con una carta, y señalan dentro de la función. El concepto no ayuda, porque pide menos de lo que se usa y GCC no lo comprueba. ${sus(cuales(llega(estado)))} llega al final y escribe un 9. El fallo sigue ahí, esperando a que dos cartas empaten.`,
  },
};

const soloSiEmpatan: EscenarioDeQuejas = {
  id: 'solo-si-empatan',
  titulo: 'Solo si empatan',
  invitacion:
    'La misma función con el mismo fallo. En la primera historia las dos cartas son distintas; en la segunda empatan, y la función llega a la línea que muestra.',
  configuracion: CARTAS_DISTINTAS,
  comparar: {
    rotulos: ['Dos cartas distintas', 'Dos cartas que empatan'],
    configuracion: { ...CARTAS_DISTINTAS, empatan: true },
  },
  horizonte: HASTA_EL_FINAL,
  fotogramas: [1, 10, 11],
  prediccion: {
    pregunta: '¿A quién le cambia algo que las cartas empaten?',
    opciones: ['A ninguno', 'Solo a Python', 'A Python y a las dos versiones de C++', 'A los seis'],
    segun: 'las-dos-historias',
    correcta: ([{ estado: distintas }, { estado: iguales }]) =>
      posicion(cuales((uno) => llega(distintas)(uno) !== llega(iguales)(uno)).length, [0, 1, 3, 6]),
    explicacion: ([, { estado: iguales }]) =>
      `Python escribe un 9 con las distintas y se para con las que empatan: ${iguales.franjas.python.queja === null ? '' : citar(mensajeDe('python', iguales.configuracion, iguales.franjas.python.queja))}. Los demás dicen lo mismo en las dos historias, porque se quejan antes de saber qué valores van a llegar. C++ compila la copia entera, también la línea que esta vez no se iba a ejecutar. En Python, para encontrar este fallo hace falta una prueba en la que empaten dos cartas.`,
  },
};

const pedirLoQueSeUsa: EscenarioDeQuejas = {
  id: 'pedir-lo-que-se-usa',
  titulo: 'Pedir lo que se usa',
  invitacion:
    'En la primera historia, la función pide que `T` se compare y se calla que también lo muestra. En la segunda pide las dos cosas. En las dos se usa con una carta, que no sabe mostrarse. Mira qué línea señala cada queja.',
  configuracion: CARTAS_DISTINTAS,
  comparar: {
    rotulos: ['Pide comparar', 'Pide comparar y mostrar'],
    configuracion: { ...CARTAS_DISTINTAS, pide: 'las-dos' },
  },
  horizonte: HASTA_EL_FINAL,
  fotogramas: [1, 7, 11],
  prediccion: {
    pregunta: '¿Qué señalan los lenguajes en los que se puede pedir, cuando la función pide todo lo que usa?',
    opciones: ['La línea de dentro que muestra', 'La línea que usa la función', 'Nada: ya compila'],
    segun: 'las-dos-historias',
    correcta: ([, { estado }]) => {
      const quejas = cuales((uno) => REGLAS[uno].alUsarla !== 'nada').map((uno) => estado.franjas[uno].queja);
      if (quejas.every((queja) => queja === null)) return 2;
      return quejas.every((queja) => queja?.donde === 'llamada') ? 1 : 0;
    },
    explicacion: ([{ estado: calla }, { estado: pide }]) =>
      `Señalan la línea que la usa: quien ha elegido una carta es quien puede arreglarlo. Antes, ${sus(cuales((uno) => REGLAS[uno].alUsarla !== 'nada' && calla.franjas[uno].queja?.donde === 'funcion'))} señalaban dentro de la función. El mensaje no es más corto: en C++ con conceptos pasa de ${lineasDelError(calla, 'conceptos')} líneas a ${lineasDelError(pide, 'conceptos')}, porque GCC cuenta qué concepto falla y por qué. Lo que mejora es a quién señala. La plantilla sin restricciones no puede pedir nada y sigue señalando dentro. Python tampoco pide, y con dos cartas distintas ni se entera. A cambio, ahora la función no sirve para ninguna carta, ni siquiera para las que nunca empatan.`,
  },
};

const tenerloODeclararlo: EscenarioDeQuejas = {
  id: 'tenerlo-o-declararlo',
  titulo: 'Tenerlo o declararlo',
  invitacion:
    'La función pide las dos cosas que usa. Los sellos se comparan y tienen su método `mostrar`, pero en ningún sitio pone que un sello sea `Mostrable`.',
  configuracion: { pide: 'las-dos', tipo: 'sello', empatan: true },
  horizonte: HASTA_EL_FINAL,
  fotogramas: [1, 7, 13],
  prediccion: {
    pregunta: '¿Quién acepta los sellos?',
    opciones: [
      'Solo Python',
      'Python y TypeScript',
      'Python, TypeScript y las dos versiones de C++',
      'Los seis',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => posicion(cuales(llega(estado)).length, [1, 2, 4, 6]),
    explicacion: ([{ estado }]) =>
      `Los aceptan ${sus(cuales(llega(estado)))}: les basta con que el tipo tenga lo que se usa. ${sus(cuales(seQuejaAl(estado, 'usar')))} quieren que alguien lo haya declarado, con un \`impl\` o un \`implements\`. Así ningún tipo cumple por casualidad, porque dos métodos pueden llamarse igual y hacer cosas distintas. Se paga al usar un tipo ajeno: en Rust puedes escribir el \`impl\` si el rasgo es tuyo; en Java, \`implements\` va en la clase, y si no es tuya tienes que envolverla.`,
  },
};

const libre: EscenarioDeQuejas = {
  id: 'libre',
  titulo: 'Mesa libre',
  invitacion:
    'Cambia lo que pide la función, el tipo con el que se usa y si empatan. Busca un caso en el que se quejen los seis, y otro en el que no se queje nadie.',
  configuracion: { pide: 'nada', tipo: 'moneda', empatan: true },
  horizonte: HASTA_EL_FINAL,
  fotogramas: [1, 7, 13],
};

export const escenarios: readonly [EscenarioDeQuejas, ...EscenarioDeQuejas[]] = [
  falloEscondido,
  soloSiEmpatan,
  pedirLoQueSeUsa,
  tenerloODeclararlo,
  libre,
];
