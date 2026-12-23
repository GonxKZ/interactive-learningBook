import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { enTiempo, sumaDe } from './cuenta.ts';
import { motor, tiempoGastado } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

/** Lo que da en un sentido el PCIe de este portátil, medido con copias de 256 MiB, y los NVLink de una H100. */
export const PCIE = 13.4;
export const NVLINK = 450;

const MIB = 1024 ** 2;

const LIBRE: Configuracion = {
  manera: 'anillo',
  tarjetas: 8,
  bytes: MIB,
  caudal: PCIE,
  latencia: 10,
  conOtrosTamanos: true,
  regla: null,
};
const OCHO: Configuracion = { ...LIBRE, conOtrosTamanos: false };
const CORTO: Configuracion = { ...OCHO, bytes: 4096, regla: 150 };
const LARGO: Configuracion = { ...OCHO, bytes: 16 * MIB, regla: 8000 };
const DOS_ENLACES: Configuracion = { ...OCHO, regla: 300 };

const dura = ({ estado }: Final<Estado>): number => sumaDe(tiempoGastado(estado));

const RONDAS = ['3', '4', '6', '12'] as const;

export const mesaDelAllreduce: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-coste-de-un-allreduce',
    titulo: 'Cuánto tarda en estar la suma en todas',
    resumen:
      'Varias tarjetas suman sus vectores, ronda a ronda. Cada una se lleva un tiempo fijo y lo que tarden en pasar los bytes.',
    representa: [
      'Qué lleva sumado cada trozo de cada tarjeta después de cada ronda, y de quién le ha llegado.',
      'El tiempo de cada ronda, partido en lo que cuesta un mensaje vacío y lo que tardan sus bytes.',
      'Cómo cambia la manera más rápida con el tamaño del vector y con el enlace.',
    ],
    omite: [
      'Lo que se tarda en sumar. En una GPU es mucho menos que mandar los datos.',
      'Que dos tarjetas pueden estar más lejos que otras. Aquí todos los enlaces son iguales.',
      'Que el tiempo fijo depende del enlace. Aquí son 10 µs para todos, y no se han medido.',
      'Otras maneras que usa NCCL, y que parta un vector largo en varios mensajes para solaparlos.',
    ],
    fuentes: [
      { recurso: '17-2025-eijkhout-intro-hpc-vol1', lugar: 'págs. 281 a 284' },
      { recurso: '17-2026-nvidia-hopper-tuning-guide-13-5', lugar: 'pág. 11' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'cuatro-en-anillo',
      titulo: 'Cuatro tarjetas en anillo',
      invitacion:
        'Cada barra es un trozo del vector, y sube cuando se le suma otra tarjeta. Fíjate en cuándo se llena la primera.',
      configuracion: { ...OCHO, tarjetas: 4 },
      horizonte: 20,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿En cuántas rondas tienen las cuatro la suma entera?',
        opciones: RONDAS,
        correcta: ([{ estado }]) => RONDAS.findIndex((cuantas) => cuantas === String(estado.rondas)),
        explicacion: ([{ estado }]) =>
          `En ${String(estado.rondas)}. Con las ${String(estado.rondas / 2)} primeras queda acabado un trozo en cada tarjeta, distinto en cada una. Las otras ${String(estado.rondas / 2)} son para que los trozos acabados den la vuelta.`,
      },
      fotogramas: [0, 3, 6],
    },
    {
      id: 'vector-corto',
      titulo: 'Un vector de 4 KiB',
      invitacion: 'Las mismas ocho tarjetas suman de dos maneras. Mira qué parte del tiempo es fija.',
      configuracion: CORTO,
      comparar: { rotulos: ['En anillo', 'En árbol'], configuracion: { ...CORTO, manera: 'arbol' } },
      horizonte: 20,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: 'En el anillo cada mensaje lleva 512 bytes, y en el árbol, los 4 KiB. ¿Quién acaba antes?',
        opciones: ['El anillo', 'El árbol', 'Acaban a la vez'],
        correcta: ([anillo, arbol]) => (dura(anillo) < dura(arbol) ? 0 : dura(arbol) < dura(anillo) ? 1 : 2),
        explicacion: ([anillo, arbol]) =>
          `El anillo tarda ${enTiempo(dura(anillo))}, y el árbol, ${enTiempo(dura(arbol))}. Con tan pocos bytes, un mensaje cuesta casi lo mismo lleve lo que lleve, y el anillo necesita ${String(anillo.estado.rondas)} seguidos. El árbol, ${String(arbol.estado.rondas)}.`,
      },
      fotogramas: [0, 6, 14],
    },
    {
      id: 'vector-largo',
      titulo: 'Un vector de 16 MiB',
      invitacion: 'Lo mismo que antes, con un vector cuatro mil veces más largo.',
      configuracion: LARGO,
      comparar: { rotulos: ['En anillo', 'En árbol'], configuracion: { ...LARGO, manera: 'arbol' } },
      horizonte: 20,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: 'El árbol da 6 rondas, y el anillo, 14. ¿Cuánto tarda el anillo con un vector largo?',
        opciones: [
          'Más del doble que el árbol',
          'Lo mismo, poco más o menos',
          'Menos de la mitad que el árbol',
        ],
        correcta: ([anillo, arbol]) => {
          const veces = dura(anillo) / dura(arbol);
          return veces > 2 ? 0 : veces < 0.5 ? 2 : 1;
        },
        explicacion: ([anillo, arbol]) =>
          `Tarda ${enTiempo(dura(anillo))}, y el árbol, ${enTiempo(dura(arbol))}. En cada ronda del árbol viaja el vector entero, y en cada una del anillo, la octava parte. Ahora los 10 µs de cada mensaje no se notan.`,
      },
      fotogramas: [0, 6, 14],
    },
    {
      id: 'enlace-rapido',
      titulo: 'Un enlace 34 veces más rápido',
      invitacion:
        'El mismo anillo y el mismo vector de 1 MiB, por los NVLink de una H100 y por el PCIe de un portátil.',
      configuracion: { ...DOS_ENLACES, caudal: NVLINK },
      comparar: { rotulos: ['Por NVLink', 'Por PCIe'], configuracion: DOS_ENLACES },
      horizonte: 20,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: 'Por NVLink pasan 450 GB cada segundo, y por este PCIe, 13,4. ¿Cuánto se gana?',
        opciones: ['Tarda unas 34 veces menos', 'Tarda unas 10 veces menos', 'Tarda más o menos la mitad'],
        correcta: ([nvlink, pcie]) => {
          const veces = dura(pcie) / dura(nvlink);
          return veces > 20 ? 0 : veces > 5 ? 1 : 2;
        },
        explicacion: ([nvlink, pcie]) =>
          `Baja de ${enTiempo(dura(pcie))} a ${enTiempo(dura(nvlink))}. Pasar los bytes sí cuesta 34 veces menos. Lo que queda son ${String(nvlink.estado.rondas)} mensajes seguidos de 10 µs, y a esos les da igual el caudal.`,
      },
      fotogramas: [0, 7, 14],
    },
    {
      id: 'libre',
      titulo: 'A tu manera',
      invitacion:
        'Cambia el tamaño, las tarjetas y el enlace. Abajo está lo que tardarían las tres maneras con cualquier tamaño.',
      configuracion: LIBRE,
      horizonte: 20,
      fotogramas: [0, 7, 14],
    },
  ],
};

export default registrar(mesaDelAllreduce);
