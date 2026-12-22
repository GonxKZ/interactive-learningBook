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
import { comprobar, exigir, laQueFalla } from './condiciones.ts';
import type { Condicion } from './condiciones.ts';
import { convertir, esClase } from './conversiones.ts';
import type { Conversion, Operando } from './conversiones.ts';
import { desglosar, escribirValor, huecosDe, mismoValor, rellenar } from './huecos.ts';
import type { Biblioteca, Hueco, Valor, Valores } from './huecos.ts';
import { escribirParametro, ponerEnLosParametros } from './moldes.ts';
import type { Molde, ParametroDeMolde } from './moldes.ts';
import { dondeChoca, enPaquete, respuestasDe, sinConvertirElementos, superponer } from './superponer.ts';
import type { CapaPuesta } from './superponer.ts';
import type { Taller } from './taller.ts';
import { calificar, cvDe, escribirTipo, esVoid, mismoTipo, sinCv } from './tipos.ts';
import type { Tipo, TipoFuncion } from './tipos.ts';

// ─── Los argumentos ─────────────────────────────────────────────────────────────────────────────

export interface Argumento {
  readonly texto: string;
  /** Qué es, si es una expresión. */
  readonly operando: Operando | null;
  /** Lo que hay dentro, si es una lista entre llaves: entonces no tiene tipo. */
  readonly lista: readonly Argumento[] | null;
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
    return { ok: true, argumento: { texto, operando: null, lista, nodo: expresion.id } };
  }
  const { juicios, fallo: suyo } = juzgar(expresion, analisis, significado);
  const juicio = juicios.get(expresion.id);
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
      fallo: fallo('argumento', `\`${texto}\` es de tipo \`void\`: no hay nada que pasar.`, '[expr.call] ¶7'),
    };
  const { categoria, nulo } = juicio;
  const operando = { tipo: taller.canonico(juicio.tipo), categoria, nulo };
  return { ok: true, argumento: { texto, operando, lista: null, nodo: expresion.id } };
}

// ─── Una pareja ─────────────────────────────────────────────────────────────────────────────────

/** Lo que se le hace al molde o al tipo antes de superponerlos ([temp.deduct.call] ¶2 y ¶3). */
export interface Arreglo {
  readonly clase: 'sin-referencia' | 'reenvio' | 'array' | 'funcion' | 'calificadores';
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
    // Con una referencia a función, el `const` del molde se queda en nada ([dcl.fct] ¶7).
    if (tipo.clase === 'funcion' && molde.a.clase === 'parametro' && molde.a.cv.length > 0)
      return {
        arreglos: [
          sinReferencia,
          {
            clase: 'calificadores',
            texto: `Debajo hay una función, y a una función un \`const\` no le hace nada. Se compara con \`${molde.a.nombre}\` a secas.`,
            regla: '[dcl.fct] ¶7',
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
    if (dado.lista !== null) return this.conLista(parametro, dado.lista, argumento);
    if (dado.operando === null) return { parejas: [], sueltas: [] };
    const una = this.una(parametro, parametro.tipo, dado.texto, dado.operando, argumento, null);
    return {
      parejas: [posicion === null ? una : { ...una, puesta: conPosicion(una.puesta, posicion) }],
      sueltas: [],
    };
  }

  private una(
    parametro: ParametroDeMolde,
    molde: Tipo,
    dado: string,
    operando: Operando,
    argumento: number,
    elemento: number | null,
  ): Pareja {
    const listos = arreglar(molde, operando, this.huecos);
    const conHuecos = huecosDe(molde, this.nombres).size > 0;
    return {
      escrito: escribirParametro(parametro),
      dado,
      operando,
      argumento,
      elemento,
      molde,
      tipo: operando.tipo,
      ...listos,
      puesta: conHuecos
        ? sinConvertirElementos(
            superponer(listos.moldeListo, listos.tipoListo, {
              huecos: this.huecos,
              leerArgumento: this.taller.leerCon([...this.huecos.values()]),
            }),
            listos.tipoListo,
          )
        : null,
    };
  }

  /** `{1, 2, 3}` no tiene tipo. Solo un `std::initializer_list` o un array saben qué hacer con ella (¶1). */
  private conLista(parametro: ParametroDeMolde, lista: readonly Argumento[], argumento: number): Emparejado {
    const molde = moldeDeElemento(parametro.tipo, this.taller, [...this.huecos.values()]);
    if (molde === null) return { parejas: [], sueltas: [] };
    const parejas = lista.flatMap((uno, elemento) =>
      uno.operando === null
        ? []
        : [this.una(parametro, molde.elemento, uno.texto, uno.operando, argumento, elemento)],
    );
    const { cuantos } = molde;
    const sueltas =
      typeof cuantos === 'string' && this.huecos.has(cuantos)
        ? [{ hueco: cuantos, valor: { clase: 'numero', numero: lista.length } as const }]
        : [];
    return { parejas, sueltas };
  }
}

const conPosicion = (puesta: CapaPuesta | null, posicion: number): CapaPuesta | null =>
  puesta === null ? null : enPaquete(puesta, posicion);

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

export type Origen = 'deducido' | 'escrito' | 'omision' | 'vacio';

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
  readonly dichos: readonly { readonly pareja: number; readonly valor: Valor }[];
}

export interface Deduccion {
  readonly molde: Molde;
  readonly parejas: readonly Pareja[];
  readonly rellenos: readonly Relleno[];
  readonly discrepancia: Discrepancia | null;
  readonly condiciones: readonly Condicion[];
  /** La función con los tipos puestos, si puede existir. */
  readonly tipo: TipoFuncion | null;
  /** Cómo llega cada argumento a su parámetro. */
  readonly llegadas: readonly Conversion[];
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
  const puestos = ponerEscritos(molde, escritos, taller);
  if ('mensaje' in puestos) return { ...nada, fallo: puestos };
  const biblioteca = bibliotecaDe(molde.huecos, taller);
  const dados: Valores = new Map(puestos.map(({ hueco, valor }) => [hueco.nombre, valor]));
  const conDados = ponerEnLosParametros(molde.parametros, dados, biblioteca);
  if (!conDados.ok) return { ...nada, rellenos: puestos, fallo: noExiste(conDados.prohibicion, dados) };
  const { parametros } = conDados;
  const abiertos = molde.huecos.filter(({ nombre }) => !dados.has(nombre));
  const emparejador = new Emparejador(abiertos, taller);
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
      const pareja = parejas.push(suya) - 1;
      if (suya.puesta === null) continue;
      for (const respuesta of respuestasDe(suya.puesta)) {
        decir(respuesta.hueco, { pareja, valor: respuesta.valor, posicion: respuesta.posicion });
      }
    }
    for (const { hueco, valor } of sueltas)
      decir(hueco, { pareja: parejas.length - 1, valor, posicion: null });
  }
  const conParejas = { ...nada, parejas };
  const choca = parejas.findIndex(({ puesta }) => puesta !== null && dondeChoca(puesta) !== null);
  if (choca !== -1) return { ...conParejas, rellenos: puestos, fallo: noEncaja(parejas, choca) };
  const juntos = juntar(abiertos, dichos, puestos, { molde, parametros, argumentos }, taller);
  if (juntos.discrepancia !== null || juntos.fallo !== null) return { ...conParejas, ...juntos };
  return rematar({ ...conParejas, rellenos: juntos.rellenos, fallo: null }, argumentos, taller);
}

interface Dicho {
  readonly pareja: number;
  readonly valor: Valor;
  readonly posicion: number | null;
}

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

function cuantosHacenFalta({ parametros, variadica }: Molde, dados: number): FalloDeDeduccion | null {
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

/** `f<int>(x)`: lo que se escribe a mano ya no se deduce ([temp.arg.explicit] ¶2). */
function ponerEscritos(
  { huecos, nombre }: Molde,
  escritos: readonly Valor[],
  taller: Taller,
): readonly Relleno[] | FalloDeDeduccion {
  if (escritos.length > huecos.length)
    return fallo(
      'cuantos',
      `\`${nombre}\` tiene ${huecos.length} ${huecos.length === 1 ? 'hueco' : 'huecos'}, y entre \`<\` y \`>\` se escriben ${escritos.length}.`,
      '[temp.arg.explicit] ¶2',
    );
  const puestos: Relleno[] = [];
  for (const [posicion, valor] of escritos.entries()) {
    const hueco = huecos[posicion];
    if (hueco === undefined) break;
    // Los argumentos de una clase ya escrita llegan juntos: `Tupla<int, char>`.
    if (hueco.paquete && valor.clase === 'lista') {
      puestos.push({ hueco, valor, origen: 'escrito', parejas: [] });
      continue;
    }
    if (hueco.paquete)
      return fallo(
        'limite',
        `\`${hueco.nombre}...\` es un paquete, y esta mesa no mezcla los que se escriben con los que se deducen.`,
      );
    if ((hueco.forma === 'tipo') !== (valor.clase === 'tipo'))
      return fallo(
        'sustitucion',
        `\`${hueco.nombre}\` pide ${hueco.forma === 'tipo' ? 'un tipo' : 'un número'}, y se le da \`${escribirValor(valor)}\`.`,
        '[temp.arg.general] ¶1',
      );
    const canonico = valor.clase === 'tipo' ? { ...valor, tipo: taller.canonico(valor.tipo) } : valor;
    puestos.push({ hueco, valor: canonico, origen: 'escrito', parejas: [] });
  }
  return puestos;
}

const listar = (valores: Valores): string =>
  [...valores].map(([nombre, valor]) => `\`${nombre} = ${escribirValor(valor)}\``).join(' y ');

const noExiste = (
  { mensaje, regla }: { readonly mensaje: string; readonly regla: string },
  valores: Valores,
): FalloDeDeduccion =>
  fallo('sustitucion', `Con ${listar(valores)} la función no puede existir. ${mensaje}`, regla);

function noEncaja(parejas: readonly Pareja[], cual: number): FalloDeDeduccion {
  const pareja = parejas[cual];
  const capa = pareja?.puesta === null || pareja === undefined ? null : dondeChoca(pareja.puesta);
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
    const parejas = [...new Set(suyos.map(({ pareja }) => pareja))];
    if (hueco.paquete) {
      const valores = [...porSitio.values()].map(({ valor }) => valor);
      rellenos.push({
        hueco,
        valor: { clase: 'lista', valores },
        origen: valores.length === 0 ? 'vacio' : 'deducido',
        parejas,
      });
      continue;
    }
    const [dicho] = porSitio.values();
    if (dicho !== undefined) {
      rellenos.push({ hueco, valor: dicho.valor, origen: 'deducido', parejas });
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
      [...new Set(dichos.map(({ pareja }) => pareja))],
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
  for (const exigencia of molde.exigencias) {
    const { analisis } = taller;
    const donde = { taller, analisis, valores };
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
              `Los tipos se deducen, y la plantilla no los admite. No se cumple \`${suya.texto}\`${honda.texto === suya.texto ? '' : `, por \`${honda.texto}\``}. ${honda.porque}`,
              '[temp.constr.decl] ¶3',
            ),
    };
  }
  const conCondiciones = { ...sinRematar, condiciones };
  const relleno = rellenar(molde.tipo, valores, bibliotecaDe(molde.huecos, taller));
  if (!relleno.ok) return { ...conCondiciones, fallo: noExiste(relleno.prohibicion, valores) };
  if (relleno.tipo.clase !== 'funcion') return conCondiciones;
  const devuelve = loQueDevuelve(relleno.tipo, molde, valores, taller);
  if (devuelve?.clase === 'fallo') return { ...conCondiciones, fallo: devuelve.fallo };
  const tipo: TipoFuncion = devuelve === null ? relleno.tipo : { ...relleno.tipo, devuelve: devuelve.tipo };
  return ligar({ ...conCondiciones, tipo }, tipo, argumentos, taller);
}

function exigirA(
  concepto: string,
  hueco: string,
  donde: { taller: Taller; analisis: Taller['analisis']; valores: Valores },
): Condicion {
  const partes = desglosar(concepto);
  const nombre = partes?.plantilla ?? concepto;
  const escritos = [hueco, ...(partes?.argumentos ?? [])];
  const valor = donde.valores.get(hueco);
  const texto = `${nombre}<${escritos.join(', ')}>`;
  const otros = (partes?.argumentos ?? []).map((uno) =>
    donde.taller.valorDe(uno, new Map([...donde.valores].filter(([cual]) => !cual.startsWith('auto')))),
  );
  const leidos = otros.flatMap((uno) => (uno === null ? [] : [uno]));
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
  const nombres = parametros.flatMap(({ tipo }, posicion) => {
    const nombre = molde.parametros[posicion]?.nombre ?? null;
    return nombre === null || molde.parametros[posicion]?.paquete === true ? [] : [{ nombre, tipo }];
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
  esClase(tipo) && tipo.clase === 'nombrado' && !taller.significado.completas.has(tipo.nombre);

function ligar(
  deduccion: Deduccion,
  tipo: TipoFuncion,
  argumentos: readonly Argumento[],
  taller: Taller,
): Deduccion {
  const llegadas: Conversion[] = [];
  for (const [posicion, { operando, lista, texto }] of argumentos.entries()) {
    const parametro = tipo.parametros[posicion]?.tipo;
    if (parametro === undefined) continue;
    const parejas = deduccion.parejas.flatMap(({ argumento }, cual) =>
      argumento === posicion ? [cual] : [],
    );
    if (lista !== null) {
      const suyo = ligarLista(parametro, lista, texto, taller, parejas);
      if (suyo !== null) return { ...deduccion, llegadas, fallo: suyo };
      continue;
    }
    if (operando === null) continue;
    const suya = convertir(operando, parametro, constructoresDe(taller));
    if (suya !== null) {
      llegadas.push(suya);
      continue;
    }
    const directo = parametro.clase === 'referencia' ? parametro.a : parametro;
    const desconocida =
      !mismoTipo(sinCv(directo), sinCv(operando.tipo)) &&
      (esOpaca(directo, taller) || esOpaca(operando.tipo, taller));
    return {
      ...deduccion,
      llegadas,
      fallo: desconocida
        ? fallo(
            'limite',
            `Esta mesa no sabe si un \`${escribirTipo(operando.tipo)}\` se convierte en \`${escribirTipo(directo)}\`.`,
            null,
            parejas,
          )
        : fallo(
            'ligadura',
            noLlega(texto, operando, parametro),
            parametro.clase === 'referencia' ? '[dcl.init.ref] ¶5' : '[over.match.viable] ¶4',
            parejas,
          ),
    };
  }
  return { ...deduccion, llegadas };
}

function noLlega(texto: string, { tipo, categoria }: Operando, parametro: Tipo): string {
  const loDado = `\`${texto}\` es un ${categoria} de tipo ${comoSeEscribe(tipo)}`;
  if (parametro.clase !== 'referencia') return `${loDado}, y no se convierte en ${comoSeEscribe(parametro)}.`;
  const motivo =
    parametro.valor === 'rvalue' && categoria === 'lvalue'
      ? 'Un `&&` no se liga a un lvalue.'
      : cvDe(tipo).some((uno) => !cvDe(parametro.a).includes(uno))
        ? 'Por la referencia se podría cambiar lo que no se puede.'
        : 'Un `&` sin `const` pide un lvalue de su mismo tipo.';
  return `El parámetro queda en ${comoSeEscribe(parametro)}, y ${loDado}. ${motivo}`;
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
      '[dcl.init.aggr] ¶20',
      parejas,
    );
  for (const uno of lista) {
    if (uno.operando === null)
      return fallo('limite', 'Esta mesa no mira las listas que hay dentro de otra.', null, parejas);
    if (mismoTipo(sinCv(uno.operando.tipo), elementos.elemento)) continue;
    const suya = convertir(uno.operando, elementos.elemento, constructoresDe(taller));
    if (suya === null)
      return fallo(
        'ligadura',
        `\`${uno.texto}\` no se convierte en ${comoSeEscribe(elementos.elemento)}.`,
        '[dcl.init.list] ¶3',
        parejas,
      );
    if (suya.rango === 'conversion')
      return fallo(
        'limite',
        `Esta mesa no sabe si \`${uno.texto}\` cabe en ${comoSeEscribe(elementos.elemento)} sin perder nada.`,
        null,
        parejas,
      );
  }
  return null;
}

/** `std::string` se hace con un texto entre comillas ([basic.string.general]). Es la única que hace falta aquí. */
const DE_UN_TEXTO: TipoFuncion = {
  clase: 'funcion',
  parametros: [
    {
      tipo: { clase: 'puntero', a: { clase: 'fundamental', nombre: 'char', cv: ['const'] }, cv: [] },
      cvPropio: [],
      paquete: false,
    },
  ],
  variadica: false,
  cv: [],
  referencia: null,
  noLanza: false,
  noexcept: '',
  retornoFinal: false,
  devuelve: null,
};

/** Los constructores de una clase que valen para convertir. */
const constructoresDe =
  ({ significado }: Taller) =>
  (clase: string): readonly TipoFuncion[] =>
    clase === 'std::string'
      ? [DE_UN_TEXTO]
      : significado.declarados.flatMap(({ que, ruta, nombre, sueltas, lectura: { tipo } }) =>
          que === 'constructor' &&
          `${clase}::` === ruta &&
          nombre === clase.split('::').at(-1) &&
          tipo?.clase === 'funcion' &&
          tipo.parametros.length > 0 &&
          !sueltas.some((una) => una.startsWith('explicit'))
            ? [tipo]
            : [],
        );

/** Qué es la llamada, si se sabe qué devuelve la función. */
export function loQueDa({ tipo }: Deduccion): Tipo | null {
  const devuelve = tipo?.devuelve ?? null;
  return devuelve === null || devuelve.clase === 'marcador' || devuelve.clase === 'expresion'
    ? null
    : devuelve;
}

/** `decltype(auto) x = e;`: aquí no hay molde. Se copia el tipo tal como se declaró, o la categoría ([dcl.type.auto.deduct] ¶5). */
export const conDecltypeAuto = (juicio: Juicio): Tipo => decltypeDe(juicio).sinParentesis;
