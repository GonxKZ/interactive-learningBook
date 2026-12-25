/** El recorrido entero de un programa, un paso por cada cosa que se averigua. */
import { escribir } from './programa.ts';
import type { Nodo } from './programa.ts';
import { BOOLEANO, ENTERO, caja, entero, flecha, letra, pareja, sueltas, unificar } from './tipos.ts';
import type { Averiguada, Choque, Sabido, Tipo } from './tipos.ts';

/** Un nombre y su tipo. Las letras de `libres` se cambian por otras en cada uso. */
export interface Conocido {
  readonly nombre: string;
  /** El nodo que lo pone. Dos `x` de sitios distintos son dos nombres. */
  readonly nodo: number;
  readonly tipo: Tipo;
  readonly libres: readonly number[];
}

export interface Igualdad {
  /** La llamada de la que sale. */
  readonly nodo: number;
  readonly trozo: string;
  /** Lo que se llama en ese trozo. */
  readonly llamado: string;
  readonly uno: Tipo;
  readonly otro: Tipo;
  readonly choque: Choque | null;
}

interface Comun {
  /** El tipo de cada trozo por el que ya se ha pasado. El del número 1 está en la primera casilla. */
  readonly tipos: readonly (Tipo | null)[];
  readonly sabido: Sabido;
  readonly conocidos: readonly Conocido[];
  readonly igualdades: readonly Igualdad[];
}

export type Paso = Comun &
  (
    | { readonly tipo: 'entra'; readonly nombre: string; readonly numero: number }
    | {
        readonly tipo: 'nombra';
        readonly nombre: string;
        readonly suyo: Tipo;
        readonly libres: readonly number[];
        readonly esValor: boolean;
      }
    | {
        readonly tipo: 'copia';
        readonly nombre: string;
        /** Dónde se usa. */
        readonly nodo: number;
        readonly original: Tipo;
        readonly suyo: Tipo;
      }
    | { readonly tipo: 'iguala'; readonly igualdad: Igualdad; readonly nuevas: readonly Averiguada[] }
    | { readonly tipo: 'acaba'; readonly suyo: Tipo }
  );

/** Se para en cuanto dos tipos no pueden ser iguales. */
class NoTieneTipo extends Error {}

const deFabrica = (cual: string, nueva: () => Tipo): Tipo => {
  if (cual === '+') return flecha(ENTERO, flecha(ENTERO, ENTERO));
  const dentro = nueva();
  if (cual === 'ref') return flecha(dentro, caja(dentro));
  return cual === '!' ? flecha(caja(dentro), dentro) : flecha(caja(dentro), flecha(dentro, dentro));
};

/** Lo que no hace nada al ejecutarse, y por tanto no ha podido crear una caja. */
const esValor = ({ clase }: Nodo): boolean =>
  clase === 'funcion' || clase === 'constante' || clase === 'nombre';

function cambiar(tipo: Tipo, cambio: ReadonlyMap<number, Tipo>): Tipo {
  return tipo.clase === 'letra'
    ? (cambio.get(tipo.numero) ?? tipo)
    : { ...tipo, partes: tipo.partes.map((parte) => cambiar(parte, cambio)) };
}

export function recorrer(arbol: Nodo, restriccion: boolean): readonly Paso[] {
  const pasos: Paso[] = [];
  let tipos: readonly (Tipo | null)[] = [];
  let sabido: Sabido = [];
  let conocidos: readonly Conocido[] = [];
  let igualdades: readonly Igualdad[] = [];
  const comun = (): Comun => ({ tipos, sabido, conocidos, igualdades });

  const nueva = (): Tipo => {
    sabido = [...sabido, null];
    return letra(sabido.length);
  };

  const usar = (cual: string, nodo: number, ambito: readonly Conocido[]): Tipo => {
    const conocido = ambito.findLast(({ nombre }) => nombre === cual);
    if (conocido === undefined) return deFabrica(cual, nueva);
    if (conocido.libres.length === 0) return conocido.tipo;
    const cambio = new Map(conocido.libres.map((numero) => [numero, nueva()] as const));
    const original = entero(conocido.tipo, sabido);
    const suyo = cambiar(original, cambio);
    pasos.push({ ...comun(), tipo: 'copia', nombre: cual, nodo, original, suyo });
    return suyo;
  };

  const poner = (conocido: Conocido): void => {
    conocidos = [...conocidos, conocido];
  };

  const apuntar = ({ numero }: Nodo, suyo: Tipo): Tipo => {
    tipos = Array.from({ length: Math.max(tipos.length, numero) }, (_, lugar) =>
      lugar === numero - 1 ? suyo : (tipos[lugar] ?? null),
    );
    return suyo;
  };

  const buscar = (nodo: Nodo, ambito: readonly Conocido[]): Tipo => apuntar(nodo, averiguar(nodo, ambito));

  const averiguar = (nodo: Nodo, ambito: readonly Conocido[]): Tipo => {
    switch (nodo.clase) {
      case 'constante':
        return typeof nodo.valor === 'boolean' ? BOOLEANO : ENTERO;
      case 'nombre':
        return usar(nodo.cual, nodo.numero, ambito);
      case 'funcion': {
        const entra = nueva();
        const suyo = { nombre: nodo.parametro, nodo: nodo.numero, tipo: entra, libres: [] };
        poner(suyo);
        pasos.push({ ...comun(), tipo: 'entra', nombre: nodo.parametro, numero: sabido.length });
        return flecha(entra, buscar(nodo.cuerpo, [...ambito, suyo]));
      }
      case 'llamada': {
        const funcion = buscar(nodo.funcion, ambito);
        const dato = buscar(nodo.dato, ambito);
        const sale = nueva();
        const uno = entero(funcion, sabido);
        const otro = entero(flecha(dato, sale), sabido);
        const arreglo = unificar(uno, otro, sabido);
        const igualdad = {
          nodo: nodo.numero,
          trozo: escribir(nodo),
          llamado: escribir(nodo.funcion),
          uno,
          otro,
          choque: arreglo.choque,
        };
        sabido = arreglo.sabido;
        igualdades = [...igualdades, igualdad];
        apuntar(nodo, sale);
        pasos.push({ ...comun(), tipo: 'iguala', igualdad, nuevas: arreglo.nuevas });
        if (arreglo.choque !== null) throw new NoTieneTipo();
        return sale;
      }
      case 'let': {
        const suyo = buscar(nodo.valor, ambito);
        const ajenas = ambito.flatMap(({ tipo, libres }) =>
          sueltas(tipo, sabido).filter((numero) => !libres.includes(numero)),
        );
        const valor = esValor(nodo.valor);
        const libres =
          restriccion && !valor ? [] : sueltas(suyo, sabido).filter((numero) => !ajenas.includes(numero));
        const conocido = { nombre: nodo.nombre, nodo: nodo.numero, tipo: suyo, libres };
        poner(conocido);
        pasos.push({
          ...comun(),
          tipo: 'nombra',
          nombre: nodo.nombre,
          suyo: entero(suyo, sabido),
          libres,
          esValor: valor,
        });
        return buscar(nodo.cuerpo, [...ambito, conocido]);
      }
      case 'pareja':
        return pareja(buscar(nodo.uno, ambito), buscar(nodo.otro, ambito));
    }
  };

  try {
    const suyo = entero(buscar(arbol, []), sabido);
    pasos.push({ ...comun(), tipo: 'acaba', suyo });
  } catch (error) {
    if (!(error instanceof NoTieneTipo)) throw error;
  }
  return pasos;
}
