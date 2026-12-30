import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { MEMORIAS, porCable } from './memorias.ts';
import type { Memoria } from './memorias.ts';
import {
  conDosCifras,
  conTresCifras,
  entero,
  llegados,
  META,
  motor,
  NANOSEGUNDOS,
  pasados,
} from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const corriendo = (memoria: Memoria): Configuracion => ({
  modo: 'corre',
  cables: memoria.cables,
  bits: porCable(memoria),
});

const CABLES = [512, 1024, 4096] as const;

export const mesaDelBus: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-caudal-de-un-bus-de-memoria',
    titulo: 'Cables por velocidad',
    resumen:
      'Lo que llega de una memoria es un rectángulo. De ancho, los cables que tiene, y de alto, lo que ha pasado por cada uno.',
    representa: [
      'Lo que traen en ocho nanosegundos una memoria estrecha y rápida y otra ancha y lenta.',
      'Los cables que harían falta para dar lo mismo que otra sin ir más deprisa.',
      'Las cifras de las tarjetas de la tabla, con las que se puede hacer cualquier otra.',
    ],
    omite: [
      'Lo que tarda en llegar el primer dato. En la memoria de este portátil son 261 nanosegundos.',
      'Lo que se pierde. Una memoria tiene que refrescarse y cambiar de fila, y de lo que da en la ficha se consigue un poco menos.',
      'Lo que cuesta cada una y lo que gasta.',
    ],
    fuentes: [
      { recurso: '17-2025-nvidia-rtx-blackwell-whitepaper', lugar: 'pág. 47' },
      { recurso: '17-2020-nvidia-ampere-a100-whitepaper', lugar: 'págs. 35 a 37' },
      { recurso: '17-2023-amd-cdna3-mi300-whitepaper', lugar: 'págs. 11 y 24' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'estrecha-o-ancha',
      titulo: 'Pocos cables deprisa o muchos despacio',
      invitacion:
        'La RTX 4090 tiene 384 cables hasta su memoria. La V100 tiene 4096, y por cada uno pasa mucho menos. En cada paso corre un nanosegundo.',
      configuracion: corriendo(MEMORIAS.rtx4090),
      comparar: {
        rotulos: ['RTX 4090, GDDR6X', 'V100, HBM2'],
        configuracion: corriendo(MEMORIAS.v100),
      },
      horizonte: NANOSEGUNDOS + 2,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuál habrá traído más al cabo de ocho nanosegundos?',
        opciones: ['La de 384 cables, mucho más', 'La de 4096 cables, mucho más', 'Casi lo mismo las dos'],
        correcta: ([estrecha, ancha]) => {
          const veces = llegados(estrecha.estado) / llegados(ancha.estado);
          return veces > 1.5 ? 0 : veces < 1 / 1.5 ? 1 : 2;
        },
        explicacion: ([{ estado: estrecha }, { estado: ancha }]) =>
          `Han llegado ${entero(llegados(estrecha))} bytes por un lado y ${entero(llegados(ancha))} por el otro. Por cada cable de la primera han pasado ${conTresCifras(pasados(estrecha))} bits, y por cada uno de la segunda, ${conTresCifras(pasados(ancha))}. Los dos dibujos ocupan casi lo mismo y no se parecen en nada.`,
      },
      fotogramas: [1, 4, NANOSEGUNDOS],
    },
    {
      id: 'mas-cables',
      titulo: 'Lo que le falta a la del portátil',
      invitacion:
        'La memoria de este portátil tiene 128 cables. En cada paso se le ponen el doble, igual de rápidos, hasta que da más que la de una MI300X.',
      configuracion: { modo: 'dobla', cables: MEMORIAS.portatil.cables, bits: porCable(MEMORIAS.portatil) },
      horizonte: 7,
      prediccion: {
        segun: 'esta-historia',
        pregunta: `¿Con cuántos pasa de los ${numeroEscrito(META.gigabytes)} GB/s?`,
        opciones: ['Con 512', 'Con 1024', 'Con 4096'],
        correcta: ([{ estado }]) => CABLES.findIndex((cables) => cables === estado.cables),
        explicacion: ([{ estado }]) =>
          `Hacen falta ${numeroEscrito(estado.cables)}, tantos como tiene la V100, y yendo cada uno ${conDosCifras(estado.bits / porCable(MEMORIAS.v100))} veces más deprisa que allí. En una placa no caben tantos. La más ancha de la tabla que va con chips sueltos, la RTX 5090, tiene ${numeroEscrito(MEMORIAS.rtx5090.cables)}.`,
      },
      fotogramas: [0, 2, 5],
    },
    {
      id: 'libre',
      titulo: 'La tuya',
      invitacion:
        'Con estos cables y estas velocidades se pueden hacer las seis de la tabla, y otras que nadie ha fabricado.',
      configuracion: { modo: 'corre', cables: 512, bits: porCable(MEMORIAS.mi300x) },
      horizonte: NANOSEGUNDOS + 2,
      fotogramas: [1, 4, NANOSEGUNDOS],
    },
  ],
};

export default registrar(mesaDelBus);
