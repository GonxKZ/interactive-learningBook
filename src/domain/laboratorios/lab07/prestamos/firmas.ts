/** Las declaraciones de un programa: estructuras y firmas, con los tiempos de vida que se escriben y los que se callan. */
import { FueraDeLaMesa } from './lenguaje.ts';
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
  /** Las que se ha escrito que duran por lo menos lo que otra. */
  readonly cotas: readonly { readonly mayor: Region; readonly menor: Region }[];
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

/** Qué región corresponde a cada nombre, y qué se hace cuando no hay ninguno escrito o se ha escrito `'_`. */
export interface Regiones {
  readonly deNombre: (nombre: string) => Region;
  readonly callada: () => Region;
}

const TROZO = 'str';
const SENCILLOS = { i32: 'i32', usize: 'usize', bool: 'bool', String: 'string' } as const;
const esSencillo = (nombre: string): nombre is keyof typeof SENCILLOS => Object.hasOwn(SENCILLOS, nombre);

export function traducirTipo(
  escrito: TipoEscrito,
  aridades: ReadonlyMap<string, number>,
  regiones: Regiones,
  linea: number,
): Tipo {
  const traducir = (otro: TipoEscrito): Tipo => traducirTipo(otro, aridades, regiones, linea);
  const deRegion = (nombre: string | null): Region =>
    nombre === null || nombre === '_' ? regiones.callada() : regiones.deNombre(nombre);
  switch (escrito.tipo) {
    case 'nada':
      return { clase: 'nada' };
    case 'vec':
      return { clase: 'vec', de: traducir(escrito.de) };
    case 'box':
      if (escrito.de.tipo === 'nombre' && escrito.de.nombre === TROZO)
        throw new FueraDeLaMesa(linea, 'la mesa no entiende `Box<str>`');
      return { clase: 'box', de: traducir(escrito.de) };
    case 'referencia': {
      const { region, exclusiva, a } = escrito;
      if (a.tipo === 'nombre' && a.nombre === TROZO && a.regiones.length === 0)
        return { clase: 'referencia', exclusiva, region: deRegion(region), a: { clase: 'str' } };
      return { clase: 'referencia', exclusiva, region: deRegion(region), a: traducir(a) };
    }
    case 'nombre': {
      const { nombre, regiones: escritas } = escrito;
      if (nombre === TROZO)
        throw new FueraDeLaMesa(
          linea,
          'un `str` no tiene un tamaño fijo, y tiene que ir detrás de un `&`',
          true,
        );
      if (esSencillo(nombre)) {
        if (escritas.length > 0)
          throw new FueraDeLaMesa(linea, `\`${nombre}\` no lleva tiempos de vida`, true);
        return { clase: SENCILLOS[nombre] };
      }
      const aridad = aridades.get(nombre);
      if (aridad === undefined) throw new FueraDeLaMesa(linea, `la mesa no conoce el tipo \`${nombre}\``);
      if (escritas.length !== 0 && escritas.length !== aridad) {
        throw new FueraDeLaMesa(linea, `\`${nombre}\` lleva ${aridad} tiempos de vida`);
      }
      return {
        clase: 'estructura',
        nombre,
        regiones: Array.from({ length: aridad }, (_, lugar) => deRegion(escritas[lugar] ?? null)),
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
    case 'str':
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

/** Nombres que Rust ya trae y de los que la mesa se fía. El programa podría darlos otra vez, y querrían decir otra cosa. */
const DE_RUST: ReadonlySet<string> = new Set([...Object.keys(SENCILLOS), TROZO, 'Vec', 'Box', 'drop']);

const repetido = (nombres: readonly string[]): string | undefined =>
  nombres.find((nombre, lugar) => nombres.indexOf(nombre) !== lugar);

/** Los nombres que `rustc` no deja repetir, y los que no deja poner. */
function mirarNombres({ estructuras, funciones }: Programa): void {
  if (
    repetido(estructuras.map(({ nombre }) => nombre)) !== undefined ||
    repetido(funciones.map(({ nombre }) => nombre)) !== undefined
  )
    throw new FueraDeLaMesa(1, 'hay dos declaraciones con el mismo nombre', true);
  for (const { nombre, linea } of [...estructuras, ...funciones])
    if (DE_RUST.has(nombre))
      throw new FueraDeLaMesa(
        linea,
        `\`${nombre}\` ya es algo de Rust, y la mesa no entiende que se le cambie`,
      );
  const sinRepetir = (linea: number, que: string, nombres: readonly string[]): void => {
    const nombre = repetido(nombres);
    if (nombre !== undefined)
      throw new FueraDeLaMesa(linea, `hay dos ${que} que se llaman \`${nombre}\``, true);
  };
  for (const { regiones, linea } of [...estructuras, ...funciones]) {
    sinRepetir(
      linea,
      'tiempos de vida',
      regiones.map((nombre) => `'${nombre}`),
    );
    const suyo = regiones.find((nombre) => nombre === 'static' || nombre === '_');
    if (suyo !== undefined)
      throw new FueraDeLaMesa(linea, `\`'${suyo}\` no se puede declarar, porque Rust ya le da un uso`, true);
  }
  for (const { campos, linea } of estructuras)
    sinRepetir(
      linea,
      'campos',
      campos.map(({ nombre }) => nombre),
    );
  for (const { nombre, regiones, parametros, devuelve, linea } of funciones) {
    sinRepetir(
      linea,
      'parámetros',
      parametros.map((uno) => uno.nombre),
    );
    if (nombre === 'main' && (regiones.length > 0 || parametros.length > 0 || devuelve.tipo !== 'nada'))
      throw new FueraDeLaMesa(
        linea,
        '`main` no puede recibir nada, y aquí tampoco puede devolver nada',
        true,
      );
  }
}

/** Una estructura no puede guardarse dentro de sí misma, ni llevar un tiempo de vida que no usa ningún campo. */
function mirarEstructuras(estructuras: Programa['estructuras'], firmas: Declaraciones['estructuras']): void {
  const camposDe = (nombre: string): readonly Tipo[] => [...(firmas.get(nombre)?.campos.values() ?? [])];
  for (const { nombre, linea } of estructuras) {
    const dentro = new Set<string>();
    const pendientes = [nombre];
    for (const una of pendientes)
      for (const campo of camposDe(una))
        if (campo.clase === 'estructura' && !dentro.has(campo.nombre)) {
          dentro.add(campo.nombre);
          pendientes.push(campo.nombre);
        }
    if (dentro.has(nombre))
      throw new FueraDeLaMesa(
        linea,
        `\`${nombre}\` se guarda dentro de sí misma y no acabaría nunca: hace falta un \`Box\``,
        true,
      );
  }
  // Una región se usa si está en una referencia o si la usa otra estructura. Se repite hasta que no salen más.
  const usadas = new Set<string>();
  const usa = (tipo: Tipo): readonly Region[] => {
    if (tipo.clase === 'vec' || tipo.clase === 'box') return usa(tipo.de);
    if (tipo.clase === 'referencia') return [tipo.region, ...usa(tipo.a)];
    return tipo.clase === 'estructura'
      ? tipo.regiones.filter((_, lugar) => usadas.has(`${tipo.nombre}/${lugar + 1}`))
      : [];
  };
  for (let antes = -1; antes < usadas.size;) {
    antes = usadas.size;
    for (const { nombre } of estructuras)
      for (const region of camposDe(nombre).flatMap(usa)) usadas.add(`${nombre}/${region}`);
  }
  for (const { nombre, regiones, linea } of estructuras) {
    const sobra = regiones.find((_, lugar) => !usadas.has(`${nombre}/${lugar + 1}`));
    if (sobra !== undefined)
      throw new FueraDeLaMesa(linea, `ningún campo de \`${nombre}\` usa \`'${sobra}\``, true);
  }
}

export function declarar(programa: Programa): Declaraciones {
  mirarNombres(programa);
  const { estructuras, funciones } = programa;
  const errores: ErrorDeDeclaracion[] = [];
  const aridades = new Map(estructuras.map(({ nombre, regiones }) => [nombre, regiones.length]));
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
  // Si ya hay algo mal en un campo, `rustc` no sigue mirando la estructura.
  if (errores.length === 0) mirarEstructuras(estructuras, deEstructuras);

  const funcionesMalas = new Set<string>();
  const deFunciones = new Map(
    funciones.map(({ nombre, regiones: escritas, cotas = [], parametros, devuelve, linea }) => {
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
        const numeradas = cotas.map(({ mayor, menor }) => ({
          mayor: deNombre(mayor),
          menor: deNombre(menor),
        }));
        return { regiones, cotas: numeradas, parametros: tipos, devuelve: resultado };
      });
      if (mal) funcionesMalas.add(nombre);
      return [nombre, firma] as const;
    }),
  );
  return { estructuras: deEstructuras, funciones: deFunciones, errores, camposMalos, funcionesMalas };
}
