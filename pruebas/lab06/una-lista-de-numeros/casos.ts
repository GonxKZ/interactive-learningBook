/** Listas de números al azar, con semilla, para cada forma de guardarlos. */
import { ESCALARES_DE_RUST } from '#dominio/laboratorios/lab06/comun/opcion.ts';
import type { EscalarDeRust, TipoDeValor } from '#dominio/laboratorios/lab06/comun/opcion.ts';
import { cabe, ordenDeCreacion } from '#dominio/laboratorios/lab06/una-lista-de-numeros/memoria.ts';
import type { Configuracion, Lista, Numero } from '#dominio/laboratorios/lab06/una-lista-de-numeros/tipos.ts';
import { azar } from '../llamar-sin-saber-a-quien/casos.ts';

export const SEMILLA = 6271;
/** Cuántas listas se prueban de cada una de C, C++ y Java, y de cada tipo de Rust. */
export const LISTAS = 200;
export const LISTAS_POR_TIPO = 25;

const conOpciones = (tipo: EscalarDeRust, cuantas: number): TipoDeValor =>
  cuantas === 0 ? tipo : { opcion: conOpciones(tipo, cuantas - 1) };

/** Cada tipo solo, dentro de un `Option` y dentro de dos y de tres. */
export const TIPOS: readonly TipoDeValor[] = ESCALARES_DE_RUST.flatMap((tipo) =>
  [0, 1, 2, 3].map((cuantas) => conOpciones(tipo, cuantas)),
);

export const VARIANTES: readonly Lista[] = [
  { lenguaje: 'c' },
  { lenguaje: 'cpp' },
  { lenguaje: 'java', guarda: 'cajas' },
  { lenguaje: 'java', guarda: 'valores' },
  ...TIPOS.map((tipo): Lista => ({ lenguaje: 'rust', tipo })),
];

function numeroAlAzar(lista: Lista, numero: (hasta: number) => number): Numero {
  const candidatos: readonly Numero[] = [
    null,
    numero(2),
    numero(256),
    numero(300) - 150,
    numero(0x11_0000),
    numero(0xffff_ffff) - 0x8000_0000,
    numero(0xffff_ffff) * 0x1000,
  ];
  const admitidos = candidatos.filter((candidato) => cabe(lista, candidato));
  return admitidos[numero(admitidos.length)] ?? 1;
}

export interface Caso {
  readonly configuracion: Configuracion;
  /** Los puestos, en el orden en que se crean sus números. */
  readonly orden: readonly number[];
}

export function casosDe(lista: Lista, indice: number): readonly Caso[] {
  const numero = azar(SEMILLA + 1000 * indice);
  const cuantos = lista.lenguaje === 'rust' ? LISTAS_POR_TIPO : LISTAS;
  return Array.from({ length: cuantos }, () => {
    const largo = 1 + numero(numero(8) === 0 ? 400 : 24);
    const creados = numero(2) === 0 ? 'en-orden' : 'desordenados';
    const numeros = Array.from({ length: largo }, () => numeroAlAzar(lista, numero));
    return {
      configuracion: { listas: [lista], numeros, porPaso: 1, creados, parejas: [] },
      orden: ordenDeCreacion(largo, creados),
    };
  });
}
