/**
 * Los casos con los que se compara `ins-base-y-limite` con un procesador de verdad: repartos al azar y
 * direcciones elegidas cerca de donde cambian las cosas, que es donde se esconden los errores.
 *
 * La misma semilla da siempre el mismo caso, así que basta con guardar lo que contestó el procesador.
 */
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import {
  DIRECCIONES,
  ESPACIO,
  KIB,
  PAGINA,
  colocar,
  traducir,
  tramosDe,
  trozosDe,
} from '#dominio/instrumentos/ins-base-y-limite/reparto.ts';
import type { Esquema, Programa, Zona } from '#dominio/instrumentos/ins-base-y-limite/reparto.ts';

export interface Caso {
  readonly esquema: Esquema;
  readonly conLimite: boolean;
  readonly zonas: readonly Zona[];
  readonly programa: Programa;
  readonly direccion: number;
  readonly operacion: 'leer' | 'escribir';
}

const ESQUEMAS = ['entero', 'segmentos', 'paginas'] as const;

export function casoDe(semilla: number): Caso {
  let azar = crearAzar(semilla);
  const entre = (minimo: number, maximo: number): number => {
    const { valor, azar: siguiente } = tirarEntero(azar, minimo, maximo);
    azar = siguiente;
    return valor;
  };
  const esquema = ESQUEMAS[semilla % ESQUEMAS.length] ?? 'entero';
  let zonas: readonly Zona[] = [];
  let dentro: readonly Programa[] = [];
  for (let i = entre(1, 7); i > 0; i -= 1) {
    const programa = { id: `p${i}`, codigo: entre(1, 16), monton: entre(1, 16), pila: entre(1, 16) };
    let nuevas: readonly Zona[] | null = zonas;
    for (const trozo of trozosDe(esquema, programa)) {
      nuevas = nuevas === null ? null : colocar(nuevas, trozo);
    }
    if (nuevas === null) continue;
    zonas = nuevas;
    dentro = [...dentro, programa];
    // A veces se va el más antiguo, para que los siguientes no queden seguidos.
    const [primero, ...resto] = dentro;
    if (primero !== undefined && resto.length > 0 && entre(0, 2) === 0) {
      zonas = zonas.filter((zona) => zona.programa !== primero.id);
      dentro = resto;
    }
  }
  const programa = dentro[entre(0, dentro.length - 1)] ?? { id: 'p0', codigo: 1, monton: 1, pila: 1 };
  const bordes = tramosDe(programa).flatMap(({ desde, tamano }) => [desde, desde + tamano]);
  const cerca = [...bordes, ESPACIO, entre(0, 11) * PAGINA][entre(0, bordes.length + 1)] ?? 0;
  const maxima = esquema === 'segmentos' ? ESPACIO - 1 : DIRECCIONES - 1;
  const elegida = entre(0, 3) === 0 ? entre(0, maxima) : cerca + entre(-2, 2);
  return {
    esquema,
    conLimite: entre(0, 3) > 0,
    zonas,
    programa,
    direccion: Math.min(maxima, Math.max(0, elegida)),
    operacion: entre(0, 1) === 0 ? 'leer' : 'escribir',
  };
}

const SOLO_LEER = 1;
const LEER_Y_ESCRIBIR = 3;
const HACIA_ABAJO = 7;

/** El caso, como lo pide `maquina.c`. El segmento lo elige el motor, porque un x86 lo elige la instrucción. */
export function ordenPara({ esquema, conLimite, zonas, programa, direccion, operacion }: Caso): string {
  const letra = operacion === 'leer' ? 'l' : 'e';
  const suyas = zonas.filter((zona) => zona.programa === programa.id);
  if (esquema === 'paginas') {
    const entradas = Array.from({ length: DIRECCIONES / PAGINA }, (_, pagina) => {
      const zona = suyas.find((otra) => otra.pagina === pagina);
      if (zona === undefined) return 0;
      return zona.base + (zona.tramo === 'codigo' ? 1 : 3);
    });
    return `p ${entradas.join(' ')} ${direccion} ${letra}`;
  }
  const { trozo } = traducir({ esquema, conLimite }, zonas, programa.id, direccion, operacion);
  const zona = suyas.find(({ tramo }) => tramo === trozo);
  const tramo = tramosDe(programa).find(({ nombre }) => nombre === trozo);
  if (zona === undefined) throw new Error('Esa dirección no elige ningún segmento');
  if (trozo === 'pila') {
    // Un segmento que crece hacia abajo acaba en el desplazamiento 65 535 y su límite marca dónde empieza.
    const base = zona.base + zona.tamano - 64 * KIB;
    const limite = 64 * KIB - zona.tamano - 1;
    return `s ${base} ${limite} ${HACIA_ABAJO} ${direccion - ESPACIO + 64 * KIB} ${letra}`;
  }
  const limite = trozo === 'espacio' && !conLimite ? 2 ** 32 - 1 : zona.tamano - 1;
  const tipo = trozo === 'codigo' ? SOLO_LEER : LEER_Y_ESCRIBIR;
  return `s ${zona.base} ${limite} ${tipo} ${direccion - (tramo?.desde ?? 0)} ${letra}`;
}

/** Lo que dice el motor, con las palabras del procesador. */
export function loQueDiceElMotor(caso: Caso): string {
  const { zonas, programa, direccion, operacion } = caso;
  const { fisica, fallo } = traducir(caso, zonas, programa.id, direccion, operacion);
  switch (fallo) {
    case null:
      return String(fisica);
    case 'fuera-de-la-ram':
      return 'nadie';
    case 'sin-pagina':
      return operacion === 'leer' ? '#14 0' : '#14 2';
    case 'permiso':
      return caso.esquema === 'paginas' ? '#14 3' : '#13 0';
    case 'limite':
      return '#13 0';
    case 'sin-cargar':
    case 'sin-trozo':
      return 'sin comparación';
  }
}
