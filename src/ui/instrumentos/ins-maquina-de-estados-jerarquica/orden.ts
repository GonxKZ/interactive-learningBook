/** Lo que se ve de un cambio a medias: qué cajas se dejan, en cuáles se entra y en qué orden. */
import type {
  EstadoEscrito,
  Maquina,
} from '#dominio/instrumentos/ins-maquina-de-estados-jerarquica/maquina.ts';
import type { Estado } from '#dominio/instrumentos/ins-maquina-de-estados-jerarquica/simulacion.ts';

export interface Turno {
  readonly que: 'sale' | 'entra';
  /** El que va ahora es el 1. */
  readonly numero: number;
}

export function turnoDe({ fase }: Pick<Estado, 'fase'>, id: string): Turno | null {
  if (fase.tipo !== 'cambia') return null;
  const [sale, entra] = [fase.salen.indexOf(id), fase.entran.indexOf(id)];
  if (sale >= 0) return { que: 'sale', numero: sale + 1 };
  return entra >= 0 ? { que: 'entra', numero: fase.salen.length + entra + 1 } : null;
}

/** «¿verde?», cuando se le pregunta, y «• rojo», si es por el que se empieza. */
const DE_MAS = 2;

const laMasLarga = (palabras: readonly string[]): number =>
  Math.max(0, ...palabras.map(({ length }) => length));

/** Las letras de lo más largo que habrá en un papelito de la cola. No depende del momento: nada cambia de sitio. */
export const letrasDelPapelito = ({ estados, transiciones }: Maquina, llegan: readonly string[]): number =>
  Math.max(
    laMasLarga([...llegan, ...transiciones.map(({ evento }) => evento)]),
    laMasLarga(estados.map(({ nombre }) => nombre)) + DE_MAS,
  );

/** Y las de la tapa más larga de unas cajas que van juntas. */
export const letrasDeLaTapa = (juntas: readonly EstadoEscrito[], inicial: string | null): number =>
  Math.max(0, ...juntas.map(({ id, nombre }) => nombre.length + (id === inicial ? DE_MAS : 0)));
