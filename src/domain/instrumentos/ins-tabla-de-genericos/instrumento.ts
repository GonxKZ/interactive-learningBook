import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Mesa } from '../../laboratorios/nucleo/motor.ts';
import { LENGUAJES, funcionesPara, nombrar } from './lenguajes.ts';
import type { Lenguaje } from './lenguajes.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { examinar } from './piezas.ts';

/** Los que se arreglan con una función para las dos pilas. */
const conUna = ({ pareja }: Estado): readonly Lenguaje[] =>
  LENGUAJES.filter((lenguaje) => funcionesPara(lenguaje, pareja) === 1);

/** Los que al final tienen el texto dentro de la pila de números. */
const dondeEntra = (estado: Estado): readonly Lenguaje[] =>
  LENGUAJES.filter((lenguaje) => examinar(estado, `${lenguaje}/intruso`)?.padre === `${lenguaje}/pilas`);

export const mesaDeLosGenericos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-tabla-de-genericos',
    titulo: 'Hasta dónde llega el tipo',
    resumen:
      'La misma pila genérica en siete lenguajes, desde que se escribe hasta que está en marcha. Sigue el tipo y mira en qué momento lo pierde cada uno.',
    representa: [
      'Quién comprueba la pila antes de usarla, cuántas funciones salen de ella y qué se sabe de su tipo con el programa en marcha. Menos en C#, se ha comparado con programas de verdad y con cada pareja de tipos, en GCC 15.2, rustc 1.98.1, Java 21, TypeScript 6.0.3 y Python 3.14.4.',
      'Lo que ocurre al meter un texto en una pila de números y sumarle 1 después.',
    ],
    omite: [
      'C# no se ha ejecutado. Lo que se dice de él sale del artículo de Kennedy y Syme, que es de 2001.',
      'Cada compilador puede juntar después dos funciones que le hayan salido iguales, o copiarlas dentro de quien las llama.',
      'Los conceptos de C++, con los que se puede exigir algo al tipo desde la primera línea.',
      'Los moldes. Con uno se puede engañar a casi todos.',
      'Qué promete Python de su nota, `__orig_class__`. El modelo de datos no la nombra, y lo que se cuenta es lo que se ha visto al ejecutarlo.',
    ],
    fuentes: [
      { recurso: '08-paper-2001-kennedy-syme-clr-generics', lugar: '§1.3, §2.2, §4.1 y §4.6' },
      { recurso: '08-spec-2025-oracle-jls25-ch4', lugar: '§4.6' },
      { recurso: '08-guide-2026-python-datamodel', lugar: '§3.1, §3.2 y §3.3.5.1' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'numeros-y-textos',
      titulo: 'Una de números y otra de textos',
      invitacion:
        'Cada renglón es un lenguaje, y las etiquetas son los dos tipos. Síguelas de izquierda a derecha.',
      configuracion: { pareja: ['entero', 'texto'], intruso: false },
      horizonte: 3,
      fotogramas: [0, 2, 3],
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿En cuántos de los siete sirve la misma función para las dos pilas?',
        opciones: ['En ninguno', 'En tres', 'En cinco', 'En todos'],
        correcta: ([{ estado }]) => [0, 3, 5, 7].indexOf(conUna(estado).length),
        explicacion: ([{ estado }]) =>
          `En ${nombrar(conUna(estado))}. En los otros cuatro hay una para los números y otra para los textos.`,
      },
    },
    {
      id: 'dos-clases',
      titulo: 'Dos clases',
      invitacion:
        'Ahora las dos pilas son de clases, una de textos y otra de personas. Mira qué cambia en C#.',
      configuracion: { pareja: ['texto', 'persona'], intruso: false },
      horizonte: 3,
      fotogramas: [0, 2, 3],
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántas funciones hace C# para dos clases, si para un número y un texto ha hecho dos?',
        opciones: ['Una', 'Dos'],
        correcta: ([{ estado }]) => funcionesPara('csharp', estado.pareja) - 1,
        explicacion: ([{ estado }]) =>
          `Hace ${funcionesPara('csharp', estado.pareja) === 1 ? 'una' : 'dos'}. De una clase se guarda siempre una dirección, así que la misma función sirve para todas. El tipo no se pierde, porque cada pila lleva apuntado el suyo.`,
      },
    },
    {
      id: 'un-texto-entre-los-numeros',
      titulo: 'Un texto entre los números',
      invitacion: 'Con las pilas en marcha, alguien escribe una línea que mete «nueve» en la de números.',
      configuracion: { pareja: ['entero', 'texto'], intruso: true },
      horizonte: 5,
      fotogramas: [3, 4, 5],
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿En cuántos de los siete llega a entrar?',
        opciones: ['En ninguno', 'En uno', 'En dos', 'En cinco'],
        correcta: ([{ estado }]) => [0, 1, 2, 5].indexOf(dondeEntra(estado).length),
        explicacion: ([{ estado }]) =>
          `En ${nombrar(dondeEntra(estado))}. El primero se queja antes, y no sirve de nada si se ejecuta lo que ha escrito.`,
      },
    },
    {
      id: 'libre',
      titulo: 'A tu aire',
      invitacion:
        'Elige los dos tipos. ¿Con qué pareja hacen todos una sola función? ¿Y con cuál hace TypeScript lo mismo que con un tipo repetido?',
      configuracion: { pareja: ['entero', 'decimal'], intruso: false },
      horizonte: 3,
      fotogramas: [0, 3],
    },
  ],
};

export default registrar(mesaDeLosGenericos);
