/** Dónde va cada cosa en el dibujo de las tareas periódicas. Todo en milisegundos. */
import { tiempoDeRespuesta } from '#dominio/instrumentos/ins-planificabilidad/cuentas.ts';
import { ratosDe } from '#dominio/instrumentos/ins-planificabilidad/historia.ts';
import {
  iniciar,
  plazoDe,
  reducir,
  siguiente,
} from '#dominio/instrumentos/ins-planificabilidad/simulacion.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-planificabilidad/simulacion.ts';
import { repartirHuecos } from '../linea-de-tiempo/renglones.ts';
import { escalaPara, numerosDelEje } from '../linea-de-tiempo/tiempo.ts';
import type { Escala, Historia, Trecho } from '../linea-de-tiempo/tiempo.ts';

/** Los saltos de la cuenta de la respuesta: cada uno empieza donde acabó el anterior. */
export const saltosDe = (pasos: readonly number[]): readonly Trecho[] =>
  pasos.map((hasta, lugar) => ({ desde: pasos[lugar - 1] ?? 0, hasta }));

const recorrer = (configuracion: Configuracion, pasos: number): Estado => {
  let estado = iniciar(configuracion);
  for (let paso = 0; paso < pasos; paso += 1) {
    const accion = siguiente(estado);
    if (accion === null) break;
    ({ estado } = reducir(estado, accion));
  }
  return estado;
};

/** Hasta dónde llega el papel: hasta el último plazo que hay a la vista. */
export const hastaDonde = ({ tareas, ahora }: Estado, ventana: number): number =>
  Math.max(ventana, ahora, ...tareas.map(plazoDe));

/** Los renglones de una historia que se tocan con el dedo: los trabajos, los ratos y los saltos de cada tarea. */
function renglonesDe(configuracion: Configuracion, pasos: number): readonly Historia[] {
  const estado = recorrer(configuracion, pasos);
  const hasta = hastaDonde(estado, 0);
  const ratos = ratosDe(estado);
  return estado.tareas.flatMap(({ periodo }, cual): readonly Historia[] => {
    const trabajos = numerosDelEje(hasta, periodo).map((llega) => ({ desde: llega, hasta: llega + periodo }));
    const suyos = ratos.filter(({ tarea }) => tarea === cual);
    const { pasos: vueltas } = tiempoDeRespuesta(estado.tareas, cual);
    return [
      { trozos: trabajos, hasta },
      { trozos: repartirHuecos(suyos, hasta), hasta },
      ...(configuracion.regla === 'rm' ? [{ trozos: saltosDe(vueltas), hasta }] : []),
    ];
  });
}

export const escalaDe = (configuraciones: readonly Configuracion[], pasos: number): Escala =>
  escalaPara(configuraciones.flatMap((configuracion) => renglonesDe(configuracion, pasos)));

/** Cuánto mide la regla de la cuenta: hasta el 100 % o hasta lo que piden, si es más. */
export const largoDeLaRegla = (uso: number): number => Math.max(1, uso);
