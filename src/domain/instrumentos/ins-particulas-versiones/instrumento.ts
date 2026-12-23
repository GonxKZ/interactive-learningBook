import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { CARRILES, vueltasDe } from './carriles.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const sitiosDe = (estado: Estado): string => (estado.que === 'repartir' ? estado.sitios.join(' ') : '');
const vueltas = (estado: Estado): number => (estado.que === 'empujar' ? vueltasDe(estado) : 0);
const empujones = (estado: Estado): number =>
  estado.que === 'empujar' ? estado.sumas.reduce((total, { veces }) => total + veces, 0) : 0;

const EN_EL_CENTRO = { que: 'empujar', cuantas: 36, semilla: 2026, version: 'P6', celda: 4 } as const;
/** La celda del centro tiene diez, y están entre dos bloques de dieciséis. */
const ENTRE_DOS = { ...EN_EL_CENTRO, semilla: 11 } as const;

export const mesaDeLasVersiones: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-particulas-versiones',
    titulo: 'Las partículas, por dentro',
    resumen:
      'Una caja pequeña del simulador del libro. Se puede ver cómo se reparten las partículas en celdas, con un hilo o con dos, y cómo suman los empujones los dieciséis carriles de un registro.',
    representa: [
      'El reparto de los programas del capítulo, que cuenta, acumula y da sitio sin cambiar el orden dentro de cada celda.',
      'Los empujones del modelo, con las mismas cuentas en `float` y en el mismo orden.',
      'La diferencia entre cargar desde la primera de la celda, como P6, y usar bloques fijos de dieciséis, como P7.',
    ],
    omite: [
      'El tiempo. Una vuelta del bucle cuesta parecido en P6 y en P7, y los programas de verdad están medidos en el capítulo.',
      'Mover las partículas después de sumar las fuerzas. Aquí la caja está quieta.',
      'Que los dos hilos no van a la vez. Uno puede acabar mucho antes, y por eso se esperan entre fase y fase.',
    ],
    fuentes: [{ recurso: '17-2007-nyland-harris-prins-nbody-cuda', lugar: '§31.1' }],
  },
  motor,
  escenarios: [
    {
      id: 'la-rejilla',
      titulo: 'Contar, acumular y dar sitio',
      invitacion:
        'Dieciséis partículas en cuatro celdas. Se pasa por ellas dos veces, una para contarlas y otra para darles sitio.',
      configuracion: { que: 'repartir', cuantas: 16, semilla: 2026, hilos: 1 },
      horizonte: 36,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿En qué sitio acabará la partícula 4, que es la primera que llega de la celda 2?',
        opciones: ['En el 2', 'En el 4', 'En el 8'],
        correcta: ([{ estado }]) =>
          estado.que === 'repartir' ? [2, 4, 8].indexOf(estado.sitios.indexOf(4)) : -1,
        explicacion: ([{ estado }]) =>
          `Va al sitio ${estado.que === 'repartir' ? estado.sitios.indexOf(4) : ''}, porque delante tienen que caber todas las de las celdas 0 y 1. Eso es lo que dicen las cuentas al acumularlas.`,
      },
      fotogramas: [0, 5, 16, 18, 20, 25, 36],
    },
    {
      id: 'dos-hilos',
      titulo: 'Con un hilo y con dos',
      invitacion:
        'Al otro lado, dos hilos se reparten las partículas, y cada uno lleva sus propias cuentas. Mira qué pasa al acumular.',
      configuracion: { que: 'repartir', cuantas: 16, semilla: 2026, hilos: 1 },
      comparar: {
        rotulos: ['Un hilo', 'Dos hilos'],
        configuracion: { que: 'repartir', cuantas: 16, semilla: 2026, hilos: 2 },
      },
      horizonte: 36,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Acabará cada partícula en el mismo sitio?',
        opciones: ['Sí', 'No, porque los dos hilos van a la vez'],
        correcta: ([{ estado: uno }, { estado: dos }]) => (sitiosDe(uno) === sitiosDe(dos) ? 0 : 1),
        explicacion: ([{ estado: uno }, { estado: dos }]) =>
          sitiosDe(uno) === sitiosDe(dos)
            ? 'Los sitios son los mismos. En cada celda van primero las del hilo 0, que son las que iban delante en el array, y después las del hilo 1.'
            : 'Los sitios no son los mismos, y las sumas irán en otro orden.',
      },
      fotogramas: [0, 4, 8, 10, 12, 20, 36],
    },
    {
      id: 'dieciseis-carriles',
      titulo: 'Una celda en un registro',
      invitacion:
        'Las partículas de la celda del centro están en el registro, y pasan sus vecinas de una en una. Mira cuántos carriles suman.',
      configuracion: EN_EL_CENTRO,
      horizonte: 40,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Qué parte de los carriles acabará sumando algo?',
        opciones: ['Uno de cada dos', 'Uno de cada cinco', 'Menos de uno de cada diez'],
        correcta: ([{ estado }]) => {
          const parte = empujones(estado) / (vueltas(estado) * CARRILES);
          return parte < 0.1 ? 2 : parte < 0.35 ? 1 : 0;
        },
        explicacion: ([{ estado }]) =>
          `En ${vueltas(estado)} vueltas pasan ${vueltas(estado) * CARRILES} carriles, y suman ${empujones(estado)}. La mayoría no llevan partícula, y de las que hay, muchas veces la vecina está lejos.`,
      },
      fotogramas: [0, 1, 8, 16, 24, 36],
    },
    {
      id: 'una-celda-en-dos-bloques',
      titulo: 'Diez partículas y dos bloques',
      invitacion:
        'Esta celda tiene diez partículas. P6 las carga todas juntas. En P7 están entre dos bloques de dieciséis, que empiezan donde empiezan.',
      configuracion: ENTRE_DOS,
      comparar: { rotulos: ['P6', 'P7'], configuracion: { ...ENTRE_DOS, version: 'P7' } },
      horizonte: 80,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántas vueltas dará el bucle en P7?',
        opciones: ['Las mismas que en P6', 'El doble', 'La mitad'],
        correcta: ([{ estado: p6 }, { estado: p7 }]) =>
          vueltas(p7) === vueltas(p6) ? 0 : vueltas(p7) > vueltas(p6) ? 1 : 2,
        explicacion: ([{ estado: p6 }, { estado: p7 }]) =>
          `P6 da ${vueltas(p6)} y P7, ${vueltas(p7)}, y las dos suman ${empujones(p7)} empujones. Todas las vecinas tienen que pasar por cada bloque que tenga alguna partícula de la celda.`,
      },
      fotogramas: [0, 1, 18, 36],
    },
    {
      id: 'libre',
      titulo: 'Cualquier celda',
      invitacion: 'Elige la versión, la celda y la partida, y busca las que llenan más carriles.',
      configuracion: EN_EL_CENTRO,
      horizonte: 150,
      fotogramas: [0, 1, 18, 36],
    },
  ],
};

export default registrar(mesaDeLasVersiones);
