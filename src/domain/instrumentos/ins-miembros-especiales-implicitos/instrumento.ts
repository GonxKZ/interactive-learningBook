import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { ESPECIALES } from './estado.ts';
import type { Accion, Configuracion, Especial, Estado, Resultado, Suceso } from './estado.ts';
import { motor } from './motor.ts';
import { PASA } from './piezas.ts';
import { loQuePasa } from './reglas.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

const enEse = ({ estado: { declaradas } }: Final<Estado>, funcion: Especial): Resultado =>
  loQuePasa(funcion, declaradas);
const noCompilan = (final: Final<Estado>): number =>
  ESPECIALES.filter((funcion) => enEse(final, funcion) === 'no-compila').length;

export const mesaDeMiembros: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-miembros-especiales-implicitos',
    titulo: 'Lo que pone el compilador',
    resumen:
      'Una clase en la que se declaran unas funciones especiales y otras no. Se prueban seis líneas, y en cada una se ve quién pone la función que hace falta, y si se copia, se mueve o no compila.',
    representa: [
      'Qué funciones deja de poner el compilador cuando se declara otra.',
      'Que un movimiento que no está se hace copiando, sin avisar.',
      'Que con un movimiento declarado las copias quedan eliminadas.',
    ],
    omite: [
      'Los miembros que no se pueden copiar o mover, que también eliminan las funciones de la clase.',
      'Las clases base, que cuentan como un miembro más.',
      'Que poner las copias en una clase con destructor está desaconsejado en la norma, y algún día puede dejar de pasar.',
    ],
    fuentes: [{ recurso: NORMA, lugar: '§11.4.5.3, párrs. 6 y 8, y §11.4.6, párrs. 2 y 4' }],
  },
  motor,
  escenarios: [
    {
      id: 'un-destructor',
      titulo: 'Un destructor de más',
      invitacion:
        'Las dos clases son iguales, y en la segunda alguien ha declarado el destructor. Prueba las seis líneas en las dos.',
      configuracion: { declaradas: [] },
      comparar: {
        rotulos: ['Sin declarar nada', 'Con el destructor'],
        configuracion: { declaradas: ['destructor'] },
      },
      horizonte: 6,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Qué hace `b = mover(a);` en la que tiene el destructor?',
        opciones: ['Mueve', 'Copia', 'No compila'],
        correcta: ([, conDestructor]) =>
          (['mueve', 'copia', 'no-compila'] as const).findIndex(
            (uno) => uno === enEse(conDestructor, 'asigna-mueve'),
          ),
        explicacion: ([sinNada, conDestructor]) =>
          `Sin declarar nada, ${PASA[enEse(sinNada, 'asigna-mueve')]}. Con el destructor, ${PASA[enEse(conDestructor, 'asigna-mueve')]}. El compilador ya no pone los movimientos, y la asignación de copia acepta también lo que se va a tirar. El programa hace lo mismo y tarda más.`,
      },
      fotogramas: [0, 2, 4, 5, 6],
    },
    {
      id: 'un-movimiento',
      titulo: 'Copiar o mover',
      invitacion:
        'En una se ha declarado el constructor de copia y en la otra, el de movimiento. Mira cuántas de las otras funciones se lleva cada una por delante.',
      configuracion: { declaradas: ['mueve'] },
      comparar: {
        rotulos: ['El de movimiento', 'El de copia'],
        configuracion: { declaradas: ['copia'] },
      },
      horizonte: 6,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántas de las seis líneas no compilan con el de movimiento declarado?',
        opciones: ['Una', 'Dos', 'Tres', 'Cuatro'],
        correcta: ([mueve]) => noCompilan(mueve) - 1,
        explicacion: ([mueve, copia]) =>
          `Son ${noCompilan(mueve)}. Se queda sin las dos copias, sin el otro movimiento y sin el constructor por defecto, porque el de movimiento es también un constructor. Con el de copia declarado no compila ${noCompilan(copia)}, y los movimientos se hacen copiando.`,
      },
      fotogramas: [0, 2, 4, 5, 6],
    },
    {
      id: 'declara-tu',
      titulo: 'Declara tú',
      invitacion:
        'Elige qué funciones se declaran. Consigue una clase que se pueda mover y no se pueda copiar, y otra en la que no falte ninguna de las seis aunque hayas escrito el destructor.',
      configuracion: { declaradas: ['destructor', 'copia', 'asigna-copia'] },
      horizonte: 6,
      fotogramas: [0, 2, 4, 5, 6],
    },
  ],
};

export default registrar(mesaDeMiembros);
