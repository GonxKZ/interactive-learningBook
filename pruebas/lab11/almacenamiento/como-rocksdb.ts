/**
 * El mismo LSM por niveles, cortando las tablas nuevas como RocksDB. La mesa las corta todas del mismo tamaño;
 * RocksDB, desde la versión 7.8, procura que acaben donde empieza o acaba una tabla del nivel de más abajo, y
 * así cada una pisa menos cuando le toque bajar. Con esto se ve que la diferencia entre los dos sale de ahí.
 *
 * Las reglas son las de `CompactionOutputs::ShouldStopBefore` (`db/compaction/compaction_outputs.cc`, 9.11.2).
 */
import type { Escritura } from '#dominio/laboratorios/lab11/almacenamiento/comun.ts';
import { cabenEn, fundir, rangoDe, sePisan } from '#dominio/laboratorios/lab11/almacenamiento/lsm.ts';
import type { Tabla } from '#dominio/laboratorios/lab11/almacenamiento/lsm.ts';
import { POR_MEMTABLE, formaDe } from './medidas.ts';

/** Dónde empieza y dónde acaba cada tabla, en orden. Una tabla acaba justo detrás de su última clave. */
const bordesDe = (tablas: readonly Tabla[]): readonly number[] =>
  tablas
    .flatMap((tabla) => {
      const [desde, hasta] = rangoDe(tabla);
      return [desde, hasta + 0.5];
    })
    .toSorted((uno, otro) => uno - otro);

/**
 * Corta al cruzar un borde si la tabla ya mide la mitad de lo que toca, y un 5 % más por cada borde que haya
 * dejado pasar, hasta el 90 %. Sin bordes a la vista llega al doble. En el último nivel, el tamaño es fijo.
 */
function cortar(celdas: readonly Escritura[], debajo: readonly Tabla[]): readonly (readonly Escritura[])[] {
  const bordes = bordesDe(debajo);
  const tope = bordes.length === 0 ? POR_MEMTABLE : 2 * POR_MEMTABLE;
  const listas: Escritura[][] = [[]];
  let [siguiente, pasados] = [0, 0];
  for (const celda of celdas) {
    let cruza = 0;
    for (
      let borde = bordes[siguiente];
      borde !== undefined && borde <= celda.clave;
      borde = bordes[siguiente]
    ) {
      siguiente += 1;
      cruza += 1;
    }
    pasados += cruza;
    const llevan = listas.at(-1)?.length ?? 0;
    const bastan = (POR_MEMTABLE * (50 + Math.min(5 * pasados, 40))) / 100;
    if (llevan >= tope || (cruza > 0 && llevan >= bastan)) {
      listas.push([]);
      pasados = 0;
    }
    listas.at(-1)?.push(celda);
  }
  return listas;
}

const cuantas = (tablas: readonly Tabla[]): number =>
  tablas.reduce((suma, { celdas }) => suma + celdas.length, 0);
const masAntigua = ({ celdas }: Tabla): number => Math.min(...celdas.map(({ version }) => version));

export interface ComoRocksdb {
  readonly fusion: number;
  readonly tablas: readonly number[];
}

/** Bytes que se vuelven a escribir por cada byte del cliente, y las tablas que quedan en cada nivel. */
export function medirComoRocksdb(claves: readonly number[], razon: number): ComoRocksdb {
  const forma = formaDe('niveles', razon, POR_MEMTABLE);
  const niveles: (readonly Tabla[])[] = [[]];
  let [ultima, fundidas] = [0, 0];
  const conNumero = (celdas: readonly Escritura[]): Tabla => ({ id: (ultima += 1), celdas });
  // Los niveles se llenan por lo que ocupan, porque aquí no todas las tablas miden lo mismo.
  const sobra = (tablas: readonly Tabla[], nivel: number): boolean =>
    nivel === 0 ? tablas.length >= forma.enNivelCero : cuantas(tablas) > cabenEn(nivel, forma) * POR_MEMTABLE;
  for (let desde = 0; desde < claves.length; desde += POR_MEMTABLE) {
    const escritas = claves
      .slice(desde, desde + POR_MEMTABLE)
      .map((clave, orden): Escritura => ({ clave, version: desde + orden + 1, borra: false }));
    niveles[0] = [conNumero(fundir([escritas], false)), ...(niveles[0] ?? [])];
    for (let nivel = niveles.findIndex(sobra); nivel !== -1; nivel = niveles.findIndex(sobra)) {
      const suyas = niveles[nivel] ?? [];
      const abajo = niveles[nivel + 1] ?? [];
      const bajan =
        nivel === 0
          ? suyas
          : suyas.toSorted((una, otra) => masAntigua(una) - masAntigua(otra) || una.id - otra.id).slice(0, 1);
      const pisadas = abajo.filter((otra) => bajan.some((una) => sePisan(una, otra)));
      niveles[nivel] = suyas.filter((tabla) => !bajan.includes(tabla));
      if (nivel > 0 && pisadas.length === 0) {
        niveles[nivel + 1] = [...abajo, ...bajan];
        continue;
      }
      const juntas = fundir(
        [...bajan, ...pisadas].map(({ celdas }) => celdas),
        false,
      );
      fundidas += juntas.length;
      const todas: Tabla = { id: 0, celdas: juntas };
      const debajo = (niveles[nivel + 2] ?? []).filter((otra) => sePisan(todas, otra));
      niveles[nivel + 1] = [
        ...abajo.filter((tabla) => !pisadas.includes(tabla)),
        ...cortar(juntas, debajo).map(conNumero),
      ];
    }
  }
  return { fusion: fundidas / claves.length, tablas: niveles.map((tablas) => tablas.length) };
}
