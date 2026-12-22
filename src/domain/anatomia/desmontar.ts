/**
 * De qué está hecha cada pieza y en qué orden se desmonta: primero lo que no sujeta a nadie, como en un taller.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { Material } from '../montaje/montaje.ts';
import { indexarAnatomia } from './anatomia.ts';
import type { Anatomia, IndiceDeAnatomia, Pieza } from './anatomia.ts';
import { DE_PAPEL } from './union.ts';

/** El suyo o, si no lo dice, el de la más cercana de las que la contienen. Lo que no tiene cuerpo es de papel. */
export function materialDe(pieza: Pieza, indice: IndiceDeAnatomia): Material {
  const suyoODeSusMadres = [pieza, ...indice.ancestros(pieza.id)].map(({ material }) => material);
  return suyoODeSusMadres.find((material) => material !== undefined) ?? 'papel';
}

/**
 * Las partes de una pieza, o las de primer nivel, en el orden en que se sueltan: de una en una, y antes la que no
 * sujeta a ninguna de las que quedan. Si dos podrían salir a la vez, va delante la primera de la leyenda.
 */
export function ordenDeDespiece(indice: IndiceDeAnatomia, vista: IdPieza | null): readonly IdPieza[] {
  let quedan = indice.partes(vista);
  const orden: IdPieza[] = [];
  while (quedan.length > 0) {
    const sujetan = new Set(quedan.map(({ union }) => union?.a));
    // Si se sujetan en círculo no hay por dónde empezar: sale la primera y sigue. `defectosDeUniones` avisa.
    const [primera] = quedan;
    const sale = quedan.find(({ id }) => !sujetan.has(id)) ?? primera;
    if (sale === undefined) break;
    orden.push(sale.id);
    quedan = quedan.filter((una) => una !== sale);
  }
  return orden;
}

/** Siguiendo de qué va cogida cada una, si se acaba volviendo a la primera. */
function seSujetaASiMisma(pieza: Pieza, indice: IndiceDeAnatomia): boolean {
  const vistas = new Set<IdPieza>();
  let actual = pieza.union?.a;
  while (actual !== undefined && !vistas.has(actual)) {
    if (actual === pieza.id) return true;
    vistas.add(actual);
    actual = indice.pieza(actual)?.union?.a;
  }
  return false;
}

export function defectosDeUniones(anatomia: Anatomia): readonly string[] {
  const indice = indexarAnatomia(anatomia);
  const esDePapel = (pieza: Pieza): boolean => materialDe(pieza, indice) === 'papel';
  return anatomia.piezas.flatMap((pieza) => {
    const { id, padre, union } = pieza;
    if (union === undefined) return [];
    const otra = indice.pieza(union.a);
    if (otra === null) return [`«${id}» va cogida a «${union.a}», que no existe`];
    const defectos: string[] = [];
    if (otra === pieza || (otra.id !== padre && otra.padre !== padre)) {
      defectos.push(`«${id}» va cogida a «${otra.id}», que no es ni su madre ni su hermana`);
    } else if (seSujetaASiMisma(pieza, indice)) {
      defectos.push(`«${id}» acaba cogida a sí misma: no habría por dónde empezar a desmontar`);
    }
    if (DE_PAPEL.has(union.con) && !(esDePapel(pieza) && esDePapel(otra))) {
      defectos.push(
        `«${id}» y «${otra.id}» se unen con «${union.con}», que es de papel, y no lo son las dos`,
      );
    }
    if (union.explicacion.trim() === '') defectos.push(`«${id}» no dice qué la une a «${otra.id}»`);
    return defectos;
  });
}
