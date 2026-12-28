import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { corteEscrito, corteVisto, motor, PASOS, tiempoEscrito } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { enLaCpu, enLaGpu } from './costes.ts';

const DESDE = [100, 100_000, 10_000_000] as const;
const DIEZ_SENOS: Configuracion = { senos: 10, hilos: 8, viajan: true };
const UN_SENO: Configuracion = { ...DIEZ_SENOS, senos: 1 };

const porNumero = (estado: Estado): readonly [cpu: string, gpu: string] => [
  tiempoEscrito(enLaCpu(estado).porNumero),
  tiempoEscrito(enLaGpu(estado).porNumero),
];

export const mesaDeQuienGana: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-cuando-gana-la-gpu',
    titulo: 'Desde cuándo gana la GPU',
    resumen:
      'Los senos del capítulo, desde uno hasta cien millones. La CPU empieza enseguida. La GPU paga antes de empezar y después va más deprisa, o no.',
    representa: [
      'El coste fijo de la GPU, que con pocos números lo es todo y con muchos no se nota.',
      'Lo que cuesta cada número en cada máquina, con el viaje y sin él.',
      'Desde cuántos números acaba antes la GPU, si es que llega a ganar.',
    ],
    omite: [
      'Los tiempos salen de los medidos en el capítulo con 64 millones de números. Con pocos, la CPU los tiene en una caché y tarda algo menos.',
      'Lo que cuesta poner en marcha los hilos de la CPU. Con unos miles de números, ocho hilos salen más caros que uno.',
      'Que la GPU puede tener la mitad del viaje hecha, si solo hay que llevar los números o solo traerlos.',
    ],
    fuentes: [{ recurso: '17-2010-lee-debunking-100x-gpu-cpu-isca', lugar: 'ficha' }],
  },
  motor,
  escenarios: [
    {
      id: 'diez-senos',
      titulo: 'Diez senos de cada número',
      invitacion:
        'Los números están en la memoria de la CPU, y los senos se quieren también ahí. En cada paso hay diez veces más números que en el anterior.',
      configuracion: DIEZ_SENOS,
      horizonte: PASOS + 1,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Desde cuántos números acaba antes la GPU?',
        opciones: ['Desde unos cien', 'Desde unos cien mil', 'Desde unos diez millones'],
        correcta: ([{ estado }]) => {
          const donde = corteVisto(estado) ?? Infinity;
          const lejos = DESDE.map((cuantos) => Math.abs(Math.log(donde / cuantos)));
          return lejos.indexOf(Math.min(...lejos));
        },
        explicacion: ([{ estado }]) => {
          const [cpu, gpu] = porNumero(estado);
          return `Desde unos ${corteEscrito(corteVisto(estado) ?? 0)}. Cada número cuesta ${cpu} en la CPU y ${gpu} en la GPU. La ventaja es pequeña, y hace falta juntarla muchas veces para pagar los ${tiempoEscrito(enLaGpu(estado).fijo)} de llegar.`;
        },
      },
      fotogramas: [1, 5, PASOS],
    },
    {
      id: 'ya-estan-alli',
      titulo: 'Un seno, con el viaje y sin él',
      invitacion:
        'Ahora se calcula un solo seno de cada número. En la primera historia los números van y vuelven. En la segunda ya estaban en la GPU, y allí se quedan los senos.',
      configuracion: UN_SENO,
      comparar: {
        rotulos: ['Van y vuelven', 'Ya están allí'],
        configuracion: { ...UN_SENO, viajan: false },
      },
      horizonte: PASOS + 1,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿En cuál llega a ganar la GPU?',
        opciones: ['En las dos, con muchos números', 'Solo si ya están allí', 'En ninguna'],
        correcta: ([viajan, estan]) =>
          corteVisto(viajan.estado) !== null ? 0 : corteVisto(estan.estado) !== null ? 1 : 2,
        explicacion: ([viajan, estan]) => {
          const [cpu, conViaje] = porNumero(viajan.estado);
          const [, sinViaje] = porNumero(estan.estado);
          return `Llevar y traer cada número cuesta más que calcular su seno en la CPU. Son ${conViaje} contra ${cpu}, y eso no lo arregla tener más números. Sin viaje son ${sinViaje}, y la GPU gana desde unos ${corteEscrito(corteVisto(estan.estado) ?? 0)}.`;
        },
      },
      fotogramas: [1, 5, PASOS],
    },
    {
      id: 'libre',
      titulo: 'Con tus cuentas',
      invitacion:
        'Cambia cuántos senos se calculan de cada número, cuántos hilos usa la CPU y si los números tienen que viajar.',
      configuracion: { ...DIEZ_SENOS, senos: 5 },
      horizonte: PASOS + 1,
      fotogramas: [1, 5, PASOS],
    },
  ],
};

export default registrar(mesaDeQuienGana);
