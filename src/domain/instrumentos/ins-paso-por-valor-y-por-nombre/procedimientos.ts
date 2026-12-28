/** Tres procedimientos en ALGOL 60 y la regla para llamarlos, que es la del §4.7.3 del informe. */
import { escribir, leer, limpiar, nombresDe, numero, opera, seLee, trozos, variable } from './expresion.ts';
import type { Expresion, NoSeLee, Trozo } from './expresion.ts';

export type IdProcedimiento = 'suma' | 'cuadrado' | 'cambia';

type Sentencia =
  | { readonly tipo: 'asigna'; readonly donde: Expresion; readonly valor: Expresion }
  | {
      readonly tipo: 'repite';
      readonly variable: Expresion;
      readonly hasta: Expresion;
      readonly cuerpo: Sentencia;
    };

interface Procedimiento {
  readonly titulo: string;
  /** La primera línea de la declaración, sin decir qué va por valor. */
  readonly cabecera: string;
  readonly parametros: readonly string[];
  /** Los que el cuerpo cambia. Por nombre, solo pueden recibir una variable. */
  readonly asignados: readonly string[];
  /** Los que son `integer`. Los demás son `real`. */
  readonly enteros: readonly string[];
  readonly locales: readonly { readonly nombre: string; readonly clase: 'integer' | 'real' }[];
  readonly devuelve: boolean;
  readonly cuerpo: readonly Sentencia[];
}

const asigna = (donde: string, valor: Expresion): Sentencia => ({
  tipo: 'asigna',
  donde: variable(donde),
  valor,
});

export const PROCEDIMIENTOS: Readonly<Record<IdProcedimiento, Procedimiento>> = {
  suma: {
    titulo: 'Sumar una fórmula',
    cabecera: 'real procedure suma(k, x, n)',
    parametros: ['k', 'x', 'n'],
    asignados: ['k'],
    enteros: ['k', 'n'],
    locales: [{ nombre: 's', clase: 'real' }],
    devuelve: true,
    cuerpo: [
      asigna('s', numero(0)),
      {
        tipo: 'repite',
        variable: variable('k'),
        hasta: variable('n'),
        cuerpo: asigna('s', opera(variable('s'), '+', variable('x'))),
      },
      asigna('suma', variable('s')),
    ],
  },
  cuadrado: {
    titulo: 'Multiplicar algo por sí mismo',
    cabecera: 'real procedure cuadrado(x)',
    parametros: ['x'],
    asignados: [],
    enteros: [],
    locales: [],
    devuelve: true,
    cuerpo: [asigna('cuadrado', opera(variable('x'), '×', variable('x')))],
  },
  cambia: {
    titulo: 'Cambiar dos cosas de sitio',
    cabecera: 'procedure cambia(x, y)',
    parametros: ['x', 'y'],
    asignados: ['x', 'y'],
    enteros: ['x', 'y'],
    locales: [{ nombre: 't', clase: 'integer' }],
    devuelve: false,
    cuerpo: [asigna('t', variable('x')), asigna('x', variable('y')), asigna('y', variable('t'))],
  },
};

export const ARGUMENTOS: Readonly<Record<IdProcedimiento, Readonly<Record<string, string>>>> = {
  suma: { k: 'i', x: 'v[i]', n: '4' },
  cuadrado: { x: 'v[i] + 1' },
  cambia: { x: 'i', y: 'v[i]' },
};

/** Las letras que caben en un argumento. */
export const ANCHO = 24;

const esProcedimiento = (nombre: string): nombre is IdProcedimiento => Object.hasOwn(PROCEDIMIENTOS, nombre);

/** Una llamada entera, como se escribe en el programa: `suma(i, v[i], 4)`. */
export function leerLlamada(texto: string): Pick<Llamada, 'procedimiento' | 'argumentos'> | NoSeLee {
  const noSeLee = (porque: string): NoSeLee => ({ tipo: 'no-se-lee', porque });
  const [, nombre = '', dentro = ''] = /^\s*(\w+)\s*\((.*)\)\s*$/su.exec(texto.toLowerCase()) ?? [];
  if (nombre === '')
    return noSeLee(
      'Se escribe el procedimiento y, entre paréntesis, los argumentos, como en `suma(i, v[i], 4)`',
    );
  if (!esProcedimiento(nombre))
    return noSeLee(
      `No hay ningún procedimiento que se llame \`${nombre}\`. Están \`suma\`, \`cuadrado\` y \`cambia\``,
    );
  const { parametros } = PROCEDIMIENTOS[nombre];
  const escritos = dentro.split(',').map(limpiar);
  if (escritos.length !== parametros.length)
    return noSeLee(
      `\`${nombre}\` lleva ${parametros.length} ${parametros.length === 1 ? 'argumento' : 'argumentos'}, y aquí hay ${escritos.length}`,
    );
  if (escritos.some((uno) => uno.length > ANCHO)) return noSeLee(`En un argumento caben ${ANCHO} letras`);
  return {
    procedimiento: nombre,
    argumentos: Object.fromEntries(parametros.map((cual, lugar) => [cual, escritos[lugar] ?? ''])),
  };
}

export const escribirLlamada = ({
  procedimiento,
  argumentos,
}: Pick<Llamada, 'procedimiento' | 'argumentos'>): string =>
  `${procedimiento}(${PROCEDIMIENTOS[procedimiento].parametros.map((cual) => argumentos[cual] ?? '').join(', ')})`;

/** Lo que tiene quien llama. */
export const FUERA = { variables: ['i', 't'], arrays: ['v'] } as const;

export interface Linea {
  readonly nivel: number;
  readonly trozos: readonly Trozo[];
}

export type Instruccion = { readonly linea: number } & (
  | { readonly tipo: 'entra'; readonly parametro: string; readonly valor: Expresion }
  | { readonly tipo: 'asigna'; readonly donde: Expresion; readonly valor: Expresion }
  | { readonly tipo: 'empieza'; readonly variable: Expresion }
  | {
      readonly tipo: 'mira';
      readonly variable: Expresion;
      readonly hasta: Expresion;
      readonly fuera: number;
    }
  | { readonly tipo: 'avanza'; readonly variable: Expresion; readonly vuelve: number }
);

export interface Preparado {
  readonly tipo: 'preparado';
  readonly lineas: readonly Linea[];
  readonly instrucciones: readonly Instruccion[];
  /** Las variables que se crean en la llamada, con el nombre que les ha quedado. */
  readonly dentro: readonly string[];
  /** Las que redondean lo que se les da. */
  readonly enteras: readonly string[];
  /** Las locales a las que ha habido que cambiar el nombre. */
  readonly cambiadas: readonly { readonly de: string; readonly a: string }[];
}

export interface Llamada {
  readonly procedimiento: IdProcedimiento;
  readonly argumentos: Readonly<Record<string, string>>;
  readonly porValor: readonly string[];
  /** Si se cambian las locales que se llamen como algo de los argumentos. */
  readonly renombra: boolean;
}

const suelto = (texto: string): Trozo => ({ texto, parametro: null });

/** Las variables de quien llama a las que un argumento por nombre taparía una local. */
function libre(nombre: string, usados: readonly string[]): string {
  let cual = 1;
  while (usados.includes(`${nombre}${cual}`)) cual += 1;
  return `${nombre}${cual}`;
}

/** Hace con el cuerpo lo que dice el informe: los valores a variables nuevas y los nombres, a su sitio. */
export function preparar({ procedimiento, argumentos, porValor, renombra }: Llamada): Preparado | NoSeLee {
  const { parametros, asignados, enteros, locales, cuerpo, devuelve } = PROCEDIMIENTOS[procedimiento];
  const leidos = new Map<string, Expresion>();
  for (const parametro of parametros) {
    const leido = leer(argumentos[parametro] ?? '', FUERA);
    if (!seLee(leido)) return { ...leido, porque: `${leido.porque}. Es el argumento de \`${parametro}\`` };
    if (
      !porValor.includes(parametro) &&
      asignados.includes(parametro) &&
      leido.tipo !== 'variable' &&
      leido.tipo !== 'elemento'
    )
      return {
        tipo: 'no-se-lee',
        porque: `El procedimiento le da valores a \`${parametro}\`, y a \`${escribir(leido)}\` no se le puede dar ninguno`,
      };
    leidos.set(parametro, leido);
  }

  const porNombre = parametros.filter((cual) => !porValor.includes(cual));
  const metidos = porNombre.flatMap((cual) => nombresDe(leidos.get(cual) ?? numero(0)));
  const cambiadas = locales
    .filter(({ nombre }) => renombra && metidos.includes(nombre))
    .map(({ nombre }) => ({ de: nombre, a: libre(nombre, [...metidos, ...parametros]) }));
  const deLocal = (nombre: string): string => cambiadas.find(({ de }) => de === nombre)?.a ?? nombre;

  const sustituir = (e: Expresion): Expresion => {
    switch (e.tipo) {
      case 'numero':
      case 'argumento':
        return e;
      case 'elemento':
        return { ...e, indice: sustituir(e.indice) };
      case 'opera':
        return { ...e, a: sustituir(e.a), b: sustituir(e.b) };
      case 'variable': {
        const expresion = porNombre.includes(e.nombre) ? leidos.get(e.nombre) : undefined;
        return expresion === undefined
          ? variable(deLocal(e.nombre))
          : { tipo: 'argumento', parametro: e.nombre, expresion };
      }
    }
  };

  const lineas: Linea[] = [];
  const instrucciones: Instruccion[] = [];
  const pon = (nivel: number, ...partes: readonly Trozo[]): number =>
    lineas.push({ nivel, trozos: partes }) - 1;
  const poner = (sentencia: Sentencia, nivel: number, punto: string): void => {
    if (sentencia.tipo === 'asigna') {
      const [donde, valor] = [sustituir(sentencia.donde), sustituir(sentencia.valor)];
      const linea = pon(nivel, ...trozos(donde), suelto(' := '), ...trozos(valor), suelto(punto));
      instrucciones.push({ tipo: 'asigna', donde, valor, linea });
      return;
    }
    const [cual, hasta] = [sustituir(sentencia.variable), sustituir(sentencia.hasta)];
    const linea = pon(
      nivel,
      suelto('for '),
      ...trozos(cual),
      suelto(' := 1 step 1 until '),
      ...trozos(hasta),
      suelto(' do'),
    );
    instrucciones.push({ tipo: 'empieza', variable: cual, linea });
    const vuelve = instrucciones.length;
    // El cuerpo es una sola asignación, así que se sabe dónde acaba el bucle.
    instrucciones.push({ tipo: 'mira', variable: cual, hasta, linea, fuera: vuelve + 3 });
    poner(sentencia.cuerpo, nivel + 1, punto);
    instrucciones.push({ tipo: 'avanza', variable: cual, linea, vuelve });
  };

  const valores = parametros.filter((cual) => porValor.includes(cual));
  const nivel = valores.length > 0 ? 1 : 0;
  if (valores.length > 0) {
    const clase = (cual: string): string => (enteros.includes(cual) ? 'integer' : 'real');
    pon(0, suelto(`begin ${valores.map((cual) => `${clase(cual)} ${cual};`).join(' ')}`));
    for (const parametro of valores) {
      const valor = leidos.get(parametro) ?? numero(0);
      const linea = pon(1, suelto(`${parametro} := `), { texto: escribir(valor), parametro }, suelto(';'));
      instrucciones.push({ tipo: 'entra', parametro, valor, linea });
    }
  }
  const declaradas = locales.map(({ nombre, clase }) => `${clase} ${deLocal(nombre)};`).join(' ');
  pon(nivel, suelto(declaradas === '' ? 'begin' : `begin ${declaradas}`));
  for (const [cual, sentencia] of cuerpo.entries())
    poner(sentencia, nivel + 1, cual === cuerpo.length - 1 ? '' : ';');
  pon(nivel, suelto('end'));
  if (nivel > 0) pon(0, suelto('end'));

  return {
    tipo: 'preparado',
    lineas,
    instrucciones,
    dentro: [
      ...valores,
      ...locales.map(({ nombre }) => deLocal(nombre)),
      ...(devuelve ? [procedimiento] : []),
    ],
    enteras: [
      ...FUERA.variables,
      ...valores.filter((cual) => enteros.includes(cual)),
      ...locales.filter(({ clase }) => clase === 'integer').map(({ nombre }) => deLocal(nombre)),
    ],
    cambiadas,
  };
}
