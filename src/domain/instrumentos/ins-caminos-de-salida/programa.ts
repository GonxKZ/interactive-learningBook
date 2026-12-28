/** El programa de cada versión, y qué limpieza queda por hacer al salir por cada sitio. */
import { LLAMADAS, RECURSOS } from './estado.ts';
import type { Configuracion, Estado, Llamada, Recurso, Version } from './estado.ts';

export const consigue = (cual: Llamada): Recurso | null => RECURSOS.find((uno) => uno === cual) ?? null;

export const llamadasDe = ({ conAviso }: Pick<Configuracion, 'conAviso'>): readonly Llamada[] =>
  LLAMADAS.filter((cual) => conAviso || cual !== 'avisar');

/** La que toca ahora, o `null` si ya se está saliendo. */
export const llamadaDe = (estado: Estado): Llamada | null =>
  estado.salePor === null ? (llamadasDe(estado)[estado.hechas.length] ?? null) : null;

/**
 * Lo que se va a devolver antes de salir. Por el final se devuelve todo. Si algo falla, con objetos se devuelve lo que se
 * tenga. Las etiquetas hacen lo mismo, salvo si lo que falla lanza una excepción, que no pasa por ellas.
 */
export function porDevolver({ version, salePor, tiene }: Estado): readonly Recurso[] {
  if (salePor === null) return [];
  const seLimpia =
    salePor === 'final' || version === 'objetos' || (version === 'goto' && salePor !== 'avisar');
  return seLimpia ? tiene.toReversed() : [];
}

export interface Linea {
  readonly id: Llamada;
  readonly codigo: string;
  /** Lo que dice la línea que hay que hacer si falla. */
  readonly siFalla?: string;
}

export interface Limpieza {
  readonly id: `devolver-${Recurso}`;
  readonly codigo: string;
  readonly cual: Recurso;
}

const LINEAS: Readonly<Record<Version, Readonly<Record<Llamada, string>>>> = {
  goto: {
    cerrojo: 'mtx_lock(&cerrojo)',
    bufer: 'bufer = malloc(n)',
    archivo: 'fd = open(ruta)',
    avisar: 'avisar(ruta)',
    escribir: 'write(fd, bufer)',
    sincronizar: 'fsync(fd)',
  },
  returns: {
    cerrojo: 'mtx_lock(&cerrojo)',
    bufer: 'bufer = malloc(n)',
    archivo: 'fd = open(ruta)',
    avisar: 'avisar(ruta)',
    escribir: 'write(fd, bufer)',
    sincronizar: 'fsync(fd)',
  },
  objetos: {
    cerrojo: 'lock_guard g{cerrojo}',
    bufer: 'vector<char> bufer(n)',
    archivo: 'Descriptor fd{ruta}',
    avisar: 'avisar(ruta)',
    escribir: 'write(fd, bufer)',
    sincronizar: 'fsync(fd)',
  },
};

const LIMPIEZAS: Readonly<Record<Version, Readonly<Record<Recurso, string>>>> = {
  goto: {
    archivo: 'cerrar: close(fd)',
    bufer: 'liberar: free(bufer)',
    cerrojo: 'abrir: mtx_unlock(&cerrojo)',
  },
  returns: { archivo: 'close(fd)', bufer: 'free(bufer)', cerrojo: 'mtx_unlock(&cerrojo)' },
  objetos: { archivo: '~Descriptor()', bufer: '~vector()', cerrojo: '~lock_guard()' },
};

const SALTOS: Readonly<Partial<Record<Llamada, string>>> = {
  cerrojo: 'return',
  bufer: 'goto abrir',
  archivo: 'goto liberar',
  escribir: 'goto cerrar',
  sincronizar: 'goto cerrar',
};

/** Las líneas de arriba, que van una detrás de otra. */
export const lineasDe = (configuracion: Configuracion): readonly Linea[] =>
  llamadasDe(configuracion).map((id) => {
    const { version } = configuracion;
    const siFalla =
      id === 'avisar' || version === 'objetos' ? undefined : version === 'goto' ? SALTOS[id] : 'return';
    return { id, codigo: LINEAS[version][id], ...(siFalla === undefined ? {} : { siFalla }) };
  });

/** Las de abajo, que devuelven lo que se consiguió arriba y en el orden contrario. */
export const limpiezasDe = ({ version }: Pick<Configuracion, 'version'>): readonly Limpieza[] =>
  RECURSOS.map((cual) => ({ id: `devolver-${cual}`, cual, codigo: LIMPIEZAS[version][cual] }));
