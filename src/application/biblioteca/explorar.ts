/**
 * Resolver un filtro: qué obras quedan, en qué orden, y cuántas quedarían con cada cambio posible.
 *
 * Para contar lo que daría pulsar una opción hay que saber qué cumple todo lo demás. Si se ha elegido
 * «artículo», la opción «libro» no cuenta los artículos que son libros (no los hay), sino los libros
 * que cumplen el resto del filtro: al pulsarla, el lector verá artículos y libros. Por eso cada faceta
 * se cuenta con su propia selección fuera.
 */
import {
  conjuntoCon,
  contiene,
  cruzar,
  cuantos,
  cuantosEnComun,
  cuantosEnComunSin,
  cubiertas,
  interseccion,
  posicionesDe,
} from './conjunto.ts';
import type { Conjunto } from './conjunto.ts';
import { condicionesActivas, FACETAS, normalizar, porFaceta } from './filtro.ts';
import type { Condicion, Faceta, Filtro } from './filtro.ts';
import { entreAnios } from './indice.ts';
import type { Indice } from './indice.ts';
import { coincide, palabrasDe } from './texto.ts';

export interface Recuento {
  /** Las obras de esta opción que cumplen el resto del filtro. */
  readonly con: number;
  /** Las que quedarían al pulsarla: al marcarla si no lo está, o al desmarcarla si lo está. */
  readonly quedarian: number;
  readonly elegida: boolean;
}

export interface Resultado {
  /** Las posiciones de las obras que quedan, en el orden pedido. */
  readonly obras: Uint32Array;
  /** Para cada faceta, un recuento por opción, en el orden de las opciones. */
  readonly recuentos: Readonly<Record<Faceta, readonly Recuento[]>>;
  /** Cuántas obras de cada año cumplen todo menos los años: lo que dibuja la gráfica. */
  readonly porAnio: readonly number[];
  /** Cuántas obras habría si se quitara cada condición, en el orden de `condicionesActivas`. */
  readonly sinCadaCondicion: readonly { readonly condicion: Condicion; readonly quedarian: number }[];
}

/** Las obras en las que aparecen todas las palabras, o `null` si no se busca nada. */
function conTexto(indice: Indice, texto: string): Conjunto | null {
  const palabras = palabrasDe(texto);
  if (palabras.length === 0) return null;
  const coinciden: number[] = [];
  indice.textos.forEach((suyo, p) => {
    if (coincide(palabras, suyo)) coinciden.push(p);
  });
  return conjuntoCon(indice.tamano, coinciden);
}

function ordenar(indice: Indice, filtro: Filtro, quedan: Conjunto, total: number): Uint32Array {
  const ruta = indice.facetas.ruta;
  const secuencia =
    filtro.orden === 'lectura' && filtro.selecciones.ruta.length > 0
      ? new Set(filtro.selecciones.ruta.flatMap((clave) => ruta.secuencias[ruta.claves.indexOf(clave)] ?? []))
      : indice.ordenes[filtro.orden];
  const obras = new Uint32Array(total);
  let siguiente = 0;
  for (const p of secuencia) {
    if (contiene(quedan, p)) {
      obras[siguiente] = p;
      siguiente += 1;
    }
  }
  return obras;
}

export function explorar(indice: Indice, filtroCualquiera: Filtro): Resultado {
  const filtro = normalizar(filtroCualquiera, indice.universo);
  const { tamano, universo } = indice;

  const texto = conTexto(indice, filtro.texto);
  const anios = filtro.anios === null ? null : entreAnios(indice, filtro.anios);
  // Para cada faceta con algo elegido, lo que está en alguna de sus opciones y lo que está en dos o más.
  const cobertura = porFaceta((faceta) =>
    filtro.selecciones[faceta].length === 0
      ? null
      : cubiertas(
          filtro.selecciones[faceta].flatMap((clave) => {
            const suyas = indice.facetas[faceta].conjuntos[universo.opciones[faceta].indexOf(clave)];
            return suyas === undefined ? [] : [suyas];
          }),
          tamano,
        ),
  );
  /** Las condiciones de todas las facetas salvo `salvo`. */
  const facetasSalvo = (salvo: Faceta | null): readonly Conjunto[] =>
    FACETAS.flatMap((faceta) => {
      const suya = cobertura[faceta];
      return faceta === salvo || suya === null ? [] : [suya.alMenosUna];
    });
  const ademas = (...conjuntos: readonly (Conjunto | null)[]): readonly Conjunto[] =>
    conjuntos.flatMap((conjunto) => (conjunto === null ? [] : [conjunto]));

  const sinAnios = cruzar([...ademas(texto), ...facetasSalvo(null)], tamano);
  const quedan = anios === null ? sinAnios : interseccion(sinAnios, anios);
  const total = cuantos(quedan);
  // Lo que cumple todo salvo la propia faceta. Si en ella no hay nada elegido, es lo que queda.
  const fuera = porFaceta((faceta) =>
    cobertura[faceta] === null ? quedan : cruzar([...ademas(texto, anios), ...facetasSalvo(faceta)], tamano),
  );

  const recuentos = porFaceta((faceta) => {
    const suya = cobertura[faceta];
    const resto = fuera[faceta];
    const elegidas = filtro.selecciones[faceta];
    return indice.facetas[faceta].conjuntos.map((opcion, i): Recuento => {
      const elegida = elegidas.includes(universo.opciones[faceta][i] ?? '');
      const con = cuantosEnComun(resto, opcion);
      if (suya === null) return { con, quedarian: con, elegida };
      // Marcarla suma lo suyo que aún no estaba; desmarcarla quita lo que solo ella aportaba.
      if (!elegida)
        return { con, quedarian: total + cuantosEnComunSin(resto, opcion, suya.alMenosUna), elegida };
      if (elegidas.length === 1) return { con, quedarian: cuantos(resto), elegida };
      return { con, quedarian: total - cuantosEnComunSin(resto, opcion, suya.alMenosDos), elegida };
    });
  });

  const porAnio = Array.from({ length: indice.hastaElAnio.length }, () => 0);
  const aniosOriginales = indice.catalogo.obras.aniosOriginales;
  for (const p of posicionesDe(sinAnios)) {
    const lugar = (aniosOriginales[p] ?? 0) - universo.anios.desde;
    porAnio[lugar] = (porAnio[lugar] ?? 0) + 1;
  }

  const quitando = (condicion: Condicion): number => {
    switch (condicion.tipo) {
      case 'texto':
        return cuantos(cruzar([...ademas(anios), ...facetasSalvo(null)], tamano));
      case 'anios':
        return cuantos(sinAnios);
      case 'faceta':
        return cuantos(fuera[condicion.faceta]);
    }
  };

  return {
    obras: ordenar(indice, filtro, quedan, total),
    recuentos,
    porAnio,
    sinCadaCondicion: condicionesActivas(filtro).map((condicion) => ({
      condicion,
      quedarian: quitando(condicion),
    })),
  };
}
