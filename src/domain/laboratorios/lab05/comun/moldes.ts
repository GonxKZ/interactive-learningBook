/**
 * Un molde: la plantilla de una función con sus huecos, sus parámetros y lo que exige. También lo son una
 * función corriente, que no tiene huecos, y una declaración con `auto`, que tiene uno.
 */
import type { DeclaradorCompleto, Expresion, IdNodo, ParametroDePlantilla } from './arbol.ts';
import type { Impedimento } from './clases.ts';
import { impedimentoDe } from './entorno.ts';
import { desglosar, rellenar } from './huecos.ts';
import type { Biblioteca, Hueco, Valores } from './huecos.ts';
import type { Declarado, Lectura } from './significado.ts';
import { ajustarParametro, calificar, escribirTipo } from './tipos.ts';
import type { Marcador, Prohibicion, Tipo, TipoFuncion } from './tipos.ts';
import { huecoDe } from './taller.ts';
import type { Taller } from './taller.ts';

export interface ParametroDeMolde {
  readonly nombre: string | null;
  /** Con los huecos dentro. */
  readonly tipo: Tipo;
  readonly paquete: boolean;
  /** Escrito como un array, `T x[5]`: es un puntero, pero con ese `T` el array también tiene que poder existir. */
  readonly comoArray: Tipo | null;
  /** Tiene valor por omisión: si no se le da ninguno, tampoco se deduce nada de él. */
  readonly conOmision: boolean;
}

/** Algo que la plantilla exige: una expresión, o un concepto delante de un parámetro. */
export type Exigencia =
  | {
      readonly clase: 'expresion';
      readonly expresion: Expresion;
      /** Va detrás de los parámetros, y puede nombrarlos. */
      readonly trasLosParametros: boolean;
    }
  | { readonly clase: 'concepto'; readonly concepto: string; readonly hueco: string };

export interface Molde {
  readonly nombre: string;
  readonly huecos: readonly Hueco[];
  readonly parametros: readonly ParametroDeMolde[];
  readonly variadica: boolean;
  readonly devuelve: Tipo | null;
  readonly tipo: TipoFuncion;
  readonly exigencias: readonly Exigencia[];
  /** El primer parámetro es el objeto, escrito con `this`. */
  readonly conObjeto: boolean;
  readonly origen: 'funcion' | 'variable' | 'constructor' | 'guia' | 'copia' | 'agregado';
  readonly explicito: boolean;
  /** Es un constructor que además es una plantilla: `template <class U> Caja(U)`. */
  readonly conHuecosPropios: boolean;
  /** Por qué no se puede usar aunque sea la elegida: está borrada o no es pública. */
  readonly impedimento: Impedimento | null;
}

/** Los huecos que inventa el compilador, uno por cada `auto`. */
class Inventados {
  readonly huecos: Hueco[] = [];
  readonly exigencias: Exigencia[] = [];
  private readonly cuantos: number;
  constructor(cuantos: number) {
    this.cuantos = cuantos;
  }

  /** En `auto... xs`, el hueco es un paquete ([dcl.fct] ¶22). */
  en(tipo: Tipo, paquete = false): Tipo {
    switch (tipo.clase) {
      case 'marcador':
        return tipo.forma === 'auto' ? this.nuevo(tipo, paquete) : tipo;
      case 'puntero':
      case 'referencia':
      case 'miembro':
        return { ...tipo, a: this.en(tipo.a, paquete) };
      case 'array':
        return { ...tipo, de: this.en(tipo.de, paquete) };
      case 'funcion':
        return {
          ...tipo,
          parametros: tipo.parametros.map((uno) => ({ ...uno, tipo: this.en(uno.tipo, uno.paquete) })),
          devuelve: tipo.devuelve === null ? null : this.en(tipo.devuelve),
        };
      case 'fundamental':
      case 'nombrado':
      case 'parametro':
      case 'expresion':
        return tipo;
    }
  }

  private nuevo({ concepto, cv }: Marcador, paquete: boolean): Tipo {
    const nombre =
      this.cuantos === 1
        ? 'auto'
        : `auto${'₁₂₃₄₅₆₇₈₉'[this.huecos.length] ?? String(this.huecos.length + 1)}`;
    this.huecos.push({
      nombre,
      forma: 'tipo',
      tipo: null,
      paquete,
      deClase: false,
      porDefecto: null,
    });
    if (concepto !== null) this.exigencias.push({ clase: 'concepto', concepto, hueco: nombre });
    return { clase: 'parametro', nombre, deClase: false, cv };
  }
}

function cuantosAutos(tipo: Tipo): number {
  switch (tipo.clase) {
    case 'marcador':
      return tipo.forma === 'auto' ? 1 : 0;
    case 'puntero':
    case 'referencia':
    case 'miembro':
      return cuantosAutos(tipo.a);
    case 'array':
      return cuantosAutos(tipo.de);
    case 'funcion':
      return (
        tipo.parametros.reduce((suma, uno) => suma + cuantosAutos(uno.tipo), 0) +
        (tipo.devuelve === null ? 0 : cuantosAutos(tipo.devuelve))
      );
    case 'fundamental':
    case 'nombrado':
    case 'parametro':
    case 'expresion':
      return 0;
  }
}

const exigenciasDe = (parametros: readonly ParametroDePlantilla[]): readonly Exigencia[] =>
  parametros.flatMap(({ concepto, nombre }) =>
    concepto === null || nombre === null ? [] : [{ clase: 'concepto', concepto, hueco: nombre } as const],
  );

/** Las plantillas que rodean a un nodo, de dentro hacia fuera. */
function plantillasDe(nodo: IdNodo, { analisis: { nodos, padres } }: Taller) {
  const suyas = [];
  for (let actual: string | null = nodo; actual !== null; actual = padres[actual] ?? null) {
    const uno = nodos[actual];
    if (uno?.regla === 'sentencia' && uno.clase === 'plantilla') suyas.push(uno);
  }
  return suyas;
}

interface Datos {
  readonly nombre: string;
  readonly lectura: Lectura;
  readonly nodo: IdNodo;
  readonly origen: Molde['origen'];
  readonly explicito: boolean;
  readonly completo: DeclaradorCompleto | null;
  readonly impedimento: Impedimento | null;
}

/** El molde de algo que se declara como una función, o `null` si no lo es. */
function deLectura(
  { nombre, lectura, nodo, origen, explicito, completo, impedimento }: Datos,
  taller: Taller,
): Molde | null {
  const [capa] = lectura.capas;
  if (lectura.tipo?.clase !== 'funcion' || capa?.clase !== 'funcion') return null;
  const plantillas = plantillasDe(nodo, taller);
  const deClase = origen === 'constructor' ? plantillas.at(-1) : undefined;
  const { texto, nodos } = taller.analisis;
  const escritos = [...plantillas]
    .reverse()
    .flatMap((una) => una.parametros.map((parametro) => huecoDe(parametro, texto, una === deClase)));
  const suyo = { ...lectura.tipo, devuelve: null };
  const inventados = new Inventados(cuantosAutos(suyo));
  const conHuecos = inventados.en(suyo);
  if (conHuecos.clase !== 'funcion') return null;
  const huecos = [...escritos, ...inventados.huecos];
  const parametros = conHuecos.parametros.map(({ tipo, cvPropio, paquete }, posicion): ParametroDeMolde => {
    const leido = capa.parametros[posicion];
    const escrito = leido === undefined ? undefined : nodos[leido.nodo];
    // Con `using Tres = T[3]`, un parámetro `Tres<T>` también se queda en un puntero, y si es `const`, lo son
    // sus elementos ([dcl.fct] ¶5).
    const suyo = taller.canonico(calificar(tipo, cvPropio), huecos);
    const conAlias = suyo.clase === 'array' ? suyo : null;
    return {
      nombre: leido?.nombre ?? null,
      tipo: ajustarParametro(suyo).tipo,
      comoArray: leido?.lectura.tipo?.clase === 'array' ? leido.lectura.tipo : conAlias,
      paquete,
      conOmision: escrito?.regla === 'parametro' && escrito.porDefecto !== null,
    };
  });
  const devuelve = lectura.tipo.devuelve === null ? null : taller.canonico(lectura.tipo.devuelve, huecos);
  const requisitos = [...plantillas]
    .reverse()
    .flatMap((una) => [
      ...exigenciasDe(una.parametros),
      ...(una.requisito === null
        ? []
        : [{ clase: 'expresion', expresion: una.requisito, trasLosParametros: false } as const]),
    ]);
  const cola = completo?.requisito ?? null;
  return {
    nombre,
    huecos,
    parametros,
    variadica: lectura.tipo.variadica,
    devuelve,
    tipo: {
      ...conHuecos,
      devuelve,
      parametros: conHuecos.parametros.map((uno, posicion) => ({
        ...uno,
        tipo: parametros[posicion]?.tipo ?? uno.tipo,
      })),
    },
    exigencias: [
      ...requisitos,
      ...inventados.exigencias,
      ...(cola === null ? [] : [{ clase: 'expresion', expresion: cola, trasLosParametros: true } as const]),
    ],
    conObjeto: capa.parametros[0]?.esObjeto ?? false,
    origen,
    explicito,
    conHuecosPropios: deClase !== undefined && plantillas.length > 1,
    impedimento,
  };
}

const esExplicito = ({ sueltas }: Declarado): boolean => sueltas.some((una) => una.startsWith('explicit'));

export function moldeDe(
  declarado: Declarado,
  taller: Taller,
  origen: 'funcion' | 'constructor' = 'funcion',
): Molde | null {
  const nodo = taller.analisis.nodos[declarado.nodo];
  return deLectura(
    {
      nombre: declarado.nombre,
      lectura: declarado.lectura,
      nodo: declarado.nodo,
      origen,
      explicito: esExplicito(declarado),
      completo: nodo?.regla === 'declarador-completo' ? nodo : null,
      impedimento: impedimentoDe(declarado, taller.analisis),
    },
    taller,
  );
}

/** Una o varias variables con `auto`: un solo hueco, y un parámetro por cada una ([dcl.spec.auto.general] ¶7). */
export function moldeDeVariables(
  variables: readonly { readonly declarado: Declarado; readonly deLista: boolean }[],
): Molde {
  const huecos: Hueco[] = [];
  const exigencias: Exigencia[] = [];
  const parametros = variables.map(({ declarado, deLista }): ParametroDeMolde => {
    const inventados = new Inventados(1);
    const tipo = inventados.en(declarado.lectura.tipo ?? { clase: 'fundamental', nombre: 'int', cv: [] });
    if (huecos.length === 0) {
      huecos.push(...inventados.huecos);
      exigencias.push(...inventados.exigencias);
    }
    return {
      nombre: declarado.nombre,
      tipo: deLista ? conLista(tipo) : tipo,
      comoArray: null,
      paquete: false,
      conOmision: false,
    };
  });
  return {
    nombre: variables.map(({ declarado }) => declarado.nombre).join(', '),
    huecos,
    parametros,
    variadica: false,
    devuelve: null,
    tipo: {
      ...SIN_PARAMETROS,
      parametros: parametros.map(({ tipo }) => ({ tipo, cvPropio: [], paquete: false })),
    },
    exigencias,
    conObjeto: false,
    origen: 'variable',
    explicito: false,
    conHuecosPropios: false,
    impedimento: null,
  };
}

/** Con `= { … }`, donde pone `auto` se deduce `std::initializer_list<auto>` ([dcl.type.auto.deduct] ¶3). */
function conLista(tipo: Tipo): Tipo {
  if (tipo.clase === 'parametro')
    return {
      clase: 'nombrado',
      nombre: `std::initializer_list<${tipo.nombre}>`,
      clave: null,
      completo: true,
      cv: tipo.cv,
    };
  if (tipo.clase === 'referencia' || tipo.clase === 'puntero') return { ...tipo, a: conLista(tipo.a) };
  return tipo;
}

// ─── Las guías de una plantilla de clase ────────────────────────────────────────────────────────

export interface Guias {
  /** Lo que puede decidir los argumentos de `Caja c(3);` ([over.match.class.deduct] ¶1). */
  readonly guias: readonly Molde[];
  /** Con lo que se construye el objeto cuando ya se sabe qué clase es: aquí las guías no cuentan. */
  readonly propios: readonly Molde[];
  /** Se rellena dato a dato, y alguno puede llevarse varios valores: esta mesa no los reparte. */
  readonly seReparte: boolean;
}

export function guiasDe(clase: string, taller: Taller, dados: number): Guias | null {
  const { significado, analisis } = taller;
  const plantilla = analisis.sentencias.find(
    (una) =>
      una.clase === 'plantilla' &&
      una.declaracion.clase === 'declaracion' &&
      una.declaracion.especificadores.some(
        (uno) => uno.clase === 'nombre' && uno.nombre === clase && uno.clave !== null,
      ),
  );
  if (plantilla?.clase !== 'plantilla') return null;
  const deClase = plantilla.parametros.map((uno) => huecoDe(uno, analisis.texto, true));
  const suya = `${clase}<${deClase.map(({ nombre, paquete }) => `${nombre}${paquete ? '...' : ''}`).join(', ')}>`;
  const tipoSuyo: Tipo = { clase: 'nombrado', nombre: suya, clave: null, completo: true, cv: [] };
  const miembros = significado.declarados.filter(({ ruta }) => ruta === `${clase}::`);
  const constructores = miembros.flatMap((uno) => {
    const molde = uno.que === 'constructor' ? moldeDe(uno, taller, 'constructor') : null;
    return molde === null ? [] : [conSuNombreEntero(molde, clase, tipoSuyo)];
  });
  const escritas = significado.guias.flatMap((guia) => {
    if (guia.plantilla !== clase) return [];
    const molde = deLectura(
      {
        nombre: clase,
        lectura: guia.lectura,
        nodo: guia.sentencia,
        origen: 'guia',
        explicito: guia.explicita,
        completo: null,
        impedimento: null,
      },
      taller,
    );
    return molde === null ? [] : [molde];
  });
  const inventada = (origen: Molde['origen'], tipos: readonly Tipo[]): Molde => ({
    nombre: clase,
    huecos: deClase,
    parametros: tipos.map((tipo) => ({
      nombre: null,
      tipo,
      comoArray: null,
      paquete: false,
      conOmision: false,
    })),
    variadica: false,
    devuelve: tipoSuyo,
    tipo: {
      ...SIN_PARAMETROS,
      parametros: tipos.map((tipo) => ({ tipo, cvPropio: [], paquete: false })),
      devuelve: tipoSuyo,
    },
    exigencias: exigenciasDe(plantilla.parametros),
    conObjeto: false,
    origen,
    explicito: false,
    conHuecosPropios: false,
    impedimento: null,
  });
  const datos = miembros.flatMap(({ que, sueltas, lectura: { tipo } }) =>
    que === 'miembro' && !sueltas.includes('static') && tipo !== null ? [taller.canonico(tipo, deClase)] : [],
  );
  const esAgregado = constructores.length === 0 && significado.datos.get(clase)?.esAgregado === true;
  const deDatos = esAgregado && dados > 0 && dados <= datos.length;
  const agregado = deDatos ? [inventada('agregado', datos.slice(0, dados))] : [];
  const hechos = constructores.length === 0 ? [inventada('constructor', [])] : constructores;
  return {
    guias: [
      ...hechos,
      ...(escritas.length === 0 ? agregado : []),
      inventada('copia', [tipoSuyo]),
      ...escritas,
    ],
    propios: [...hechos, ...agregado],
    seReparte: esAgregado && dados > 0 && datos.some((tipo) => tipo.clase === 'array' || esDeOtraClase(tipo)),
  };
}

/** Una clase metida dentro: sin sus llaves, se lleva varios valores ([dcl.init.aggr] ¶16). */
const esDeOtraClase = (tipo: Tipo): boolean => tipo.clase === 'nombrado' && tipo.clave !== 'enum';

/** Dentro de la clase, `Caja` a secas quiere decir `Caja<T>` ([temp.local] ¶1). */
function conSuNombreEntero(molde: Molde, clase: string, suyo: Tipo): Molde {
  const cambiar = (tipo: Tipo): Tipo => {
    switch (tipo.clase) {
      case 'nombrado':
        return tipo.nombre === clase && suyo.clase === 'nombrado' ? { ...suyo, cv: tipo.cv } : tipo;
      case 'puntero':
      case 'referencia':
      case 'miembro':
        return { ...tipo, a: cambiar(tipo.a) };
      case 'array':
        return { ...tipo, de: cambiar(tipo.de) };
      case 'funcion':
        return { ...tipo, parametros: tipo.parametros.map((uno) => ({ ...uno, tipo: cambiar(uno.tipo) })) };
      case 'fundamental':
      case 'parametro':
      case 'marcador':
      case 'expresion':
        return tipo;
    }
  };
  const parametros = molde.parametros.map((uno) => ({ ...uno, tipo: cambiar(uno.tipo) }));
  return {
    ...molde,
    parametros,
    devuelve: suyo,
    tipo: {
      ...molde.tipo,
      devuelve: suyo,
      parametros: molde.tipo.parametros.map((uno) => ({ ...uno, tipo: cambiar(uno.tipo) })),
    },
  };
}

/** El mismo molde con los huecos de la clase ya puestos: en `Caja<int>`, `Caja(T v)` no es ninguna plantilla. */
export function conEscritos(molde: Molde, valores: Valores, taller: Taller): Molde {
  const biblioteca = { leerArgumento: taller.leerCon(molde.huecos), resolver: taller.resolver };
  const puestos = ponerEnLosParametros(molde.parametros, valores, biblioteca);
  return {
    ...molde,
    huecos: molde.huecos.filter(({ nombre }) => !valores.has(nombre)),
    parametros: puestos.ok ? puestos.parametros : molde.parametros,
  };
}

export type Puestos =
  | { readonly ok: true; readonly parametros: readonly ParametroDeMolde[] }
  | { readonly ok: false; readonly prohibicion: Prohibicion };

/** Pone lo que ya se sabe en los parámetros. De `Ts... xs`, con `Ts` conocido, sale uno por cada tipo. */
export function ponerEnLosParametros(
  parametros: readonly ParametroDeMolde[],
  valores: Valores,
  biblioteca: Biblioteca,
): Puestos {
  const puestos: ParametroDeMolde[] = [];
  for (const parametro of parametros) {
    const { tipo, paquete } = parametro;
    const suyo = paquete
      ? rellenar({ ...SIN_PARAMETROS, parametros: [{ tipo, cvPropio: [], paquete }] }, valores, biblioteca)
      : rellenar(tipo, valores, biblioteca);
    if (!suyo.ok) return suyo;
    if (paquete && suyo.tipo.clase === 'funcion')
      puestos.push(
        ...suyo.tipo.parametros.map((uno) => ({ ...parametro, tipo: uno.tipo, paquete: uno.paquete })),
      );
    else puestos.push({ ...parametro, tipo: suyo.tipo });
  }
  return { ok: true, parametros: puestos };
}

const SIN_PARAMETROS: TipoFuncion = {
  clase: 'funcion',
  parametros: [],
  variadica: false,
  cv: [],
  referencia: null,
  noLanza: false,
  noexcept: '',
  retornoFinal: false,
  devuelve: null,
};

/** Un parámetro escrito como en una declaración: «const T &x». */
export function escribirParametro({ nombre, tipo, paquete }: ParametroDeMolde): string {
  return escribirTipo(tipo, `${paquete ? '... ' : ''}${nombre ?? ''}`).trim();
}

/** ¿Es una plantilla de clase con sus argumentos por decidir? */
export const esClaseSinArgumentos = (tipo: Tipo | null, taller: Taller): string | null =>
  tipo?.clase === 'nombrado' &&
  tipo.clave === null &&
  desglosar(tipo.nombre) === null &&
  guiasDe(tipo.nombre, taller, 0) !== null
    ? tipo.nombre
    : null;
