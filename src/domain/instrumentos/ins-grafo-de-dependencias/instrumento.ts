/** El grafo de dependencias de una mezcla de transacciones, paso a paso. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { PasoDado } from './historia.ts';
import { cicloDe, escribirPaso, leerHistoria } from './historia.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { motor } from './motor.ts';

const pasosDe = (escrita: string): readonly PasoDado[] => leerHistoria(escrita) ?? [];

/** El paso con el que aparece el primer ciclo. */
const elQueCierra = ({ cuantas, historia }: Estado): PasoDado | undefined =>
  historia.find((_, lugar) => cicloDe(cuantas, historia.slice(0, lugar + 1)) !== null);

export const mesaDelGrafo: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-grafo-de-dependencias',
    titulo: 'Quién tiene que ir antes',
    resumen:
      'Los pasos de dos o tres transacciones, en el orden que quieras, y el grafo que sale de los que chocan. Si se cierra un ciclo, no hay ningún orden en serie que dé lo mismo.',
    representa: [
      'Los pasos que chocan, que son los de transacciones distintas sobre el mismo dato cuando uno de los dos escribe.',
      'La flecha que sale de cada choque, y el momento en que se cierra el ciclo.',
      'Un orden en serie equivalente, mientras lo haya.',
    ],
    omite: [
      'Cómo lo evita una base de datos. Aquí nadie espera ni aborta, y se dejan pasar todas las mezclas.',
      'Los valores. Hay mezclas con ciclo que acaban bien por casualidad, o porque nadie lee lo que se ha pisado.',
      'Las filas nuevas que cumplen una condición, que chocan sin que se vea un dato común.',
    ],
    fuentes: [
      {
        recurso: '16_gui_2024_cmu_15445_16_concurrencycontrol',
        lugar: '§6, pp. 3 y 4, los conflictos y el grafo',
      },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'quien-va-antes',
      titulo: 'La segunda adelanta a la primera',
      invitacion:
        'Dos transacciones leen y escriben A y luego B. Da los pasos en el orden que quieras. Si no eliges, la 2 se cuela a mitad de la 1.',
      configuracion: { pasos: pasosDe('r1(A) w1(A) r2(A) w2(A) r2(B) w2(B) r1(B) w1(B)') },
      horizonte: 8,
      fotogramas: [0, 3, 6, 7],
      prediccion: {
        pregunta: '¿En qué paso se cierra el ciclo, si no eliges tú?',
        opciones: ['Cuando la 2 lee A', 'Cuando la 2 lee B', 'Cuando la 1 lee B', 'No se cierra'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => {
          const paso = elQueCierra(estado);
          return paso === undefined ? 3 : paso.tx === 1 ? 2 : paso.dato === 'A' ? 0 : 1;
        },
        explicacion: ([{ estado }]) => {
          const paso = elQueCierra(estado);
          return paso === undefined
            ? 'Todas las flechas van en el mismo sentido.'
            : `Con ${escribirPaso(paso)}. Con A, la 1 había ido delante. Con B llega detrás de la 2, y sale una flecha en el otro sentido.`;
        },
      },
    },
    {
      id: 'por-su-orden',
      titulo: 'Mezcladas y como en serie',
      invitacion:
        'Dos transacciones leen y escriben A y luego B, y se mezclan. La 1 va siempre delante, primero en A y después en B. Mira hacia dónde van las flechas.',
      configuracion: { pasos: pasosDe('r1(A) w1(A) r2(A) w2(A) r1(B) w1(B) r2(B) w2(B)') },
      horizonte: 8,
      fotogramas: [0, 4, 8],
    },
    {
      id: 'libre',
      titulo: 'Escribe tu historia',
      invitacion:
        'Escribe los pasos con su transacción y su dato, por ejemplo «r1(A) w2(A)», y dalos en ese orden o en otro.',
      configuracion: { pasos: pasosDe('r1(A) w2(A) w2(B) r3(B) w3(C) r1(C)') },
      horizonte: 6,
      fotogramas: [0, 3, 6],
    },
  ],
};

export default registrar(mesaDelGrafo);
