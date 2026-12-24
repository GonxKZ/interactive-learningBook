/** La máquina virtual de L, instrucción a instrucción (`ins-maquina-virtual-de-l`). */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '../laboratorios/nucleo/motor.ts';
import {
  glosar,
  leerInstruccion,
  type ClaseDeOperando,
  type FuncionCompilada,
  type InstruccionLeida,
  type NombreDeInstruccion,
  type VariableDeCodigo,
} from './bytecode.ts';
import { codigo, enumerar } from './errores.ts';
import type { Sitio } from './fallos.ts';
import { numeroDe, pieza } from './guion.ts';
import { nucleoDeMaquina, valorDeCelda, type Maquina } from './maquina-virtual.ts';
import { cifrasDeCampos, motorDeEjecucion, type MotorDeEjecucion } from './motor-de-ejecucion.ts';
import { OPERACIONES, type OperacionBinaria } from './operaciones.ts';
import type { ProgramaPreparado } from './preparar.ts';
import { buscar, en } from './tablas.ts';
import { mostrarValor, type Valor } from './valores.ts';

/** Lo que ha hecho una instrucción. */
export interface DetalleDeInstruccion {
  readonly nombre: NombreDeInstruccion;
  /** Lo que significa su operando: el nombre de la variable, la constante, el campo. */
  readonly glosa: string | null;
  /** La función en la que está, y el byte por el que empieza. */
  readonly funcion: number;
  readonly donde: number;
  /** El byte por el que sigue, si no es la instrucción de al lado. */
  readonly salta: number | null;
  readonly nodo: number;
  readonly sitio: Sitio;
  /** Lo que ha quitado de la pila, de abajo arriba. */
  readonly saca: readonly string[];
  /** Lo que ha dejado encima. */
  readonly mete: readonly string[];
  /** Las variables que se han mudado de la pila a su celda. */
  readonly muda: readonly string[];
  /** Las variables de fuera que se lleva la función que acaba de crear. */
  readonly lleva: readonly string[];
}

export interface Lugar {
  readonly funcion: FuncionCompilada;
  readonly leida: InstruccionLeida;
}

/** La instrucción que toca, o `null` si no hay nada en marcha. */
function lugarActual({ marcos }: Maquina, { modulo }: ProgramaPreparado): Lugar | null {
  const marco = marcos.at(-1);
  if (marco === undefined) return null;
  const funcion = buscar(modulo.funciones, marco.funcion);
  return { funcion, leida: leerInstruccion(modulo, funcion, marco.donde) };
}

/** La variable que ocupa una ranura cuando la función va por ese byte. */
const variableEn = (
  { variables }: FuncionCompilada,
  ranura: number,
  donde: number,
): VariableDeCodigo | undefined =>
  variables.find((v) => v.ranura === ranura && v.desde <= donde && donde < v.hasta);

/** Un nombre del programa, o el de una variable que ha puesto el `para` y que el programa no ve. */
export type Nombrado = Pick<VariableDeCodigo, 'nombre' | 'oculta'>;

const nombrar = ({ nombre, oculta }: Nombrado): string => (oculta ? nombre : codigo(nombre));

/** Lo que nombra en el programa el número de una instrucción: una variable, una función o un campo. */
export function nombreDelOperando(preparado: ProgramaPreparado, { funcion, leida }: Lugar): Nombrado | null {
  const [operando] = leida.operandos;
  const nodo = preparado.nodo(buscar(funcion.origenes, leida.donde).nodo);
  const delPrograma = (nombre: string): Nombrado => ({ nombre, oculta: false });
  switch (operando?.clase) {
    case 'ranura':
      return variableEn(funcion, operando.valor, leida.donde) ?? null;
    case 'global':
    case 'captura':
      return nodo.clase === 'identificador' || nodo.clase === 'asignacion' ? delPrograma(nodo.nombre) : null;
    case 'campo': {
      if (nodo.clase === 'campo') return delPrograma(nodo.campo);
      const padre = preparado.lugares.get(nodo.id)?.padre ?? null;
      const inicializador = padre === null ? null : preparado.nodo(padre);
      return inicializador?.clase === 'inicializador' ? delPrograma(inicializador.nombre) : null;
    }
    case undefined:
    case 'argumentos':
    case 'salto':
    case 'vuelta':
    case 'constante':
    case 'estructura':
    case 'nativa':
      return null;
  }
}

/** Lo que significa el operando de una instrucción. */
function glosaDe(preparado: ProgramaPreparado, lugar: Lugar): string | null {
  const { funcion, leida } = lugar;
  const [operando] = leida.operandos;
  switch (operando?.clase) {
    case 'ranura':
    case 'global':
    case 'captura':
    case 'campo': {
      const nombrado = nombreDelOperando(preparado, lugar);
      return nombrado === null ? null : nombrar(nombrado);
    }
    case undefined:
    case 'argumentos':
      return null;
    case 'salto':
      return `el byte ${leida.fin + operando.valor}`;
    case 'vuelta':
      return `el byte ${leida.fin - operando.valor}`;
    case 'constante':
    case 'estructura':
    case 'nativa': {
      const glosa = glosar(preparado.modulo, funcion, leida, operando);
      return glosa === null ? null : codigo(glosa);
    }
  }
}

/** Cuántos valores de la pila usa y quita cada instrucción. De las demás se dice aparte. */
const QUITA: Readonly<Partial<Record<NombreDeInstruccion, number>>> = {
  LOCAL_GUARDA: 1,
  CAPTURA_GUARDA: 1,
  CIERRA_CAPTURA: 1,
  NEG_E: 1,
  NEG_N: 1,
  NO: 1,
  SALTA_SI_FALSO: 1,
  COPIA: 1,
  FIJA: 2,
  CAMPO: 1,
  SACA: 1,
};
const esDeDos = (nombre: NombreDeInstruccion): nombre is OperacionBinaria => nombre in OPERACIONES;

function cuantosQuita(antes: Maquina, { nombre, operandos }: InstruccionLeida): number {
  if (esDeDos(nombre)) return 2;
  const argumentos = operandos.at(-1)?.valor ?? 0;
  if (nombre === 'NATIVA') return argumentos;
  // La función que se llama está debajo de sus argumentos. Si es del programa, los dos se quedan en la pila.
  if (nombre === 'LLAMA') {
    const quien = antes.pila[antes.pila.length - argumentos - 1];
    const esNativa = typeof quien === 'object' && quien?.clase === 'nativa';
    return esNativa ? argumentos + 1 : 0;
  }
  if (nombre === 'DEVUELVE') return antes.pila.length - ((antes.marcos.at(-1)?.base ?? 1) - 1);
  return QUITA[nombre] ?? 0;
}

/** Las variables cuya celda estaba abierta y ahora está cerrada. */
function mudadas(antes: Maquina, despues: Maquina, { funcion, leida }: Lugar): readonly string[] {
  const base = antes.marcos.at(-1)?.base ?? 0;
  return antes.celdas.flatMap((celda, numero) => {
    if (celda.clase === 'cerrada' || despues.celdas[numero]?.clase === 'abierta') return [];
    const variable = variableEn(funcion, celda.lugar - base, leida.donde);
    return variable === undefined ? [] : [nombrar(variable)];
  });
}

function capturasDe({ comprobado }: ProgramaPreparado, valor: Valor | undefined): readonly string[] {
  if (typeof valor !== 'object' || valor?.clase !== 'clausura') return [];
  return buscar(comprobado.nombres.funciones, valor.funcion).capturas.map(({ nombre }) => codigo(nombre));
}

function detallar(antes: Maquina, despues: Maquina, preparado: ProgramaPreparado): DetalleDeInstruccion {
  const lugar = lugarActual(antes, preparado);
  if (lugar === null) throw new TypeError('No hay ninguna instrucción que contar.');
  const { funcion, leida } = lugar;
  const quedan = antes.pila.length - cuantosQuita(antes, leida);
  const mismoMarco = despues.marcos.length === antes.marcos.length;
  const sigue = despues.marcos.at(-1)?.donde ?? leida.fin;
  return {
    nombre: leida.nombre,
    glosa: glosaDe(preparado, lugar),
    funcion: funcion.numero,
    donde: leida.donde,
    salta: mismoMarco && sigue !== leida.fin ? sigue : null,
    ...buscar(funcion.origenes, leida.donde),
    saca: antes.pila.slice(quedan).map(mostrarValor),
    mete: despues.pila.slice(quedan).map(mostrarValor),
    muda: mudadas(antes, despues, lugar),
    lleva: leida.nombre === 'CLAUSURA' ? capturasDe(preparado, despues.pila.at(-1)) : [],
  };
}

// Lo que se cuenta

/** Qué pregunta hace una comparación, y qué hacen con sus dos operandos las demás. */
const CON_DOS: Readonly<Record<OperacionBinaria, string>> = {
  SUMA_E: 'los suma',
  SUMA_N: 'los suma',
  RESTA_E: 'resta el segundo del primero',
  RESTA_N: 'resta el segundo del primero',
  MUL_E: 'los multiplica',
  MUL_N: 'los multiplica',
  DIV_E: 'divide el primero entre el segundo',
  DIV_N: 'divide el primero entre el segundo',
  MOD_E: 'se queda con el resto de dividirlos',
  MOD_N: 'se queda con el resto de dividirlos',
  UNE: 'los une',
  IGUAL_E: 'es igual que',
  IGUAL_N: 'es igual que',
  IGUAL_B: 'es igual que',
  IGUAL_T: 'es igual que',
  MENOR_E: 'es menor que',
  MENOR_N: 'es menor que',
  MENOR_IG_E: 'es menor o igual que',
  MENOR_IG_N: 'es menor o igual que',
  MAYOR_E: 'es mayor que',
  MAYOR_N: 'es mayor que',
  MAYOR_IG_E: 'es mayor o igual que',
  MAYOR_IG_N: 'es mayor o igual que',
};

const mudanza = (variables: readonly string[]): string =>
  variables.length === 1
    ? `muda a su celda ${enumerar(variables)}, porque una función se la llevó y puede seguir usándola`
    : `muda a sus celdas ${enumerar(variables)}, porque hay funciones que se las llevaron y pueden seguir usándolas`;

/** Qué hace la instrucción, sin su nombre delante. */
function efectoDe({ nombre, glosa, saca, mete, salta, muda, lleva }: DetalleDeInstruccion): string {
  const de = saca.map(codigo);
  const [primero = '', segundo = ''] = de;
  const pone = codigo(mete.at(-1) ?? '');
  const que = glosa ?? '';
  if (esDeDos(nombre)) {
    const hace = CON_DOS[nombre];
    return hace.startsWith('es ')
      ? `mira si ${primero} ${hace} ${segundo} y deja ${pone}`
      : `saca ${primero} y ${segundo}, ${hace} y deja ${pone}`;
  }
  const sigue = salta === null ? 'y sigue con la siguiente' : `y salta al byte ${salta}`;
  switch (nombre) {
    case 'CONST':
    case 'CIERTO':
    case 'FALSO':
      return `deja ${pone} en la pila`;
    case 'NADA':
      return 'deja `nada` en la pila, que es lo que devuelve una función sin resultado';
    case 'LOCAL_CARGA':
    case 'GLOBAL_CARGA':
      return `copia encima de la pila lo que vale ${que}: ${pone}`;
    case 'CAPTURA_CARGA':
      return `busca ${que} en su celda y deja encima lo que vale: ${pone}`;
    case 'LOCAL_GUARDA':
      return `saca ${primero} y lo guarda en ${que}`;
    case 'CAPTURA_GUARDA':
      return `saca ${primero} y lo guarda en la celda de ${que}`;
    case 'CIERRA_CAPTURA':
      return muda.length === 0
        ? `quita ${primero} de la pila. Era de una variable que ninguna función ha llegado a llevarse`
        : `${mudanza(muda)}. En la pila ya no está`;
    case 'NEG_E':
    case 'NEG_N':
      return `saca ${primero}, le cambia el signo y deja ${pone}`;
    case 'NO':
      return `saca ${primero} y deja lo contrario`;
    case 'SALTA':
    case 'VUELTA':
      return salta === null ? 'sigue con la siguiente' : `salta al byte ${salta}`;
    case 'SALTA_SI_FALSO':
      return `saca ${primero} ${sigue}`;
    case 'SALTA_SI_FALSO_QUEDA':
    case 'SALTA_SI_CIERTO_QUEDA':
      return `mira lo de encima sin sacarlo ${sigue}`;
    case 'GASTA':
      return 'gasta una unidad de presupuesto, porque empieza otra vuelta';
    case 'NUEVO':
      return `prepara una estructura ${que} con los campos vacíos`;
    case 'COPIA':
      return `cambia ${primero} por una copia, para no tocar la original`;
    case 'FIJA':
      return `saca ${segundo} y lo pone en el campo ${que}`;
    case 'CAMPO':
      return `saca la estructura y deja su campo ${que}: ${pone}`;
    case 'CLAUSURA':
      return lleva.length === 0
        ? 'crea una función que no se lleva ninguna variable de fuera'
        : `crea una función que se lleva ${enumerar(lleva)} y apunta en qué ${lleva.length === 1 ? 'celda está' : 'celdas están'}`;
    case 'LLAMA':
      return mete.length === 0
        ? 'abre un marco nuevo para la función, con sus argumentos como primeras variables'
        : `llama a una función de la biblioteca y deja ${pone}`;
    case 'NATIVA':
      return `llama a ${que}${de.length === 0 ? '' : ` con ${enumerar(de)}`} y deja ${pone}`;
    case 'DEVUELVE':
      return `${muda.length === 0 ? '' : `${mudanza(muda)}. Después `}cierra el marco, quita de la pila todo lo que era suyo y deja ${pone}`;
    case 'SACA':
      return `quita ${primero}, que ya no hace falta`;
  }
}

// Las piezas

/**
 * Qué hay en un lugar de la pila. Debajo de las variables está la función que se llamó. Si solo se calcula el valor de
 * una declaración, ahí no hay nada. Y cuando ya no queda ninguna función en marcha, lo único que hay es lo que ha
 * devuelto la última.
 */
type Contenido =
  | { readonly clase: 'variable'; readonly variable: VariableDeCodigo }
  | { readonly clase: 'funcion' | 'sin-funcion' | 'paso' | 'resultado' };

/** Un lugar de la pila, y en qué marco está. */
export type Hueco = Contenido & {
  readonly lugar: number;
  readonly valor: Valor;
  readonly marco: number;
};

export function huecosDe({ pila, marcos }: Maquina, { modulo }: ProgramaPreparado): readonly Hueco[] {
  return pila.map((valor, lugar): Hueco => {
    if (marcos.length === 0) return { lugar, valor, marco: 0, clase: 'resultado' };
    // La función llamada está justo debajo de la base de su marco, y se va con él.
    const marco = Math.max(
      0,
      marcos.findLastIndex(({ base }) => base - 1 <= lugar),
    );
    const { funcion, base, donde } = en(marcos, marco);
    if (lugar < base) return { lugar, valor, marco, clase: valor === null ? 'sin-funcion' : 'funcion' };
    // Mientras espera a otra, `donde` ya señala lo que hará después de la llamada.
    const ahora = marco === marcos.length - 1 ? donde : donde - 1;
    const variable = variableEn(buscar(modulo.funciones, funcion), lugar - base, ahora);
    return {
      lugar,
      valor,
      marco,
      ...(variable === undefined ? { clase: 'paso' } : { clase: 'variable', variable }),
    };
  });
}

const celdaAbiertaEn = ({ celdas }: Maquina, lugar: number): number =>
  celdas.findIndex((celda) => celda.clase === 'abierta' && celda.lugar === lugar);

function relacionesDeValor(valor: Valor): readonly RelacionViva[] {
  if (typeof valor !== 'object' || valor?.clase !== 'clausura') return [];
  return Array.from(new Set(valor.celdas), (numero) => ({
    tipo: 'apunta',
    hacia: `celda-${numero}`,
    explicacion: 'La función usa una variable de fuera, y está en esa celda.',
  }));
}

/** Lo que hay en la lista de la que sale el número de una instrucción. */
const ENTRE: Readonly<
  Record<Exclude<ClaseDeOperando, 'ranura' | 'salto' | 'vuelta' | 'argumentos'>, string>
> = {
  constante: 'las constantes de la función',
  global: 'lo que se declara fuera de las funciones',
  captura: 'las variables que la función se llevó de fuera',
  estructura: 'las estructuras del programa',
  campo: 'los campos de la estructura',
  nativa: 'las funciones de la biblioteca',
};

/** Qué es el número que lleva detrás la instrucción que toca, y desde dónde se cuenta. */
function contarOperando(preparado: ProgramaPreparado, lugar: Lugar, base: number): string {
  const { leida } = lugar;
  const [operando, argumentos] = leida.operandos;
  if (operando === undefined) return 'No lleva operando.';
  const { clase, valor } = operando;
  const de = `de ${glosaDe(preparado, lugar) ?? 'algo sin nombre'}`.replace(/^de el /u, 'del ');
  switch (clase) {
    case 'ranura':
      return `El ${valor} es el lugar ${de} contando desde encima de la función. En la pila es el ${base + valor}.`;
    case 'salto':
      return `El ${valor} es cuántos bytes hay que avanzar desde el final de la instrucción. Lleva al ${leida.fin + valor}.`;
    case 'vuelta':
      return `El ${valor} es cuántos bytes hay que retroceder desde el final de la instrucción. Lleva al ${leida.fin - valor}.`;
    case 'argumentos': {
      const donde =
        ['en lo alto de la pila', 'en la pila justo debajo del argumento'][valor] ??
        'en la pila debajo de ellos';
      return `El ${valor} es cuántos argumentos recibe la función, que está ${donde}.`;
    }
    case 'constante':
    case 'global':
    case 'captura':
    case 'estructura':
    case 'campo':
    case 'nativa':
      return `El ${valor} es el lugar ${de} entre ${ENTRE[clase]}${argumentos === undefined ? '' : `, y el ${argumentos.valor}, cuántos argumentos recibe`}.`;
  }
}

/** Lo que usa la instrucción que toca, si está en una pieza: su variable, la celda o la función a la que llama. */
function loQueUsa({ pila, marcos }: Maquina, { leida }: Lugar): readonly RelacionViva[] {
  const { base = 1, capturas = [] } = marcos.at(-1) ?? {};
  const [{ clase, valor } = { clase: null, valor: 0 }] = leida.operandos;
  const apunta = (hacia: string, explicacion: string): readonly RelacionViva[] => [
    { tipo: 'apunta', hacia, explicacion },
  ];
  if (clase === 'ranura') return apunta(`hueco-${base + valor}`, 'Es la variable que usa.');
  if (clase === 'captura') return apunta(`celda-${en(capturas, valor)}`, 'Ahí está la variable que usa.');
  if (clase === 'argumentos')
    return apunta(`hueco-${pila.length - valor - 1}`, 'Es la función a la que llama.');
  return [];
}

type Contado = readonly [nombre: string, explicacion: string];

/** Una variable y por qué está en la pila. La `i` de un `para` está siempre justo encima de las dos que pone él. */
function contarVariable(
  { nombre, oculta, ranura }: VariableDeCodigo,
  debajo: Hueco | undefined,
  parametros: number,
): Contado {
  if (oculta)
    return [
      `E${nombre.slice(1)}`,
      'La ha puesto el `para`, y el programa no puede nombrarla. Se va cuando acaba el bucle.',
    ];
  if (ranura < parametros)
    return [
      `Parámetro ${codigo(nombre)}`,
      'Quien llama dejó aquí el argumento. Para la función es una variable más.',
    ];
  return [
    `Variable ${codigo(nombre)}`,
    debajo?.clase === 'variable' && debajo.variable.oculta
      ? 'Es una copia de por dónde va el bucle. Cada vuelta hace la suya.'
      : 'Se quedó en la pila al declararla. Su sitio no cambia mientras dure su bloque.',
  ];
}

const SIN_NOMBRE: Readonly<Record<Exclude<Hueco['clase'], 'variable'>, Contado>> = {
  funcion: [
    'La función que se ejecuta',
    'Quien llama deja aquí la función, debajo de los argumentos. Al volver, el resultado ocupa su sitio.',
  ],
  'sin-funcion': [
    'Un sitio vacío',
    'Se está calculando el valor de una declaración, y no hay ninguna función a la que llamar. El resultado ocupará este sitio.',
  ],
  paso: ['Valor de paso', 'Una operación lo ha dejado aquí, y la que lo necesite lo sacará.'],
  resultado: [
    'El resultado',
    'Es lo que queda en la pila al acabar. Se lo lleva el anfitrión, que es quien lo había pedido.',
  ],
};

function examinarHueco(
  maquina: Maquina,
  preparado: ProgramaPreparado,
  id: IdPieza,
  numero: number,
): PiezaViva | null {
  const huecos = huecosDe(maquina, preparado);
  const hueco = huecos[numero];
  if (hueco === undefined) return null;
  const { valor, marco } = hueco;
  const funcion = maquina.marcos[marco]?.funcion ?? -1;
  const parametros = preparado.modulo.funciones.get(funcion)?.parametros ?? 0;
  const [nombre, explicacion] =
    hueco.clase === 'variable'
      ? contarVariable(hueco.variable, huecos[numero - 1], parametros)
      : SIN_NOMBRE[hueco.clase];
  const celda = celdaAbiertaEn(maquina, numero);
  return pieza({
    id,
    padre: maquina.marcos.length === 0 ? 'pila' : `marco-${marco}`,
    nombre: `${nombre}, en el lugar ${numero}`,
    valor: hueco.clase === 'sin-funcion' ? 'vacío' : codigo(mostrarValor(valor)),
    cifras: cifrasDeCampos(preparado, valor),
    explicacion,
    relaciones: [
      ...relacionesDeValor(valor),
      ...(celda === -1
        ? []
        : [
            {
              tipo: 'equivale' as const,
              hacia: `celda-${celda}`,
              explicacion: 'Otra función la comparte y la busca a través de esa celda.',
            },
          ]),
    ],
  });
}

function examinarMarco(
  maquina: Maquina,
  preparado: ProgramaPreparado,
  id: IdPieza,
  numero: number,
): PiezaViva | null {
  const marco = maquina.marcos[numero];
  if (marco === undefined) return null;
  const { nombre } = buscar(preparado.modulo.funciones, marco.funcion);
  const esperaA = numero < maquina.marcos.length - 1;
  return pieza({
    id,
    nombre: `Marco ${numero + 1}`,
    valor: nombre === '' ? 'función sin nombre' : codigo(nombre),
    explicacion: esperaA
      ? 'Espera a que vuelva la función que ha llamado. Después sigue por donde iba.'
      : 'Es el de la función que se está ejecutando.',
    cifras: [
      { nombre: 'sigue por el byte', valor: String(marco.donde), categoria: 'implementacion' },
      { nombre: 'empieza en el lugar', valor: String(marco.base), categoria: 'implementacion' },
    ],
    partes: huecosDe(maquina, preparado)
      .filter((hueco) => hueco.marco === numero)
      .map(({ lugar }) => `hueco-${lugar}`),
    relaciones: [
      ...(esperaA
        ? [
            {
              tipo: 'espera' as const,
              hacia: `marco-${numero + 1}`,
              explicacion: 'Ha llamado a esa función.',
            },
          ]
        : [{ tipo: 'apunta' as const, hacia: 'instruccion', explicacion: 'Es la que va a ejecutar ahora.' }]),
      ...Array.from(new Set(marco.capturas), (celda) => ({
        tipo: 'apunta' as const,
        hacia: `celda-${celda}`,
        explicacion: 'Ahí está una variable de fuera que usa esta función.',
      })),
    ],
  });
}

function examinar(maquina: Maquina, preparado: ProgramaPreparado, id: IdPieza): PiezaViva | null {
  if (id === 'pila' && maquina.marcos.length === 0) {
    const { length: altura } = maquina.pila;
    return pieza({
      id,
      nombre: 'La pila',
      valor: altura === 0 ? 'vacía' : `${altura} valor`,
      explicacion:
        'Aquí se dejan los valores y de aquí los sacan las operaciones. Ahora no hay ninguna función en marcha.',
      partes: maquina.pila.map((_, lugar) => `hueco-${lugar}`),
    });
  }
  const lugar = lugarActual(maquina, preparado);
  if (id === 'instruccion' && lugar !== null) {
    const { funcion, leida } = lugar;
    const { sitio } = buscar(funcion.origenes, leida.donde);
    const operandos = leida.operandos.map(({ valor }) => ` ${valor}`).join('');
    const { base = 1 } = maquina.marcos.at(-1) ?? {};
    return pieza({
      id,
      nombre: 'La instrucción que toca',
      valor: codigo(`${leida.nombre}${operandos}`),
      explicacion: `${contarOperando(preparado, lugar, base)} Sale de la línea ${sitio.linea} del programa.`,
      cifras: [
        { nombre: 'empieza en el byte', valor: String(leida.donde), categoria: 'implementacion' },
        { nombre: 'ocupa', valor: `${leida.fin - leida.donde} B`, categoria: 'implementacion' },
      ],
      relaciones: loQueUsa(maquina, lugar),
    });
  }
  const deHueco = numeroDe(id, 'hueco');
  if (deHueco !== null) return examinarHueco(maquina, preparado, id, deHueco);
  const deMarco = numeroDe(id, 'marco');
  if (deMarco !== null) return examinarMarco(maquina, preparado, id, deMarco);
  const deCelda = numeroDe(id, 'celda');
  const celda = deCelda === null ? undefined : maquina.celdas[deCelda];
  if (deCelda === null || celda === undefined) return null;
  const valor = valorDeCelda(maquina, deCelda);
  return pieza({
    id,
    nombre: `Celda ${deCelda + 1}`,
    valor: codigo(mostrarValor(valor)),
    explicacion:
      celda.clase === 'abierta'
        ? 'Está abierta: la variable sigue en la pila, y la celda dice en qué lugar.'
        : 'Está cerrada: la variable ya no está en la pila, y su valor vive aquí.',
    relaciones: [
      ...(celda.clase === 'abierta'
        ? [
            {
              tipo: 'apunta' as const,
              hacia: `hueco-${celda.lugar}`,
              explicacion: 'Ahí está todavía la variable.',
            },
          ]
        : []),
      ...relacionesDeValor(valor).filter(({ hacia }) => hacia !== id),
    ],
  });
}

/** La máquina virtual de pila, con sus marcos, sus celdas y su código. */
export const motorDeMaquina: MotorDeEjecucion<Maquina, DetalleDeInstruccion> = motorDeEjecucion({
  id: 'ins-maquina-virtual-de-l',
  nucleo: nucleoDeMaquina,
  hondura: ({ marcos }) => marcos.length,
  sitio: (maquina, preparado) => {
    const lugar = lugarActual(maquina, preparado);
    return lugar === null ? null : buscar(lugar.funcion.origenes, lugar.leida.donde).sitio;
  },
  compartidas: (maquina) => maquina.celdas.map((_, numero) => valorDeCelda(maquina, numero)),
  detallar,
  anunciar: (maquina, preparado) => {
    const lugar = lugarActual(maquina, preparado);
    if (lugar === null) return 'Terminar';
    const glosa = glosaDe(preparado, lugar);
    const salta = ['salto', 'vuelta'].includes(lugar.leida.operandos[0]?.clase ?? '');
    const con = glosa === null ? '' : salta ? `, que lleva a${glosa.slice(1)}` : ` con ${glosa}`;
    return `Ejecutar ${codigo(lugar.leida.nombre)}${con}`;
  },
  narrar: (detalle) => ({ texto: `${codigo(detalle.nombre)} ${efectoDe(detalle)}.` }),
  piezas: ({ marcos, celdas }) => [
    ...(marcos.length === 0 ? ['pila'] : ['instruccion']),
    ...marcos.map((_, numero) => `marco-${numero}`),
    ...celdas.map((_, numero) => `celda-${numero}`),
  ],
  examinar,
  invariantes: [
    {
      nombre: 'una celda abierta apunta a un lugar de la pila que existe',
      seCumple: ({ celdas, pila }) => celdas.every((c) => c.clase === 'cerrada' || c.lugar < pila.length),
    },
    {
      nombre: 'cada variable compartida tiene una sola celda abierta',
      seCumple: ({ celdas }) => {
        const lugares = celdas.flatMap((c) => (c.clase === 'abierta' ? [c.lugar] : []));
        return new Set(lugares).size === lugares.length;
      },
    },
    {
      nombre: 'los marcos están en la pila en el orden en que se llamaron',
      seCumple: ({ marcos, pila }) =>
        marcos.every(({ base }, i) => base <= pila.length && base > (marcos[i - 1]?.base ?? 0)),
    },
  ],
});
