import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export const mesaDeLosReinicios: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-reinicios-por-incertidumbre',
    titulo: 'Lo que cuesta no fiarse del reloj',
    resumen: 'Una transacción que lee cinco datos mientras otras los cambian, con el margen que quieras.',
    representa: [
      'Cómo sube su marca CockroachDB cuando encuentra algo dudoso, y cuándo tiene que empezar otra vez.',
      'Cinco datos que cambian, leídos en 200 ms y con relojes que se separan 20 ms como mucho, como en el ejemplo.',
      'Lo que se le escapa si el margen es menor que lo que se separan los relojes.',
    ],
    omite: [
      'Las escrituras de la propia transacción.',
      'El contador que va detrás de la hora en un reloj híbrido.',
      'Que un nodo se apaga solo si ve que su reloj se separa demasiado.',
    ],
    fuentes: [
      { recurso: '16_pap_2020_taft_cockroachdb_geo_distributed_sql_sigmod', lugar: '§3.4, p. 6' },
      { recurso: '16_pap_2020_taft_cockroachdb_geo_distributed_sql_sigmod', lugar: '§4.2, p. 8' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'medio-segundo',
      titulo: 'Con un margen de medio segundo',
      invitacion:
        'Cada barra es un dato, cortada por donde cambia. Baja el margen y mira cuándo deja de repetir, y cuándo empieza a leer algo atrasado.',
      configuracion: { margen: 500, reloj: -8 },
      horizonte: 16,
      fotogramas: [0, 1, 3, 6, 13],
    },
  ],
};

export default registrar(mesaDeLosReinicios);
