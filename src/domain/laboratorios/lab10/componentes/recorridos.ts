/** Por dónde pasa la consulta y adónde lleva un apunte. Lo usan el motor y las piezas. */
import { lineasDe } from './componentes.ts';
import { visitasEnDispersos } from './dispersos.ts';
import { vivaEn } from './entidades.ts';
import { medidasDe } from './estado.ts';
import type { Destino, Estado } from './estado.ts';
import { visitasEnTablas } from './tablas.ts';

/** Lo que recorre la consulta entera en cada manera de guardar. */
export function recorridos({
  configuracion,
  dispersos,
  tablas,
}: Pick<Estado, 'configuracion' | 'dispersos' | 'tablas'>) {
  const medidas = medidasDe(configuracion);
  const enDispersos = visitasEnDispersos(dispersos, configuracion.consulta, medidas);
  const enTablas = visitasEnTablas(tablas, medidas);
  return {
    enDispersos,
    enTablas,
    lineas: {
      dispersos: lineasDe(enDispersos.flatMap(({ toques }) => toques)).size,
      tablas: lineasDe(enTablas.flatMap(({ toques }) => toques)).size,
    },
    preguntas: enDispersos.reduce((suma, { preguntas }) => suma + preguntas.length, 0),
    encontradas: enTablas.length,
  };
}

/** A quién llega un apunte: mira si en ese índice hay alguien vivo con la misma generación. */
export function resolver({ entidades, configuracion }: Estado, apunte: Estado['apuntes'][number]) {
  const ahora = vivaEn(entidades, apunte.indice);
  const pasa =
    ahora !== undefined && (configuracion.bitsDeGeneracion === 0 || ahora.generacion === apunte.generacion);
  let destino: Destino = 'nadie';
  if (pasa) destino = ahora.nacida === apunte.nacida ? 'la-suya' : 'otra';
  return { destino, ahora: ahora?.generacion ?? null };
}
