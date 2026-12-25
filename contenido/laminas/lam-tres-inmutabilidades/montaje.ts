/**
 * Tres mesas, y en cada una los clavos están en otro sitio. En la primera sujetan la flecha del nombre, y la lista a la
 * que señala crece. En la segunda, lo que hay en los huecos de la tupla, y crece la lista de dentro. En la tercera no se
 * cambia nada: se hace otra raíz, y entre las dos comparten casi todo el árbol.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enCuesta, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/* ---- El árbol, como en `arbol.py` ---- */

export interface Nodo {
  readonly izquierda: Nodo | null;
  readonly clave: number;
  readonly derecha: Nodo | null;
}
/** No toca el árbol que le dan. Copia los nodos del camino y aprovecha los demás. */
export function inserta(arbol: Nodo | null, clave: number): Nodo {
  if (arbol === null) return { izquierda: null, clave, derecha: null };
  if (clave < arbol.clave) return { ...arbol, izquierda: inserta(arbol.izquierda, clave) };
  if (clave > arbol.clave) return { ...arbol, derecha: inserta(arbol.derecha, clave) };
  return arbol;
}
export const nodosDe = (arbol: Nodo | null): readonly Nodo[] =>
  arbol === null ? [] : [arbol, ...nodosDe(arbol.izquierda), ...nodosDe(arbol.derecha)];

export const ANTES = [2, 6, 1, 3, 5].reduce(inserta, inserta(null, 4));
export const AHORA = inserta(ANTES, 7);

/* ---- El recorrido ---- */

const PASOS = ['nombre', 'lista', 'objeto', 'dentro', 'version-nueva', 'comun'] as const;
type Paso = (typeof PASOS)[number];
export interface Estado {
  /** Cuántos pasos se han dado. En el papel, todos. */
  readonly van: number;
  readonly toca: Paso | null;
}
export const REPOSO: Estado = { van: PASOS.length, toca: null };
export const estadoDelPaso = pasosDe({
  'que-se-mueve': PASOS.map((toca, i): Estado => ({ van: i + 1, toca })),
}) satisfies EstadoDelPaso<Estado>;
const luzDe = ({ toca }: Estado, paso: Paso): number => (toca === paso ? 1 : 0);
const hecho = ({ van }: Estado, paso: Paso): boolean => van > PASOS.indexOf(paso);

/* ---- Las mesas ---- */

/** Cada mesa es un zócalo con su nombre en el canto. */
const MESA = 1.6;
/** Arriba, lo que señala. Abajo, lo señalado. */
const BALDA = { y: MESA + 2, z: -3.2, fondo: 3.2 } as const;
const DELANTE = BALDA.z + BALDA.fondo / 2;
const FONDO = { centro: -0.3, mide: 9.4 } as const;
const MESAS = {
  nombre: { x: -12.2, ancho: 9.6, dice: 'el nombre' },
  objeto: { x: -2, ancho: 9.6, dice: 'el objeto' },
  estructura: { x: 10.1, ancho: 13.4, dice: 'la estructura' },
} as const;

const mesas: readonly Solido[] = Object.entries(MESAS).flatMap(([cual, { x, ancho, dice }]) => [
  caja(`mesa/${cual}`, null, [x, 0, FONDO.centro], [ancho, MESA, FONDO.mide], 'carton', { canto: 0.12 }),
  caja(`balda/${cual}`, null, [x, MESA, BALDA.z], [ancho, BALDA.y - MESA, BALDA.fondo], 'carton'),
  caja(
    `rotulo/${cual}`,
    null,
    [x, MESA / 2, FONDO.centro + FONDO.mide / 2 + 0.08],
    [ancho - 0.6, 0.1, 1.35],
    'resina',
    { giro: [90, 0, 0], impresos: [letra(dice, 1.15, [0, 0], { letra: 'interfaz', tinta: 'claro' })] },
  ),
]);

/** Una ficha con un número. Lo que se ha añadido es de otro color, y también los hilos que salen de ahí. */
const NUEVO = 'laca';
function numerada(
  id: string,
  pieza: string,
  en: V3,
  [ancho, grosor, alto]: V3,
  { dice, nuevo, luz }: { readonly dice: number; readonly nuevo: boolean; readonly luz: number },
): Solido {
  return enCuesta(
    caja(id, pieza, en, [ancho, grosor, alto], nuevo ? NUEVO : 'papel', {
      luz,
      impresos: [letra(String(dice), 1.35, [0, 0], nuevo ? { tinta: 'claro' } : {})],
    }),
  );
}

/** Un clavo con su cabeza. Lo que sujeta no se mueve en ningún paso. */
function clavo(id: string, pieza: string, [x, y, z]: V3, luz: number): readonly Solido[] {
  return [
    { id, pieza, forma: 'cilindro', en: [x, y, z], mide: [0.24, 0.5, 0.24], material: 'aluminio', luz },
    {
      id: `${id}/cabeza`,
      pieza,
      forma: 'cilindro',
      en: [x, y + 0.5, z],
      mide: [0.8, 0.22, 0.8],
      material: 'aluminio',
      luz,
    },
  ];
}

const ELEMENTO = { paso: 2.05, ancho: 1.85, alto: 1.7 } as const;
const LISTA_Z = 1.5;
/** Una lista de Python o de Java en su bandeja. El 4 entra cuando le toca, y hasta entonces su sitio está vacío. */
function lista(id: string, pieza: Paso, x: number, estado: Estado): readonly Solido[] {
  const luz = luzDe(estado, pieza);
  const y = MESA + 0.3;
  return [
    caja(`bandeja/${id}`, pieza, [x, MESA, LISTA_Z], [8.8, 0.3, 3], 'plastico', { luz: luz * 0.4 }),
    ...[1, 2, 3, 4].map((numero, i) => {
      const suyo = `${id}/${String(i)}`;
      const en: V3 = [x + (i - 1.5) * ELEMENTO.paso, y, LISTA_Z + 1.2];
      if (numero === 4 && !hecho(estado, pieza))
        return caja(suyo, pieza, [en[0], MESA + 0.1, LISTA_Z], [0.6, 0.1, 0.6], NUEVO);
      return numerada(suyo, pieza, en, [ELEMENTO.ancho, 0.4, ELEMENTO.alto], {
        dice: numero,
        nuevo: numero === 4,
        luz,
      });
    }),
  ];
}
/** Donde llega la flecha: la lista entera, y no uno de sus elementos. */
const alPrincipio = (x: number): V3 => [x, MESA + 0.3, LISTA_Z - 1.05];

function elNombre(estado: Estado): readonly Solido[] {
  const { x } = MESAS.nombre;
  const luz = luzDe(estado, 'nombre');
  const sale: V3 = [x, BALDA.y + 0.2, DELANTE - 0.45];
  return [
    enCuesta(
      caja('nombre', 'nombre', [x, BALDA.y, DELANTE - 0.9], [9.3, 0.25, 1.9], 'papel', {
        luz,
        // Corrido medio espacio, para que el clavo caiga entre las dos palabras.
        impresos: [letra('final puntos', 1.2, [0.26, -0.12])],
      }),
    ),
    ...flecha('flecha-del-nombre', 'nombre', sale, alPrincipio(x), { radio: 0.14, arco: 0.5 }, { luz }),
    ...clavo('clavo-del-nombre', 'nombre', [x, BALDA.y, DELANTE - 0.45], luz),
    ...clavo('clavo-de-la-lista', 'nombre', alPrincipio(x), luz),
    ...lista('lista', 'lista', x, estado),
  ];
}

const TUPLA = { ancho: 6.8, alto: 0.6, fondo: 2.7 } as const;
function elObjeto(estado: Estado): readonly Solido[] {
  const { x } = MESAS.objeto;
  const luz = luzDe(estado, 'objeto');
  const y = BALDA.y + TUPLA.alto;
  const enHueco = (cual: 0 | 1): number => x + (cual - 0.5) * 3.1;
  const esquinas = [-1, 1].flatMap((dx) =>
    [-1, 1].map((dz): V3 => [x + dx * (TUPLA.ancho / 2 - 0.25), y, BALDA.z + dz * (TUPLA.fondo / 2 - 0.3)]),
  );
  return [
    caja('objeto', 'objeto', [x, BALDA.y, BALDA.z], [TUPLA.ancho, TUPLA.alto, TUPLA.fondo], 'plastico', {
      luz: luz * 0.4,
    }),
    caja('objeto/0', 'objeto', [enHueco(0), y, BALDA.z], [2.5, 0.3, 2], 'cobre', { luz }),
    enCuesta(
      caja('objeto/1', 'objeto', [enHueco(1), y, BALDA.z + 1], [2.5, 0.3, 1.9], 'papel', {
        luz,
        impresos: [letra('5', 1.35)],
      }),
    ),
    ...esquinas.flatMap((en, i) => clavo(`clavo-de-la-tupla/${String(i)}`, 'objeto', en, luz)),
    ...flecha(
      'flecha-del-hueco',
      'objeto',
      [enHueco(0), y + 0.3, BALDA.z],
      alPrincipio(enHueco(0)),
      { radio: 0.14, arco: 1 },
      { luz },
    ),
    ...clavo('clavo-de-la-de-dentro', 'objeto', alPrincipio(enHueco(0)), luz),
    ...lista('dentro', 'dentro', x, estado),
  ];
}

/* ---- Las dos versiones ---- */

/** Dónde está cada nodo. Los niveles bajan hacia quien lee, y las copias van a la derecha de los de antes. */
const NIVELES = [
  { y: BALDA.y, z: DELANTE - 0.7 },
  { y: MESA + 1, z: 1.1 },
  { y: MESA, z: 3.6 },
] as const;
interface Sitio {
  readonly x: number;
  readonly nivel: 0 | 1 | 2;
}
const VIEJOS: Readonly<Record<number, Sitio>> = {
  4: { x: -1.2, nivel: 0 },
  2: { x: -3.3, nivel: 1 },
  6: { x: 1.3, nivel: 1 },
  1: { x: -4.9, nivel: 2 },
  3: { x: -1.9, nivel: 2 },
  5: { x: 1.9, nivel: 2 },
};
const NUEVOS: Readonly<Record<number, Sitio>> = {
  4: { x: 1.4, nivel: 0 },
  6: { x: 4.2, nivel: 1 },
  7: { x: 5, nivel: 2 },
};
const CARA = { ancho: 1.8, alto: 1.7, grosor: 0.35 } as const;

function lasVersiones(estado: Estado): readonly Solido[] {
  const { x } = MESAS.estructura;
  const [viejos, nuevos] = [nodosDe(ANTES), nodosDe(AHORA)];
  const sitioDe = (nodo: Nodo): Sitio => {
    const suyo = (viejos.includes(nodo) ? VIEJOS : NUEVOS)[nodo.clave];
    if (suyo === undefined) throw new RangeError(`El ${String(nodo.clave)} no tiene sitio`);
    return suyo;
  };
  const enSuSitio = (nodo: Nodo): V3 => {
    const { x: corre, nivel } = sitioDe(nodo);
    return [x + corre, NIVELES[nivel].y, NIVELES[nivel].z];
  };
  const piezaDe = (nodo: Nodo): 'comun' | 'version-vieja' | 'version-nueva' =>
    !viejos.includes(nodo) ? 'version-nueva' : nuevos.includes(nodo) ? 'comun' : 'version-vieja';
  const hay = hecho(estado, 'version-nueva');
  const luzDeLa = (pieza: ReturnType<typeof piezaDe>): number =>
    pieza === 'version-vieja' ? 0 : luzDe(estado, pieza);
  const sobrantes = nuevos.filter((nodo) => !viejos.includes(nodo));

  const dibuja = (nodo: Nodo): readonly Solido[] => {
    const nuevo = !viejos.includes(nodo);
    const id = `${nuevo ? 'nuevo' : 'viejo'}/${String(nodo.clave)}`;
    const pieza = piezaDe(nodo);
    const [en, luz] = [enSuSitio(nodo), luzDeLa(pieza)];
    if (nuevo && !hay) return [caja(id, pieza, [en[0], MESA - 0.5, en[2] - 0.7], [0.5, 0.1, 0.5], NUEVO)];
    const hijos = [nodo.izquierda, nodo.derecha].filter((hijo) => hijo !== null);
    return [
      numerada(id, pieza, en, [CARA.ancho, CARA.grosor, CARA.alto], { dice: nodo.clave, nuevo, luz }),
      ...hijos.flatMap((hijo) => {
        const [hx, hy, hz] = enSuSitio(hijo);
        const lado = hx < en[0] ? -1 : 1;
        return flecha(
          `hilo/${id}/${String(hijo.clave)}`,
          pieza,
          [en[0] + lado * 0.5, en[1] + 0.25, en[2] + 0.05],
          [hx, hy + 1.1, hz - 1.45],
          { radio: 0.1, arco: 0.5, material: nuevo ? NUEVO : 'aluminio' },
          { luz: Math.max(luz, piezaDe(hijo) === 'comun' ? luzDe(estado, 'comun') * 0.5 : 0) },
        );
      }),
    ];
  };
  const etiqueta = (id: string, pieza: string, dice: string, corre: number, mas: Mas): Solido =>
    enCuesta(
      tarjeta(
        id,
        pieza,
        [x + corre, BALDA.y, DELANTE - 0.7],
        { renglones: [dice], cuerpo: 1.05, grosor: 0.2 },
        mas,
      ),
    );
  return [
    caja('balda/en-medio', null, [x, MESA, 0], [MESAS.estructura.ancho, 1, 3.2], 'carton'),
    ...[...viejos, ...sobrantes].flatMap(dibuja),
    etiqueta('antes', 'version-vieja', 'antes', -4.4, { luz: 0 }),
    ...(hay
      ? [etiqueta('ahora', 'version-nueva', 'ahora', 4.6, { luz: luzDe(estado, 'version-nueva') })]
      : []),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...mesas,
  ...elNombre(estado),
  ...elObjeto(estado),
  ...lasVersiones(estado),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 42 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
