/** Los dos médicos que quieren librar, con y sin quien vigile lo que no han visto. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { motor } from './motor.ts';

export const mesaDeLosMedicos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-medicos-de-guardia',
    titulo: 'Dos médicos y una guardia',
    resumen:
      'Alba y Bruno quieren librar la misma noche. Cada uno mira el cuadro y, si está el otro, se apunta. Tú decides quién va dando los pasos.',
    representa: [
      'La foto de la que lee cada transacción, que se hace con la primera lectura.',
      'Que lo que se escribe no lo ve nadie más hasta que se confirma.',
      'Las flechas de quien no ha visto lo que escribía el otro, y a quién se aborta cuando hay una en cada sentido.',
    ],
    omite: [
      'Volver a intentarlo. Quien aborta se queda como estaba.',
      'Las flechas de las otras clases. PostgreSQL tampoco las sigue todas, y por eso a veces aborta sin que haga falta.',
      'Cómo elige PostgreSQL a quién abortar. Aquí cae siempre el que da el paso.',
    ],
    fuentes: [
      {
        recurso: '16_pap_2012_ports_grittner_serializable_snapshot_isolation_postgresql_vldb',
        lugar: '§2.1.1 y §3.2, los médicos y las dos antidependencias seguidas',
      },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'una-foto-vieja',
      titulo: 'Bruno se queda a medias',
      invitacion:
        'Bruno lee su fila y se distrae. Mientras tanto, Alba lo hace todo y confirma. Después sigue Bruno. Si quieres otro orden, elige tú quién da cada paso.',
      configuracion: {
        protocolo: 'flechas',
        orden: ['bruno', 'alba', 'alba', 'alba', 'alba', 'bruno', 'bruno'],
      },
      horizonte: 7,
      fotogramas: [0, 4, 6, 7],
      prediccion: {
        pregunta: '¿Qué verá Bruno en la fila de Alba, cuando ella ya haya confirmado?',
        opciones: ['Que Alba libra', 'Que Alba sigue de guardia'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => (estado.transacciones.bruno.foto?.cuadro.alba === 'libre' ? 0 : 1),
        explicacion: ([{ estado }]) =>
          `Ve «${estado.transacciones.bruno.foto?.cuadro.alba ?? ''}», y en el cuadro pone «${estado.cuadro.alba}». Su foto se hizo con la primera lectura, antes de que Alba confirmara. Por eso intenta librar él también, y por eso hay que vigilar.`,
      },
    },
    {
      id: 'solo-la-foto',
      titulo: 'Sin nadie que vigile',
      invitacion:
        'Alba y Bruno quieren librar la misma noche, y la base de datos solo compara lo que ha escrito cada uno. Elige tú quién da cada paso.',
      configuracion: {
        protocolo: 'foto',
        orden: ['alba', 'alba', 'bruno', 'bruno', 'alba', 'bruno', 'alba', 'bruno'],
      },
      horizonte: 8,
      fotogramas: [0, 4, 6, 8],
    },
    {
      id: 'libre',
      titulo: 'Tú decides',
      invitacion: 'Elige si se vigilan las flechas y ve dando los pasos de uno y de otro.',
      configuracion: {
        protocolo: 'flechas',
        orden: ['alba', 'alba', 'bruno', 'bruno', 'alba', 'bruno', 'alba'],
      },
      horizonte: 7,
      fotogramas: [0, 4, 7],
    },
  ],
};

export default registrar(mesaDeLosMedicos);
