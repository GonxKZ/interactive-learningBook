/**
 * El bucle como mesa. En cada paso da una vuelta y repasa las tres cosas de la demostración, si el
 * invariante aguanta, si la variante baja y, al salir, si la respuesta es la que se había prometido.
 */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Fin, IdCuerpo, Pareja, Variante, Vuelta } from './bucle.ts';
import { darVuelta, empezar, mcd, normalizar, TOPE_DE_VUELTAS } from './bucle.ts';
import { contarCorte } from './en-el-suelo.ts';
import type { Estado, Puesta } from './estado.ts';
import { cortarSuelo } from './suelo.ts';
import type { Corte, Suelo } from './suelo.ts';
import { examinar } from './piezas.ts';
import { dividir } from './texto.ts';

export interface Accion {
  readonly tipo: 'vuelta';
}

export type Suceso =
  | { readonly tipo: 'corte'; readonly suelo: Suelo; readonly corte: Corte }
  | { readonly tipo: 'cubierto'; readonly suelo: Suelo; readonly lado: number }
  | { readonly tipo: 'vuelta'; readonly numero: number; readonly cuerpo: IdCuerpo; readonly vuelta: Vuelta }
  | { readonly tipo: 'invariante'; readonly ahora: number; readonly alEmpezar: number }
  | { readonly tipo: 'variante'; readonly variante: Variante }
  | { readonly tipo: 'fin'; readonly fin: Fin; readonly inicial: Pareja; readonly actual: Pareja }
  | { readonly tipo: 'ya-acabo' };

/** Los cuerpos que no cambian los divisores comunes de la pareja. */
const CONSERVAN: readonly IdCuerpo[] = ['resto', 'restas', 'intercambio', 'igual', 'suma'];

function contarFin(fin: Fin, inicial: Pareja, actual: Pareja): string {
  switch (fin.tipo) {
    case 'sale': {
      const acaba = 'La condición ya no se cumple y el bucle acaba.';
      const { a, b } = inicial;
      if (fin.veredicto === 'nadie-la-prometio') return `${acaba} De 0 y 0 no se había prometido nada.`;
      return fin.veredicto === 'buena'
        ? `${acaba} Contesta ${fin.respuesta}, y es el mayor número que divide a ${a} y a ${b}.`
        : `${acaba} Contesta ${fin.respuesta}, pero el mayor número que divide a ${a} y a ${b} es ${mcd(a, b)}.`;
    }
    case 'se-repite':
      return `La pareja es la misma que al empezar la vuelta ${fin.desde + 1}. Repetirá lo mismo siempre, así que no acaba.`;
    case 'divide-entre-cero':
      return `Habría que dividir ${actual.a} entre 0. La norma de C no dice qué hace un programa entonces, así que aquí se deja.`;
    case 'tope':
      return `Van ${TOPE_DE_VUELTAS} vueltas y sigue en marcha. Que lleve tantas no demuestra que no vaya a acabar.`;
  }
}

/** Lo que se cuenta de una vuelta con baldosas. */
function contarEnElSuelo(estado: Estado): readonly Suceso[] {
  const suelo = cortarSuelo(estado);
  const corte = suelo?.cortes.at(-1);
  if (suelo === null || corte === undefined) return [];
  const { fin } = estado;
  return [
    { tipo: 'corte', suelo, corte },
    ...(fin?.tipo === 'sale' ? [{ tipo: 'cubierto', suelo, lado: fin.respuesta } as const] : []),
  ];
}

/** Lo que se cuenta de una vuelta cuando se vigila la demostración. */
function contarVuelta(
  antes: Estado,
  { configuracion, inicial, actual, vueltas, fin }: Estado,
): readonly Suceso[] {
  const vuelta = vueltas.length > antes.vueltas.length ? vueltas.at(-1) : undefined;
  const deLaVuelta: readonly Suceso[] =
    vuelta === undefined
      ? []
      : [
          { tipo: 'vuelta', numero: vueltas.length, cuerpo: configuracion.cuerpo, vuelta },
          { tipo: 'invariante', ahora: vuelta.mcd, alEmpezar: mcd(inicial.a, inicial.b) },
          { tipo: 'variante', variante: vuelta.variante },
        ];
  return fin === null ? deLaVuelta : [...deLaVuelta, { tipo: 'fin', fin, inicial, actual }];
}

export const motor: Motor<Puesta, Estado, Accion, Suceso> = {
  id: 'ins-invariante-en-marcha',
  iniciar: ({ enElSuelo, ...configuracion }) => {
    const ejecucion = empezar(normalizar(configuracion));
    // Sin cuadrados que cortar no hay suelo que contar.
    return { ...ejecucion, enElSuelo: enElSuelo && cortarSuelo(ejecucion) !== null };
  },
  reducir: (antes) => {
    if (antes.fin !== null) return { estado: antes, sucesos: [{ tipo: 'ya-acabo' }] };
    const estado = { ...darVuelta(antes), enElSuelo: antes.enElSuelo };
    return { estado, sucesos: antes.enElSuelo ? contarEnElSuelo(estado) : contarVuelta(antes, estado) };
  },
  siguiente: ({ fin }) => (fin === null ? { tipo: 'vuelta' } : null),
  describir: (_, { vueltas, fin, enElSuelo }) => {
    if (enElSuelo) return fin === null ? 'Se cortan los cuadrados que caben' : 'El suelo ya está cubierto';
    return fin === null ? `El bucle da la vuelta ${vueltas.length + 1}` : 'El bucle ya ha acabado';
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'corte':
        return {
          texto: contarCorte(suceso.suelo, suceso.corte),
          piezas: ['suelo', `suelo/corte-${suceso.suelo.cortes.length}`],
        };
      case 'cubierto': {
        const { suelo, lado } = suceso;
        return {
          texto: `La baldosa mide ${lado} centímetros. Llena el suelo con ${suelo.ancho / lado} a lo largo y ${suelo.alto / lado} a lo ancho.`,
          piezas: ['baldosa'],
        };
      }
      case 'vuelta': {
        const { numero, cuerpo, vuelta } = suceso;
        const { antes, despues } = vuelta;
        const ahora = `ahora \`a\` vale ${despues.a} y \`b\` vale ${despues.b}`;
        return {
          texto:
            cuerpo === 'resto'
              ? `Vuelta ${numero}. ${dividir(antes)}, así que ${ahora}.`
              : `Vuelta ${numero}. A${ahora.slice(1)}.`,
          piezas: ['vueltas'],
        };
      }
      case 'invariante': {
        const { ahora, alEmpezar } = suceso;
        return {
          texto:
            ahora === alEmpezar
              ? `El máximo común divisor de los dos sigue siendo ${ahora}.`
              : `El máximo común divisor de los dos es ${ahora} y al principio era ${alEmpezar}. El invariante se ha roto.`,
        };
      }
      case 'variante': {
        const { nombre, antes, despues, baja } = suceso.variante;
        return {
          texto: baja
            ? `\`${nombre}\` ha bajado de ${antes} a ${despues}.`
            : `\`${nombre}\` no ha bajado. Valía ${antes} y vale ${despues}, así que nada asegura que el bucle acabe.`,
        };
      }
      case 'fin':
        return { texto: contarFin(suceso.fin, suceso.inicial, suceso.actual), piezas: ['final'] };
      case 'ya-acabo':
        return { texto: 'Ya no hay más vueltas que dar.' };
    }
  },
  piezas: (estado) =>
    estado.enElSuelo
      ? ['suelo', 'vueltas', 'baldosa']
      : [
          'a',
          'b',
          'bucle',
          'invariante',
          'variante',
          ...(cortarSuelo(estado) === null ? [] : ['suelo']),
          'vueltas',
          'final',
        ],
  examinar,
  invariantes: [
    {
      nombre: 'el máximo común divisor de la pareja es el del principio',
      seCumple: ({ inicial, actual }) => mcd(actual.a, actual.b) === mcd(inicial.a, inicial.b),
      exigible: ({ configuracion }) => CONSERVAN.includes(configuracion.cuerpo),
    },
    {
      nombre: 'si el bucle acaba porque `b` es 0, `a` es la respuesta prometida',
      seCumple: ({ fin }) => fin?.tipo !== 'sale' || fin.veredicto !== 'mala',
      exigible: ({ configuracion: { cuerpo, guarda } }) =>
        CONSERVAN.includes(cuerpo) && guarda === 'b-distinto-de-cero',
    },
  ],
};
