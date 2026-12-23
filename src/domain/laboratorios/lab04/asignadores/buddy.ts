/**
 * Las parejas (*buddy system*, Knowlton 1965): bloques de potencias de dos. Para atender una petición se
 * parte un bloque por la mitad las veces que haga falta; al liberar, un bloque solo se puede juntar con
 * la otra mitad de la que salió.
 *
 * Los tamaños se apuntan aparte, como hace Linux con las páginas, así que los bloques no tienen cabecera.
 */
import type { Asignador, IdDeBloque, Movimiento, Trozo } from './terreno.ts';

export interface EstadoDeBuddy {
  readonly clase: 'buddy';
  /** Potencia de dos. */
  readonly terreno: number;
  /** El bloque más pequeño que se entrega, potencia de dos. */
  readonly minimo: number;
  readonly libres: readonly { readonly desde: number; readonly bytes: number }[];
  readonly bloques: readonly {
    readonly id: IdDeBloque;
    readonly desde: number;
    readonly bytes: number;
    readonly pedidos: number;
  }[];
}

export const crearBuddy = (terreno: number, minimo: number): EstadoDeBuddy => ({
  clase: 'buddy',
  terreno,
  minimo,
  libres: [{ desde: 0, bytes: terreno }],
  bloques: [],
});

/** La menor potencia de dos en la que caben `bytes`, sin bajar de `minimo`. */
export function potenciaPara(bytes: number, minimo: number): number {
  let potencia = minimo;
  while (potencia < bytes) potencia *= 2;
  return potencia;
}

const porSitio = (a: { readonly desde: number }, b: { readonly desde: number }): number => a.desde - b.desde;

/** El hueco de ese tamaño que está más cerca del principio. */
const huecoDe = ({ libres }: EstadoDeBuddy, bytes: number): number | undefined =>
  libres
    .filter((hueco) => hueco.bytes === bytes)
    .map(({ desde }) => desde)
    .toSorted((a, b) => a - b)[0];

const mayorLibre = ({ libres }: EstadoDeBuddy): number => Math.max(0, ...libres.map(({ bytes }) => bytes));

function pedir(
  inicial: EstadoDeBuddy,
  id: IdDeBloque,
  pedidos: number,
): readonly Movimiento<EstadoDeBuddy>[] {
  const necesita = potenciaPara(pedidos, inicial.minimo);
  const movimientos: Movimiento<EstadoDeBuddy>[] = [
    {
      estado: inicial,
      hecho: { tipo: 'redondea', id, pedidos, bytes: necesita, porque: 'potencia' },
    },
  ];
  let tamano = necesita;
  let desde = huecoDe(inicial, tamano);
  while (desde === undefined && tamano < inicial.terreno) {
    movimientos.push({ estado: inicial, hecho: { tipo: 'sin-orden', bytes: tamano } });
    tamano *= 2;
    desde = huecoDe(inicial, tamano);
  }
  if (desde === undefined) {
    movimientos.push({
      estado: inicial,
      hecho: {
        tipo: 'no-cabe',
        id,
        pedidos,
        necesita,
        libres: inicial.libres.reduce((suma, { bytes }) => suma + bytes, 0),
        mayor: mayorLibre(inicial),
        porque: 'sin-sitio',
      },
    });
    return movimientos;
  }
  const sitio = desde;
  let estado = inicial;
  movimientos.push({
    estado,
    hecho: { tipo: 'mira', desde: sitio, bytes: tamano, necesita, veredicto: 'sirve' },
  });
  while (tamano > necesita) {
    const mitad = tamano / 2;
    estado = {
      ...estado,
      libres: [
        ...estado.libres.filter((hueco) => hueco.desde !== sitio),
        { desde: sitio, bytes: mitad },
        { desde: sitio + mitad, bytes: mitad },
      ].toSorted(porSitio),
    };
    movimientos.push({
      estado,
      hecho: { tipo: 'parte', desde: sitio, bytes: mitad, resto: mitad, en: 'mitades' },
    });
    tamano = mitad;
  }
  movimientos.push({
    estado: {
      ...estado,
      libres: estado.libres.filter((hueco) => hueco.desde !== sitio),
      bloques: [...estado.bloques, { id, desde: sitio, bytes: necesita, pedidos }],
    },
    hecho: { tipo: 'entrega', id, desde: sitio, bytes: necesita, cabecera: 0, pedidos },
  });
  return movimientos;
}

function liberar(inicial: EstadoDeBuddy, id: IdDeBloque): readonly Movimiento<EstadoDeBuddy>[] {
  const bloque = inicial.bloques.find((uno) => uno.id === id);
  if (bloque === undefined)
    return [{ estado: inicial, hecho: { tipo: 'no-lo-tiene', id, porque: 'no-existe' } }];
  let { desde, bytes } = bloque;
  let estado: EstadoDeBuddy = {
    ...inicial,
    bloques: inicial.bloques.filter((uno) => uno !== bloque),
    libres: [...inicial.libres, { desde, bytes }].toSorted(porSitio),
  };
  const movimientos: Movimiento<EstadoDeBuddy>[] = [{ estado, hecho: { tipo: 'suelta', id, desde, bytes } }];
  const estaLibre = (sitio: number): boolean =>
    estado.libres.some((hueco) => hueco.desde === sitio && hueco.bytes === bytes);
  while (bytes < estado.terreno) {
    // Las direcciones de una pareja se distinguen en un solo bit, el de su tamaño.
    const pareja = desde ^ bytes;
    if (!estaLibre(pareja)) {
      const alOtroLado = pareja > desde ? desde - bytes : desde + bytes;
      movimientos.push({
        estado,
        hecho: { tipo: 'pareja-ocupada', desde, bytes, pareja, vecinoLibre: estaLibre(alOtroLado) },
      });
      return movimientos;
    }
    const juntos = { desde: Math.min(desde, pareja), bytes: 2 * bytes };
    const sueltos = [desde, pareja];
    estado = {
      ...estado,
      libres: [...estado.libres.filter((hueco) => !sueltos.includes(hueco.desde)), juntos].toSorted(porSitio),
    };
    ({ desde, bytes } = juntos);
    movimientos.push({ estado, hecho: { tipo: 'junta', desde, bytes } });
  }
  return movimientos;
}

export const buddy: Asignador<EstadoDeBuddy> = {
  pedir: (estado, { id, bytes }) => pedir(estado, id, bytes),
  liberar,
  trozos: ({ libres, bloques }) =>
    [
      ...libres.map((hueco): Trozo => ({ clase: 'hueco', ...hueco })),
      ...bloques.map((bloque): Trozo => ({ clase: 'bloque', cabecera: 0, ...bloque })),
    ].toSorted(porSitio),
  mayorPeticion: mayorLibre,
  alineacion: ({ minimo }) => minimo,
};
