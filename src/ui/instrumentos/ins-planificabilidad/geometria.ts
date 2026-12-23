/** Dónde va cada cosa en el dibujo de las tareas periódicas. Todo en milisegundos. */
import { tiempoDeRespuesta } from '#dominio/instrumentos/ins-planificabilidad/cuentas.ts';
import { ratosDe, trabajosDe } from '#dominio/instrumentos/ins-planificabilidad/historia.ts';
import {
  iniciar,
  plazoDe,
  reducir,
  siguiente,
} from '#dominio/instrumentos/ins-planificabilidad/simulacion.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-planificabilidad/simulacion.ts';
import { escalaPara, zonasDe } from '../linea-de-tiempo/tiempo.ts';
import type { Escala, Historia, Trecho } from '../linea-de-tiempo/tiempo.ts';

/** Reparte la línea entera entre unos trechos que dejan huecos: la mitad de cada hueco, para cada vecino. */
export const repartirHuecos = (trechos: readonly Trecho[], hasta: number): readonly Trecho[] =>
  trechos.map((trecho, lugar) => {
    const antes = trechos[lugar - 1];
    const despues = trechos[lugar + 1];
    return {
      desde: antes === undefined ? 0 : (antes.hasta + trecho.desde) / 2,
      hasta: despues === undefined ? Math.max(hasta, trecho.hasta) : (trecho.hasta + despues.desde) / 2,
    };
  });

/** Dónde responde al dedo cada trecho de un renglón. */
export const zonasDelRenglon = (trechos: readonly Trecho[], hasta: number, dedo: number): readonly Trecho[] =>
  zonasDe(repartirHuecos(trechos, hasta), dedo);

/** Los saltos de la cuenta de la respuesta: cada uno empieza donde acabó el anterior. */
export const saltosDe = (pasos: readonly number[]): readonly Trecho[] =>
  pasos.map((hasta, lugar) => ({ desde: pasos[lugar - 1] ?? 0, hasta }));

/** La historia en cada uno de sus momentos: el último rato tiene menos sitio que cuando ya hay otro detrás. */
const momentosDe = (configuracion: Configuracion, pasos: number): readonly Estado[] => {
  const momentos = [iniciar(configuracion)];
  for (let estado = momentos[0]; estado !== undefined && momentos.length <= pasos;) {
    const accion = siguiente(estado);
    if (accion === null) break;
    ({ estado } = reducir(estado, accion));
    momentos.push(estado);
  }
  return momentos;
};

/** Hasta dónde llega el papel: hasta el último plazo que hay a la vista. */
export const hastaDonde = ({ tareas, ahora }: Estado, ventana: number): number =>
  Math.max(ventana, ahora, ...tareas.map(plazoDe));

/** El ancho de la línea de tiempo en el papel más estrecho y lo que ocupa un número del eje, en píxeles. */
const PAPEL = 150;
const NUMERO = 28;

/** Cada cuánto hay un número en el eje impreso, donde el tiempo se encoge hasta que cabe entero. */
export const saltoEnPapel = (ventana: number): number =>
  [5, 10, 20, 50, 100, 200].find((salto) => (salto * PAPEL) / ventana >= NUMERO) ?? 500;

/** Los renglones que se tocan con el dedo en un momento: los trabajos, los ratos y los saltos de cada tarea. */
function renglonesDe(estado: Estado): readonly Historia[] {
  const hasta = hastaDonde(estado, 0);
  const ratos = ratosDe(estado);
  return estado.tareas.flatMap((_, cual): readonly Historia[] => {
    const trabajos = trabajosDe(estado, cual).map(({ llego, plazo }) => ({ desde: llego, hasta: plazo }));
    const suyos = ratos.filter(({ tarea }) => tarea === cual);
    const { pasos: vueltas } = tiempoDeRespuesta(estado.tareas, cual);
    return [
      { trozos: trabajos, hasta },
      { trozos: repartirHuecos(suyos, hasta), hasta },
      ...(estado.regla === 'rm' ? [{ trozos: saltosDe(vueltas), hasta }] : []),
    ];
  });
}

export const escalaDe = (configuraciones: readonly Configuracion[], pasos: number): Escala =>
  escalaPara(
    configuraciones.flatMap((configuracion) => momentosDe(configuracion, pasos)).flatMap(renglonesDe),
  );

/** Cuánto mide la regla de la cuenta: hasta el 100 % o hasta lo que piden, si es más. */
export const largoDeLaRegla = (uso: number): number => Math.max(1, uso);
