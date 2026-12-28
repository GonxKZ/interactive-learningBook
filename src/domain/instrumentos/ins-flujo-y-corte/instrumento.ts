import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { llegan } from './flujo.ts';
import { conAgua, motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { CABEN_EN_EL_AGUA, cabenEnLaMala } from './red.ts';

/** Lo que se graba en el capítulo que llega a la villa. */
const LO_DEL_PROGRAMA = 6;
/** Lo que cabe en los tubos de fuera de la red de la mala suerte, y en el de en medio. */
const [FUERA, MEDIO] = [5, 1];
const CAMINOS = [2, 5, 10] as const;

const llega = ({ estado }: Final<Estado>): number => llegan(conAgua(estado));

export const mesaDelFlujo: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-flujo-y-corte',
    titulo: 'El agua que cabe',
    resumen:
      'Una red de tubos, más anchos cuanto más cabe por ellos. Se busca un camino por el que quepa agua, se llena y se busca otro. Cuando ya no queda ninguno, se ve por dónde se cierra el paso.',
    representa: [
      'Un camino lleva lo que cabe por su tubo más estrecho.',
      'Al recorrer un tubo al revés se le quita agua, que se va por otro sitio.',
      'Cuando no quedan caminos, los tubos que van de los nudos a los que aún se llega hasta los demás están llenos, y en ellos cabe justo lo que está llegando.',
    ],
    omite: [
      'Cómo se busca cada camino. Aquí salen todos, y el programa del capítulo encuentra uno con un recorrido en anchura.',
      'La presión, el rozamiento y lo que tarda el agua. Solo se cuenta cuánta cabe.',
    ],
    fuentes: [
      { recurso: 'mit-6046j-2015-lec13', lugar: 'transparencias 3 a 15' },
      { recurso: 'dpv-2006-ch07', lugar: 'pp. 214 y 215' },
      { recurso: 'erickson-algorithms-2019', lugar: 'pp. 334, 335, 341 y 342' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'otros-caminos',
      titulo: 'Si se eligen otros caminos',
      invitacion:
        'Es la red de la presa. En cada paso salen todos los caminos por los que cabe algo, y eliges tú. Uno puede recorrer un tubo al revés, y entonces le quita agua. Intenta que llegue más, o que se atasque con menos.',
      configuracion: { red: 'agua', caben: CABEN_EN_EL_AGUA, elige: 'el-mas-corto' },
      horizonte: 6,
      prediccion: {
        segun: 'todas-las-historias',
        pregunta: `¿Salen los ${LO_DEL_PROGRAMA} litros del programa si los caminos se eligen de otra manera?`,
        opciones: ['Siempre los mismos', 'A veces menos', 'A veces más', 'A veces más y a veces menos'],
        correcta: (finales) => {
          const [menos, mas] = [
            finales.some((uno) => llega(uno) < LO_DEL_PROGRAMA),
            finales.some((uno) => llega(uno) > LO_DEL_PROGRAMA),
          ];
          return menos && mas ? 3 : mas ? 2 : menos ? 1 : 0;
        },
        explicacion: (finales) => {
          const caminos = finales.map(({ estado }) => estado.caminos);
          return `Llegan siempre ${llega(finales[0])}. Con unos bastan ${Math.min(...caminos)} caminos y con otros hacen falta ${Math.max(...caminos)}. Si uno llena un tubo que no debía, otro puede recorrerlo después al revés y quitarle el agua.`;
        },
      },
      fotogramas: [0, 1, 2, 3, 4],
    },
    {
      id: 'mala-suerte',
      titulo: 'Siempre el más largo, o siempre el más corto',
      invitacion: `Por cada tubo de fuera caben ${FUERA} litros, y por el de en medio, ${MEDIO}. En una historia se coge siempre el camino que tiene más tubos, y en la otra, el que tiene menos.`,
      configuracion: { red: 'mala', caben: cabenEnLaMala(FUERA, MEDIO), elige: 'el-mas-largo' },
      comparar: {
        rotulos: ['El más largo', 'El más corto'],
        configuracion: { red: 'mala', caben: cabenEnLaMala(FUERA, MEDIO), elige: 'el-mas-corto' },
      },
      horizonte: 2 * FUERA + 1,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántos caminos hacen falta si se coge siempre el más largo?',
        opciones: ['2', '5', '10', 'No se acaba nunca'],
        correcta: ([largo]) => {
          const cual = CAMINOS.findIndex((uno) => uno === largo.estado.caminos);
          return largo.estado.lado === null || cual < 0 ? CAMINOS.length : cual;
        },
        explicacion: ([largo, corto]) =>
          `Hacen falta ${largo.estado.caminos}, de litro en litro. Uno llena el tubo de en medio y el siguiente lo recorre al revés y lo vacía. Con los más cortos bastan ${corto.estado.caminos}, y las dos veces llegan ${llega(largo)} litros.`,
      },
      fotogramas: [0, 1, 2, 2 * FUERA + 1],
    },
    {
      id: 'libre',
      titulo: 'Cambia los tubos',
      invitacion:
        'Elige lo que cabe por los tubos de fuera y por el de en medio, y qué camino se coge si no lo eliges tú. Cuenta los caminos que hacen falta y mira por dónde pasa el corte.',
      configuracion: { red: 'mala', caben: cabenEnLaMala(10, 1), elige: 'el-mas-largo' },
      horizonte: 101,
      fotogramas: [0, 1, 2, 20, 21],
    },
  ],
};

export default registrar(mesaDelFlujo);
