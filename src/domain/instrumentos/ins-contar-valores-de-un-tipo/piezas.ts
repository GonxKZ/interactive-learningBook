/** Lo que se puede señalar: el tipo, la figura con sus valores y las cuentas. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Estado } from './estado.ts';
import { figuraDe, seTocan } from './figura.ts';
import { idDeCuenta, POR_QUE } from './textos.ts';
import { cuantos, cuenta, enCifras, escribir, porContar, valores } from './tipos.ts';
import type { Tipo } from './tipos.ts';

export const PRIMER_NIVEL: readonly IdPieza[] = ['tipo', 'figura', 'cuentas'];

/** Los que hay que contar. Si el tipo no está hecho de otros, él mismo. */
export const porHacer = ({ tipo }: Pick<Estado, 'tipo'>): readonly Tipo[] => {
  const suyos = porContar(tipo);
  return suyos.length === 0 ? [tipo] : suyos;
};

/** El último que se ha contado, que es el que se ve en la figura. */
export const contadoAhora = (estado: Estado): Tipo | null => porHacer(estado)[estado.contados - 1] ?? null;

export const idDeValor = (lugar: number): IdPieza => `figura/${lugar + 1}`;

/** Los valores que se ven uno a uno, en el orden en el que están en la figura. */
function aLaVista(estado: Estado): readonly string[] {
  const suyo = contadoAhora(estado);
  const figura = suyo === null ? null : figuraDe(suyo);
  return figura !== null && seTocan(figura) ? figura.filas.flatMap((fila) => fila.valores) : [];
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const todos = porHacer(estado);
  const suyo = contadoAhora(estado);
  switch (id) {
    case 'tipo':
      return {
        id,
        padre: null,
        nombre: 'El tipo',
        valor: `\`${escribir(estado.tipo)}\``,
        explicacion:
          'Se cuenta de dentro afuera, porque para contar uno hay que saber cuántos tienen los que lleva.',
        partes: [],
        relaciones: [],
      };
    case 'figura':
      return {
        id,
        padre: null,
        nombre: suyo === null ? 'Los valores' : `Los valores de \`${escribir(suyo)}\``,
        valor: suyo === null ? 'por contar' : enCifras(cuantos(suyo)),
        explicacion: suyo === null ? 'Aquí salen los del tipo que se acabe de contar.' : POR_QUE[suyo.clase],
        ...(suyo?.clase === 'producto' ? { termino: 'tipo-producto' } : {}),
        ...(suyo?.clase === 'suma' || suyo?.clase === 'opcional' ? { termino: 'tipo-suma' } : {}),
        partes: aLaVista(estado).map((_, i) => idDeValor(i)),
        relaciones: [],
      };
    case 'cuentas':
      return {
        id,
        padre: null,
        nombre: 'Las cuentas',
        valor: `${estado.contados} de ${todos.length}`,
        explicacion: 'Una por cada tipo que está hecho de otros.',
        partes: todos.map((_, i) => idDeCuenta(i)),
        relaciones: [],
      };
    default: {
      const lugar = todos.findIndex((_, i) => idDeCuenta(i) === id);
      const contado = todos[lugar];
      if (contado !== undefined) {
        const hecho = lugar < estado.contados;
        return {
          id,
          padre: 'cuentas',
          nombre: `\`${escribir(contado)}\``,
          valor: hecho ? `${cuenta(contado)}, ${enCifras(cuantos(contado))}` : 'por contar',
          explicacion: POR_QUE[contado.clase],
          partes: [],
          relaciones: [],
        };
      }
      const vistos = aLaVista(estado);
      const cual = vistos.findIndex((_, i) => idDeValor(i) === id);
      const valor = vistos[cual];
      if (valor === undefined || suyo === null) return null;
      return {
        id,
        padre: 'figura',
        nombre: `El ${cual + 1}.º`,
        valor,
        explicacion: `Es uno de los ${valores(suyo).length} valores de \`${escribir(suyo)}\`.`,
        partes: [],
        relaciones: [],
      };
    }
  }
}
