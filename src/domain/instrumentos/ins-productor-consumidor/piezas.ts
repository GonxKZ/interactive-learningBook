/** Las piezas del reparto: los dos montones con sus listas y buzones, los trozos con sus bloques y el sistema. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Estado } from './motor.ts';
import { cuantos } from './palabras.ts';
import { BLOQUES_POR_TROZO, cuentaDe, enUso, trozosDe } from './reparto.ts';
import type { Hilo, Sitio, Trozo } from './reparto.ts';

const deBloque = ({ trozo, lugar }: Sitio): string => `bloque-${trozo}-${lugar + 1}`;
const deMonton = (de: Trozo['de']): string => (de === 'global' ? 'global' : `hilo-${de}`);

export const piezas = ({ reparto }: Estado): readonly string[] =>
  reparto === 'hoard' ? ['hilo-1', 'global', 'hilo-2', 'sistema'] : ['hilo-1', 'hilo-2', 'sistema'];

function examinarMonton(estado: Estado, de: Trozo['de']): PiezaViva | null {
  const { reparto } = estado;
  if (de === 'global' && reparto !== 'hoard') return null;
  const { enUso: usados, recibidos } = cuentaDe(estado, de);
  const suyos = trozosDe(estado, de);
  const explicacion =
    de === 'global'
      ? 'Guarda los trozos que les sobran a los otros dos. Quien se queda sin sitio mira aquí antes de pedir al sistema.'
      : reparto === 'hoard'
        ? `El hilo ${de} pide a estos trozos. Si hay más de un trozo entero sin usar y más de la cuarta parte de todo, suelta uno.`
        : `Lo que ha pedido al sistema el hilo ${de}, y los bloques libres que tiene a mano.`;
  return {
    id: deMonton(de),
    padre: null,
    nombre: de === 'global' ? 'El montón global' : `El montón del hilo ${de}`,
    valor: `${cuantos(suyos.length, 'trozo')}, ${usados} de ${recibidos} bloques en uso`,
    explicacion,
    partes: [
      ...(reparto === 'hoard' ? [] : [`lista-${de}`]),
      ...(reparto === 'a-su-dueno' ? [`buzon-${de}`] : []),
      ...suyos.map(({ numero }) => `trozo-${numero}`),
    ],
    relaciones: [],
  };
}

function examinarLista(estado: Estado, hilo: Hilo): PiezaViva | null {
  if (estado.reparto === 'hoard') return null;
  const libres = estado.listas[hilo];
  const primero = libres.at(-1);
  return {
    id: `lista-${hilo}`,
    padre: `hilo-${hilo}`,
    nombre: `La lista del hilo ${hilo}`,
    ingles: 'free list',
    valor: `${cuantos(libres.length, 'bloque')} a mano`,
    explicacion:
      'Solo la toca su hilo, así que no necesita cerrojo. El último que entra es el primero que sale.',
    partes: [],
    relaciones:
      primero === undefined
        ? []
        : [
            {
              tipo: 'apunta',
              hacia: deBloque(primero),
              explicacion: 'Es el bloque que dará la próxima vez.',
            },
          ],
  };
}

function examinarBuzon(estado: Estado, hilo: Hilo): PiezaViva | null {
  if (estado.reparto !== 'a-su-dueno') return null;
  const dejados = estado.buzones[hilo];
  const ultimo = dejados.at(-1);
  return {
    id: `buzon-${hilo}`,
    padre: `hilo-${hilo}`,
    nombre: `El buzón del hilo ${hilo}`,
    valor: `${cuantos(dejados.length, 'bloque')} sin recoger`,
    explicacion:
      'Aquí dejan los demás los bloques que pidió este hilo. Es lo único que tocan los dos, con una operación atómica.',
    partes: [],
    relaciones:
      ultimo === undefined
        ? []
        : [{ tipo: 'apunta', hacia: deBloque(ultimo), explicacion: 'Es el último bloque que han dejado.' }],
  };
}

function examinarTrozo({ trozos }: Estado, numero: number): PiezaViva | null {
  const trozo = trozos[numero - 1];
  if (trozo === undefined) return null;
  const usados = enUso(trozo);
  return {
    id: `trozo-${numero}`,
    padre: deMonton(trozo.de),
    nombre: `El trozo ${numero}`,
    ingles: 'superblock',
    valor: `${usados} de ${BLOQUES_POR_TROZO} bloques en uso`,
    explicacion:
      usados === 0
        ? 'No lo usa nadie, y el sistema sigue creyendo que hace falta.'
        : 'Se pidió al sistema de una vez. No se puede devolver mientras quede un objeto dentro.',
    partes: trozo.bloques.map((_, lugar) => deBloque({ trozo: numero, lugar })),
    relaciones: [],
  };
}

interface Apuntado {
  /** «en la lista del hilo 2». */
  readonly donde: string;
  /** El bloque que va detrás en la misma lista. */
  readonly siguiente: Sitio | null;
}

function apuntado({ listas, buzones }: Estado, { trozo, lugar }: Sitio): Apuntado | null {
  const sitios: readonly (readonly [string, readonly Sitio[]])[] = [
    ['en la lista del hilo 1', listas[1]],
    ['en la lista del hilo 2', listas[2]],
    ['en el buzón del hilo 1', buzones[1]],
    ['en el buzón del hilo 2', buzones[2]],
  ];
  for (const [donde, fila] of sitios) {
    const puesto = fila.findIndex((sitio) => sitio.trozo === trozo && sitio.lugar === lugar);
    if (puesto !== -1) return { donde, siguiente: puesto === 0 ? null : (fila[puesto - 1] ?? null) };
  }
  return null;
}

function examinarBloque(estado: Estado, sitio: Sitio): PiezaViva | null {
  const objeto = estado.trozos[sitio.trozo - 1]?.bloques[sitio.lugar];
  if (objeto === undefined) return null;
  const comun = {
    id: deBloque(sitio),
    padre: `trozo-${sitio.trozo}`,
    nombre: `El bloque ${sitio.lugar + 1} del trozo ${sitio.trozo}`,
    partes: [],
  };
  if (objeto !== null) {
    const pidio = estado.objetos.find(({ nombre }) => nombre === objeto)?.hilo ?? 1;
    return {
      ...comun,
      valor: `\`${objeto}\`, del hilo ${pidio}`,
      explicacion: `Lo pidió el hilo ${pidio}, y lo puede liberar cualquiera de los dos.`,
      relaciones: [],
    };
  }
  const lista = apuntado(estado, sitio);
  return {
    ...comun,
    valor: lista === null ? 'libre' : `libre, ${lista.donde}`,
    explicacion:
      lista === null
        ? 'Lo recibirá quien pida a este trozo.'
        : 'Mientras está libre, guarda dentro la dirección del siguiente de su lista.',
    relaciones:
      lista === null || lista.siguiente === null
        ? []
        : [{ tipo: 'apunta', hacia: deBloque(lista.siguiente), explicacion: 'Es el siguiente de la lista.' }],
  };
}

const examinarSistema = ({ trozos, objetos, maximo }: Estado): PiezaViva => ({
  id: 'sistema',
  padre: null,
  nombre: 'Lo pedido al sistema',
  valor: cuantos(trozos.length, 'trozo'),
  explicacion:
    'La memoria que ocupa el programa. En este dibujo no se devuelve ninguna, para poder contarla.',
  cifras: [
    { nombre: 'Bloques en uso', valor: String(objetos.length), categoria: 'ilustracion' },
    { nombre: 'En uso a la vez, como mucho', valor: String(maximo), categoria: 'ilustracion' },
  ],
  partes: [],
  relaciones: [],
});

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'sistema') return examinarSistema(estado);
  if (id === 'global') return examinarMonton(estado, 'global');
  const [, clase, numero = '', lugar] =
    /^(hilo|lista|buzon|trozo|bloque)-([1-9]\d*)(?:-([1-9]))?$/u.exec(id) ?? [];
  if (clase === undefined || (clase === 'bloque') !== (lugar !== undefined)) return null;
  const cual = Number(numero);
  if (clase === 'trozo') return examinarTrozo(estado, cual);
  if (clase === 'bloque') return examinarBloque(estado, { trozo: cual, lugar: Number(lugar) - 1 });
  if (cual !== 1 && cual !== 2) return null;
  if (clase === 'hilo') return examinarMonton(estado, cual);
  return clase === 'lista' ? examinarLista(estado, cual) : examinarBuzon(estado, cual);
}
