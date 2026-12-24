import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { CAPITULOS } from './capitulos.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const DEL_PRIMERO = CAPITULOS.filter(({ volumen }) => volumen === 1).map(({ id }) => id);

export const mesaDeRutas: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-ruta-hasta-un-capitulo',
    titulo: 'La ruta hasta un capítulo',
    resumen:
      'Cada capítulo dice cuáles conviene leer antes, y casi nunca pasan de dos. Empezando por el que te interesa y yendo hacia atrás sale todo lo que hace falta para llegar. Marca los que ya hayas leído o elige otro destino.',
    representa: [
      'Los capítulos de este volumen y los del primero de los que dependen, tal como están en el plan del libro.',
      'Que para saber qué leer hay que mirar también lo que piden los que se piden.',
    ],
    omite: [
      'Lo que ocupa cada capítulo. En la ruta todos cuentan uno.',
      'Los capítulos que ayudan y no hacen falta.',
    ],
    fuentes: [
      {
        recurso: '06-2024-cmu-15411-compiler-design-schedule',
        lugar: '«Schedule», otro orden para los mismos temas',
      },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'hasta-el-enlazador',
      titulo: 'Hasta el enlazador',
      invitacion:
        'Alguien abre el libro por el índice porque quiere entender cómo se enlaza un programa. El capítulo del enlazador solo pide uno.',
      configuracion: { destino: 'enlazador', leidos: [] },
      horizonte: 40,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántos capítulos hay que leer antes, contando los que piden los otros?',
        opciones: ['Menos de cinco', 'Unos diez', 'Más de veinte'],
        correcta: ([{ estado }]) => (estado.ruta.length < 5 ? 0 : estado.ruta.length <= 20 ? 1 : 2),
        explicacion: ([{ estado }]) =>
          `Son ${estado.ruta.length}. Cada uno pide uno o dos, y esos piden otros. El camino acaba siempre en el primer capítulo del libro.`,
      },
      fotogramas: [0, 1, 6, 14, 28],
    },
    {
      id: 'dos-destinos',
      titulo: 'Dos destinos',
      invitacion:
        'Uno cuenta cómo elige el compilador las instrucciones. El otro, cómo llama un lenguaje a las funciones de otro. Ninguno de los dos pide al otro.',
      configuracion: { destino: 'generar-codigo', leidos: [] },
      comparar: {
        rotulos: ['Hasta las instrucciones', 'Hasta la ABI'],
        configuracion: { destino: 'abi-y-ffi', leidos: [] },
      },
      horizonte: 40,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Qué parte de las dos rutas será la misma?',
        opciones: ['Casi nada', 'La mitad', 'Casi todo'],
        correcta: ([{ estado: una }, { estado: otra }]) => {
          const comunes = una.ruta.filter((id) => otra.ruta.includes(id)).length;
          const parte = comunes / Math.max(una.ruta.length, otra.ruta.length);
          return parte < 0.25 ? 0 : parte < 0.75 ? 1 : 2;
        },
        explicacion: ([{ estado: una }, { estado: otra }]) => {
          const comunes = una.ruta.filter((id) => otra.ruta.includes(id)).length;
          return `La primera tiene ${una.ruta.length} capítulos y la segunda, ${otra.ruta.length}. Comparten ${comunes}, y solo se separan al final.`;
        },
      },
      fotogramas: [0, 6, 14, 27],
    },
    {
      id: 'con-el-primero-leido',
      titulo: 'Con el volumen 1 leído',
      invitacion:
        'El mismo destino que al principio, para alguien que ya se ha leído el volumen de la máquina.',
      configuracion: { destino: 'enlazador', leidos: DEL_PRIMERO },
      horizonte: 40,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántos le quedan?',
        opciones: ['Ninguno', 'Menos de veinte', 'Los mismos que al otro'],
        correcta: ([{ estado }]) => (estado.ruta.length === 0 ? 0 : estado.ruta.length < 20 ? 1 : 2),
        explicacion: ([{ estado }]) =>
          `Le quedan ${estado.ruta.length}, todos de este volumen. Los del primero no se vuelven a mirar.`,
      },
      fotogramas: [0, 1, 6, 17],
    },
  ],
};

export default registrar(mesaDeRutas);
