/** Las piezas de la función compilada: sus cuatro partes, el perfil, el pedido y lo que ha costado. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { compilada, lineasDeTodos, saltosDe } from './funcion.ts';
import type { Tramo, Trozo, Zona } from './funcion.ts';
import type { Estado } from './motor.ts';
import { COMO_SE_LLAMA, cuantas, escribirPedido, escribirPerfil } from './palabras.ts';
import { COSAS } from './perfil.ts';
import type { Cosa } from './perfil.ts';

export const ZONAS = ['todos', ...COSAS] as const;
const TODAS = [...ZONAS, 'perfil', 'pedido', 'saltos', 'lineas'];
export const piezas = (): readonly string[] => TODAS;

const suelta = (id: string, nombre: string, valor: string, explicacion: string): PiezaViva => ({
  ...{ id, nombre, valor, explicacion },
  ...{ padre: null, partes: [], relaciones: [] },
});

/** Cuántos bytes de un trozo se han ejecutado. */
export const ejecutados = ({ parte, byte, mide }: Trozo, tramos: readonly Tramo[]): number =>
  tramos.reduce<number>((suma, { desde, salto }) => {
    if (desde.parte !== parte) return suma;
    const comun = Math.min(byte + mide, salto.detras.byte) - Math.max(byte, desde.byte);
    return suma + Math.max(0, comun);
  }, 0);

const DE_QUE: Readonly<Record<Zona, string>> = {
  todos: 'Lo que se hace con cualquier pedido',
  falta: 'Lo que se hace si no quedan bastantes',
  vale: 'La cuenta del vale',
  fuera: 'Los portes de fuera',
};

function porQueAhi({ perfil }: Estado, zona: Cosa, trozos: readonly Trozo[]): string {
  if (perfil === null) return 'Sin perfil, está donde se escribió en el programa.';
  if (trozos.every(({ parte }) => parte === 'aparte')) {
    return 'En el perfil no pasó nunca, y GCC lo ha llevado a otra zona del programa.';
  }
  if (perfil[zona] === 1) return 'En el perfil pasaba una vez de cada cien, y GCC lo ha quitado de en medio.';
  // Al adelantar trabajo puede quedarse aparte un puñado de bytes, los de un camino que no se usó.
  return trozos.some(({ parte }) => parte === 'aparte')
    ? 'En el perfil pasaba casi siempre, y casi todo va seguido con lo demás.'
    : 'En el perfil pasaba casi siempre, y va seguido con lo demás.';
}

const LO_DE_TODOS = 'Mirar cada cosa, multiplicar y volver.';

function examinarZona(estado: Estado, zona: Zona): PiezaViva {
  const trozos = compilada(estado.perfil).trozos.filter((trozo) => trozo.zona === zona);
  const bytes = trozos.reduce<number>((suma, { mide }) => suma + mide, 0);
  const hechos = trozos.reduce<number>((suma, trozo) => suma + ejecutados(trozo, estado.tramos), 0);
  const donde = trozos.length === 1 ? 'en un trozo' : `en ${trozos.length} trozos`;
  return suelta(
    zona,
    DE_QUE[zona],
    `${cuantas(bytes, 'byte', 'bytes')} ${donde}, ${hechos === 0 ? 'sin ejecutar' : `${hechos} ejecutados`}`,
    zona !== 'todos'
      ? porQueAhi(estado, zona, trozos)
      : estado.perfil === null
        ? LO_DE_TODOS
        : `${LO_DE_TODOS} La comparación del vale está dos veces, una para los pedidos en los que faltan unidades y otra para los demás.`,
  );
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const { perfil, pedido, tramos } = estado;
  const zona = ZONAS.find((una) => una === id);
  if (zona !== undefined) return examinarZona(estado, zona);
  switch (id) {
    case 'perfil':
      return suelta(
        id,
        'El perfil con el que se compiló',
        escribirPerfil(perfil),
        perfil === null
          ? 'GCC no sabe qué pasa más a menudo, y tiene que suponerlo.'
          : 'Sale de ejecutar antes el programa con cien mil pedidos, contando por dónde se pasaba.',
      );
    case 'pedido':
      return suelta(
        id,
        'El pedido que llega',
        escribirPedido(pedido),
        `Lo que puede pasar con uno: ${COSAS.map((cosa) => COMO_SE_LLAMA[cosa]).join(', ')}.`,
      );
    case 'saltos':
      return suelta(
        id,
        'Los saltos',
        cuantas(saltosDe(tramos), 'salto', 'saltos'),
        'Cada vez que lo siguiente no está justo detrás. La vuelta a quien llamó no se cuenta.',
      );
    case 'lineas':
      return suelta(
        id,
        'Las líneas de la caché',
        cuantas(lineasDeTodos(tramos).length, 'línea', 'líneas'),
        'De 64 bytes cada una. Con cada una viene también lo que no se va a ejecutar.',
      );
    default:
      return null;
  }
}
