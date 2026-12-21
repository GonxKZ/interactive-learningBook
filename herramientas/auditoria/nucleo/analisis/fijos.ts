/**
 * Textos que una barra fija tapa hagas lo que hagas. Que una barra cubra un párrafo mientras se lee
 * es normal: el lector desplaza la página y el párrafo sale de debajo. El defecto es el texto que no
 * sale nunca, como el título que queda bajo la barra superior al principio de la página o el último
 * párrafo bajo una barra inferior cuando ya no se puede bajar más.
 *
 * Para cada texto se calcula entre qué desplazamientos estaría dentro de la ventana y se le quitan
 * aquellos en que alguna zona fija lo pisa. Si no queda ninguno, no hay forma de leerlo.
 */
import { union } from '../caja.ts';
import type { Defecto } from '../defectos.ts';
import { fragmento } from '../formato.ts';
import type { Instantanea, TrozoDeTexto } from '../instantanea.ts';
import { agrupar, enumerar, implicado, nombre } from './comun.ts';

/** Píxeles de tinta que una barra puede pisar sin que se pierda la lectura. */
const TOLERANCIA = 2;
const CERRADO = 1e-3;

interface Tramo {
  readonly desde: number;
  readonly hasta: number;
}

interface Prohibido extends Tramo {
  readonly fijo: number;
}

/** Desplazamientos (abiertos por los dos lados) en que cada zona fija pisa la tinta del trozo. */
function prohibidos(instantanea: Instantanea, trozo: TrozoDeTexto): readonly Prohibido[] {
  const { tinta } = trozo;
  return instantanea.fijos.flatMap((fijo) =>
    fijo.zonas.flatMap((zona) => {
      const solapeHorizontal =
        Math.min(tinta.x + tinta.ancho, zona.x + zona.ancho) - Math.max(tinta.x, zona.x);
      if (solapeHorizontal <= TOLERANCIA) return [];
      // El tramo en que el elemento está fijo es cerrado: se ensancha un poco para que el tramo
      // abierto que resulta lo incluya.
      const desde = Math.max(tinta.y - (zona.y + zona.alto) + TOLERANCIA, fijo.desde - CERRADO);
      const hasta = Math.min(
        tinta.y + tinta.alto - zona.y - TOLERANCIA,
        fijo.hasta === null ? Number.POSITIVE_INFINITY : fijo.hasta + CERRADO,
      );
      return desde < hasta ? [{ desde, hasta, fijo: fijo.elemento }] : [];
    }),
  );
}

/** Si los tramos prohibidos cubren todo el tramo posible, sin dejar ni un punto libre. */
function cubren(posible: Tramo, lista: readonly Prohibido[]): boolean {
  let cursor = posible.desde;
  for (const tramo of [...lista].sort((a, b) => a.desde - b.desde)) {
    if (tramo.desde >= cursor) return false;
    cursor = Math.max(cursor, tramo.hasta);
    if (cursor > posible.hasta) return true;
  }
  return false;
}

export function fijos(instantanea: Instantanea): readonly Defecto[] {
  const { ventana, documento } = instantanea;
  const maximo = Math.max(0, documento.alto - ventana.alto);
  const tapados = instantanea.textos.flatMap((trozo) => {
    if (trozo.fijo || trozo.enCapaSuperior || trozo.enDesplazable) return [];
    const { y, alto } = trozo.tinta;
    // Entre estos desplazamientos el trozo estaría entero en la ventana, si nada lo tapara.
    const posible = { desde: Math.max(0, y + alto - ventana.alto), hasta: Math.min(maximo, y) };
    if (posible.desde > posible.hasta) return [];
    const lista = prohibidos(instantanea, trozo).filter(
      ({ desde, hasta }) => hasta > posible.desde && desde < posible.hasta + 1,
    );
    return lista.length > 0 && cubren(posible, lista)
      ? [{ trozo, culpables: lista.map(({ fijo }) => fijo) }]
      : [];
  });
  return agrupar(tapados, ({ trozo }) => String(trozo.elemento)).flatMap((grupo) => {
    const [primero] = grupo;
    if (primero === undefined) return [];
    const culpables = [...new Set(grupo.flatMap(({ culpables: c }) => c))];
    return [
      {
        clase: 'tapado',
        mensaje: `«${fragmento(primero.trozo.texto)}» queda siempre debajo de ${enumerar(culpables.map((c) => nombre(instantanea, c)))}: no hay desplazamiento que lo deje ver`,
        implicados: [
          implicado(instantanea, primero.trozo.elemento, union(grupo.map(({ trozo }) => trozo.tinta))),
          ...culpables.map((c) => implicado(instantanea, c)),
        ],
      },
    ];
  });
}
