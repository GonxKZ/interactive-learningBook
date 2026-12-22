/** Lo que se dice de cada paso, antes y después de darlo. */
import { CUARTOS_POR_MICROSEGUNDO, tareaDe } from './maquina.ts';
import type { Estado, Estrategia, Hecho } from './maquina.ts';

const FRACCIONES = ['', ',25', ',5', ',75'] as const;

/** Un rato en microsegundos: «1 µs», «0,5 µs». */
export const enMicrosegundos = (cuartos: number): string =>
  `${Math.floor(cuartos / CUARTOS_POR_MICROSEGUNDO)}${FRACCIONES[cuartos % CUARTOS_POR_MICROSEGUNDO] ?? ''} µs`;

export const contarPaquetes = (cuantos: number): string =>
  cuantos === 1 ? '1 paquete' : `${cuantos} paquetes`;

/** Una parte de un total, en tanto por ciento. */
export const enPorcentaje = (parte: number, total: number): string =>
  `${total === 0 ? 0 : Math.round((100 * parte) / total)} %`;

export const NOMBRES: Readonly<Record<Estrategia, string>> = {
  interrupcion: 'un aviso por paquete',
  sondeo: 'preguntar siempre',
  agrupar: 'un aviso por grupo',
  mezcla: 'un aviso y después preguntar',
};

/** Qué va a pasar en el siguiente paso, en pocas palabras. */
export function describirPaso(estado: Estado): string {
  switch (tareaDe(estado)) {
    case 'entrar':
      return 'El aparato interrumpe';
    case 'preguntar':
      return 'El núcleo pregunta al aparato';
    case 'tratar':
      return 'El núcleo trata un paquete';
    case 'calcular':
      return estado.preguntando ? 'El núcleo cede el procesador' : 'Corren los programas';
  }
}

function contarTarea({ tarea, cuanto, paquetes, cede }: Hecho): string {
  const rato = enMicrosegundos(cuanto);
  switch (tarea) {
    case 'entrar':
      return paquetes === 0
        ? `El aparato interrumpe. Atenderlo cuesta ${rato}, y el núcleo no tiene dónde guardar más paquetes.`
        : `El aparato interrumpe. Atenderlo cuesta ${rato}, y el núcleo recoge ${contarPaquetes(paquetes)}.`;
    case 'preguntar':
      return paquetes === 0
        ? `El núcleo pregunta al aparato durante ${rato} y no hay nada.`
        : `El núcleo pregunta al aparato durante ${rato} y recoge ${contarPaquetes(paquetes)}.`;
    case 'tratar':
      return paquetes === 0
        ? 'Se acaba el tiempo con un paquete a medias.'
        : `El núcleo trata un paquete en ${rato}.`;
    case 'calcular':
      return cede
        ? `El núcleo ya ha tratado bastantes y cede el procesador. Los programas corren ${rato}.`
        : `Los programas corren ${rato}.`;
  }
}

/** Lo que ha pasado en el aparato mientras tanto. */
function contarLlegadas({ llegadas, perdidas }: Hecho): string {
  if (llegadas === 0) return '';
  const llegan = `${llegadas === 1 ? 'Llega' : 'Llegan'} ${contarPaquetes(llegadas)}`;
  if (perdidas === 0) return ` ${llegan}.`;
  if (perdidas === llegadas) return ` ${llegan} y no ${llegadas === 1 ? 'cabe' : 'caben'}.`;
  return ` ${llegan} y ${perdidas === 1 ? 'uno no cabe' : `${perdidas} no caben`}.`;
}

export const contarHecho = (hecho: Hecho): string =>
  hecho.cuanto === 0 ? 'Ya se ha acabado el tiempo.' : `${contarTarea(hecho)}${contarLlegadas(hecho)}`;
