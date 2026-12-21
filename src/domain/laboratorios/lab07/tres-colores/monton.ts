/**
 * El montón como lo ve quien lo mira desde fuera: qué hay en cada celda, dónde queda sitio, a qué objeto
 * lleva cada puntero y a cuáles puede llegar el programa.
 */
import type { Configuracion, Estado, Objeto, Reenvio } from './tipos.ts';

export type NombreDeZona =
  'monton' | 'mitad-baja' | 'mitad-alta' | 'eden' | 'superviviente-1' | 'superviviente-2' | 'vieja';

/** Un tramo de celdas seguidas, desde `desde` y sin llegar a `hasta`. */
export interface Tramo {
  readonly desde: number;
  readonly hasta: number;
}

export interface Zona extends Tramo {
  readonly nombre: NombreDeZona;
}

export const largo = ({ desde, hasta }: Tramo): number => hasta - desde;
export const finDe = ({ dir, tamano }: Pick<Objeto, 'dir' | 'tamano'>): number => dir + tamano;
export const estaEn = ({ desde, hasta }: Tramo, celda: number): boolean => celda >= desde && celda < hasta;

type Reparto = readonly [Zona, ...Zona[]];

/** Cómo se reparte el montón según el recolector. */
export function zonasDe({ celdas, algoritmo, generaciones }: Configuracion): Reparto {
  if (algoritmo === 'copiar') {
    const mitad = Math.floor(celdas / 2);
    return [
      { nombre: 'mitad-baja', desde: 0, hasta: mitad },
      { nombre: 'mitad-alta', desde: mitad, hasta: 2 * mitad },
    ];
  }
  if (algoritmo === 'generacional' && generaciones !== undefined) {
    const { eden, superviviente } = generaciones;
    const jovenes = eden + 2 * superviviente;
    return [
      { nombre: 'eden', desde: 0, hasta: eden },
      { nombre: 'superviviente-1', desde: eden, hasta: eden + superviviente },
      { nombre: 'superviviente-2', desde: eden + superviviente, hasta: jovenes },
      { nombre: 'vieja', desde: jovenes, hasta: celdas },
    ];
  }
  return [{ nombre: 'monton', desde: 0, hasta: celdas }];
}

/** La zona que se llama así, o la primera si este montón no la tiene. */
export function zona(ajustes: Configuracion, nombre: NombreDeZona): Zona {
  const zonas = zonasDe(ajustes);
  return zonas.find((una) => una.nombre === nombre) ?? zonas[0];
}

export function zonaDe(ajustes: Configuracion, celda: number): Zona {
  const zonas = zonasDe(ajustes);
  return zonas.find((una) => estaEn(una, celda)) ?? zonas[0];
}

/** La mitad en la que viven los objetos o, si `otra`, la que está vacía esperando las copias. */
export function mitad({ ajustes, enLaMitadBaja }: Estado, otra = false): Zona {
  return zona(ajustes, enLaMitadBaja === otra ? 'mitad-alta' : 'mitad-baja');
}

/** El espacio que guarda a los supervivientes o, si `otro`, el que está vacío. */
export function superviviente({ ajustes, supervivientes }: Estado, otro = false): Zona {
  return zona(ajustes, (supervivientes === 0) === otro ? 'superviviente-2' : 'superviviente-1');
}

export const esJoven = ({ ajustes }: Estado, celda: number): boolean =>
  ajustes.algoritmo === 'generacional' && celda < zona(ajustes, 'vieja').desde;

/** De dónde sale el sitio de un objeto nuevo. Uno que no cabe en el edén nace en la generación vieja. */
export function zonaDeReserva(estado: Estado, tamano: number): Zona {
  switch (estado.ajustes.algoritmo) {
    case 'copiar':
      return mitad(estado);
    case 'generacional': {
      const eden = zona(estado.ajustes, 'eden');
      return tamano > largo(eden) ? zona(estado.ajustes, 'vieja') : eden;
    }
    case 'marcar-y-barrer':
    case 'marcar-y-compactar':
      return zona(estado.ajustes, 'monton');
  }
}

/** Los tramos sin objetos ni reenvíos de una zona, de abajo arriba. */
export function huecosDe({ objetos, reenvios }: Estado, { desde, hasta }: Tramo): readonly Tramo[] {
  const huecos: Tramo[] = [];
  let libre = desde;
  const ocupado = [...objetos, ...reenvios]
    .filter(({ dir }) => estaEn({ desde, hasta }, dir))
    .sort((uno, otro) => uno.dir - otro.dir);
  for (const cosa of ocupado) {
    if (cosa.dir > libre) huecos.push({ desde: libre, hasta: cosa.dir });
    libre = finDe(cosa);
  }
  if (libre < hasta) huecos.push({ desde: libre, hasta });
  return huecos;
}

/** La primera celda de una zona a partir de la cual cabe algo de ese tamaño, o `null`. */
export function buscarSitio(estado: Estado, tramo: Tramo, tamano: number): number | null {
  return huecosDe(estado, tramo).find((hueco) => largo(hueco) >= tamano)?.desde ?? null;
}

export const porDireccion = (objetos: readonly Objeto[]): readonly Objeto[] =>
  objetos.toSorted((uno, otro) => uno.dir - otro.dir);

export const objetoDe = ({ objetos }: Pick<Estado, 'objetos'>, id: string): Objeto | undefined =>
  objetos.find((uno) => uno.id === id);

export const objetoEn = ({ objetos }: Pick<Estado, 'objetos'>, dir: number | null): Objeto | undefined =>
  dir === null ? undefined : objetos.find((uno) => uno.dir === dir);

export const reenvioEn = ({ reenvios }: Estado, dir: number | null): Reenvio | undefined =>
  dir === null ? undefined : reenvios.find((uno) => uno.dir === dir);

/** Cambia algunos objetos por su nombre y deja los demás como estaban. */
export function cambiar(
  objetos: readonly Objeto[],
  ids: readonly string[],
  cambio: (objeto: Objeto) => Objeto,
): readonly Objeto[] {
  return ids.length === 0 ? objetos : objetos.map((uno) => (ids.includes(uno.id) ? cambio(uno) : uno));
}

/** Quien guarda un puntero: una raíz, o un objeto por la celda en la que está. */
export type Dueno = 'raiz' | number;

/**
 * A qué objeto lleva ahora un puntero.
 *
 * Mientras se copia, un puntero que aún no se ha corregido lleva al reenvío que ha dejado el objeto, y de
 * ahí a su copia. Mientras se compacta, un puntero ya corregido lleva a la celda a la que el objeto
 * todavía no se ha mudado; por eso hay que saber de quién es el puntero.
 */
export function apuntado(estado: Estado, dueno: Dueno, dir: number | null): Objeto | undefined {
  if (dir === null) return undefined;
  const { fase, cursor } = estado.recolector;
  const corregido =
    fase === 'compactar-mover' || (fase === 'compactar-punteros' && (dueno === 'raiz' || dueno < cursor));
  if (corregido) return estado.objetos.find((uno) => (uno.destino ?? uno.dir) === dir);
  return objetoEn(estado, dir) ?? objetoEn(estado, reenvioEn(estado, dir)?.hacia ?? null);
}

/** Todo lo que se alcanza desde unos objetos pasando solo por los que cumplen `atraviesa`. */
function alcanzarDesde(
  estado: Estado,
  salida: readonly Objeto[],
  entra: (objeto: Objeto) => boolean,
): ReadonlySet<string> {
  const vistos = new Set(salida.map(({ id }) => id));
  const pendientes = [...salida];
  for (let actual = pendientes.pop(); actual !== undefined; actual = pendientes.pop()) {
    for (const dir of actual.campos) {
      const hijo = apuntado(estado, actual.dir, dir);
      if (hijo === undefined || vistos.has(hijo.id) || !entra(hijo)) continue;
      vistos.add(hijo.id);
      pendientes.push(hijo);
    }
  }
  return vistos;
}

const enLasRaices = (estado: Estado): readonly Objeto[] =>
  estado.raices.flatMap(({ dir }) => apuntado(estado, 'raiz', dir) ?? []);

/** Los objetos a los que el programa todavía puede llegar desde sus raíces. */
export function alcanzables(estado: Estado): ReadonlySet<string> {
  return alcanzarDesde(estado, enLasRaices(estado), () => true);
}

/** Si el recolector marca mientras el programa sigue. */
export const esConcurrente = ({ modo, algoritmo }: Configuracion): boolean =>
  modo === 'concurrente' && (algoritmo === 'marcar-y-barrer' || algoritmo === 'marcar-y-compactar');

/**
 * Los objetos que el programa alcanza y el recolector ya no va a encontrar: siguen blancos y ningún gris
 * lleva hasta ellos pasando por blancos. Las raíces cuentan como un gris más mientras falte repasarlas.
 */
export function escondidos(estado: Estado): readonly string[] {
  const { fase, grises } = estado.recolector;
  if (fase !== 'marcado' && fase !== 'remate') return [];
  const faltaRepasar =
    fase === 'marcado' && esConcurrente(estado.ajustes) && estado.ajustes.barrera !== 'borrado';
  const esBlanco = ({ color }: Objeto): boolean => color === 'blanco';
  const salida = [
    ...estado.objetos.filter(({ id }) => grises.includes(id)),
    ...(faltaRepasar ? enLasRaices(estado).filter(esBlanco) : []),
  ];
  const encontrables = alcanzarDesde(estado, salida, esBlanco);
  const vivos = alcanzables(estado);
  return estado.objetos
    .filter((objeto) => esBlanco(objeto) && vivos.has(objeto.id) && !encontrables.has(objeto.id))
    .map(({ id }) => id);
}

/** La tarjeta que cubre una celda de la generación vieja, o `null` si la celda no es de allí. */
export function tarjetaDe({ ajustes }: Estado, celda: number): number | null {
  const { generaciones } = ajustes;
  const vieja = zona(ajustes, 'vieja');
  if (generaciones === undefined || !estaEn(vieja, celda) || vieja.nombre !== 'vieja') return null;
  return Math.floor((celda - vieja.desde) / generaciones.tarjeta);
}

/** La celda en la que un objeto guarda un campo: la primera es la cabecera. */
export const celdaDelCampo = ({ dir }: Objeto, campo: number): number => dir + 1 + campo;
