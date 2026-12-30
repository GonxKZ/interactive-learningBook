/** Las claves en un array, de menor a mayor. Buscar es partir por la mitad; meter y sacar, correr las de detrás. */
import type { Hecho, Manera } from './hechos.ts';
import { CLAVE, LINEA, NADA, devolver, reservar } from './modelo.ts';
import type { Forma, GrabadoraDeArbol, Libreta } from './modelo.ts';

const PRIMERA_CAPACIDAD = LINEA / CLAVE;

const casilla = (g: Libreta, orden: number): number => g.cabecera().raiz + orden * CLAVE;

interface Hallazgo {
  /** La primera casilla cuya clave no es menor: donde está o donde iría. */
  readonly orden: number;
  readonly esta: boolean;
}

function partir(g: GrabadoraDeArbol<Hecho>, clave: number): Hallazgo {
  const { n } = g.cabecera();
  let desde = 0;
  let hasta = n;
  while (desde < hasta) {
    const orden = Math.floor((desde + hasta) / 2);
    const suya = g.leer(casilla(g, orden), CLAVE);
    g.comparar();
    if (suya < clave) desde = orden + 1;
    else hasta = orden;
    g.paso({ tipo: 'mira-medio', clave, orden, suya, desde, hasta });
  }
  const suya = desde === n ? null : g.leer(casilla(g, desde), CLAVE);
  if (suya !== null) g.comparar();
  g.paso({
    tipo: 'confirma',
    clave,
    candidato: suya === null ? null : { en: 'casilla', lugar: desde, clave: suya },
    n,
  });
  return { orden: desde, esta: suya === clave };
}

/** Pide otro array del doble, copia las claves y devuelve el de antes. */
function crecer(g: GrabadoraDeArbol<Hecho>, forma: Forma): void {
  const { raiz: viejo, n, capacidad: antes } = g.cabecera();
  const capacidad = Math.max(PRIMERA_CAPACIDAD, antes * 2);
  const nuevo = reservar(g, forma, capacidad * CLAVE);
  for (let orden = 0; orden < n; orden += 1)
    g.escribir(nuevo + orden * CLAVE, CLAVE, g.leer(viejo + orden * CLAVE, CLAVE));
  if (viejo !== NADA) devolver(g, forma, viejo);
  g.ponerCabecera({ raiz: nuevo, capacidad });
  g.paso({ tipo: 'crece', viejo, nuevo, capacidad, n });
}

export const ordenado: Manera = {
  buscar: (g, _, clave) => {
    const { orden, esta } = partir(g, clave);
    return esta ? casilla(g, orden) : null;
  },
  poner: (g, forma, clave) => {
    const { orden, esta } = partir(g, clave);
    if (esta) return false;
    const { n, capacidad } = g.cabecera();
    if (n === capacidad) crecer(g, forma);
    // De la última a la primera, para no pisar ninguna.
    for (let hueco = n; hueco > orden; hueco -= 1)
      g.escribir(casilla(g, hueco), CLAVE, g.leer(casilla(g, hueco - 1), CLAVE));
    g.escribir(casilla(g, orden), CLAVE, clave);
    g.ponerCabecera({ n: n + 1 });
    g.paso({ tipo: 'corre', clave, orden, cuantas: n - orden, hacia: 'atras' });
    return true;
  },
  quitar: (g, _, clave) => {
    const { orden, esta } = partir(g, clave);
    if (!esta) return false;
    const { n } = g.cabecera();
    for (let hueco = orden; hueco < n - 1; hueco += 1)
      g.escribir(casilla(g, hueco), CLAVE, g.leer(casilla(g, hueco + 1), CLAVE));
    g.ponerCabecera({ n: n - 1 });
    g.paso({ tipo: 'corre', clave, orden, cuantas: n - 1 - orden, hacia: 'adelante' });
    return true;
  },
  recorrer: (g) => {
    const { n } = g.cabecera();
    const claves: number[] = [];
    // Una línea de caché en cada paso: ocho claves.
    for (let desde = 0; desde < n; desde += PRIMERA_CAPACIDAD) {
      const estas = Array.from({ length: Math.min(PRIMERA_CAPACIDAD, n - desde) }, (_, orden) =>
        g.leer(casilla(g, desde + orden), CLAVE),
      );
      claves.push(...estas);
      g.paso({ tipo: 'recorre', lugar: desde, claves: estas, viene: 'seguido' });
    }
    g.paso({ tipo: 'fin-del-recorrido', cuantas: claves.length });
    return claves;
  },
};
