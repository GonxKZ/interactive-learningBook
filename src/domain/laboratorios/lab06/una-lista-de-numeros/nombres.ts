/** Cómo se llama cada lista y cómo se escribe cada número. */
import { escribirNumero } from '../comun/bytes.ts';
import { escribirTipo } from '../comun/opcion.ts';
import type { Lista, Numero } from './tipos.ts';

/** El tipo, tal como se escribe en el programa. */
export function tipoDeLista(lista: Lista): string {
  switch (lista.lenguaje) {
    case 'c':
      return 'void **';
    case 'cpp':
      return 'std::vector<int>';
    case 'java':
      return lista.guarda === 'cajas' ? 'ArrayList<Integer>' : 'int[]';
    case 'rust':
      return `Vec<${escribirTipo(lista.tipo)}>`;
  }
}

export const escribirDato = (numero: Numero): string => (numero === null ? '`None`' : escribirNumero(numero));

/** Los puestos se cuentan desde cero, como en los cuatro lenguajes. */
export const elemento = (puesto: number): string => `\`lista[${puesto}]\``;
