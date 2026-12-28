import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { candidatas, motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const unaRonda: Configuracion = {
  lineas: 16,
  secreto: 11,
  acierto: 280,
  fallo: 1080,
  ruido: 0,
  umbral: 680,
  ajenas: [],
  vaciar: true,
  rondas: 1,
  semilla: 2018,
};

const cuantasRapidas = ({ rapidas }: Estado): number => rapidas.filter((veces) => veces > 0).length;

export const mesaDeFlushReload: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-flush-and-reload',
    titulo: 'Averiguar qué ha leído otro con un reloj',
    resumen:
      'Una función lee una de dieciséis líneas y no lo cuenta. Se vacía la caché, se la deja actuar y se cronometra cada línea.',
    representa: [
      'Los tres pasos de Flush+Reload: echar las líneas de la caché, dejar actuar a la víctima y cronometrar una lectura de cada una.',
      'Que medir una línea la trae a la caché, de modo que en cada ronda solo vale la primera medida.',
      'Que lo que hagan otros programas en ese rato se ve igual que lo que hace la víctima.',
    ],
    omite: [
      'El ruido de verdad. Aquí es un número al azar que se suma o se resta al tiempo, con una semilla fija para que salga siempre lo mismo.',
      'La precarga del hardware, que trae líneas vecinas sin que nadie las pida, y las demás cachés por las que pasa una línea.',
      'La especulación. La víctima lee su línea sin más; lo que cuenta aquí es cómo se descubre.',
    ],
    fuentes: [
      { recurso: 'kocher-2019-spectre', lugar: '§II.E, pág. 4' },
      { recurso: 'lipp-2018-meltdown', lugar: 'fig. 4, pág. 5' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'una-ronda',
      titulo: 'Una ronda sin ruido',
      invitacion:
        'La víctima lee una línea y no dice cuál. Averígualo midiendo, y prueba a medir dos veces la misma.',
      configuracion: unaRonda,
      horizonte: 18,
      fotogramas: [0, 2, 18],
    },
    {
      id: 'sin-vaciar',
      titulo: 'Con la caché vacía y sin vaciarla',
      invitacion:
        'Las dos historias hacen lo mismo, salvo el primer paso. Mira cuántas líneas salen rápidas.',
      configuracion: unaRonda,
      comparar: { rotulos: ['Vaciando antes', 'Sin vaciar'], configuracion: { ...unaRonda, vaciar: false } },
      horizonte: 18,
      fotogramas: [0, 2, 18],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántas líneas salen rápidas si nadie las echa antes de la caché?',
        opciones: ['Ninguna', 'Solo la que ha leído la víctima', 'Todas'],
        correcta: ([, sinVaciar]) => {
          const cuantas = cuantasRapidas(sinVaciar.estado);
          if (cuantas === 0) return 0;
          return cuantas === 1 ? 1 : 2;
        },
        explicacion: ([vaciando, sinVaciar]) =>
          `Vaciando antes sale rápida ${cuantasRapidas(vaciando.estado)}, y sin vaciar, ${cuantasRapidas(sinVaciar.estado)}. Las líneas ya estaban en la caché de usos anteriores, y la lectura de la víctima no cambia nada. Para que una huella se vea, antes hay que borrar.`,
      },
    },
    {
      id: 'con-gente-alrededor',
      titulo: 'Tres rondas con otro programa en marcha',
      invitacion:
        'Otro programa usa algunas de estas líneas y las medidas bailan. Averigua cuál lee la víctima con las menos medidas que puedas.',
      configuracion: {
        ...unaRonda,
        secreto: 6,
        ruido: 120,
        ajenas: [[2, 13], [13], [2, 9]],
        rondas: 3,
      },
      horizonte: 54,
      fotogramas: [0, 18, 54],
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántas líneas siguen siendo sospechosas después de tres rondas completas?',
        opciones: ['Una', 'Dos', 'Cuatro'],
        correcta: ([{ estado }]) => {
          const cuantas = candidatas(estado).length;
          if (cuantas === 1) return 0;
          return cuantas === 2 ? 1 : 2;
        },
        explicacion: ([{ estado }]) =>
          `Han salido rápidas alguna vez ${cuantasRapidas(estado)} líneas, y solo la ${candidatas(estado)[0] ?? 0} en las ${estado.rondas} rondas. Lo que hace otro programa no se repite siempre, y lo que hace la víctima sí.`,
      },
    },
  ],
};

export default registrar(mesaDeFlushReload);
