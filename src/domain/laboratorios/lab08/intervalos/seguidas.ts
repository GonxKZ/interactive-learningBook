/** Las dos maneras que no son un árbol: los números tal cual y la tabla con las sumas ya hechas. */
import { rango } from '../comun/numeros.ts';
import { registrar, sumarEn } from './casillas.ts';
import type { Hecho, Manera } from './hechos.ts';
import { DATO, POR_LINEA, direccionDe, elementosDe, sumar } from './modelo.ts';
import type { Forma, GrabadoraDeIntervalos, Tramo } from './modelo.ts';

/** Unas casillas seguidas, partidas por donde empieza cada línea de caché: un paso por línea. */
function porLineas({ desde, hasta }: Tramo): readonly Tramo[] {
  const trozos: Tramo[] = [];
  for (let primera = desde; primera <= hasta;) {
    const ultima = Math.min(hasta, primera - (primera % POR_LINEA) + POR_LINEA - 1);
    trozos.push({ desde: primera, hasta: ultima });
    primera = ultima + 1;
  }
  return trozos;
}

/** Suma a cada casilla del tramo lo que le toca. */
function cambiarSeguidas(
  g: GrabadoraDeIntervalos<Hecho>,
  forma: Forma,
  tramo: Tramo,
  loQueGana: (casilla: number) => number,
): void {
  g.ponerCabecera({ lleva: null });
  for (const { desde, hasta } of porLineas(tramo)) {
    for (const casilla of rango(desde, hasta + 1))
      sumarEn(g, direccionDe(forma, casilla), loQueGana(casilla));
    g.paso({ tipo: 'cambia-seguidas', desde, hasta, ganan: [loQueGana(desde), loQueGana(hasta)] });
  }
}

export const array: Manera = {
  preguntar: (g, forma, tramo) => {
    let lleva = 0;
    for (const { desde, hasta } of porLineas({ desde: tramo.desde - 1, hasta: tramo.hasta - 1 })) {
      const suman = sumar(
        rango(desde, hasta + 1).map((casilla) => g.leer(direccionDe(forma, casilla), DATO)),
      );
      lleva += suman;
      const registros = registrar(g, { lleva, va: [] });
      g.paso({ tipo: 'suma-seguidas', desde, hasta, suman, lleva, registros });
    }
    return lleva;
  },
  anadir: (g, forma, { desde, hasta, cuanto }) => {
    cambiarSeguidas(g, forma, { desde: desde - 1, hasta: hasta - 1 }, () => cuanto);
  },
};

export const prefijos: Manera = {
  preguntar: (g, forma, { desde, hasta }) => {
    const valor = g.leer(direccionDe(forma, hasta), DATO);
    const alLeer = registrar(g, { lleva: valor, va: [] });
    g.paso({ tipo: 'lee-prefijo', casilla: hasta, valor, registros: alLeer });
    const sobra = g.leer(direccionDe(forma, desde - 1), DATO);
    const lleva = valor - sobra;
    const registros = registrar(g, { lleva, va: [] });
    g.paso({ tipo: 'resta-prefijo', casilla: desde - 1, valor: sobra, lleva, registros });
    return lleva;
  },
  // Un elemento cuenta en su casilla y en todas las que van detrás.
  anadir: (g, forma, { desde, hasta, cuanto }) => {
    cambiarSeguidas(
      g,
      forma,
      { desde, hasta: elementosDe(forma) },
      (casilla) => cuanto * (Math.min(casilla, hasta) - desde + 1),
    );
  },
};
