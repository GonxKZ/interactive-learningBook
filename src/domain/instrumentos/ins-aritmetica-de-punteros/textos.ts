/** Cómo se cuenta cada cosa que ocurre. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { Narracion } from '../../laboratorios/nucleo/motor.ts';
import { expresionDe } from './maquina.ts';
import type { Accion, Motivo, Razon, Suceso } from './maquina.ts';

export const PROGRAMA: IdPieza = 'programa';
export const idDeArray = (nombre: string): IdPieza => `array-${nombre}`;
export const idDeElemento = (nombre: string, indice: number): IdPieza =>
  `${idDeArray(nombre)}/elemento-${indice}`;
export const idDelFinal = (nombre: string): IdPieza => `${idDeArray(nombre)}/final`;
export const idDePuntero = (nombre: string): IdPieza => `puntero-${nombre}`;

const elementos = (cuantos: number): string => (cuantos === 1 ? 'un elemento' : `${cuantos} elementos`);

function mudanza({
  puntero,
  array,
  elementos: cuantos,
  bytes,
  indice,
  alFinal,
}: Suceso & { tipo: 'mueve' }): string {
  if (cuantos === 0) return `\`${puntero}\` se queda en \`${array}[${indice}]\`, porque sumar 0 no lo mueve.`;
  const verbo = cuantos > 0 ? 'avanza' : 'retrocede';
  const largo = Math.abs(bytes);
  const recorrido = `${elementos(Math.abs(cuantos))}, que ${largo === 1 ? 'es 1 byte' : `son ${largo} bytes`},`;
  return alFinal
    ? `\`${puntero}\` ${verbo} ${recorrido} y queda una posición más allá del último elemento de \`${array}\`. Ahí se puede estar, pero no leer.`
    : `\`${puntero}\` ${verbo} ${recorrido} y queda en \`${array}[${indice}]\`.`;
}

function comparacion({
  izquierdo,
  operador,
  derecho,
  cierto,
  mismoArray,
  array,
}: Suceso & { tipo: 'compara' }): string {
  const resultado = `\`${izquierdo} ${operador} ${derecho}\` da ${cierto ? 1 : 0}`;
  if (operador === '<') {
    return `${resultado}. Los dos son de \`${array}\`, así que el orden es el de sus elementos.`;
  }
  if (!cierto) return `${resultado}, porque están en direcciones distintas.`;
  return mismoArray
    ? `${resultado}, porque los dos están en la misma dirección.`
    : `${resultado}, porque las dos direcciones coinciden, aunque cada puntero sea de un array distinto.`;
}

function diferencia({ izquierdo, derecho, elementos: cuantos, bytes }: Suceso & { tipo: 'resta' }): string {
  const resultado = `\`${izquierdo} - ${derecho}\` da ${cuantos}`;
  return cuantos === 0
    ? `${resultado}, porque están en el mismo elemento.`
    : `${resultado}. Hay ${Math.abs(bytes)} bytes de uno a otro, y cada elemento mide ${bytes / cuantos}.`;
}

const POR_QUE_SE_DETIENE: Readonly<Record<Motivo, string>> = {
  'calcular-fuera':
    'se sale de su array. Calcularlo ya es comportamiento indefinido, aunque nadie lea lo que hay allí. El programa se detiene.',
  'leer-el-final':
    'lee una posición más allá del último elemento, y ahí no hay nada que sea de su array. Es comportamiento indefinido y el programa se detiene.',
  'ordenar-dos-arrays':
    'pregunta cuál va antes de dos punteros de arrays distintos, y C no lo define. El programa se detiene.',
  'restar-dos-arrays':
    'resta dos punteros de arrays distintos, y C no define cuántos elementos hay entre ellos. El programa se detiene.',
};

function negativa(razon: Razon, punteros: readonly string[]): string {
  const nombres = punteros.map((nombre) => `\`${nombre}\``).join(' y ');
  switch (razon) {
    case 'detenido':
      return 'El programa ya se ha detenido. Vuelve atrás para probar otra cosa.';
    case 'puntero-desconocido':
      return `Aquí no hay ningún puntero que se llame ${nombres}.`;
    case 'no-es-un-entero':
      return 'A un puntero solo se le puede sumar un número entero de elementos.';
    case 'tipos-distintos':
      return `${nombres} apuntan a tipos distintos, y el compilador no deja mezclarlos en una cuenta.`;
  }
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'mueve':
      return { texto: mudanza(suceso), piezas: [idDePuntero(suceso.puntero), PROGRAMA] };
    case 'lee': {
      const { puntero, array, indice, valor } = suceso;
      return {
        texto: `\`*${puntero}\` lee \`${array}[${indice}]\`, que vale \`${valor}\`.`,
        piezas: [idDePuntero(puntero), idDeElemento(array, indice), PROGRAMA],
      };
    }
    case 'compara':
      return {
        texto: comparacion(suceso),
        piezas: [idDePuntero(suceso.izquierdo), idDePuntero(suceso.derecho), PROGRAMA],
      };
    case 'resta':
      return {
        texto: diferencia(suceso),
        piezas: [idDePuntero(suceso.izquierdo), idDePuntero(suceso.derecho), PROGRAMA],
      };
    case 'se-detiene':
      return {
        texto: `\`${suceso.expresion}\` ${POR_QUE_SE_DETIENE[suceso.motivo]}`,
        categoria: 'norma',
        piezas: [...suceso.punteros.map(idDePuntero), PROGRAMA],
      };
    case 'no-procede':
      return { texto: negativa(suceso.razon, suceso.punteros) };
  }
}

export function describir(accion: Accion): string {
  switch (accion.tipo) {
    case 'mover':
    case 'mover-todos': {
      const quien = accion.tipo === 'mover' ? `\`${accion.puntero}\`` : 'todos los punteros';
      if (!Number.isInteger(accion.cuanto)) return `Suma a ${quien} algo que no es un entero`;
      if (accion.cuanto === 0) return `Suma 0 a ${quien}`;
      return `${accion.cuanto > 0 ? 'Avanza' : 'Retrocede'} ${quien} ${elementos(Math.abs(accion.cuanto))}`;
    }
    case 'leer':
      return `Lee \`${expresionDe(accion)}\``;
    case 'comparar':
    case 'restar':
      return `Calcula \`${expresionDe(accion)}\``;
  }
}
