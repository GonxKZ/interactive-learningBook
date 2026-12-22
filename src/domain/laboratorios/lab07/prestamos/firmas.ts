/** Las declaraciones de un programa: estructuras y firmas, con los tiempos de vida que se escriben y los que se callan. */
import type { Programa, TipoEscrito } from './lenguaje.ts';
import { ESTATICA } from './mir.ts';
import type { Region, Tipo } from './mir.ts';

/** Un error que `rustc` da al leer una declaración. */
export interface ErrorDeDeclaracion {
  readonly codigo: 'E0106' | 'E0261';
  readonly linea: number;
}

export interface FirmaDeEstructura {
  readonly regiones: readonly string[];
  /** Los tipos usan la región `n` para el parámetro número `n`, contando desde 1. */
  readonly campos: ReadonlyMap<string, Tipo>;
}

export interface FirmaDeFuncion {
  /** Las regiones de la firma, desde la 1. Las que nadie nombra tienen `null`. */
  readonly regiones: readonly (string | null)[];
  readonly parametros: readonly Tipo[];
  readonly devuelve: Tipo;
}

export interface Declaraciones {
  readonly estructuras: ReadonlyMap<string, FirmaDeEstructura>;
  readonly funciones: ReadonlyMap<string, FirmaDeFuncion>;
  readonly errores: readonly ErrorDeDeclaracion[];
  /** Lo que tiene algún error, «Nave.piloto» o «f». A una función que lo use no se le miran los préstamos. */
  readonly camposMalos: ReadonlySet<string>;
  readonly funcionesMalas: ReadonlySet<string>;
}

/** Lo que no está en el trozo de Rust de la mesa. No sale del módulo que lo lanza. */
export class FueraDeLaMesa extends Error {
  readonly linea: number;
  constructor(linea: number, porque: string) {
    super(porque);
    this.linea = linea;
  }
}

/** Qué región corresponde a cada nombre, y qué se hace cuando no hay ninguno escrito. */
export interface Regiones {
  readonly deNombre: (nombre: string) => Region;
  readonly callada: () => Region;
}

const SENCILLOS = { i32: 'i32', usize: 'usize', bool: 'bool', String: 'string' } as const;
const esSencillo = (nombre: string): nombre is keyof typeof SENCILLOS => Object.hasOwn(SENCILLOS, nombre);

export function traducirTipo(
  escrito: TipoEscrito,
  aridades: ReadonlyMap<string, number>,
  regiones: Regiones,
  linea: number,
): Tipo {
  const traducir = (otro: TipoEscrito): Tipo => traducirTipo(otro, aridades, regiones, linea);
  switch (escrito.tipo) {
    case 'nada':
      return { clase: 'nada' };
    case 'vec':
      return { clase: 'vec', de: traducir(escrito.de) };
    case 'box':
      return { clase: 'box', de: traducir(escrito.de) };
    case 'referencia': {
      const { region, exclusiva, a } = escrito;
      const suya = region === null ? regiones.callada() : regiones.deNombre(region);
      return { clase: 'referencia', exclusiva, region: suya, a: traducir(a) };
    }
    case 'nombre': {
      const { nombre, regiones: escritas } = escrito;
      if (esSencillo(nombre)) return { clase: SENCILLOS[nombre] };
      const aridad = aridades.get(nombre);
      if (aridad === undefined) throw new FueraDeLaMesa(linea, `la mesa no conoce el tipo \`${nombre}\``);
      if (escritas.length !== 0 && escritas.length !== aridad) {
        throw new FueraDeLaMesa(linea, `\`${nombre}\` lleva ${aridad} tiempos de vida`);
      }
      return {
        clase: 'estructura',
        nombre,
        regiones: Array.from({ length: aridad }, (_, lugar) => {
          const suya = escritas[lugar];
          return suya === undefined ? regiones.callada() : regiones.deNombre(suya);
        }),
      };
    }
  }
}

/** Cambia cada región de la firma por la que le toca en quien la usa. */
export function sustituir(tipo: Tipo, regiones: readonly Region[]): Tipo {
  const una = (region: Region): Region => (region === ESTATICA ? ESTATICA : (regiones[region - 1] ?? region));
  switch (tipo.clase) {
    case 'i32':
    case 'usize':
    case 'entero':
    case 'bool':
    case 'nada':
    case 'string':
      return tipo;
    case 'vec':
    case 'box':
      return { clase: tipo.clase, de: sustituir(tipo.de, regiones) };
    case 'estructura':
      return { ...tipo, regiones: tipo.regiones.map(una) };
    case 'referencia':
      return { ...tipo, region: una(tipo.region), a: sustituir(tipo.a, regiones) };
  }
}

export function declarar({ estructuras, funciones }: Programa): Declaraciones {
  const errores: ErrorDeDeclaracion[] = [];
  const aridades = new Map(estructuras.map(({ nombre, regiones }) => [nombre, regiones.length]));
  if (
    aridades.size !== estructuras.length ||
    new Set(funciones.map(({ nombre }) => nombre)).size !== funciones.length
  ) {
    throw new FueraDeLaMesa(1, 'hay dos declaraciones con el mismo nombre');
  }
  const conNombre =
    (nombres: readonly (string | null)[], linea: number) =>
    (nombre: string): Region => {
      if (nombre === 'static') return ESTATICA;
      const lugar = nombres.indexOf(nombre);
      if (lugar === -1) errores.push({ codigo: 'E0261', linea });
      return lugar + 1;
    };
  const sinNombre = (linea: number) => (): Region => {
    errores.push({ codigo: 'E0106', linea });
    return ESTATICA;
  };
  /** Hace algo y dice si ha añadido algún error. */
  const conErrores = <T>(hacer: () => T): readonly [T, boolean] => {
    const habia = errores.length;
    const hecho = hacer();
    return [hecho, errores.length > habia];
  };

  const camposMalos = new Set<string>();
  const deEstructuras = new Map(
    estructuras.map(({ nombre, regiones, campos, linea }) => {
      const suyas: Regiones = { deNombre: conNombre(regiones, linea), callada: sinNombre(linea) };
      const tipos = campos.map((campo) => {
        const [tipo, mal] = conErrores(() => traducirTipo(campo.tipo, aridades, suyas, linea));
        if (mal) camposMalos.add(`${nombre}.${campo.nombre}`);
        return [campo.nombre, tipo] as const;
      });
      return [nombre, { regiones, campos: new Map(tipos) }] as const;
    }),
  );

  const funcionesMalas = new Set<string>();
  const deFunciones = new Map(
    funciones.map(({ nombre, regiones: escritas, parametros, devuelve, linea }) => {
      const regiones: (string | null)[] = [...escritas];
      const deNombre = conNombre(escritas, linea);
      const [firma, mal] = conErrores((): FirmaDeFuncion => {
        /** Las regiones de cada parámetro que trae alguna. La del resultado se puede callar si solo hay una en uno. */
        const deEntrada: ReadonlySet<Region>[] = [];
        const tipos = parametros.map(({ tipo }) => {
          const suyas = new Set<Region>();
          const entrada: Regiones = {
            deNombre: (cual) => {
              const region = deNombre(cual);
              if (cual === 'static' || escritas.includes(cual)) suyas.add(region);
              return region;
            },
            callada: () => {
              suyas.add(regiones.push(null));
              return regiones.length;
            },
          };
          const traducido = traducirTipo(tipo, aridades, entrada, linea);
          if (suyas.size > 0) deEntrada.push(suyas);
          return traducido;
        });
        const [unica, ...otras] = deEntrada.length === 1 ? (deEntrada[0] ?? []) : [];
        const salida: Regiones = {
          deNombre,
          callada: () => (unica !== undefined && otras.length === 0 ? unica : sinNombre(linea)()),
        };
        const resultado = traducirTipo(devuelve, aridades, salida, linea);
        return { regiones, parametros: tipos, devuelve: resultado };
      });
      if (mal) funcionesMalas.add(nombre);
      return [nombre, firma] as const;
    }),
  );
  return { estructuras: deEstructuras, funciones: deFunciones, errores, camposMalos, funcionesMalas };
}
