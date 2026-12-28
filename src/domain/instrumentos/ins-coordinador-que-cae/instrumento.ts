import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export const mesaDelCoordinador: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-coordinador-que-cae',
    titulo: 'Si se apaga quien coordina',
    resumen: 'La confirmación en dos fases entre tres ciudades, con un apagón en el milisegundo que quieras.',
    representa: [
      'Los mensajes y las escrituras en disco de las dos fases, con los tiempos del capítulo.',
      'Quién se queda en duda y durante cuánto, y qué pueden averiguar entre las otras dos.',
      'Lo que hace quien coordina al volver, según lo que haya en su disco.',
    ],
    omite: [
      'Que un mensaje se pierda por el camino. Aquí solo se pierden los que llegan a una máquina apagada.',
      'Que se apague quien no coordina.',
      'Los recibos con los que Madrid sabría que ya puede olvidarse de la transacción.',
    ],
    fuentes: [
      {
        recurso: '16_pap_2004_gray_lamport_consensus_on_transaction_commit_paxos_commit',
        lugar: '§3, pp. 7-10',
      },
      { recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes', lugar: '§7.1, pp. 67-69' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'se-apaga-madrid',
      titulo: 'Tres ciudades y un apagón en Madrid',
      invitacion:
        'Elige cuándo se apaga Madrid, y mira cuánto rato se quedan las otras dos con los cerrojos cogidos. También puedes hacer que se pregunten, o encender Madrid.',
      configuracion: { apagon: 60, francfortPuede: true },
      horizonte: 24,
      fotogramas: [0, 7, 9, 12, 16],
    },
  ],
};

export default registrar(mesaDelCoordinador);
