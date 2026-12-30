import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { elMasCercano, medidoEn, motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export const mesaDeLaEscalera: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-escalera-de-latencias',
    titulo: 'La escalera de cada una',
    resumen:
      'La CPU y la GPU siguen la misma cadena, cada vez más larga. Cada peldaño está a la altura de lo que tarda en llegar un dato.',
    representa: [
      'Lo que tarda una lectura en cada máquina, según dónde esté el dato.',
      'Cuántas veces tarda más una que otra. En la escala del dibujo, la misma distancia son siempre las mismas veces.',
      'Lo que le cuesta a cada una salirse de su caché más cercana.',
    ],
    omite: [
      'Los números son de este portátil y de los programas del capítulo. En otro serán otros.',
      'La L3 de la CPU. La cadena de un mega es justo lo que mide su L2, así que un trozo se trae de la L3.',
      'Lo que pasa con muchos hilos a la vez. Aquí cada máquina lee con uno solo.',
    ],
    fuentes: [
      { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.6, pp. 17 a 20' },
      { recurso: '17-2022-nvidia-ada-lovelace-whitepaper', lugar: 'pp. 8 y 12' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'tres-cadenas',
      titulo: 'Tres peldaños cada una',
      invitacion:
        'Una cadena es una lista de casillas, y en cada una pone cuál es la siguiente. Las dos máquinas siguen una de 16 KiB, después otra de un mega y al final una de 256. Cuanto más arriba queda un peldaño, más tarda cada casilla.',
      configuracion: { enSegundos: false },
      horizonte: 5,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿A la altura de qué quedará la L2 de la GPU?',
        opciones: ['De la L1 de la CPU', 'De la L2 de la CPU', 'De la memoria de la CPU'],
        correcta: ([{ estado }]) => elMasCercano(medidoEn(estado, 'gpu', 1)),
        explicacion: ([{ estado }]) =>
          `De la memoria. La L2 de la GPU tarda ${numeroEscrito(medidoEn(estado, 'gpu', 1))} ns, y la memoria de la CPU, ${numeroEscrito(medidoEn(estado, 'cpu', 2))}. La GPU está en todo cerca de un peldaño más arriba. Su L1 tarda el doble que la CPU con una cadena de un mega.`,
      },
      fotogramas: [1, 2, 4],
    },
  ],
};

export default registrar(mesaDeLaEscalera);
