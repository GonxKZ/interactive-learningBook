/**
 * El plano de los capítulos: dónde está cada uno y por dónde va el camino hasta los que pide. Está colocado a mano para
 * que ningún camino pase por encima de otro capítulo y se vea dónde se bifurca.
 */
import { CAPITULOS } from '#dominio/instrumentos/ins-ruta-hasta-un-capitulo/capitulos.ts';
import type { Estado } from '#dominio/instrumentos/ins-ruta-hasta-un-capitulo/motor.ts';

/** Un sitio del plano, en casillas. La primera es la 1, 1, arriba a la izquierda. */
export interface Punto {
  readonly x: number;
  readonly y: number;
}

/** El camino que hay entre un capítulo y uno de los que pide. */
export interface Hilo {
  /** El que pide. */
  readonly de: string;
  /** Lo que pide. */
  readonly a: string;
}

/** Fila a fila. En las vacías no hay nada, o pasa un camino. */
const PLANO: readonly (readonly (string | null)[])[] = [
  [
    'que-es-calcular',
    'leer-un-programa',
    'coste-y-complejidad',
    'enteros',
    'transistores-y-puertas',
    'sumar-con-puertas',
    'circuitos-con-memoria',
    'programa-almacenado',
  ],
  [
    null,
    null,
    null,
    null,
    'llamadas-y-pila',
    'leer-ensamblador',
    'isa-y-microarquitectura',
    'antes-de-los-lenguajes',
  ],
  [null, null, null, null, 'algol-y-bloques', null, null, 'lisp'],
  [null, null, null, null, null, 'de-cpl-a-c', 'compiladores-que-se-compilan', 'inferencia-de-tipos'],
  [
    null,
    null,
    'analisis-ascendente',
    null,
    'objetos-y-abstraccion',
    'mapa-de-lenguajes',
    'criterios-de-diseno-de-lenguajes',
    null,
  ],
  [
    'semantica-formal',
    'analisis-semantico',
    'analisis-sintactico',
    'gramaticas',
    'lenguaje-e-implementacion',
    null,
    'investigar-una-duda',
    'pruebas-que-buscan',
  ],
  [
    'interprete',
    'maquina-virtual',
    'bajar-a-llvm',
    'compilar-un-programa-en-c',
    'unidades-de-traduccion',
    'archivos-objeto',
    'enlazador',
    'abi-y-ffi',
  ],
  [
    null,
    null,
    'representacion-intermedia',
    'analisis-de-flujo-de-datos',
    'generar-codigo',
    'optimizacion',
    'comportamiento-indefinido',
    'rutas-y-especialidades',
  ],
];

export const FILAS = PLANO.length;
export const COLUMNAS = Math.max(...PLANO.map((fila) => fila.length));

export const CELDAS: Readonly<Record<string, Punto>> = Object.fromEntries(
  PLANO.flatMap((fila, y) => fila.flatMap((id, x) => (id === null ? [] : [[id, { x: x + 1, y: y + 1 }]]))),
);
const ORIGEN: Punto = { x: 1, y: 1 };

/** Por dónde tuercen los que no van en línea recta, de lo que se pide a quien lo pide. */
const RODEOS: Readonly<Record<string, readonly Punto[]>> = {
  'que-es-calcular coste-y-complejidad': [
    { x: 1.4, y: 0.45 },
    { x: 2.6, y: 0.45 },
  ],
  'enteros sumar-con-puertas': [
    { x: 4.4, y: 0.45 },
    { x: 5.6, y: 0.45 },
  ],
  'enteros de-cpl-a-c': [
    { x: 4, y: 3.5 },
    { x: 4.5, y: 4 },
  ],
  'antes-de-los-lenguajes algol-y-bloques': [{ x: 7, y: 3 }],
  'algol-y-bloques gramaticas': [{ x: 4, y: 4 }],
  'analisis-de-flujo-de-datos optimizacion': [
    { x: 4.4, y: 8.55 },
    { x: 5.6, y: 8.55 },
  ],
};

export const tramosDe = ({ de, a }: Hilo): readonly Punto[] => [
  CELDAS[a] ?? ORIGEN,
  ...(RODEOS[`${a} ${de}`] ?? []),
  CELDAS[de] ?? ORIGEN,
];

/** Lo que se redondea cada esquina, en casillas. */
const CURVA = 0.3;
const cifra = (numero: number): string => String(Math.round(numero * 1000) / 1000);
const escribir = ({ x, y }: Punto): string => `${cifra(x)} ${cifra(y)}`;

/** Un punto del tramo que va de `esquina` a `otro`, a la distancia de la curva o a la mitad si el tramo es corto. */
function cerca(esquina: Punto, otro: Punto): Punto {
  const largo = Math.hypot(otro.x - esquina.x, otro.y - esquina.y);
  const parte = Math.min(CURVA / largo, 0.5);
  return { x: esquina.x + (otro.x - esquina.x) * parte, y: esquina.y + (otro.y - esquina.y) * parte };
}

/** El trazo de un camino, para el `d` de un `<path>`. */
export const dibujarCamino = (puntos: readonly Punto[]): string =>
  puntos
    .map((punto, lugar) => {
      const [antes, despues] = [puntos[lugar - 1], puntos[lugar + 1]];
      if (antes === undefined) return `M${escribir(punto)}`;
      if (despues === undefined) return `L${escribir(punto)}`;
      return `L${escribir(cerca(punto, antes))}Q${escribir(punto)} ${escribir(cerca(punto, despues))}`;
    })
    .join('');

const antes = new Map(CAPITULOS.map((capitulo) => [capitulo.id, capitulo.antes]));

/** Los caminos que se conocen ya: los de cada capítulo mirado, hasta lo que pide y no se ha leído. */
export const hilosDe = ({ destino, ruta, pendientes }: Estado): readonly Hilo[] =>
  [destino, ...ruta]
    .filter((de) => !pendientes.includes(de))
    .flatMap((de) => (antes.get(de) ?? []).filter((a) => ruta.includes(a)).map((a) => ({ de, a })));
