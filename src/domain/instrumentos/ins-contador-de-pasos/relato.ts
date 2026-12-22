/** Cómo se dicen las cuentas. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Algoritmo } from './contar.ts';
import { anteriorA, proximo } from './motor.ts';
import type { Accion, Estado, Fila, Suceso } from './motor.ts';

interface Operacion {
  readonly verbo: string;
  /** Lo que ya ocurrió en la fila de antes: «las que hizo con 125». */
  readonly antes: string;
  readonly una: string;
  readonly varias: string;
}

const comparaciones: Operacion = {
  verbo: 'hace',
  antes: 'las que hizo',
  una: 'comparación',
  varias: 'comparaciones',
};
const miradas: Operacion = { verbo: 'mira', antes: 'los que miró', una: 'número', varias: 'números' };

const OPERACIONES: Readonly<Record<Algoritmo, Operacion>> = {
  'uno-a-uno': miradas,
  'por-mitades': miradas,
  insercion: comparaciones,
  mezcla: comparaciones,
  'fib-recursiva': { verbo: 'hace', antes: 'las que hizo', una: 'llamada', varias: 'llamadas' },
  'fib-con-tabla': { verbo: 'hace', antes: 'las que hizo', una: 'suma', varias: 'sumas' },
};

export const queCuenta = (algoritmo: Algoritmo): string => OPERACIONES[algoritmo].varias;

/** Cuatro cifras van juntas; a partir de cinco, de tres en tres. */
export function cifra(n: number): string {
  const texto = String(n);
  return texto.length < 5 ? texto : texto.replaceAll(/\B(?=(?:\d{3})+$)/gu, '\u202F');
}

export function pasos(algoritmo: Algoritmo, cuantos: number): string {
  const { una, varias } = OPERACIONES[algoritmo];
  return `${cifra(cuantos)} ${cuantos === 1 ? una : varias}`;
}

/** Cuántas veces más que la fila anterior. `null` si no hay con qué comparar. */
export function veces(
  algoritmo: Algoritmo,
  { pasos: ahora }: Fila,
  anterior: Fila | null,
): { readonly cuantas: string; readonly que: string; readonly lasDeAntes: string } | null {
  if (anterior === null || anterior.pasos === 0) return null;
  const cuantas = (Math.round((ahora / anterior.pasos) * 100) / 100).toString().replace('.', ',');
  const lasDeAntes = `${OPERACIONES[algoritmo].antes} con ${cifra(anterior.n)}`;
  return { cuantas, que: `${cuantas === '1' ? 'vez' : 'veces'} ${lasDeAntes}`, lasDeAntes };
}

function texto(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'contado': {
      const { algoritmo, fila, anterior } = suceso;
      const comparada = veces(algoritmo, fila, anterior);
      const cuenta = `Con \`n\` igual a ${cifra(fila.n)} ${OPERACIONES[algoritmo].verbo} ${pasos(algoritmo, fila.pasos)}`;
      if (comparada === null) return `${cuenta}.`;
      return comparada.cuantas === '1'
        ? `${cuenta}. Vienen a ser ${comparada.lasDeAntes}.`
        : `${cuenta}. Son ${comparada.cuantas} ${comparada.que}.`;
    }
    case 'ya-estaba': {
      const { algoritmo, fila } = suceso;
      const son = fila.pasos === 1 ? 'Es' : 'Son';
      return `Con \`n\` igual a ${cifra(fila.n)} ya está hecho. ${son} ${pasos(algoritmo, fila.pasos)}.`;
    }
    case 'no-vale':
      return `Tiene que ser un número entero entre 1 y ${cifra(suceso.hasta)}.`;
    case 'tabla-llena':
      return `La escena acaba con \`n\` igual a ${cifra(suceso.hasta)}.`;
  }
}

export const narrar = (suceso: Suceso): Narracion => ({
  texto: texto(suceso),
  piezas: 'fila' in suceso ? [`tabla/${String(suceso.fila.n)}`] : ['tabla'],
});

export function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'probar-con') return `Probar con \`n\` igual a ${cifra(accion.n)}`;
  const n = proximo(estado);
  if (n === null) return 'No caben tamaños mayores';
  const anterior = anteriorA(estado, n);
  if (anterior === null) return `Probar con \`n\` igual a ${cifra(n)}`;
  const que = estado.configuracion.avance === 'doblar' ? 'Doblar `n`' : 'Sumar uno a `n`';
  return `${que}, de ${cifra(anterior.n)} a ${cifra(n)}`;
}
