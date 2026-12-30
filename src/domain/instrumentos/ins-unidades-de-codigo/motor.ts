/** Un texto que llega letra a letra a tres lenguajes, y que al final se corta. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { Motor, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import { cortar, guardar, LENGUAJES, puntosDe } from './guardar.ts';
import { examinar, llegadas, piezas, todasLasPiezas } from './piezas.ts';
import type { Estado } from './piezas.ts';
import { contarCorte, contarLetra, nombrar } from './textos.ts';

export type { Estado } from './piezas.ts';

export interface Configuracion {
  readonly texto: string;
}

export type Accion = { readonly tipo: 'letra' } | { readonly tipo: 'cortar'; readonly hasta: number };

export interface Suceso {
  readonly texto: string;
  readonly piezas: readonly IdPieza[];
}

/** Todas menos la última que cuenta Java. Si el texto acaba en un par, la parte. */
const dondeSeCorta = (puntos: readonly number[]): number => Math.max(1, guardar('java', puntos).longitud - 1);

function aplicar(antes: Estado, accion: Accion): Estado | string {
  const { puntos, escritas } = antes;
  if (accion.tipo === 'letra')
    return escritas < puntos.length ? { ...antes, escritas: escritas + 1 } : 'Ya están todas las letras.';
  return escritas === 0 ? 'Todavía no hay nada que cortar.' : { ...antes, corte: accion.hasta };
}

function reducir(antes: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const estado = aplicar(antes, accion);
  if (typeof estado === 'string') return { estado: antes, sucesos: [{ texto: estado, piezas: [] }] };
  const ids = new Set([...todasLasPiezas(antes), ...todasLasPiezas(estado)]);
  const cambiadas = [...ids].filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
  const texto =
    accion.tipo === 'letra'
      ? contarLetra(llegadas(antes), antes.puntos[antes.escritas] ?? 0)
      : contarCorte(llegadas(estado), accion.hasta);
  return { estado, sucesos: [{ texto, piezas: cambiadas }] };
}

function describir(accion: Accion, { puntos, escritas }: Estado): string {
  if (accion.tipo === 'cortar')
    return accion.hasta === 1 ? 'Quedarse con el primero' : `Quedarse con los ${accion.hasta} primeros`;
  const punto = puntos[escritas];
  return punto === undefined ? 'No llega ninguna más' : `Llega ${nombrar(punto)}`;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-unidades-de-codigo',
  iniciar: ({ texto }) => ({ puntos: puntosDe(texto), escritas: 0, corte: null }),
  reducir,
  siguiente: ({ puntos, escritas, corte }) => {
    if (escritas < puntos.length) return { tipo: 'letra' };
    return corte === null ? { tipo: 'cortar', hasta: dondeSeCorta(puntos) } : null;
  },
  describir,
  narrar: ({ texto, piezas: cuales }) => (cuales.length === 0 ? { texto } : { texto, piezas: cuales }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'en Java y en Python todas las posiciones miden lo mismo',
      seCumple: (estado) =>
        (['java', 'python'] as const).every((lenguaje) => {
          const { ancho, letras } = guardar(lenguaje, llegadas(estado));
          return letras.every(({ unidades }) => unidades.every(({ length }) => length === ancho));
        }),
    },
    {
      nombre: 'en Python la longitud es el número de letras',
      seCumple: (estado) => guardar('python', llegadas(estado)).longitud === estado.escritas,
    },
    {
      nombre: 'Python no parte ninguna letra',
      seCumple: (estado) =>
        estado.corte === null || cortar(guardar('python', llegadas(estado)), estado.corte).partida === null,
    },
  ],
};

/** Los cortes que se pueden probar después del último: uno antes y uno después. */
export function otrosCortes({ puntos, escritas, corte }: Estado): readonly Accion[] {
  if (corte === null || escritas < puntos.length) return [];
  const mayor = Math.max(...LENGUAJES.map((lenguaje) => guardar(lenguaje, puntos).longitud));
  return [corte - 1, corte + 1]
    .filter((hasta) => hasta >= 1 && hasta <= mayor)
    .map((hasta) => ({ tipo: 'cortar', hasta }));
}
