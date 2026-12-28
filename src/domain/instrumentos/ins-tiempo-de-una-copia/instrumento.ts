import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { ENLACE, FIJO, MAS_COPIAS } from './copias.ts';
import { enTiempo, lleno, llenoEscrito, motor, pasado } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const EN_TROZOS: Configuracion = { bytes: 64 * 1024, copias: MAS_COPIAS };

export const mesaDeLaCopia: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-tiempo-de-una-copia',
    titulo: 'En qué se va el tiempo de una copia',
    resumen:
      'Los mismos datos van a la GPU en una copia o en muchas. Se ve cuánto tiempo lleva datos el enlace y cuánto está esperando.',
    representa: [
      `Los ${String(FIJO)} microsegundos que cuesta cada copia, lleve lo que lleve.`,
      'Lo que tardan en cruzar los datos, que depende solo de cuántos son.',
      'Lo que da el enlace contando las esperas.',
    ],
    omite: [
      `Los dos números, ${String(FIJO)} microsegundos y ${numeroEscrito(ENLACE / 1000)} GB/s, son los medidos en el capítulo con memoria fijada. Con la otra se tarda más.`,
      'Juntar los trozos también cuesta. En el capítulo, con eso incluido, se tardaba casi ocho veces menos.',
      'Parte de lo que cuesta una orden es antes de la copia y parte después. Aquí se dibuja todo delante.',
    ],
    fuentes: [{ recurso: '17-2012-harris-optimize-data-transfers', lugar: '§Batching Small Transfers' }],
  },
  motor,
  escenarios: [
    {
      id: 'sueltas-o-juntas',
      titulo: 'Dieciséis copias o una',
      invitacion:
        'Hay que llevar 64 KiB. En la primera historia van en dieciséis copias de 4 KiB, y en la segunda, todos juntos.',
      configuracion: EN_TROZOS,
      comparar: { rotulos: ['De 4 en 4 KiB', 'Todo junto'], configuracion: { ...EN_TROZOS, copias: 1 } },
      horizonte: MAS_COPIAS + 1,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Qué parte del tiempo de la primera lleva datos el enlace?',
        opciones: ['Casi todo el tiempo', 'La mitad', 'Un 3 %'],
        correcta: ([{ estado }]) => (lleno(estado) > 75 ? 0 : lleno(estado) > 25 ? 1 : 2),
        explicacion: ([{ estado: sueltas }, { estado: junta }]) =>
          `Un ${llenoEscrito(sueltas)}. Cada trozo cruza en menos de un tercio de microsegundo y detrás de cada uno se espera ${String(FIJO)}. En total son ${enTiempo(pasado(sueltas))}, y todos juntos, ${enTiempo(pasado(junta))}.`,
      },
      fotogramas: [1, 8, MAS_COPIAS],
    },
    {
      id: 'libre',
      titulo: 'Tus copias',
      invitacion: 'Cambia cuánto hay que llevar y en cuántas copias va.',
      configuracion: { bytes: 2 ** 20, copias: 4 },
      horizonte: MAS_COPIAS + 1,
      fotogramas: [1, 2, 4],
    },
  ],
};

export default registrar(mesaDeLaCopia);
