/**
 * El árbol de segmentos que deja trabajo apuntado. Cuando se añade algo a un tramo que una casilla cubre
 * entero, no se baja de ella: se le suma y se deja una nota. Quien pase después por ahí la reparte antes de
 * seguir bajando.
 */
import { registrar, sumarEn, tomar } from './casillas.ts';
import type { Hecho, Manera } from './hechos.ts';
import { DATO, NOTA, cuantosHay, direccionDe, suTramo } from './modelo.ts';
import type { Forma, GrabadoraDeIntervalos, Tramo } from './modelo.ts';

type G = GrabadoraDeIntervalos<Hecho>;

/** Mira la nota de una casilla, la pasa a las dos de debajo si dice algo, y da las que hay que visitar. */
function abrir(g: G, forma: Forma, casilla: number, pedido: Tramo): readonly number[] {
  const suyos = suTramo(forma, casilla);
  const debajo = [2 * casilla, 2 * casilla + 1];
  const sigue = debajo.filter((una) => {
    const { desde, hasta } = suTramo(forma, una);
    return desde <= pedido.hasta && pedido.desde <= hasta;
  });
  const direccion = direccionDe(forma, casilla) + NOTA;
  const nota = g.leer(direccion, DATO);
  if (nota === 0) {
    g.paso({ tipo: 'baja', casilla, cubre: suyos, sigue });
    return sigue;
  }
  const mitad = cuantosHay(suyos) / 2;
  const sueltas = mitad === 1;
  for (const una of debajo) {
    sumarEn(g, direccionDe(forma, una), nota * mitad);
    if (!sueltas) sumarEn(g, direccionDe(forma, una) + NOTA, nota);
  }
  g.escribir(direccion, DATO, 0);
  g.paso({ tipo: 'reparte', casilla, cubre: suyos, nota, ganan: nota * mitad, sueltas, sigue });
  return sigue;
}

function entraEntera(forma: Forma, casilla: number, pedido: Tramo): boolean {
  const { desde, hasta } = suTramo(forma, casilla);
  return pedido.desde <= desde && hasta <= pedido.hasta;
}

export const notas: Manera = {
  preguntar: (g, forma, pedido) => {
    let lleva = 0;
    g.ponerCabecera({ lleva });
    const visitar = (casilla: number): void => {
      if (!entraEntera(forma, casilla, pedido)) {
        for (const una of abrir(g, forma, casilla, pedido)) visitar(una);
        return;
      }
      const tomada = tomar(g, forma, casilla);
      lleva += tomada.valor;
      const registros = registrar(g, { lleva, va: [] });
      g.paso({ tipo: 'toma-entera', tomada, lleva, registros });
    };
    visitar(1);
    return lleva;
  },
  anadir: (g, forma, { desde, hasta, cuanto }) => {
    const pedido = { desde, hasta };
    g.ponerCabecera({ lleva: null });
    const visitar = (casilla: number): void => {
      const direccion = direccionDe(forma, casilla);
      if (entraEntera(forma, casilla, pedido)) {
        const suyos = suTramo(forma, casilla);
        const gana = cuanto * cuantosHay(suyos);
        sumarEn(g, direccion, gana);
        const nota = cuantosHay(suyos) === 1 ? null : sumarEn(g, direccion + NOTA, cuanto);
        g.paso({ tipo: 'apunta', casilla, cubre: suyos, cuanto, gana, nota });
        return;
      }
      for (const una of abrir(g, forma, casilla, pedido)) visitar(una);
      const izquierda = g.leer(direccionDe(forma, 2 * casilla), DATO);
      const valor = izquierda + g.leer(direccionDe(forma, 2 * casilla + 1), DATO);
      g.escribir(direccion, DATO, valor);
      g.paso({ tipo: 'rehace', casilla, valor });
    };
    visitar(1);
  },
};
