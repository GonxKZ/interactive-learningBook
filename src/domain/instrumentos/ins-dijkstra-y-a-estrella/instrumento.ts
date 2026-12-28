import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { caminoHasta, cerrar, empezar, tarda } from './busqueda.ts';
import type { Busqueda } from './busqueda.ts';
import { ESQUINAS, LLEGADA } from './ciudad.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

function hastaElFinal(porCalle: number): Busqueda {
  let busqueda = empezar(porCalle, []);
  for (let cierre = cerrar(busqueda); cierre !== null; cierre = cerrar(busqueda)) ({ busqueda } = cierre);
  return busqueda;
}
/** Las que cierra Dijkstra con la ciudad abierta, que se dicen en la pregunta. */
const LAS_DE_DIJKSTRA = hastaElFinal(0).cerradas.length;

const cerradas = (estado: Estado): number => estado.cerradas.length;
const elMismoCamino = (uno: Estado, otro: Estado): boolean =>
  caminoHasta(LLEGADA, uno).join() === caminoHasta(LLEGADA, otro).join();

export const mesaDeLaCiudad: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-dijkstra-y-a-estrella',
    titulo: 'La mancha que busca el camino',
    resumen: `Una ciudad de ${ESQUINAS} esquinas, con calles que tardan entre 10 y 20 segundos. En cada paso se cierra una esquina, y se ve hacia dónde crece la búsqueda, con pista y sin ella.`,
    representa: [
      'Siempre se cierra la esquina que menos suma entre lo que se tarda desde la salida y lo que falta según la pista. Sin pista es el programa de Dijkstra.',
      'La pista cuenta las calles que faltan a lo ancho y a lo alto, y promete unos segundos por cada una.',
      'Si la pista se pasa, el camino puede no ser el mejor, y la búsqueda no avisa.',
    ],
    omite: [
      'La cola de verdad es un montículo, y guarda también los apuntes viejos de cada esquina. Aquí solo está el último.',
      `Con ${ESQUINAS} esquinas no se nota lo que tarda cada una. Con pista se cierran menos, pero cada una cuesta un poco más.`,
      'Las calles tardan lo mismo a la ida que a la vuelta, y no cambian mientras se busca.',
    ],
    fuentes: [
      { recurso: 'mehlhorn-sanders-2007-toolbox', lugar: 'pp. 207 a 209' },
      { recurso: 'dijkstra-1959-graphs', lugar: 'problema 2' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'con-y-sin-pista',
      titulo: 'La misma ciudad, sin pista y con ella',
      invitacion:
        'Hay que ir desde A hasta B, y las calles anchas son las más rápidas. El número de una esquina es lo que suma mientras espera en la cola. Mira hacia dónde crece la mancha de las cerradas.',
      configuracion: { porCalle: 0, cortadas: [] },
      comparar: {
        rotulos: ['Dijkstra', 'A\\* con pista'],
        configuracion: { porCalle: 10, cortadas: [] },
      },
      horizonte: ESQUINAS,
      fotogramas: [0, 12, 30, LAS_DE_DIJKSTRA],
      prediccion: {
        pregunta: `¿Cuántas esquinas cierra la que tiene pista, si Dijkstra cierra ${LAS_DE_DIJKSTRA} de las ${ESQUINAS}?`,
        opciones: ['Casi las mismas', 'Alrededor de la mitad', 'Menos de la tercera parte'],
        segun: 'las-dos-historias',
        correcta: ([{ estado: sin }, { estado: con }]) => {
          const parte = cerradas(con) / cerradas(sin);
          return parte > 0.75 ? 0 : parte > 1 / 3 ? 1 : 2;
        },
        explicacion: ([{ estado: sin }, { estado: con }]) =>
          `Cierra ${cerradas(con)}, y las dos encuentran un camino de ${String(tarda(con))} segundos${tarda(sin) === tarda(con) ? '' : ' o más'}. Las esquinas que quedan detrás de la salida están cerca, pero desde ellas falta mucho. Casi todas suman más que las que llevan hacia B, y se quedan esperando en la cola.`,
      },
    },
    {
      id: 'una-pista-que-se-pasa',
      titulo: 'Prometer 20 segundos por calle',
      invitacion:
        'En las dos hay pista. La primera promete 10 segundos por calle, que es lo que tarda la más rápida. La segunda promete 20, y casi todas tardan menos.',
      configuracion: { porCalle: 10, cortadas: [] },
      comparar: {
        rotulos: ['Con 10 por calle', 'Con 20 por calle'],
        configuracion: { porCalle: 20, cortadas: [] },
      },
      horizonte: ESQUINAS,
      fotogramas: [0, 5, 14],
      prediccion: {
        pregunta: '¿Qué camino encuentra la que promete 20 segundos por calle?',
        opciones: ['El mismo que la otra', 'Otro que tarda lo mismo', 'Uno que tarda más', 'Ninguno'],
        segun: 'las-dos-historias',
        correcta: ([{ estado: una }, { estado: otra }]) => {
          if (tarda(otra) === null) return 3;
          if (tarda(otra) !== tarda(una)) return 2;
          return elMismoCamino(una, otra) ? 0 : 1;
        },
        explicacion: ([{ estado: una }, { estado: otra }]) =>
          `Uno de ${String(tarda(otra))} segundos, y el mejor es de ${String(tarda(una))}. Con 20 por calle, acercarse a B nunca sube la suma, por lenta que sea la calle. Así que sigue por donde ha empezado, y la esquina por la que iba el camino bueno se queda esperando en la cola. A cambio cierra ${cerradas(otra)} esquinas en vez de ${cerradas(una)}.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Pon un muro en medio',
      invitacion:
        'Toca una esquina y córtala, o elige un muro ya hecho. Al cambiar algo, la búsqueda empieza otra vez.',
      configuracion: { porCalle: 10, cortadas: [] },
      horizonte: ESQUINAS,
      fotogramas: [0, 5, 14],
    },
  ],
};

export default registrar(mesaDeLaCiudad);
