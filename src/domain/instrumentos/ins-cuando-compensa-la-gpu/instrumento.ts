import { enTiempo } from '#dominio/instrumentos/comun-tiempos/tiempos.ts';
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { desdeCuantas, mudanza, tarda, una } from './cuentas.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const GRANDE: Configuracion = { puntos: 16_777_216, veces: 6, datos: 'cpu', deprisa: 100 };
const CUANTAS = ['Desde la primera', 'Hacen falta unas cuantas', 'No gana nunca'] as const;
const cualEs = (estado: Estado): 0 | 1 | 2 => {
  const desde = desdeCuantas(estado);
  return desde === null ? 2 : desde === 1 ? 0 : 1;
};
const losDos = (estado: Estado, seguidas: number): string =>
  `${enTiempo(tarda('cpu', estado, seguidas))} en la CPU y ${enTiempo(tarda('gpu', estado, seguidas))} en la GPU`;

export const mesaDeCompensa: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-cuando-compensa-la-gpu',
    titulo: 'Cuándo compensa llevarlo a la GPU',
    resumen:
      'La misma transformada de Fourier, una vez detrás de otra, en la CPU y en la GPU. Mover los datos se paga una vez, y con las veces se ve si sale a cuenta.',
    representa: [
      'Lo que tarda cada transformada en la GPU, medido en el capítulo.',
      'Lo que cuesta llevar los datos y traerlos, que lo paga quien no los tiene.',
      'Cuántas hay que hacer seguidas para que acabe antes la GPU.',
    ],
    omite: [
      'La CPU no está medida. Se elige cuántas operaciones hace por segundo, y se cuentan cinco por punto en cada vuelta. Una de verdad irá más despacio cuando los datos no le quepan en la caché.',
      'Hacer el plan. En el capítulo, el primero costó 194 ms, y vale para todas.',
      'Que muchas transformadas cortas se pueden pedir en una sola llamada. Así, si los datos ya están en la GPU, sí gana ella.',
      'La ida y la vuelta se han medido juntas. Aquí se dibuja la mitad a cada lado.',
    ],
    fuentes: [{ recurso: '17-2026-nvidia-cufft-13-5', lugar: '§2.1' }],
  },
  motor,
  escenarios: [
    {
      id: 'el-viaje-se-paga-una-vez',
      titulo: 'El viaje se paga una vez',
      invitacion:
        'Dieciséis millones de puntos que están en la CPU, y una CPU que hace cien mil millones de operaciones por segundo. Se transforman hasta seis veces seguidas.',
      configuracion: GRANDE,
      horizonte: GRANDE.veces + 1,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántas hay que hacer seguidas para que acabe antes la GPU?',
        opciones: CUANTAS,
        correcta: ([{ estado }]) => cualEs(estado),
        explicacion: ([{ estado }]) =>
          `Bastan ${String(desdeCuantas(estado))}. Con una son ${losDos(estado, 1)}, y casi todo lo de la GPU es el viaje, ${enTiempo(mudanza('gpu', estado))}. Con dos son ${losDos(estado, 2)}, porque el viaje no se repite. Cada una más cuesta ${enTiempo(una('cpu', estado))} en la CPU y ${enTiempo(una('gpu', estado))} en la GPU.`,
      },
      fotogramas: [1, 2, GRANDE.veces],
    },
    {
      id: 'una-corta',
      titulo: 'Y si son cortas',
      invitacion: 'Lo mismo con 4096 puntos, seis veces seguidas.',
      configuracion: { ...GRANDE, puntos: 4096 },
      horizonte: GRANDE.veces + 1,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántas hay que hacer seguidas para que acabe antes la GPU?',
        opciones: CUANTAS,
        correcta: ([{ estado }]) => cualEs(estado),
        explicacion: ([{ estado }]) =>
          `Da igual cuántas se hagan. Cada una son ${enTiempo(una('cpu', estado))} en la CPU y ${enTiempo(una('gpu', estado))} en la GPU, casi todos de lanzar el kernel y esperar a que acabe. Con cada una se pierde lo mismo otra vez.`,
      },
      fotogramas: [1, 3, GRANDE.veces],
    },
    {
      id: 'libre',
      titulo: 'Tu caso',
      invitacion:
        'Elige cuántos puntos son, cuántas veces se transforman, dónde están los datos y lo deprisa que va tu CPU.',
      configuracion: { puntos: 1_048_576, veces: 8, datos: 'cpu', deprisa: 30 },
      horizonte: 17,
      fotogramas: [1, 4, 8],
    },
  ],
};

export default registrar(mesaDeCompensa);
