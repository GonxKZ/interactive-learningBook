/**
 * Resolver un filtro: qué obras quedan, en qué orden, y cuántas quedarían con cada cambio posible.
 *
 * Para contar lo que daría pulsar una opción hay que saber qué cumple todo lo demás. Si se ha elegido
 * «artículo», la opción «libro» no cuenta los artículos que son libros (no los hay), sino los libros
 * que cumplen el resto del filtro: al pulsarla, el lector verá artículos y libros. Por eso cada faceta
 * se cuenta con su propia selección fuera.
 */
import { conjuntoCon, contiene, cuantos, interseccion, lleno, posicionesDe, union } from './conjunto.ts';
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

function conTexto(indice: Indice, texto: string): Conjunto {
  const palabras = palabrasDe(texto);
  if (palabras.length === 0) return lleno(indice.tamano);
  const coinciden: number[] = [];
  indice.textos.forEach((suyo, p) => {
    if (coincide(palabras, suyo)) coinciden.push(p);
  });
  return conjuntoCon(indice.tamano, coinciden);
}

function cruzar(conjuntos: readonly Conjunto[], tamano: number): Conjunto {
  return conjuntos.reduce(interseccion, lleno(tamano));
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
  const opcion = (faceta: Faceta, clave: string): Conjunto =>
    indice.facetas[faceta].conjuntos[universo.opciones[faceta].indexOf(clave)] ?? lleno(tamano);

  const texto = conTexto(indice, filtro.texto);
  const anios = filtro.anios === null ? lleno(tamano) : entreAnios(indice, filtro.anios);
  const elegidas = porFaceta((faceta) =>
    filtro.selecciones[faceta].length === 0
      ? lleno(tamano)
      : filtro.selecciones[faceta].map((clave) => opcion(faceta, clave)).reduce(union),
  );
  /** Lo que cumple todas las facetas salvo `salvo`. */
  const facetasSalvo = (salvo: Faceta | null): Conjunto =>
    cruzar(
      FACETAS.filter((faceta) => faceta !== salvo).map((faceta) => elegidas[faceta]),
      tamano,
    );

  const todasLasFacetas = facetasSalvo(null);
  const sinAnios = interseccion(texto, todasLasFacetas);
  const quedan = interseccion(sinAnios, anios);
  const total = cuantos(quedan);

  const resto = porFaceta((faceta) => cruzar([texto, anios, facetasSalvo(faceta)], tamano));
  const recuentos = porFaceta((faceta) =>
    indice.facetas[faceta].conjuntos.map((suyas, i): Recuento => {
      const clave = universo.opciones[faceta][i] ?? '';
      const elegida = filtro.selecciones[faceta].includes(clave);
      const fuera = resto[faceta];
      const otras = filtro.selecciones[faceta].filter((otra) => otra !== clave);
      const tras =
        otras.length === 0 && elegida
          ? fuera
          : interseccion(
              fuera,
              [...otras, ...(elegida ? [] : [clave])].map((c) => opcion(faceta, c)).reduce(union),
            );
      return { con: cuantos(interseccion(fuera, suyas)), quedarian: cuantos(tras), elegida };
    }),
  );

  const porAnio = Array.from({ length: indice.hastaElAnio.length }, () => 0);
  const aniosOriginales = indice.catalogo.obras.aniosOriginales;
  for (const p of posicionesDe(sinAnios)) {
    const lugar = (aniosOriginales[p] ?? 0) - universo.anios.desde;
    porAnio[lugar] = (porAnio[lugar] ?? 0) + 1;
  }

  const quitando = (condicion: Condicion): number => {
    switch (condicion.tipo) {
      case 'texto':
        return cuantos(interseccion(todasLasFacetas, anios));
      case 'anios':
        return cuantos(sinAnios);
      case 'faceta':
        return cuantos(resto[condicion.faceta]);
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
