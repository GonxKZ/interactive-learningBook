/**
 * La lista de dieciséis millones de `float` del capítulo, sumada en el orden que se le pida. Las cuentas son las de
 * un procesador: cada suma se redondea al `float` más cercano, y por eso acaba en los mismos bits que el programa.
 */
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { PASOS, cotaDe, empezar, enHexadecimal, errorDe, resultadoDe, sumarTanda } from './lectura.ts';
import type { Estado, Manera } from './lectura.ts';
import { conSigno, examinar, numero, piezas, seSuma } from './piezas.ts';

export { MANERAS } from './lectura.ts';
export type { Estado, Manera } from './lectura.ts';

export interface Configuracion {
  readonly manera: Manera;
  /** Cuántos números tiene la lista, como potencia de dos: de 5 a 24. */
  readonly potencia: number;
}

export type Accion = { readonly tipo: 'avanzar' } | { readonly tipo: 'manera'; readonly cual: Manera };

export interface Suceso {
  readonly tipo: 'tanda' | 'acaba' | 'empieza' | 'no-procede';
  readonly texto: string;
  readonly piezas: readonly string[];
}

type Paso = Transicion<Estado, Suceso>;

/** Las piezas que se ven distintas en los dos estados. */
function cambiadas(antes: Estado, ahora: Estado): readonly string[] {
  const totales = [antes, ahora].flatMap((estado) => examinar(estado, 'totales')?.partes ?? []);
  return [...new Set([...piezas(), ...totales])].filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );
}

function avanzar(estado: Estado): Paso {
  if (estado.sumados === estado.cuantos) {
    return {
      estado,
      sucesos: [
        { tipo: 'no-procede', texto: 'La lista se ha acabado. Prueba a sumarla en otro orden.', piezas: [] },
      ],
    };
  }
  const ahora = sumarTanda(estado);
  const error = conSigno(errorDe(ahora));
  const tanda: Suceso = {
    tipo: 'tanda',
    texto: `Van ${numero(ahora.sumados)} números. El total es ${numero(resultadoDe(ahora))} y se equivoca en ${error}.`,
    piezas: cambiadas(estado, ahora),
  };
  if (ahora.sumados < ahora.cuantos) return { estado: ahora, sucesos: [tanda] };
  const acaba: Suceso = {
    tipo: 'acaba',
    texto: `Se acabó la lista. ${seSuma(ahora.manera)}, los bits del total son ${enHexadecimal(resultadoDe(ahora))}.`,
    piezas: [],
  };
  return { estado: ahora, sucesos: [tanda, acaba] };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-la-misma-suma-en-cada-orden',
  iniciar: ({ manera, potencia }) =>
    empezar(manera, 2 ** Math.min(24, Math.max(Math.log2(PASOS), Math.trunc(potencia)))),
  reducir: (estado, accion) => {
    if (accion.tipo === 'avanzar') return avanzar(estado);
    const ahora = empezar(accion.cual, estado.cuantos);
    const texto = `Se vuelve a empezar. ${seSuma(accion.cual)}.`;
    return { estado: ahora, sucesos: [{ tipo: 'empieza', texto, piezas: cambiadas(estado, ahora) }] };
  },
  siguiente: ({ sumados, cuantos }) => (sumados === cuantos ? null : { tipo: 'avanzar' }),
  describir: (accion, { cuantos }) =>
    accion.tipo === 'avanzar'
      ? `Sumar ${numero(cuantos / PASOS)} números más`
      : `Volver a empezar. ${seSuma(accion.cual)}`,
  narrar: ({ texto, piezas: tocadas }) => (tocadas.length === 0 ? { texto } : { texto, piezas: tocadas }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'la suma exacta cabe en un `double` sin redondear',
      seCumple: ({ exacta }) => Number.isSafeInteger(exacta * 2 ** 24),
    },
    {
      nombre: 'cada total es un `float`',
      seCumple: ({ totales }) => totales.every((total) => Math.fround(total) === total),
    },
    {
      nombre: 'el error no pasa de la cota',
      seCumple: (estado) => {
        const cota = cotaDe(estado);
        return cota === null || Math.abs(errorDe(estado)) <= cota;
      },
    },
  ],
};
