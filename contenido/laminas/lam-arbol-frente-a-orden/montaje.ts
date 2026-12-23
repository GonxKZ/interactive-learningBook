/**
 * `a() + b() * c()`, con `a()` = 2, `b()` = 3 y `c()` = 4. Al fondo cuelga el árbol, que es siempre el mismo. Delante
 * están los seis órdenes, cada uno una escalera: se llama primero a quien está en el peldaño de abajo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import {
  bandeja,
  caja,
  celdas,
  conCamara,
  enFila,
  flecha,
  pasosDe,
  sitiosDelArbol,
  tarjeta,
} from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const ORDENES = ['abc', 'acb', 'bac', 'bca', 'cab', 'cba'] as const;
type Orden = (typeof ORDENES)[number];

export interface Estado {
  readonly orden: Orden | null;
  readonly quien?: string;
  /** A cuántas funciones se ha llamado ya. */
  readonly llamadas: number;
  readonly multiplicado?: boolean;
  readonly sumado?: boolean;
  /** El producto está preparado y le falta un operando. */
  readonly espera?: boolean;
  readonly regla?: 'operandos' | 'enteras';
  /** Lo que se ha hecho ya de `i = i++ + 1`. */
  readonly asignado: 0 | 1 | 2 | 3;
}

const EN_CERO: Estado = { orden: null, llamadas: 0, asignado: 0 };
export const REPOSO: Estado = { ...EN_CERO, orden: 'abc', llamadas: 3, multiplicado: true, sumado: true };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'los-dos-compiladores': [
    EN_CERO,
    { ...EN_CERO, orden: 'cba', quien: 'GCC', llamadas: 3 },
    { ...EN_CERO, orden: 'abc', quien: 'Clang', llamadas: 3 },
    { ...EN_CERO, orden: 'abc', llamadas: 3, multiplicado: true, sumado: true, regla: 'operandos' },
  ],
  'uno-en-medio': [
    { ...EN_CERO, orden: 'bac', llamadas: 1 },
    { ...EN_CERO, orden: 'bac', llamadas: 2, regla: 'enteras' },
    { ...EN_CERO, orden: 'bac', llamadas: 2, regla: 'operandos', espera: true },
    { ...EN_CERO, orden: 'bac', llamadas: 3, multiplicado: true },
  ],
  'dos-cambios': [1, 2, 3].map((n): Estado => ({ ...EN_CERO, asignado: n === 1 ? 1 : n === 2 ? 2 : 3 })),
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const VALE = { a: '2', b: '3', c: '4' } as const;
const FUNCIONES = ['a', 'b', 'c'] as const;

const SITIOS = sitiosDelArbol(
  { id: 'suma', hijos: [{ id: 'a' }, { id: 'producto', hijos: [{ id: 'b' }, { id: 'c' }] }] },
  { entreHojas: 5.4, entreNiveles: 3.6, centro: [-9, 0, -6.4] },
);
const ALTO = { suma: 6, producto: 3.4, a: SUELO, b: SUELO, c: SUELO } as const;
type Nodo = keyof typeof ALTO;
const sitio = (nodo: Nodo): V3 => {
  const [x, , z] = SITIOS.get(nodo) ?? [0, 0, 0];
  return [x, ALTO[nodo], z];
};
const GROSOR = 0.5;
const encima = ([x, y, z]: V3): V3 => [x, y + GROSOR, z];

function arbol({
  orden,
  llamadas,
  multiplicado = false,
  sumado = false,
  espera = false,
}: Estado): readonly Solido[] {
  const llamada = (cual: string): boolean => (orden?.indexOf(cual) ?? 3) < llamadas;
  const sube = { aparte: [0, 2, 0], turno: 0 } as const;
  const operacion = (
    nodo: 'suma' | 'producto',
    signo: string,
    vale: string,
    hecha: boolean,
  ): readonly Solido[] => {
    const [x, y, z] = sitio(nodo);
    return [
      tarjeta(
        `nodo-${nodo}`,
        `arbol/${nodo}`,
        [x, y, z],
        {
          renglones: [hecha ? `${signo}  ${vale}` : signo],
          cuerpo: 1.5,
          ancho: 5,
          fondo: 2.4,
          grosor: GROSOR,
          material: 'cobre',
        },
        { ...sube, luz: hecha ? 1 : espera && nodo === 'producto' ? 0.35 : 0 },
      ),
    ];
  };
  /** Sale de detrás del hijo y entra por debajo del padre, para no cruzar lo que llevan escrito. */
  const une = (de: Nodo, a: Nodo, corre: number, tendida: boolean): readonly Solido[] => {
    const [x, y, z] = sitio(de);
    const [padreX, padreY, padreZ] = sitio(a);
    // Apagado se ve igual, porque el árbol está siempre: lo que cambia es si por él ha pasado ya un número.
    return flecha(
      `hilo-${de}`,
      `arbol/${de}`,
      [x, y + GROSOR, z - 1],
      [padreX + corre, padreY, padreZ + 0.6],
      { arco: 0.2 },
      { ...sube, luz: tendida ? 1 : 0 },
    );
  };
  const postes = (['suma', 'producto'] as const).map((nodo) => {
    const [x, y, z] = sitio(nodo);
    return caja(`poste-${nodo}`, `arbol/${nodo}`, [x, SUELO, z], [0.3, y - SUELO, 0.3], 'aluminio');
  });
  const hojas = FUNCIONES.map((cual) =>
    tarjeta(
      `nodo-${cual}`,
      `arbol/${cual}`,
      sitio(cual),
      {
        renglones: [llamada(cual) ? `${cual}()  ${VALE[cual]}` : `${cual}()`],
        cuerpo: 1.1,
        ancho: 5,
        fondo: 2.2,
        grosor: GROSOR,
      },
      { luz: llamada(cual) ? 1 : 0 },
    ),
  );
  return [
    bandeja('bandeja-del-arbol', 'arbol', [...hojas, ...postes], { margen: 0.8, grosor: SUELO }),
    ...postes,
    ...hojas,
    ...operacion('producto', '*', '12', multiplicado),
    ...operacion('suma', '+', '14', sumado),
    ...une('b', 'producto', -1.4, llamada('b')),
    ...une('c', 'producto', 1.4, llamada('c')),
    ...une('a', 'suma', -1.4, llamada('a')),
    ...une('producto', 'suma', 1.4, multiplicado),
  ];
}

const REGLAS = [
  ['operandos', ['los operandos,', 'antes que el resultado']],
  ['enteras', ['cada llamada,', 'de una vez']],
] as const;

function reglas({ regla }: Estado): readonly Solido[] {
  const sitios = enFila(REGLAS.length, 5, [12.6, SUELO, -6.4], 'z');
  const suyas = REGLAS.map(([cual, renglones], i) =>
    tarjeta(
      `regla-${cual}`,
      `reglas/${cual}`,
      sitios[i] ?? [0, 0, 0],
      { renglones, cuerpo: 0.95, ancho: 15.5, fondo: 4, letra: 'interfaz' },
      { luz: regla === cual ? 1 : 0, aparte: [0, 2, 0], turno: 0.3 },
    ),
  );
  return [bandeja('bandeja-de-las-reglas', 'reglas', suyas, { margen: 0.7, grosor: SUELO }), ...suyas];
}

/** Cada peldaño es una llamada. El orden que se cuenta se adelanta hacia quien lee. */
function ordenes({ orden, llamadas, quien }: Estado): readonly Solido[] {
  const suyos = ORDENES.flatMap((uno, i) => {
    const elegido = uno === orden;
    const centro: V3 = [-17.2 + (i % 3) * 8.2, SUELO, i < 3 ? 2.6 : 8.6];
    const mas = { aparte: [0, 1.6, 0], turno: 0.6 } as const;
    return [
      ...celdas(
        `orden-${uno}`,
        `ordenes/${uno}`,
        {
          celdas: [...uno].map((cual, lugar) => ({
            texto: `${cual}()`,
            luz: elegido && lugar < llamadas ? 1 : 0,
          })),
          centro,
          mide: [2.3, 0.7, 2.2],
          cuerpo: 0.95,
          hueco: 0.05,
        },
        mas,
      ).map((peldano, lugar) =>
        peldano.forma === 'caja'
          ? { ...peldano, mide: [peldano.mide[0], 0.7 * (lugar + 1), peldano.mide[2]] as const }
          : peldano,
      ),
      tarjeta(
        `quien-${uno}`,
        `ordenes/${uno}`,
        [centro[0], SUELO, centro[2] + 2.1],
        {
          renglones: [elegido && quien !== undefined ? quien : `${String(i + 1)}.º`],
          cuerpo: 0.9,
          ancho: 5,
          fondo: 1.5,
          grosor: 0.1,
          letra: 'interfaz',
        },
        { ...mas, luz: elegido && quien !== undefined ? 0.7 : 0 },
      ),
    ];
  });
  return [bandeja('bandeja-de-los-ordenes', 'ordenes', suyos, { margen: 0.7, grosor: SUELO }), ...suyos];
}

const ASIGNAR = [
  ['leer', 'leer i'],
  ['sumar', 'i + 1'],
  ['guardar', 'i ='],
] as const;
/** Lo que vale `i` y lo que se ha apuntado, antes de empezar y detrás de cada cosa. */
const LA_I = ['i  1', 'i  1', 'i  2', 'i  2'] as const;

function asignacion({ asignado }: Estado): readonly Solido[] {
  const sitios = enFila(ASIGNAR.length, 5.3, [12.6, SUELO, 3], 'x');
  const suyos = ASIGNAR.map(([cual, texto], i) =>
    tarjeta(
      `asignar-${cual}`,
      `asignacion/${cual}`,
      sitios[i] ?? [0, 0, 0],
      { renglones: [`${String(i + 1)}`, texto], cuerpo: 0.95, ancho: 4.9, fondo: 3.2 },
      { luz: i + 1 === asignado ? 1 : i + 1 < asignado ? 0.35 : 0, aparte: [0, 1.6, 0], turno: 0.8 },
    ),
  );
  const cajon = tarjeta(
    'la-i',
    'asignacion',
    [12.6, SUELO, 8.2],
    { renglones: [LA_I[asignado]], cuerpo: 1.6, ancho: 6.4, fondo: 3, grosor: 1.2, material: 'cobre' },
    { luz: asignado >= 2 ? 1 : 0.15, aparte: [0, 1.6, 0], turno: 0.8 },
  );
  const [x, y, z] = cajon.en;
  return [
    bandeja('bandeja-de-la-asignacion', 'asignacion', [...suyos, cajon], { margen: 0.7, grosor: SUELO }),
    ...suyos,
    cajon,
    ...ASIGNAR.flatMap(([cual], i) => {
      const en = encima(sitios[i] ?? [0, 0, 0]);
      const enLaCaja: V3 = [x + (i - 1) * 1.8, y + 1.2, z - 1.2];
      // Leer saca un valor de la caja; los otros dos lo meten.
      return flecha(
        `cambio-${cual}`,
        `asignacion/${cual}`,
        cual === 'leer' ? enLaCaja : [en[0], en[1], en[2] + 1.4],
        cual === 'leer' ? [en[0], en[1], en[2] + 1.4] : enLaCaja,
        { tendida: asignado > i, arco: 1 },
        { aparte: [0, 1.6, 0], turno: 0.8 },
      );
    }),
  ];
}

export function montaje(estado: Estado): Montaje {
  const solidos = [...arbol(estado), ...reglas(estado), ...ordenes(estado), ...asignacion(estado)];
  return { ...conCamara(solidos, { grados: -14, altura: 48 }), pose: POSE };
}
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara([...ordenes(REPOSO), ...reglas(REPOSO), ...asignacion(REPOSO), ...arbol(REPOSO)], {
  grados: -14,
  altura: 48,
}).pose;
