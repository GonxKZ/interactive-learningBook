import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export const mesaDeContadores: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-contencion-de-atomicos',
    titulo: 'Entre cuántos se reparte la cola',
    resumen:
      'Sesenta y siete millones de sumas se reparten entre más o menos contadores, seguidos en la memoria o cada uno en su línea. Lo que tarda cada reparto queda apuntado.',
    representa: [
      'Las sumas que le tocan a cada contador, que se hacen de una en una.',
      'Las líneas que tiene que tocar un warp para hacer sus 32 sumas.',
      'Cuándo los contadores dejan de caber en la L2.',
    ],
    omite: [
      'Los tiempos son los medidos en el capítulo con esta tarjeta. No se calcula ninguno, y por eso no se puede probar con otros números.',
      'Lo que cuesta sumar al final todos los contadores para saber el total.',
      'Los repartos que hace el compilador por su cuenta, juntando las sumas de un warp.',
    ],
    fuentes: [
      { recurso: '17-2023-cmu-15418-lec08-perf2', lugar: 'págs. 52 y 53' },
      { recurso: '17-2026-nvidia-nsight-kernel-profiling-guide', lugar: 'pág. 63' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'libre',
      titulo: 'Reparte los contadores',
      invitacion:
        'Empieza con uno para todos y ve poniendo más. Cuando quieras, sepáralos y repite. Las pruebas que vayas haciendo se quedan en el dibujo.',
      configuracion: { sitio: 'juntos' },
      horizonte: 10,
      fotogramas: [1, 5, 9],
    },
  ],
};

export default registrar(mesaDeContadores);
