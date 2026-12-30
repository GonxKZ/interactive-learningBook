/** Las ocho notas del capítulo, que se ordenan pareja a pareja con `qsort` o con `std::sort`. */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { fotoDe, pasosDe } from './foto.ts';
import type { Foto } from './foto.ts';
import { estaEnOrden } from './ordenar.ts';
import { examinar, PRIMER_NIVEL } from './piezas.ts';
import { enFila, narrar } from './textos.ts';

const queCambia = (antes: Foto, despues: Foto) => ({
  array: enFila(antes.array) !== enFila(despues.array),
  aparte: enFila(antes.aparte) !== enFila(despues.aparte),
});

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-qsort-frente-a-sort',
  iniciar: ({ manera, lista }) => ({ manera, lista, pasos: 0 }),
  reducir: (estado) => {
    const despues: Estado = { ...estado, pasos: estado.pasos + 1 };
    if (despues.pasos > pasosDe(estado)) return { estado, sucesos: [{ tipo: 'acabado' }] };
    const foto = fotoDe(despues);
    const cambia = queCambia(fotoDe(estado), foto);
    const { manera } = estado;
    return {
      estado: despues,
      sucesos: [
        foto.pareja === null
          ? {
              tipo: 'colocadas',
              manera,
              array: foto.orden.final,
              enOrden: estaEnOrden(foto.orden.final),
              cambia,
            }
          : { tipo: 'comparadas', manera, pareja: foto.pareja, cambia },
      ],
    };
  },
  siguiente: (estado) => (estado.pasos < pasosDe(estado) ? { tipo: 'seguir' } : null),
  describir: (_, estado) => {
    const faltan = pasosDe(estado) - estado.pasos;
    return faltan > 1
      ? 'Se compara otra pareja'
      : faltan === 1
        ? 'Se colocan las que faltan'
        : 'Ya ha acabado';
  },
  narrar,
  piezas: () => PRIMER_NIVEL,
  examinar,
  invariantes: [
    {
      nombre: 'no se pierde ninguna nota ni sale otra',
      seCumple: (estado) => {
        const { orden, array, aparte, pareja } = fotoDe(estado);
        const fuera = pareja?.uno === 'fuera' ? aparte : [];
        const hay = [...array, ...fuera].filter((nota) => nota !== null);
        return enFila(hay.toSorted((a, b) => a - b)) === enFila(orden.final.toSorted((a, b) => a - b));
      },
    },
    {
      nombre: 'no se dan más pasos de los que hay',
      seCumple: (estado) => estado.pasos >= 0 && estado.pasos <= pasosDe(estado),
    },
    {
      nombre: 'al acabar están en orden',
      seCumple: (estado) => {
        const { acabado, orden } = fotoDe(estado);
        return !acabado || estaEnOrden(orden.final);
      },
      // La que lee dos notas por cada una es la que viene a romperlo.
      exigible: ({ manera, lista }) => manera !== 'qsort-double' || lista === 'al-reves',
    },
  ],
};
