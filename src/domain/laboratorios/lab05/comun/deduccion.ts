/**
 * Qué pone el compilador en los huecos de una plantilla al llamarla.
 *
 * Cada parámetro se compara con su argumento por separado, sin mirar a los demás. Después se juntan las
 * respuestas, y si dos no coinciden no hay deducción. Con todos los huecos llenos se comprueba lo que la
 * plantilla exige, se escribe la función con los tipos puestos y se mira si los argumentos llegan a ella.
 *
 * N4950 [temp.deduct.call] para las parejas, [temp.deduct.type] para juntarlas y [temp.deduct.general] para
 * el orden de los pasos.
 */
import type { Expresion, IdNodo } from './arbol.ts';
import { decltypeDe, juzgar } from './categorias.ts';
import type { Juicio } from './categorias.ts';
import { comprobar, exigir, laQueFalla, losArgumentos, sinTodosSusArgumentos } from './condiciones.ts';
import type { Condicion } from './condiciones.ts';
import { convertir, EN_LOS_PUNTOS, esClase, esNulo, similares } from './conversiones.ts';
import type { Categoria, Conversion, Operando } from './conversiones.ts';
import { estrecha } from './estrechar.ts';
import { desglosar, escribirValor, huecosDe, mismoValor, rellenar } from './huecos.ts';
import type { Biblioteca, Hueco, Valor, Valores } from './huecos.ts';
import { escribirParametro, ponerEnLosParametros } from './moldes.ts';
import type { Molde, ParametroDeMolde } from './moldes.ts';
import { dondeChoca, enPaquete, respuestasDe, sinConvertirElementos, superponer } from './superponer.ts';
import type { CapaPuesta, Respuesta } from './superponer.ts';
import { loQueNoSeSabe } from './taller.ts';
import type { Pedido, Taller } from './taller.ts';
import { calificar, cvDe, escribirTipo, esVoid, mismoTipo, sinCv, SIN_CV } from './tipos.ts';
import type { Referencia, Tipo, TipoFuncion } from './tipos.ts';

// ─── Los argumentos ─────────────────────────────────────────────────────────────────────────────

export interface Argumento {
  readonly texto: string;
  /** Qué es, si es una expresión. */
  readonly operando: Operando | null;
  /** Lo que hay dentro, si es una lista entre llaves: entonces no tiene tipo. */
  readonly lista: readonly Argumento[] | null;
  /** Con qué tipo se declaró, si es el nombre de una referencia. */
  readonly referencia: Tipo | null;
  readonly nodo: IdNodo;
}

export interface FalloDeDeduccion {
  /**
   * `cuantos`: sobran o faltan argumentos. `choca`: una pareja no encaja. `discrepan`: dos parejas dicen cosas
   * distintas. `sin-respuesta`: de un hueco no dice nada nadie. `condicion`: no cumple lo que se exige.
   * `sustitucion`: con esos tipos la función no puede existir. `ligadura`: existe, y un argumento no llega.
   * `argumento`: lo que se le da ya no compila. `limite`: esta mesa no lo sabe.
   */
  readonly clase:
    | 'cuantos'
    | 'choca'
    | 'discrepan'
    | 'sin-respuesta'
    | 'condicion'
    | 'sustitucion'
    | 'ligadura'
    | 'argumento'
    | 'limite';
  readonly mensaje: string;
  readonly regla: string | null;
  /** Las parejas de las que se habla, por su número. */
  readonly parejas: readonly number[];
}

const fallo = (
  clase: FalloDeDeduccion['clase'],
  mensaje: string,
  regla: string | null = null,
  parejas: readonly number[] = [],
): FalloDeDeduccion => ({ clase, mensaje, regla, parejas });

export type Leido =
  | { readonly ok: true; readonly argumento: Argumento }
  | { readonly ok: false; readonly fallo: FalloDeDeduccion };

/** Qué es cada cosa que se le da a la función. */
export function leerArgumentoDado(expresion: Expresion, taller: Taller): Leido {
  const { analisis, significado } = taller;
  const texto = analisis.texto.slice(expresion.desde, expresion.hasta).replace(/\s+/gu, ' ');
  if (expresion.clase === 'llaves') {
    const dentro = expresion.elementos.map((uno) => leerArgumentoDado(uno, taller));
    const lista: Argumento[] = [];
    for (const uno of dentro) {
      if (!uno.ok) return uno;
      lista.push(uno.argumento);
    }
    return { ok: true, argumento: { texto, operando: null, lista, referencia: null, nodo: expresion.id } };
  }
  const { juicios, fallo: suyo } = juzgar(expresion, analisis, significado);
  const juicio = juicios.get(expresion.id);
  if (suyo?.porDeducir === true)
    return {
      ok: false,
      fallo: fallo(
        'limite',
        `Dentro de \`${texto}\` hay otra cosa que deducir, y esta mesa deduce una sola.`,
      ),
    };
  if (juicio === undefined || suyo !== null) {
    const mensaje = suyo?.mensaje ?? 'Eso no es una expresión.';
    return {
      ok: false,
      fallo: fallo(suyo?.clase === 'limite' ? 'limite' : 'argumento', mensaje, suyo?.regla ?? null),
    };
  }
  if (esVoid(juicio.tipo))
    return {
      ok: false,
      fallo: fallo(
        'argumento',
        `\`${texto}\` es de tipo \`void\`: no hay nada que pasar.`,
        '[basic.fundamental] ¶14',
      ),
    };
  const { categoria, nulo, declarado } = juicio;
  const operando = { tipo: taller.canonico(juicio.tipo), categoria, nulo, bits: juicio.bits };
  const referencia = declarado?.clase === 'referencia' ? declarado : null;
  return { ok: true, argumento: { texto, operando, lista: null, referencia, nodo: expresion.id } };
}

// ─── Una pareja ─────────────────────────────────────────────────────────────────────────────────

/** Lo que se le hace al molde o al tipo antes de superponerlos ([temp.deduct.call] ¶2 y ¶3). */
export interface Arreglo {
  readonly clase: 'al-nombrarla' | 'sin-referencia' | 'reenvio' | 'array' | 'funcion' | 'calificadores';
  readonly texto: string;
  readonly regla: string;
}

export interface Pareja {
  /** El parámetro como se escribió: «const T &x». */
  readonly escrito: string;
  /** El argumento como se escribió, y qué es. */
  readonly dado: string;
  readonly operando: Operando;
  /** Su sitio entre los argumentos, y dentro de la lista si viene de una. */
  readonly argumento: number;
  readonly elemento: number | null;
  readonly molde: Tipo;
  readonly tipo: Tipo;
  readonly arreglos: readonly Arreglo[];
  /** Ya arreglados: lo que se superpone. */
  readonly moldeListo: Tipo;
  readonly tipoListo: Tipo;
  /** `null` si el parámetro no tiene ningún hueco: no se deduce nada, y ya se verá si el argumento llega. */
  readonly puesta: CapaPuesta | null;
}

const comoSeEscribe = (tipo: Tipo): string => `\`${escribirTipo(tipo)}\``;

/** `T&&` con `T` de esta misma función: se liga a cualquier cosa ([temp.deduct.call] ¶3). */
export const esDeReenvio = (molde: Tipo, huecos: ReadonlyMap<string, Hueco>): boolean =>
  molde.clase === 'referencia' &&
  molde.valor === 'rvalue' &&
  molde.a.clase === 'parametro' &&
  molde.a.cv.length === 0 &&
  huecos.get(molde.a.nombre)?.deClase === false;

/** Una referencia no llega nunca a la deducción: al nombrarla se habla de lo que hay detrás. */
const alNombrarla = (texto: string, declarada: Tipo, tipo: Tipo): Arreglo => ({
  clase: 'al-nombrarla',
  texto: `\`${texto}\` se declaró como ${comoSeEscribe(declarada)}. Al usarla se habla de lo que hay detrás, que es de tipo ${comoSeEscribe(tipo)}.`,
  regla: '[expr.type] ¶1',
});

function arreglar(
  molde: Tipo,
  { tipo, categoria }: Operando,
  huecos: ReadonlyMap<string, Hueco>,
): Pick<Pareja, 'arreglos' | 'moldeListo' | 'tipoListo'> {
  if (molde.clase === 'referencia') {
    const sinReferencia: Arreglo = {
      clase: 'sin-referencia',
      texto: `Se pide una referencia. Se compara ${comoSeEscribe(molde.a)}, sin el \`${molde.valor === 'lvalue' ? '&' : '&&'}\`, y al argumento no se le quita nada.`,
      regla: '[temp.deduct.call] ¶3',
    };
    // Con una referencia a función, el `const` del molde se queda en nada ([dcl.fct] ¶11).
    if (tipo.clase === 'funcion' && molde.a.clase === 'parametro' && molde.a.cv.length > 0)
      return {
        arreglos: [
          sinReferencia,
          {
            clase: 'calificadores',
            texto: `Debajo hay una función, y a una función un \`const\` no le hace nada. Se compara con \`${molde.a.nombre}\` a secas.`,
            regla: '[dcl.fct] ¶11',
          },
        ],
        moldeListo: sinCv(molde.a),
        tipoListo: tipo,
      };
    if (categoria !== 'lvalue' || !esDeReenvio(molde, huecos))
      return { arreglos: [sinReferencia], moldeListo: molde.a, tipoListo: tipo };
    const conReferencia: Tipo = { clase: 'referencia', valor: 'lvalue', a: tipo };
    return {
      arreglos: [
        sinReferencia,
        {
          clase: 'reenvio',
          texto: `Ese \`&&\` está pegado a un hueco, y el argumento es un lvalue. En ese caso se compara con ${comoSeEscribe(conReferencia)} en lugar de con ${comoSeEscribe(tipo)}.`,
          regla: '[temp.deduct.call] ¶3',
        },
      ],
      moldeListo: molde.a,
      tipoListo: conReferencia,
    };
  }
  if (tipo.clase === 'array') {
    const puntero: Tipo = { clase: 'puntero', a: tipo.de, cv: [] };
    return {
      arreglos: [
        {
          clase: 'array',
          texto: `Se pide un valor, y un array no se copia entero: llega un puntero a su primer elemento, ${comoSeEscribe(puntero)}.`,
          regla: '[temp.deduct.call] ¶2.1',
        },
      ],
      moldeListo: molde,
      tipoListo: puntero,
    };
  }
  if (tipo.clase === 'funcion') {
    const puntero: Tipo = { clase: 'puntero', a: tipo, cv: [] };
    return {
      arreglos: [
        {
          clase: 'funcion',
          texto: `Se pide un valor, y las funciones no se copian: llega un puntero, ${comoSeEscribe(puntero)}.`,
          regla: '[temp.deduct.call] ¶2.2',
        },
      ],
      moldeListo: molde,
      tipoListo: puntero,
    };
  }
  const cv = cvDe(tipo);
  if (cv.length === 0) return { arreglos: [], moldeListo: molde, tipoListo: tipo };
  return {
    arreglos: [
      {
        clase: 'calificadores',
        texto: `Se hace una copia, y la copia puede cambiarse aunque el original no: el ${cv.map((uno) => `\`${uno}\``).join(' y el ')} de fuera se quita.`,
        regla: '[temp.deduct.call] ¶2.3',
      },
    ],
    moldeListo: molde,
    tipoListo: sinCv(tipo),
  };
}

interface Emparejado {
  readonly parejas: readonly Pareja[];
  /** Lo que se sabe del número de elementos de una lista. */
  readonly sueltas: readonly { readonly hueco: string; readonly valor: Valor }[];
}

const NINGUNA: Emparejado = { parejas: [], sueltas: [] };

class Emparejador {
  private readonly huecos: ReadonlyMap<string, Hueco>;
  private readonly nombres: ReadonlySet<string>;
  private readonly taller: Taller;
  constructor(huecos: readonly Hueco[], taller: Taller) {
    this.huecos = new Map(huecos.map((uno) => [uno.nombre, uno]));
    this.nombres = new Set(this.huecos.keys());
    this.taller = taller;
  }

  poner(
    parametro: ParametroDeMolde,
    dado: Argumento,
    argumento: number,
    posicion: number | null,
  ): Emparejado {
    if (dado.lista !== null) return this.conLista(parametro, parametro.tipo, dado.lista, argumento);
    const una = this.una(parametro, parametro.tipo, dado, argumento, null);
    if (una === null) return NINGUNA;
    return {
      parejas: [posicion === null ? una : { ...una, puesta: conPosicion(una.puesta, posicion) }],
      sueltas: [],
    };
  }

  private una(
    parametro: ParametroDeMolde,
    molde: Tipo,
    { texto, operando, referencia }: Argumento,
    argumento: number,
    elemento: number | null,
  ): Pareja | null {
    if (operando === null) return null;
    const { arreglos, ...listos } = arreglar(molde, operando, this.huecos);
    const conHuecos = huecosDe(molde, this.nombres).size > 0;
    return {
      escrito: escribirParametro(parametro),
      dado: texto,
      operando,
      argumento,
      elemento,
      molde,
      tipo: operando.tipo,
      arreglos: [
        ...(referencia === null ? [] : [alNombrarla(texto, referencia, operando.tipo)]),
        ...arreglos,
      ],
      ...listos,
      puesta: conHuecos
        ? sinConvertirElementos(
            superponer(listos.moldeListo, listos.tipoListo, {
              huecos: this.huecos,
              leerArgumento: this.taller.leerCon([...this.huecos.values()]),
              tipoDelNumero: this.taller.tipoDelNumero,
              hereda: this.taller.hereda,
              conOmision: this.taller.conOmision,
            }),
            listos.tipoListo,
          )
        : null,
    };
  }

  /**
   * `{1, 2, 3}` no tiene tipo. Solo un `std::initializer_list` o un array saben qué hacer con ella (¶1), y con
   * cada elemento se vuelve a empezar, porque también puede ser una lista.
   */
  private conLista(
    parametro: ParametroDeMolde,
    tipo: Tipo,
    lista: readonly Argumento[],
    argumento: number,
  ): Emparejado {
    const molde = moldeDeElemento(tipo, this.taller, [...this.huecos.values()]);
    if (molde === null || lista.length === 0) return NINGUNA;
    const { cuantos, elemento: suyo } = molde;
    const partes = lista.map((uno, elemento): Emparejado => {
      if (uno.lista !== null) return this.conLista(parametro, suyo, uno.lista, argumento);
      const una = this.una(parametro, suyo, uno, argumento, elemento);
      return una === null ? NINGUNA : { parejas: [una], sueltas: [] };
    });
    const mide =
      typeof cuantos === 'string' && this.huecos.has(cuantos)
        ? [{ hueco: cuantos, valor: { clase: 'numero', numero: lista.length } as const }]
        : [];
    return {
      parejas: partes.flatMap(({ parejas }) => parejas),
      sueltas: [...mide, ...partes.flatMap(({ sueltas }) => sueltas)],
    };
  }
}

const conPosicion = (puesta: CapaPuesta | null, posicion: number): CapaPuesta | null =>
  puesta === null ? null : enPaquete(puesta, posicion);

type SitioDe = (respuesta: Respuesta) => number | null;

/**
 * De qué elemento de su paquete habla una respuesta. Los que se escriben a mano van delante, así que los demás se
 * corren. De un hueco corriente, todas hablan del mismo, aunque salga dentro de un paquete, como `T` en `Par<T, Ts>...`.
 */
function elSitioDe(huecos: readonly Hueco[], principio: Principio | null): SitioDe {
  const delante = new Map(
    huecos.flatMap(({ nombre, paquete }): [string, number][] =>
      paquete ? [[nombre, principio?.hueco.nombre === nombre ? principio.valores.length : 0]] : [],
    ),
  );
  return ({ hueco, posicion }) => {
    const escritos = delante.get(hueco);
    return escritos === undefined || posicion === null ? null : escritos + posicion;
  };
}

const enSuSitio = (puesta: CapaPuesta, sitioDe: SitioDe): CapaPuesta => ({
  ...puesta,
  respuestas: puesta.respuestas.map((una) => ({ ...una, posicion: sitioDe(una) })),
  dentro: puesta.dentro.map((suya) => enSuSitio(suya, sitioDe)),
});

/** De qué son los elementos de un parámetro al que se le puede dar una lista, o `null` si no se puede. */
function moldeDeElemento(tipo: Tipo, taller: Taller, huecos: readonly Hueco[]) {
  const directo = tipo.clase === 'referencia' ? tipo.a : tipo;
  if (directo.clase === 'array') return { elemento: sinCv(directo.de), cuantos: directo.limite };
  if (directo.clase !== 'nombrado') return null;
  const partes = desglosar(directo.nombre);
  if (partes?.plantilla !== 'std::initializer_list') return null;
  const elemento = taller.leerCon(huecos)(partes.argumentos[0] ?? '');
  return elemento?.clase === 'tipo' ? { elemento: elemento.tipo, cuantos: null } : null;
}

// ─── Todas juntas ───────────────────────────────────────────────────────────────────────────────

/**
 * `ampliado`: un paquete que empieza por lo escrito y sigue con lo deducido. `contado`: lo que mide una lista.
 * `no-ultimo`: un paquete que no es el último parámetro, y por eso no se deduce.
 */
export type Origen = 'deducido' | 'escrito' | 'omision' | 'vacio' | 'ampliado' | 'contado' | 'no-ultimo';

export interface Relleno {
  readonly hueco: Hueco;
  readonly valor: Valor;
  readonly origen: Origen;
  /** Las parejas que lo dicen. */
  readonly parejas: readonly number[];
}

/** Dos parejas que dicen cosas distintas del mismo hueco. */
export interface Discrepancia {
  readonly hueco: string;
  /** La pareja es `null` si lo dice la longitud de una lista. */
  readonly dichos: readonly { readonly pareja: number | null; readonly valor: Valor }[];
}

export interface Deduccion {
  readonly molde: Molde;
  readonly parejas: readonly Pareja[];
  readonly rellenos: readonly Relleno[];
  readonly discrepancia: Discrepancia | null;
  readonly condiciones: readonly Condicion[];
  /** La función con los tipos puestos, si puede existir. */
  readonly tipo: TipoFuncion | null;
  /** Cómo llega cada argumento a su parámetro. `null` si es una lista: va elemento a elemento. */
  readonly llegadas: readonly (Conversion | null)[];
  readonly fallo: FalloDeDeduccion | null;
}

/** De qué tipo queda cada parámetro. En una variable también cuenta el `const` de fuera: `const auto n`. */
export const tiposDeLosParametros = ({ molde, tipo }: Pick<Deduccion, 'molde' | 'tipo'>): readonly Tipo[] =>
  (tipo?.parametros ?? []).map(({ tipo: suyo, cvPropio }) =>
    molde.origen === 'variable' ? calificar(suyo, cvPropio) : suyo,
  );

export const valoresDe = ({ rellenos }: Pick<Deduccion, 'rellenos'>): Valores =>
  new Map(rellenos.map(({ hueco, valor }) => [hueco.nombre, valor]));

export interface Llamada {
  readonly argumentos: readonly Argumento[];
  /** Los que se escriben entre `<` y `>`: `f<int>(x)`. */
  readonly escritos: readonly Valor[];
}

export function deducir(molde: Molde, { argumentos, escritos }: Llamada, taller: Taller): Deduccion {
  const nada = {
    molde,
    parejas: [],
    rellenos: [],
    discrepancia: null,
    condiciones: [],
    tipo: null,
    llegadas: [],
  } as const;
  const deMas = cuantosHacenFalta(molde, argumentos.length);
  if (deMas !== null) return { ...nada, fallo: deMas };
  const escrito = ponerEscritos(molde, escritos, taller);
  if ('mensaje' in escrito) return { ...nada, fallo: escrito };
  const { puestos, principio } = escrito;
  const biblioteca = bibliotecaDe(molde.huecos, taller);
  const dados: Valores = new Map(puestos.map(({ hueco, valor }) => [hueco.nombre, valor]));
  const conDados = ponerEnLosParametros(molde.parametros, dados, biblioteca);
  if (!conDados.ok) return { ...nada, rellenos: puestos, fallo: noExiste(conDados.prohibicion, dados) };
  const alargados =
    principio === null
      ? conDados.parametros
      : conElPrincipio(conDados.parametros, principio, dados, biblioteca);
  if (alargados === null) return { ...nada, rellenos: puestos, fallo: noSeMezclan(principio) };
  // Un paquete que no va el último no se deduce: se queda como está, y los demás se corren ([temp.deduct.type] ¶5.7).
  const parametros = alargados.filter(({ paquete }, cual) => !paquete || cual === alargados.length - 1);
  const cerrado = parametros.map(({ tipo }) => taller.aliasSinDeshacer(tipo)).find((uno) => uno !== null);
  if (cerrado !== undefined)
    return {
      ...nada,
      rellenos: puestos,
      fallo: fallo('limite', `Esta mesa no sabe qué se deduce a través de \`${cerrado}\`.`),
    };
  const abiertos = molde.huecos.filter(({ nombre }) => !dados.has(nombre));
  const emparejador = new Emparejador(abiertos, taller);
  const sitioDe = elSitioDe(abiertos, principio);
  const parejas: Pareja[] = [];
  const dichos = new Map<string, Dicho[]>();
  const decir = (hueco: string, dicho: Dicho): void => {
    dichos.set(hueco, [...(dichos.get(hueco) ?? []), dicho]);
  };
  for (const [argumento, dado] of argumentos.entries()) {
    const [parametro, posicion] = elParametroDe(parametros, argumento);
    if (parametro === undefined) continue;
    const { parejas: suyas, sueltas } = emparejador.poner(parametro, dado, argumento, posicion);
    for (const suya of suyas) {
      const puesta = suya.puesta === null ? null : enSuSitio(suya.puesta, sitioDe);
      const pareja = parejas.push({ ...suya, puesta }) - 1;
      if (puesta === null) continue;
      for (const respuesta of respuestasDe(puesta)) {
        decir(respuesta.hueco, { pareja, valor: respuesta.valor, posicion: respuesta.posicion });
      }
    }
    for (const { hueco, valor } of sueltas) decir(hueco, { pareja: null, valor, posicion: null });
  }
  const conParejas = { ...nada, parejas };
  const choca = parejas.findIndex(({ puesta }) => puesta !== null && dondeChoca(puesta) !== null);
  if (choca !== -1) return { ...conParejas, rellenos: puestos, fallo: noEncaja(parejas, choca) };
  const contexto = {
    molde,
    parametros,
    argumentos,
    principio,
    dejados: losQueNoVanAlFinal(alargados, abiertos),
  };
  const juntos = juntar(abiertos, dichos, puestos, contexto, taller);
  if (juntos.discrepancia !== null || juntos.fallo !== null) return { ...conParejas, ...juntos };
  return rematar({ ...conParejas, rellenos: juntos.rellenos, fallo: null }, argumentos, taller);
}

interface Dicho {
  readonly pareja: number | null;
  readonly valor: Valor;
  readonly posicion: number | null;
}

/** Los tipos que se escriben de un paquete. Los demás se deducen y van detrás ([temp.arg.explicit] ¶9). */
interface Principio {
  readonly hueco: Hueco;
  readonly valores: readonly Valor[];
}

/** Con `f<int>(…)` y `Ts... xs`: un parámetro `int` por delante, y el paquete para los que falten. */
function conElPrincipio(
  parametros: readonly ParametroDeMolde[],
  { hueco: { nombre }, valores }: Principio,
  dados: Valores,
  biblioteca: Biblioteca,
): readonly ParametroDeMolde[] | null {
  const suyos = new Set([nombre]);
  const conEse: Valores = new Map([...dados, [nombre, { clase: 'lista', valores }]]);
  const alargados: ParametroDeMolde[] = [];
  for (const [cual, parametro] of parametros.entries()) {
    if (huecosDe(parametro.tipo, suyos).size === 0) {
      alargados.push(parametro);
      continue;
    }
    const puestos = parametro.paquete ? ponerEnLosParametros([parametro], conEse, biblioteca) : null;
    if (puestos?.ok !== true || puestos.parametros.some(({ paquete }) => paquete)) return null;
    alargados.push(...puestos.parametros, ...(cual === parametros.length - 1 ? [parametro] : []));
  }
  return alargados;
}

const noSeMezclan = (principio: Principio | null): FalloDeDeduccion =>
  fallo(
    'limite',
    `Esta mesa no sabe seguir deduciendo \`${principio?.hueco.nombre ?? ''}...\` a partir de lo que se escribe entre \`<\` y \`>\`.`,
  );

/** Los paquetes que se han dejado sin mirar por no ir los últimos. */
const losQueNoVanAlFinal = (
  parametros: readonly ParametroDeMolde[],
  huecos: readonly Hueco[],
): ReadonlySet<string> => {
  const nombres = new Set(huecos.flatMap(({ nombre, paquete }) => (paquete ? [nombre] : [])));
  return new Set(
    parametros.slice(0, -1).flatMap(({ tipo, paquete }) => (paquete ? [...huecosDe(tipo, nombres)] : [])),
  );
};

const bibliotecaDe = (huecos: readonly Hueco[], taller: Taller): Biblioteca => ({
  leerArgumento: taller.leerCon(huecos),
  resolver: taller.resolver,
});

function elParametroDe(
  parametros: readonly ParametroDeMolde[],
  argumento: number,
): readonly [ParametroDeMolde | undefined, number | null] {
  const ultimo = parametros.at(-1);
  if (ultimo?.paquete === true && argumento >= parametros.length - 1)
    return [ultimo, argumento - parametros.length + 1];
  return [parametros[argumento], null];
}

const enCastellano = (cuantos: number): string => (cuantos === 1 ? '1 argumento' : `${cuantos} argumentos`);

function cuantosHacenFalta(
  { parametros, variadica }: Pick<Molde, 'parametros' | 'variadica'>,
  dados: number,
): FalloDeDeduccion | null {
  const sinPaquete = parametros.filter(({ paquete }) => !paquete);
  const minimo = sinPaquete.filter(({ conOmision }) => !conOmision).length;
  const sinTope = variadica || sinPaquete.length < parametros.length;
  if (dados >= minimo && (sinTope || dados <= sinPaquete.length)) return null;
  const pide =
    minimo === sinPaquete.length && !sinTope
      ? enCastellano(minimo)
      : dados < minimo
        ? `al menos ${enCastellano(minimo)}`
        : `como mucho ${enCastellano(sinPaquete.length)}`;
  return fallo(
    'cuantos',
    `Pide ${pide}, y se le ${dados === 1 ? 'da' : 'dan'} ${dados}.`,
    '[over.match.viable] ¶2',
  );
}

interface Escritos {
  readonly puestos: readonly Relleno[];
  readonly principio: Principio | null;
}

/** `f<int>(x)`: lo que se escribe a mano ya no se deduce ([temp.arg.explicit] ¶6). */
function ponerEscritos(
  { huecos, nombre }: Molde,
  escritos: readonly Valor[],
  taller: Taller,
): Escritos | FalloDeDeduccion {
  const elPaquete = huecos.findIndex(({ paquete }) => paquete);
  if (escritos.length > huecos.length && elPaquete === -1)
    return fallo(
      'cuantos',
      `\`${nombre}\` tiene ${huecos.length} ${huecos.length === 1 ? 'hueco' : 'huecos'}, y entre \`<\` y \`>\` se escriben ${escritos.length}.`,
      '[temp.arg.explicit] ¶6',
    );
  const puestos: Relleno[] = [];
  const delPaquete: Valor[] = [];
  for (const [posicion, valor] of escritos.entries()) {
    const hueco = huecos[elPaquete === -1 ? posicion : Math.min(posicion, elPaquete)];
    if (hueco === undefined) break;
    // Los argumentos de una clase ya escrita llegan juntos: `Tupla<int, char>`.
    if (hueco.paquete && valor.clase === 'lista') {
      puestos.push({ hueco, valor, origen: 'escrito', parejas: [] });
      continue;
    }
    if ((hueco.forma === 'tipo') !== (valor.clase === 'tipo'))
      return fallo(
        'sustitucion',
        `\`${hueco.nombre}\` pide ${hueco.forma === 'tipo' ? 'un tipo' : 'un número'}, y se le da \`${escribirValor(valor)}\`.`,
        '[temp.arg.general] ¶1',
      );
    const canonico = valor.clase === 'tipo' ? { ...valor, tipo: taller.canonico(valor.tipo) } : valor;
    if (hueco.paquete) delPaquete.push(canonico);
    else puestos.push({ hueco, valor: canonico, origen: 'escrito', parejas: [] });
  }
  const paquete = huecos[elPaquete];
  return {
    puestos,
    principio:
      paquete === undefined || delPaquete.length === 0 ? null : { hueco: paquete, valores: delPaquete },
  };
}

const listar = (valores: Valores): string =>
  [...valores].map(([nombre, valor]) => `\`${nombre} = ${escribirValor(valor)}\``).join(' y ');

const noExiste = (
  { mensaje, regla }: { readonly mensaje: string; readonly regla: string },
  valores: Valores,
): FalloDeDeduccion =>
  fallo(
    'sustitucion',
    `${valores.size === 0 ? 'La' : `Con ${listar(valores)} la`} función no puede existir. ${mensaje}`,
    regla,
  );

function noEncaja(parejas: readonly Pareja[], cual: number): FalloDeDeduccion {
  const pareja = parejas[cual];
  const capa = pareja?.puesta === null || pareja === undefined ? null : dondeChoca(pareja.puesta);
  if (capa?.limite === true) return fallo('limite', capa.porque, null, [cual]);
  return fallo(
    'choca',
    `\`${pareja?.escrito ?? ''}\` no encaja sobre \`${pareja?.dado ?? ''}\`. ${capa?.porque ?? ''}`,
    capa?.regla ?? null,
    [cual],
  );
}

interface Contexto {
  readonly molde: Molde;
  readonly parametros: readonly ParametroDeMolde[];
  readonly argumentos: readonly Argumento[];
  readonly principio: Principio | null;
  readonly dejados: ReadonlySet<string>;
}

type Juntos = Pick<Deduccion, 'rellenos' | 'discrepancia' | 'fallo'>;

/** Cada hueco, con lo que han dicho de él todas las parejas ([temp.deduct.type] ¶2). */
function juntar(
  huecos: readonly Hueco[],
  dichos: ReadonlyMap<string, readonly Dicho[]>,
  puestos: readonly Relleno[],
  contexto: Contexto,
  taller: Taller,
): Juntos {
  const rellenos = [...puestos];
  for (const hueco of huecos) {
    const suyos = dichos.get(hueco.nombre) ?? [];
    const porSitio = new Map<number | null, Dicho>();
    for (const dicho of suyos) {
      const anterior = porSitio.get(dicho.posicion);
      if (anterior === undefined) porSitio.set(dicho.posicion, dicho);
      else if (!mismoValor(anterior.valor, dicho.valor)) return discrepan(rellenos, hueco, [anterior, dicho]);
    }
    const parejas = lasParejas(suyos);
    if (hueco.paquete) {
      const deducidos = [...porSitio.values()].map(({ valor }) => valor);
      const escritos = contexto.principio?.hueco.nombre === hueco.nombre ? contexto.principio.valores : [];
      const origen =
        escritos.length > 0
          ? deducidos.length > 0
            ? 'ampliado'
            : 'escrito'
          : deducidos.length > 0
            ? 'deducido'
            : contexto.dejados.has(hueco.nombre)
              ? 'no-ultimo'
              : 'vacio';
      rellenos.push({
        hueco,
        valor: { clase: 'lista', valores: [...escritos, ...deducidos] },
        origen,
        parejas,
      });
      continue;
    }
    const [dicho] = porSitio.values();
    if (dicho !== undefined) {
      const origen = parejas.length === 0 ? 'contado' : 'deducido';
      rellenos.push({ hueco, valor: dicho.valor, origen, parejas });
      continue;
    }
    const omision =
      hueco.porDefecto === null ? null : taller.valorDe(hueco.porDefecto, valoresDe({ rellenos }));
    if (omision === null) return { rellenos, discrepancia: null, fallo: nadieLoDice(hueco, contexto) };
    rellenos.push({ hueco, valor: omision, origen: 'omision', parejas: [] });
  }
  const enOrden = contexto.molde.huecos.flatMap(({ nombre }) => {
    const suyo = rellenos.find(({ hueco }) => hueco.nombre === nombre);
    return suyo === undefined ? [] : [suyo];
  });
  return { rellenos: enOrden, discrepancia: null, fallo: null };
}

const lasParejas = (dichos: readonly Dicho[]): readonly number[] => [
  ...new Set(dichos.flatMap(({ pareja }) => (pareja === null ? [] : [pareja]))),
];

function discrepan(rellenos: readonly Relleno[], { nombre }: Hueco, dichos: readonly Dicho[]): Juntos {
  const [uno, otro] = dichos;
  const valores = [uno, otro].map((dicho) => `\`${dicho === undefined ? '' : escribirValor(dicho.valor)}\``);
  return {
    rellenos,
    discrepancia: { hueco: nombre, dichos: dichos.map(({ pareja, valor }) => ({ pareja, valor })) },
    fallo: fallo(
      'discrepan',
      `De \`${nombre}\` se dicen dos cosas: ${valores.join(' y ')}. El compilador no busca un tipo que valga para las dos.`,
      '[temp.deduct.type] ¶2',
      lasParejas(dichos),
    ),
  };
}

function nadieLoDice({ nombre }: Hueco, { parametros, argumentos }: Contexto): FalloDeDeduccion {
  const nombres = new Set([nombre]);
  const donde = parametros.flatMap((uno, posicion) =>
    huecosDe(uno.tipo, nombres).size > 0 ? [{ uno, posicion }] : [],
  );
  const [primero] = donde;
  const regla = '[temp.deduct.type] ¶4';
  if (primero === undefined)
    return fallo(
      'sin-respuesta',
      `\`${nombre}\` no sale en ningún parámetro, así que ningún argumento habla de él. Hay que escribirlo entre \`<\` y \`>\`.`,
      regla,
    );
  const { uno, posicion } = primero;
  const escrito = `\`${escribirParametro(uno)}\``;
  if (posicion >= argumentos.length)
    return fallo(
      'sin-respuesta',
      `A ${escrito} no se le da nada, y de su valor por omisión no se deduce \`${nombre}\`.`,
      '[temp.deduct.type] ¶5.4',
    );
  if (argumentos[posicion]?.lista !== null)
    return fallo(
      'sin-respuesta',
      `Una lista entre llaves no tiene tipo, así que con ella no se sabe qué es \`${nombre}\`.`,
      '[temp.deduct.type] ¶5.6',
    );
  return fallo(
    'sin-respuesta',
    `\`${nombre}\` solo sale en sitios de los que no se deduce nada: ${escrito}.`,
    regla,
  );
}

// ─── Con todos los huecos llenos ────────────────────────────────────────────────────────────────

function rematar(sinRematar: Deduccion, argumentos: readonly Argumento[], taller: Taller): Deduccion {
  const { molde } = sinRematar;
  const valores = valoresDe(sinRematar);
  const condiciones: Condicion[] = [];
  const deMemoria = bibliotecaDe(molde.huecos, taller);
  // En `f(T x, decltype(x) y)`, para saber qué es `y` hay que saber antes qué es `x`.
  const declarados = losQueSeSaben(molde, valores, deMemoria);
  const biblioteca: Biblioteca = {
    ...deMemoria,
    calcular: (texto) => taller.loQueEs(texto, valores, declarados),
  };
  const deFuncion = ponerEnLosParametros(molde.parametros, valores, biblioteca);
  for (const exigencia of molde.exigencias) {
    const { analisis } = taller;
    const conParametros = exigencia.clase === 'expresion' && exigencia.trasLosParametros;
    // Para mirar esta condición hacen falta los parámetros, y con esos tipos puede que no existan.
    if (conParametros && !deFuncion.ok)
      return { ...sinRematar, condiciones, fallo: noExiste(deFuncion.prohibicion, valores) };
    const pedidos = conParametros && deFuncion.ok ? conSuNombre(deFuncion.parametros, molde) : [];
    if (pedidos === null)
      return {
        ...sinRematar,
        condiciones,
        fallo: fallo('limite', 'Esta mesa no comprueba condiciones sobre un paquete.'),
      };
    const donde = { taller, analisis, valores, pedidos };
    const suya =
      exigencia.clase === 'expresion'
        ? comprobar(exigencia.expresion, donde)
        : exigirA(exigencia.concepto, exigencia.hueco, donde);
    condiciones.push(suya);
    if (suya.estado === 'cumple') continue;
    const honda = laQueFalla(suya);
    return {
      ...sinRematar,
      condiciones,
      fallo:
        honda === null
          ? fallo('limite', `No se sabe si se cumple \`${suya.texto}\`. ${suya.porque}`)
          : fallo(
              'condicion',
              `${molde.origen === 'variable' ? 'El tipo se deduce, y el concepto no lo admite' : 'Los tipos se deducen, y la plantilla no los admite'}. No se cumple \`${suya.texto}\`${honda.texto === suya.texto ? '' : `, por \`${honda.texto}\``}. ${honda.porque}`,
              molde.origen === 'variable' ? '[dcl.type.auto.deduct] ¶5' : '[temp.deduct.general] ¶5',
            ),
    };
  }
  const conCondiciones = { ...sinRematar, condiciones };
  for (const { comoArray } of molde.parametros) {
    const entero = comoArray === null ? null : rellenar(comoArray, valores, biblioteca);
    if (entero?.ok === false) return { ...conCondiciones, fallo: noExiste(entero.prohibicion, valores) };
  }
  const sobran = deFuncion.ok ? noCaben(deFuncion.parametros, molde, valores, argumentos.length) : null;
  if (sobran !== null) return { ...conCondiciones, fallo: sobran };
  const relleno = rellenar(molde.tipo, valores, biblioteca);
  if (!relleno.ok) return { ...conCondiciones, fallo: noExiste(relleno.prohibicion, valores) };
  if (relleno.tipo.clase !== 'funcion') return conCondiciones;
  const devuelve = loQueDevuelve(relleno.tipo, molde, valores, taller);
  if (devuelve?.clase === 'fallo') return { ...conCondiciones, fallo: devuelve.fallo };
  const tipo: TipoFuncion = devuelve === null ? relleno.tipo : { ...relleno.tipo, devuelve: devuelve.tipo };
  const oscuro = tipo.parametros.map((uno) => loQueNoSeSabe(uno.tipo)).find((uno) => uno !== null);
  if (oscuro !== undefined) return { ...conCondiciones, fallo: noSeSabeQueEs(oscuro) };
  const ligada = ligar({ ...conCondiciones, tipo }, tipo, argumentos, taller);
  // Si lo que devuelve no existe, la plantilla se descarta, así que tampoco se puede dar por buena.
  const sale = ligada.fallo === null && tipo.devuelve !== null ? loQueNoSeSabe(tipo.devuelve) : null;
  return sale === null ? ligada : { ...conCondiciones, fallo: noSeSabeQueEs(sale) };
}

const noSeSabeQueEs = (escrito: string): FalloDeDeduccion =>
  fallo('limite', `Esta mesa no sabe qué tipo es \`${escrito}\`.`);

/** Los parámetros con nombre de los que ya se sabe el tipo, con el `const` que se les ponga. */
const losQueSeSaben = (
  { parametros, tipo }: Molde,
  valores: Valores,
  biblioteca: Biblioteca,
): readonly Pedido[] =>
  tipo.parametros.flatMap((uno, cual) => {
    const nombre = parametros[cual]?.nombre ?? null;
    if (nombre === null || uno.paquete) return [];
    const suyo = rellenar({ ...tipo, devuelve: null, parametros: [uno] }, valores, biblioteca);
    const [listo] = suyo.ok && suyo.tipo.clase === 'funcion' ? suyo.tipo.parametros : [];
    return listo === undefined || loQueNoSeSabe(listo.tipo) !== null
      ? []
      : [{ nombre, tipo: calificar(listo.tipo, listo.cvPropio) }];
  });

/** Los parámetros a los que se puede nombrar en un `requires` de detrás, o `null` si alguno es un paquete con nombre. */
function conSuNombre(parametros: readonly ParametroDeMolde[], molde: Molde): readonly Pedido[] | null {
  const deVarios = new Set(molde.parametros.flatMap(({ nombre, paquete }) => (paquete ? [nombre] : [])));
  return parametros.some(({ nombre }) => nombre !== null && deVarios.has(nombre))
    ? null
    : parametros.map(({ nombre, tipo }) => ({ nombre, tipo }));
}

/** Con los paquetes ya repartidos se sabe cuántos parámetros hay de verdad. */
function noCaben(
  parametros: readonly ParametroDeMolde[],
  molde: Molde,
  valores: Valores,
  dados: number,
): FalloDeDeduccion | null {
  const suyo = cuantosHacenFalta({ parametros, variadica: molde.variadica }, dados);
  return suyo === null
    ? null
    : { ...suyo, mensaje: `Con ${listar(valores)}, la función queda corta. ${suyo.mensaje}` };
}

function exigirA(
  concepto: string,
  hueco: string,
  donde: {
    readonly taller: Taller;
    readonly analisis: Taller['analisis'];
    readonly valores: Valores;
    readonly pedidos: readonly Pedido[];
  },
): Condicion {
  const partes = desglosar(concepto);
  const nombre = partes?.plantilla ?? concepto;
  const escritos = [hueco, ...(partes?.argumentos ?? [])];
  const valor = donde.valores.get(hueco);
  const texto = `${nombre}<${escritos.join(', ')}>`;
  const conNombre = new Map([...donde.valores].filter(([cual]) => !cual.startsWith('auto')));
  const leidos = losArgumentos(partes?.argumentos ?? [], { ...donde, valores: conNombre });
  if (typeof leidos === 'string') return sinTodosSusArgumentos(leidos, texto, donde.valores);
  // Sobre un paquete, la condición se exige a cada uno de sus tipos ([temp.param] ¶4).
  const cadaUno = valor?.clase === 'lista' ? valor.valores : valor === undefined ? [] : [valor];
  const suyas = cadaUno.map((uno) => exigir(nombre, [uno, ...leidos], texto, donde));
  const peor =
    suyas.find(({ estado }) => estado === 'falla') ??
    suyas.find(({ estado }) => estado !== 'cumple') ??
    suyas[0];
  return (
    peor ?? {
      clase: 'suelta',
      texto,
      estado: 'cumple',
      porque: 'El paquete está vacío: no hay a quién exigírselo.',
      regla: '[temp.param] ¶4',
      dentro: [],
    }
  );
}

type Devuelto =
  | { readonly clase: 'tipo'; readonly tipo: Tipo }
  | { readonly clase: 'fallo'; readonly fallo: FalloDeDeduccion };

/** `-> decltype(a + b)`: si con esos tipos no compila, la plantilla se descarta ([temp.deduct.general] ¶8). */
function loQueDevuelve(
  { devuelve, parametros }: TipoFuncion,
  molde: Molde,
  valores: Valores,
  taller: Taller,
): Devuelto | null {
  if (devuelve?.clase !== 'expresion') return null;
  const expresion = /^decltype\((.*)\)$/su.exec(devuelve.texto)?.[1];
  if (expresion === undefined) return null;
  const nombres = parametros.flatMap(({ tipo, cvPropio }, posicion) => {
    const nombre = molde.parametros[posicion]?.nombre ?? null;
    return nombre === null || molde.parametros[posicion]?.paquete === true
      ? []
      : [{ nombre, tipo: calificar(tipo, cvPropio) }];
  });
  const { juicio, fallo: suyo } = taller.tasar(valores, nombres, expresion);
  if (juicio === null)
    return suyo?.clase === 'limite'
      ? null
      : {
          clase: 'fallo',
          fallo: fallo(
            'sustitucion',
            `Con ${listar(valores)}, \`${expresion}\` no compila, y de ahí sale lo que devuelve. ${suyo?.mensaje ?? ''}`.trim(),
            suyo?.regla ?? null,
          ),
        };
  return { clase: 'tipo', tipo: decltypeDe(juicio).sinParentesis };
}

/** Un nombre del que aquí no se conocen los constructores: de la biblioteca o de una plantilla. */
const esOpaca = (tipo: Tipo, taller: Taller): boolean =>
  esClase(tipo) &&
  tipo.clase === 'nombrado' &&
  !DE_LA_BIBLIOTECA.has(tipo.nombre) &&
  !taller.significado.completas.has(tipo.nombre);

/** Lo que hay detrás de un puntero, o el propio tipo: un `D *` se convierte en `B *` si `D` hereda de `B`. */
const loApuntado = (tipo: Tipo): Tipo => (tipo.clase === 'puntero' ? tipo.a : tipo);

/**
 * Un objeto `volatile` no se copia con el constructor que pone el compilador ([class.copy.ctor] ¶7). Con uno
 * escrito a mano, depende de lo que reciba.
 */
function seCopiaASuManera(tipo: Tipo, taller: Taller): boolean {
  const clase = taller.claseDe(tipo);
  return clase !== undefined && (clase.conCopiaPropia || clase.tipo.nombre !== escribirTipo(sinCv(tipo)));
}

/** En un `std::initializer_list` solo se convierte una lista entre llaves. Un `int` suelto, no. */
const esLaListaDeOtro = (hacia: Tipo, desde: Tipo): boolean =>
  hacia.clase === 'nombrado' &&
  hacia.nombre.startsWith('std::initializer_list<') &&
  (desde.clase !== 'nombrado' || !esClase(desde));

/** Por qué no se puede contestar si un valor llega a un tipo, o `null` si se puede. */
function sinContestar(
  texto: string,
  operando: Operando,
  hacia: Tipo,
  suya: Conversion | null,
  taller: Taller,
): string | null {
  const directo = sinCv(hacia.clase === 'referencia' ? hacia.a : hacia);
  const a = escribirTipo(directo);
  // El constructor que recibe un puntero nulo está borrado desde C++23 ([basic.string.general]).
  if (suya !== null)
    return operando.nulo && suya.rango === 'constructor' && DE_LA_BIBLIOTECA.has(a)
      ? `\`${texto}\` vale aquí como puntero nulo, y hacer con él un \`${a}\` compila en C++20 y deja de compilar en C++23. Prueba con otro valor.`
      : null;
  const seSabe = mismoTipo(directo, sinCv(operando.tipo))
    ? hacia.clase === 'referencia' || !seCopiaASuManera(directo, taller)
    : esLaListaDeOtro(directo, operando.tipo) ||
      !(
        esOpaca(directo, taller) ||
        esOpaca(operando.tipo, taller) ||
        taller.hereda(loApuntado(operando.tipo))
      );
  return seSabe
    ? null
    : `Esta mesa no sabe si un \`${escribirTipo(operando.tipo)}\` se convierte en \`${a}\`.`;
}

function ligar(
  deduccion: Deduccion,
  tipo: TipoFuncion,
  argumentos: readonly Argumento[],
  taller: Taller,
): Deduccion {
  const llegadas: (Conversion | null)[] = [];
  for (const [posicion, { operando, lista, texto }] of argumentos.entries()) {
    const parametro = tipo.parametros[posicion]?.tipo;
    const parejas = deduccion.parejas.flatMap(({ argumento }, cual) =>
      argumento === posicion ? [cual] : [],
    );
    if (parametro === undefined) {
      if (operando !== null) {
        llegadas.push(EN_LOS_PUNTOS);
        continue;
      }
      return {
        ...deduccion,
        llegadas,
        fallo: fallo(
          'ligadura',
          `Una lista entre llaves no tiene tipo, y por los \`...\` solo pasan valores que lo tengan.`,
          '[expr.call] ¶11',
        ),
      };
    }
    if (lista !== null) {
      const suyo = ligarLista(parametro, lista, texto, taller, parejas);
      if (suyo !== null) return { ...deduccion, llegadas, fallo: suyo };
      llegadas.push(null);
      continue;
    }
    if (operando === null) continue;
    const suya = convertir(operando, parametro, constructoresDe(taller));
    const limite = sinContestar(texto, operando, parametro, suya, taller);
    if (suya !== null && limite === null) {
      llegadas.push(suya);
      continue;
    }
    return {
      ...deduccion,
      llegadas,
      fallo:
        limite === null
          ? fallo(
              'ligadura',
              noLlega(texto, operando, parametro),
              parametro.clase === 'referencia' ? '[dcl.init.ref] ¶5' : '[over.match.viable] ¶4',
              parejas,
            )
          : fallo('limite', limite, null, parejas),
    };
  }
  return { ...deduccion, llegadas };
}

function noLlega(texto: string, { tipo, categoria }: Operando, parametro: Tipo): string {
  const loQueEs = `es un ${categoria} de tipo ${comoSeEscribe(tipo)}`;
  // Es lo primero que extraña: un puntero sí pasa a `bool`.
  const porSerNulo = (hacia: Tipo): string =>
    esNulo(tipo) && escribirTipo(hacia) === 'bool'
      ? ' Un puntero sí lo haría, pero `nullptr` tiene un tipo propio.'
      : '';
  if (parametro.clase !== 'referencia')
    return `\`${texto}\` ${loQueEs}, y no se convierte en ${comoSeEscribe(parametro)}.${porSerNulo(parametro)}`;
  const queda = `El parámetro queda en ${comoSeEscribe(parametro)}, y \`${texto}\``;
  const motivo = noSeLiga(parametro, tipo, categoria);
  const referido = sinCv(parametro.a);
  return motivo === null
    ? `${queda}, que ${loQueEs}, no se convierte en ${comoSeEscribe(referido)}.${porSerNulo(referido)}`
    : `${queda} ${loQueEs}. ${motivo}`;
}

/** Por qué una referencia no se liga a un valor, o `null` si se ligaría a un temporal y no se puede hacer ([dcl.init.ref] ¶5). */
function noSeLiga({ valor, a }: Referencia, tipo: Tipo, categoria: Categoria): string | null {
  if (similares(a, tipo)) {
    if (valor === 'rvalue' && categoria === 'lvalue') return 'Un `&&` no se liga a un lvalue.';
    const pierde = cvDe(tipo).filter((uno) => !cvDe(a).includes(uno));
    if (pierde.includes('const')) return 'Por la referencia se podría cambiar lo que no se puede.';
    if (pierde.includes('volatile')) return 'A la referencia le falta el `volatile`.';
  }
  if (valor === 'rvalue') return null;
  if (cvDe(a).includes('volatile')) return 'Un `&` con `volatile` pide un lvalue de su mismo tipo.';
  return cvDe(a).includes('const') ? null : 'Un `&` sin `const` pide un lvalue de su mismo tipo.';
}

function ligarLista(
  parametro: Tipo,
  lista: readonly Argumento[],
  texto: string,
  taller: Taller,
  parejas: readonly number[],
): FalloDeDeduccion | null {
  const elementos = moldeDeElemento(parametro, taller, []);
  if (elementos === null)
    return fallo(
      'limite',
      `Esta mesa no sabe si \`${texto}\` vale para ${comoSeEscribe(parametro)}.`,
      null,
      parejas,
    );
  if (
    parametro.clase === 'referencia' &&
    !(parametro.valor === 'rvalue' || cvDe(parametro.a).includes('const'))
  )
    return fallo(
      'ligadura',
      `De \`${texto}\` sale un temporal, y ${comoSeEscribe(parametro)} no se liga a un temporal.`,
      '[dcl.init.ref] ¶5',
      parejas,
    );
  if (typeof elementos.cuantos === 'number' && lista.length > elementos.cuantos)
    return fallo(
      'ligadura',
      `En ${comoSeEscribe(parametro)} no caben ${lista.length}.`,
      '[dcl.init.aggr] ¶12',
      parejas,
    );
  const regla = parametro.clase === 'nombrado' ? '[dcl.init.list] ¶5' : '[dcl.init.aggr] ¶4.2';
  for (const uno of lista) {
    const suyo = elElemento(uno, elementos.elemento, taller, parejas, regla);
    if (suyo !== null) return suyo;
  }
  return null;
}

/** Un elemento de una lista en su sitio. Si cambia de tipo, tiene que caber. */
function elElemento(
  { texto, operando, lista, nodo }: Argumento,
  hacia: Tipo,
  taller: Taller,
  parejas: readonly number[],
  regla: string,
): FalloDeDeduccion | null {
  if (lista !== null) return ligarLista(hacia, lista, texto, taller, parejas);
  if (operando === null || mismoTipo(sinCv(operando.tipo), hacia)) return null;
  const suya = convertir(operando, hacia, constructoresDe(taller));
  const limite = sinContestar(texto, operando, hacia, suya, taller);
  if (limite !== null) return fallo('limite', limite, null, parejas);
  if (suya === null)
    return fallo(
      'ligadura',
      `\`${texto}\` no se convierte en ${comoSeEscribe(hacia)}.`,
      '[dcl.init.list] ¶3',
      parejas,
    );
  return suya.rango === 'conversion'
    ? siSeEstrecha({ texto, operando, nodo }, hacia, taller, parejas, regla)
    : null;
}

/** Entre llaves no se puede perder nada al convertir ([dcl.init.list] ¶7). */
export function siSeEstrecha(
  { texto, operando, nodo }: Pick<Argumento, 'texto' | 'operando' | 'nodo'>,
  hacia: Tipo,
  taller: Taller,
  parejas: readonly number[],
  regla: string,
): FalloDeDeduccion | null {
  if (operando === null) return null;
  const expresion = taller.analisis.nodos[nodo];
  const cabe = estrecha(operando, hacia, expresion?.regla === 'expresion' ? expresion : null);
  if (cabe === 'no') return null;
  return cabe === 'no-se-sabe'
    ? fallo(
        'limite',
        `Esta mesa no sabe si \`${texto}\` cabe en ${comoSeEscribe(hacia)} sin perder nada.`,
        null,
        parejas,
      )
    : fallo(
        'ligadura',
        `Entre llaves, \`${texto}\` no se puede convertir en ${comoSeEscribe(hacia)}: podría perder algo por el camino.`,
        regla,
        parejas,
      );
}

/** Un constructor con un solo parámetro. */
const recibe = (tipo: Tipo): TipoFuncion => ({
  clase: 'funcion',
  parametros: [{ tipo, cvPropio: [], paquete: false }],
  variadica: false,
  cv: [],
  referencia: null,
  noLanza: false,
  noexcept: '',
  retornoFinal: false,
  devuelve: null,
});

const UN_TEXTO = recibe({
  clase: 'puntero',
  a: { clase: 'fundamental', nombre: 'char', cv: ['const'] },
  cv: SIN_CV,
});
const UNA_CADENA = recibe({
  clase: 'nombrado',
  nombre: 'std::string',
  clave: null,
  completo: true,
  cv: SIN_CV,
});

/**
 * Los tipos de la biblioteca de los que se sabe desde qué se llega a ellos sin pedirlo. A un `std::string_view` se
 * llega desde un `std::string` por una función que tiene la cadena ([string.accessors] ¶7), y al elegir cuenta igual que
 * un constructor.
 */
const DE_LA_BIBLIOTECA: ReadonlyMap<string, readonly TipoFuncion[]> = new Map([
  ['std::nullptr_t', []],
  ['std::byte', []],
  ['std::string', [UN_TEXTO]],
  ['std::string_view', [UN_TEXTO, UNA_CADENA]],
]);

/** Los constructores de una clase que valen para convertir. */
const constructoresDe =
  ({ significado }: Taller) =>
  (clase: string): readonly TipoFuncion[] =>
    DE_LA_BIBLIOTECA.get(clase) ??
    significado.declarados.flatMap(({ que, ruta, nombre, sueltas, lectura: { tipo } }) =>
      que === 'constructor' &&
      `${clase}::` === ruta &&
      nombre === clase.split('::').at(-1) &&
      tipo?.clase === 'funcion' &&
      tipo.parametros.length > 0 &&
      !sueltas.some((una) => una.startsWith('explicit'))
        ? [tipo]
        : [],
    );

/** `decltype(auto) x = e;`: aquí no hay molde. Se copia el tipo tal como se declaró, o la categoría ([dcl.type.auto.deduct] ¶4). */
export const conDecltypeAuto = (juicio: Juicio): Tipo => decltypeDe(juicio).sinParentesis;
