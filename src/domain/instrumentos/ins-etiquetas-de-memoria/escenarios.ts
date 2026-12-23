import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { avisos, callados, equivocados } from './estado.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const pedir = (bytes: number): Accion => ({ tipo: 'pedir', bytes });
const usar = (puntero: string, byte: number): Accion => ({ tipo: 'usar', puntero, byte });

const REUTILIZACIONES = 12;
const usarElViejo: readonly Accion[] = Array.from({ length: REUTILIZACIONES }, (): readonly Accion[] => [
  { tipo: 'reutilizar', puntero: 'A' },
  usar('A', 0),
]).flat();
const guionDelViejo: readonly Accion[] = [pedir(16), { tipo: 'liberar', puntero: 'A' }, ...usarElViejo];

export const escenarios: readonly [Escena, ...Escena[]] = [
  {
    id: 'pasarse-por-poco',
    titulo: 'Pasarse por poco',
    invitacion:
      'Se piden 24 bytes, que van del 0 al 23, y otro bloque detrás. Después se usan el 23, el 24, el 31 y el 32. Mira en qué grano cae cada uno.',
    configuracion: {
      semilla: 7,
      regla: 'distinta',
      guion: [pedir(24), pedir(16), usar('A', 23), usar('A', 24), usar('A', 31), usar('A', 32)],
    },
    horizonte: 6,
    fotogramas: [2, 4, 6],
    prediccion: {
      segun: 'esta-historia',
      pregunta: 'Los bytes 24, 31 y 32 no son del bloque. ¿En cuántos de los tres avisa el procesador?',
      opciones: ['En los tres', 'En uno', 'En ninguno'],
      correcta: ([{ estado }]) => {
        if (avisos(estado) === 0) return 2;
        return callados(estado) === 0 ? 0 : 1;
      },
      explicacion: ([{ estado }]) =>
        `Avisa en ${avisos(estado)} de ${equivocados(estado).length}. La etiqueta es de los 16 bytes juntos. El bloque ocupa dos granos y le sobran ocho bytes, que llevan su misma etiqueta. El 32 ya es del grano siguiente.`,
    },
  },
  {
    id: 'el-puntero-viejo',
    titulo: 'Un puntero que no se entera',
    invitacion:
      'Se pide un bloque, se libera y su sitio se reutiliza doce veces. Después de cada una se usa el puntero del principio. Fíjate en cuándo coinciden las etiquetas.',
    configuracion: { semilla: 11, regla: 'cualquiera', guion: guionDelViejo },
    horizonte: guionDelViejo.length,
    fotogramas: [1, 2, 4, guionDelViejo.length],
    prediccion: {
      segun: 'esta-historia',
      pregunta: `De las ${REUTILIZACIONES} veces que se usa el puntero viejo, ¿en cuántas no avisa nadie?`,
      opciones: ['En ninguna', 'En una', 'En dos o más'],
      correcta: ([{ estado }]) => Math.min(callados(estado), 2),
      explicacion: ([{ estado }]) =>
        `En ${callados(estado)}. Hay 16 etiquetas, así que en cada reutilización hay una posibilidad entre 16 de que salga la que lleva el puntero. Con otra semilla cambiarían las veces.`,
    },
  },
  {
    id: 'libre',
    titulo: 'A tu manera',
    invitacion:
      'Pide bloques de distintos tamaños, libéralos y usa sus punteros donde no deberías. Busca un uso equivocado que nadie note.',
    configuracion: { semilla: 3, regla: 'distinta', guion: [pedir(24), pedir(40), pedir(16)] },
    horizonte: 3,
    fotogramas: [0, 3],
  },
];
