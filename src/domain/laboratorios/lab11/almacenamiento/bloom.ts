/**
 * Un filtro de Bloom de verdad. Cada clave enciende `funciones` bits; al preguntar por una, si alguno de los
 * suyos está apagado, seguro que no está. Si están todos encendidos, puede que sí.
 *
 * Los bits salen de dos números del MD5 de la clave, sumando el segundo una y otra vez al primero. Con dos
 * funciones bien repartidas basta para que las demás se comporten como si fueran independientes.
 */
import { md5 } from '../comun/md5.ts';
import { recordar, recordarJuntoA } from '../comun/memoria.ts';

export interface Filtro {
  readonly bits: readonly boolean[];
  readonly funciones: number;
}

/** Cuántas funciones convienen con esos bits por clave: las que dejan la mitad de los bits encendidos. */
export const funcionesPara = (bitsPorClave: number): number =>
  Math.max(1, Math.round(bitsPorClave * Math.LN2));

const semillasDe = recordar(
  (clave: number): readonly [number, number] => {
    const [uno, , dos] = md5(`clave-${clave}`);
    return [uno, dos];
  },
  (clave) => clave,
  20_000,
);

/** Los bits que le tocan a una clave en un filtro de ese tamaño. */
export function bitsDe(clave: number, tamano: number, funciones: number): readonly number[] {
  const [desde, salto] = semillasDe(clave);
  // Un salto impar no se queda dando vueltas por unos pocos sitios cuando el tamaño es par.
  const paso = salto % 2 === 0 ? salto + 1 : salto;
  return Array.from({ length: funciones }, (_, vez) => (desde + vez * paso) % tamano);
}

export function filtroDe(claves: readonly number[], bitsPorClave: number): Filtro {
  const tamano = Math.max(1, Math.ceil(claves.length * bitsPorClave));
  const funciones = funcionesPara(bitsPorClave);
  const bits = Array.from({ length: tamano }, () => false);
  for (const clave of claves) for (const bit of bitsDe(clave, tamano, funciones)) bits[bit] = true;
  return { bits, funciones };
}

export const puedeEstar = ({ bits, funciones }: Filtro, clave: number): boolean =>
  bitsDe(clave, bits.length, funciones).every((bit) => bits[bit] === true);

/** Los filtros de una lista de celdas que no cambia, uno por cada número de bits por clave. */
const filtros = recordarJuntoA(() => new Map<number, Filtro>());

export function filtroRecordado(celdas: readonly { readonly clave: number }[], bitsPorClave: number): Filtro {
  const suyos = filtros(celdas);
  const guardado = suyos.get(bitsPorClave);
  if (guardado !== undefined) return guardado;
  const nuevo = filtroDe(
    celdas.map(({ clave }) => clave),
    bitsPorClave,
  );
  suyos.set(bitsPorClave, nuevo);
  return nuevo;
}
