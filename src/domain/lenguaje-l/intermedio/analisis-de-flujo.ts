/** Los análisis que se resuelven con `resolverFlujo`. */
import { Fallo } from '../fallos.ts';
import {
  LLAMAR_A_NATIVA,
  OPERACIONES,
  OPERACIONES_DE_UNO,
  type OperacionBinaria,
  type OperacionUnaria,
} from '../operaciones.ts';
import type { NativaElegida } from '../tipos.ts';
import { mismoValor, mostrarValor, type Valor } from '../valores.ts';
import { diferencia, interseccion, mismosElementos, union, type Conjunto } from './conjuntos.ts';
import type { AnalisisDeFlujo } from './flujo.ts';
import {
  claveDeCuenta,
  daSiempreLoMismo,
  escribirInstruccion,
  nombreDeRegistro,
  operandosDeFinal,
  registrosDe,
  seNota,
  type Bloque,
  type FuncionIr,
  type Instruccion,
  type Operacion,
  type Operando,
} from './ir.ts';

const phisDe = ({ instrucciones }: Bloque): readonly Instruccion[] =>
  instrucciones.filter(({ operacion }) => operacion === 'phi');

/** Lo que una `phi` recibe si se llega desde ese bloque. */
export const loQueViene = ({ operandos, vienen }: Instruccion, desde: number): readonly Operando[] =>
  operandos.filter((_, lugar) => vienen[lugar] === desde);

/** Una variable está viva si su valor se puede llegar a leer antes de que se le dé otro. */
export const vivas = (funcion: FuncionIr): AnalisisDeFlujo<Conjunto<number>> => ({
  direccion: 'atras',
  inicial: new Set(),
  borde: new Set(),
  juntar: union,
  iguales: mismosElementos,
  pasar: (hecho, { operacion, destino, operandos }) => {
    const quedan = new Set(hecho);
    if (destino !== null) quedan.delete(destino);
    // Lo que lee una `phi` se lee al salir del bloque anterior.
    if (operacion !== 'phi') for (const registro of registrosDe(operandos)) quedan.add(registro);
    return quedan;
  },
  pasarFinal: (hecho, final) => union(hecho, new Set(registrosDe(operandosDeFinal(final)))),
  pasarSalto: (hecho, desde, hasta) => {
    const phis = phisDe(hasta);
    if (phis.length === 0) return hecho;
    const leidos = phis.flatMap((phi) => registrosDe(loQueViene(phi, desde.id)));
    return union(hecho, new Set(leidos));
  },
  escribir: (hecho) =>
    Array.from(hecho)
      .sort((a, b) => a - b)
      .map((registro) => nombreDeRegistro(funcion, registro)),
});

/** Qué instrucciones pueden haber dado el valor que tiene ahora cada variable. Se apuntan por su número. */
export function definiciones(funcion: FuncionIr): AnalisisDeFlujo<Conjunto<number>> {
  const todas = funcion.bloques.flatMap(({ instrucciones }) => instrucciones);
  const porId = new Map(todas.map((instruccion) => [instruccion.id, instruccion]));
  const deRegistro = new Map<number, Set<number>>();
  for (const { id, destino } of todas) {
    if (destino === null) continue;
    const suyas = deRegistro.get(destino) ?? new Set();
    deRegistro.set(destino, suyas.add(id));
  }
  return {
    direccion: 'adelante',
    inicial: new Set(),
    borde: new Set(),
    juntar: union,
    iguales: mismosElementos,
    pasar: (hecho, { id, destino }) => {
      if (destino === null) return hecho;
      const otras = deRegistro.get(destino) ?? new Set<number>();
      return new Set(diferencia(hecho, otras)).add(id);
    },
    escribir: (hecho) =>
      Array.from(hecho)
        .sort((a, b) => a - b)
        .flatMap((id) => {
          const instruccion = porId.get(id);
          return instruccion === undefined ? [] : [escribirInstruccion(funcion, instruccion)];
        }),
  };
}

/**
 * Las cuentas que ya se han hecho por todos los caminos y seguirían dando lo mismo, por su clave. `null` es
 * «todas»: lo que se supone de un bloque al que todavía no se ha llegado.
 */
export function disponibles(funcion: FuncionIr): AnalisisDeFlujo<Conjunto<string> | null> {
  const cuentas = new Map<string, { readonly lee: Conjunto<number>; readonly escrita: string }>();
  for (const { instrucciones } of funcion.bloques) {
    for (const instruccion of instrucciones) {
      cuentas.set(claveDeCuenta(instruccion), {
        lee: new Set(registrosDe(instruccion.operandos)),
        escrita: escribirInstruccion(funcion, { ...instruccion, destino: null }),
      });
    }
  }
  return {
    direccion: 'adelante',
    inicial: null,
    borde: new Set(),
    juntar: (uno, otro) => (uno === null ? otro : otro === null ? uno : interseccion(uno, otro)),
    iguales: (uno, otro) => (uno === null || otro === null ? uno === otro : mismosElementos(uno, otro)),
    pasar: (hecho, instruccion) => {
      if (hecho === null) return null;
      const { operacion, destino, operandos } = instruccion;
      const quedan = new Set(hecho);
      const cuenta = daSiempreLoMismo(operacion) && operandos.length > 0;
      if (cuenta) quedan.add(claveDeCuenta(instruccion));
      // Si cambia una variable, las cuentas hechas con ella ya no valen.
      if (destino !== null)
        for (const otra of quedan) if (cuentas.get(otra)?.lee.has(destino) === true) quedan.delete(otra);
      return quedan;
    },
    escribir: (hecho) =>
      hecho === null ? ['todas'] : Array.from(hecho, (clave) => cuentas.get(clave)?.escrita ?? clave).sort(),
  };
}

// Los que apuntan algo de cada registro

/** Lo que se sabe de cada registro. Del que no está, que todavía no tiene valor. `null`: no se ha llegado ahí. */
export type PorRegistro<Dato> = ReadonlyMap<number, Dato> | null;

interface DeRegistros<Dato> {
  readonly juntar: (uno: Dato, otro: Dato) => Dato;
  readonly iguales: (uno: Dato, otro: Dato) => boolean;
  readonly deConstante: (valor: Valor) => Dato;
  /** De lo que no se sabe nada. */
  readonly cualquiera: (registro: number) => Dato;
  readonly calcular: (instruccion: Instruccion, operandos: readonly Dato[]) => Dato;
  readonly escribir: (dato: Dato) => string;
  /** Por dónde sigue un `si` con esa condición, o `null` si puede seguir por los dos lados. */
  readonly decide?: (condicion: Dato) => boolean | null;
}

function porRegistro<Dato>(
  funcion: FuncionIr,
  { juntar, iguales, deConstante, cualquiera, calcular, escribir, decide }: DeRegistros<Dato>,
): AnalisisDeFlujo<PorRegistro<Dato>> {
  const deOperando = (hecho: ReadonlyMap<number, Dato>, operando: Operando): readonly Dato[] => {
    if (operando.clase === 'constante') return [deConstante(operando.valor)];
    const dato = operando.clase === 'registro' ? hecho.get(operando.registro) : undefined;
    return dato === undefined ? [] : [dato];
  };
  /** Si con lo que se sabe al salir de un bloque no se puede ir a ese otro. */
  const noSeVa = (hecho: ReadonlyMap<number, Dato>, { final }: Bloque, hasta: number): boolean => {
    if (decide === undefined || final.clase !== 'si' || final.cierto === final.falso) return false;
    const [condicion] = deOperando(hecho, final.condicion);
    const sigue = condicion === undefined ? null : decide(condicion);
    return sigue !== null && hasta !== (sigue ? final.cierto : final.falso);
  };
  return {
    direccion: 'adelante',
    inicial: null,
    borde: new Map(funcion.parametros.map((registro) => [registro, cualquiera(registro)])),
    juntar: (uno, otro) => {
      if (uno === null || otro === null) return uno ?? otro;
      const juntos = new Map(uno);
      for (const [registro, dato] of otro) {
        const suyo = uno.get(registro);
        juntos.set(registro, suyo === undefined ? dato : juntar(suyo, dato));
      }
      return juntos;
    },
    iguales: (uno, otro) => {
      if (uno === null || otro === null) return uno === otro;
      return (
        uno.size === otro.size &&
        Array.from(uno).every(([registro, dato]) => {
          const suyo = otro.get(registro);
          return suyo !== undefined && iguales(dato, suyo);
        })
      );
    },
    pasar: (hecho, instruccion) => {
      const { operacion, destino, operandos } = instruccion;
      if (hecho === null || destino === null || operacion === 'phi') return hecho;
      const datos = operandos.flatMap((operando) => deOperando(hecho, operando));
      // Si falta alguno es que por aquí no se pasa nunca.
      const dato = datos.length === operandos.length ? calcular(instruccion, datos) : cualquiera(destino);
      return new Map(hecho).set(destino, dato);
    },
    pasarSalto: (hecho, desde, hasta) => {
      if (hecho === null || noSeVa(hecho, desde, hasta.id)) return null;
      const phis = phisDe(hasta);
      if (phis.length === 0) return hecho;
      const juntos = new Map(hecho);
      for (const phi of phis) {
        const [dato] = loQueViene(phi, desde.id).flatMap((operando) => deOperando(hecho, operando));
        if (phi.destino === null) continue;
        if (dato === undefined) juntos.delete(phi.destino);
        else juntos.set(phi.destino, dato);
      }
      return juntos;
    },
    escribir: (hecho) =>
      hecho === null
        ? ['no se ha llegado']
        : Array.from(hecho)
            .sort(([a], [b]) => a - b)
            .map(([registro, dato]) => `${nombreDeRegistro(funcion, registro)}: ${escribir(dato)}`),
  };
}

/** Un registro vale siempre lo mismo, o `null` si puede valer cosas distintas. */
export type Constancia = { readonly valor: Valor } | null;

const esBinaria = (operacion: Operacion): operacion is OperacionBinaria =>
  Object.hasOwn(OPERACIONES, operacion);
const esUnaria = (operacion: Operacion): operacion is OperacionUnaria =>
  Object.hasOwn(OPERACIONES_DE_UNO, operacion);
const esNativa = (operacion: Operacion): operacion is NativaElegida =>
  Object.hasOwn(LLAMAR_A_NATIVA, operacion);

/** Hace la cuenta si no gasta, no escribe y no falla con esos valores. */
export function calcularConstante(operacion: Operacion, valores: readonly Valor[]): Constancia {
  const [a = null, b = null] = valores;
  if (operacion === 'copia') return { valor: a };
  if (seNota(operacion)) return null;
  try {
    if (esBinaria(operacion)) return { valor: OPERACIONES[operacion](a, b) };
    if (esUnaria(operacion)) return { valor: OPERACIONES_DE_UNO[operacion](a) };
    if (!esNativa(operacion)) return null;
    const nada = (): void => undefined;
    return { valor: LLAMAR_A_NATIVA[operacion](valores, { escribir: nada, gastar: nada }) };
  } catch (error) {
    if (error instanceof Fallo) return null;
    throw error;
  }
}

/**
 * Qué registros valen siempre lo mismo. Con `posibles` no cuenta los caminos por los que no se puede ir con lo
 * que ya se sabe, como hacen Wegman y Zadeck, y así encuentra más.
 */
export const constantes = (
  funcion: FuncionIr,
  caminos: 'todos' | 'posibles' = 'posibles',
): AnalisisDeFlujo<PorRegistro<Constancia>> =>
  porRegistro<Constancia>(funcion, {
    ...(caminos === 'posibles' && {
      decide: (dato: Constancia) => (typeof dato?.valor === 'boolean' ? dato.valor : null),
    }),
    juntar: (uno, otro) => (uno !== null && otro !== null && mismoValor(uno.valor, otro.valor) ? uno : null),
    iguales: (uno, otro) =>
      uno === null || otro === null ? uno === otro : mismoValor(uno.valor, otro.valor),
    deConstante: (valor) => ({ valor }),
    cualquiera: () => null,
    calcular: ({ operacion }, operandos) => {
      const valores = operandos.flatMap((operando) => (operando === null ? [] : [operando.valor]));
      return valores.length === operandos.length && operandos.length > 0
        ? calcularConstante(operacion, valores)
        : null;
    },
    escribir: (dato) => (dato === null ? 'varía' : mostrarValor(dato.valor)),
  });

/** Los signos que puede tener un número. `nan` no tiene ninguno. */
export const SIGNOS = ['negativo', 'cero', 'positivo', 'nan'] as const;
export type Signo = (typeof SIGNOS)[number];
type Signos = ReadonlySet<Signo>;

const deEnt: Signos = new Set(['negativo', 'cero', 'positivo']);
const deNum: Signos = new Set(SIGNOS);
const NINGUNO: Signos = new Set();
const signoDe = (valor: bigint | number): Signo => {
  if (Number.isNaN(valor)) return 'nan';
  return valor < 0 ? 'negativo' : valor > 0 ? 'positivo' : 'cero';
};
const OPUESTO: Readonly<Record<Signo, Signo>> = {
  negativo: 'positivo',
  cero: 'cero',
  positivo: 'negativo',
  nan: 'nan',
};

/** Lo que puede salir de cada pareja de signos, con enteros. */
const CON_DOS: Partial<Readonly<Record<Operacion, (a: Signo, b: Signo) => readonly Signo[]>>> = {
  SUMA_E: (a, b) => (a === 'cero' ? [b] : b === 'cero' || a === b ? [a] : ['negativo', 'cero', 'positivo']),
  RESTA_E: (a, b) =>
    b === 'cero' ? [a] : a === 'cero' || a === OPUESTO[b] ? [OPUESTO[b]] : ['negativo', 'cero', 'positivo'],
  MUL_E: (a, b) => (a === 'cero' || b === 'cero' ? ['cero'] : a === b ? ['positivo'] : ['negativo']),
  // La división quita los decimales, así que puede dar cero. Entre cero falla y no da nada.
  DIV_E: (a, b) =>
    b === 'cero' ? [] : a === 'cero' ? ['cero'] : ['cero', a === b ? 'positivo' : 'negativo'],
  MOD_E: (a, b) => (b === 'cero' ? [] : a === 'cero' ? ['cero'] : ['cero', a]),
};

const mismo = (signo: Signo): Signo => signo;
const sinSigno = (signo: Signo): Signo => (signo === 'negativo' ? 'positivo' : signo);
/** El signo que sale de las operaciones con un solo número, según el que entra. */
const CON_UNO: Readonly<Partial<Record<Operacion, (a: Signo) => Signo>>> = {
  copia: mismo,
  num: mismo,
  NEG_E: (signo) => OPUESTO[signo],
  NEG_N: (signo) => OPUESTO[signo],
  abs_e: sinSigno,
  abs_n: sinSigno,
  raiz: (signo) => (signo === 'negativo' ? 'nan' : signo),
};

function signosDe({ operacion, operandos }: Instruccion, datos: readonly Signos[], todos: Signos): Signos {
  const [a = NINGUNO, b = NINGUNO] = datos;
  const conDos = CON_DOS[operacion];
  if (conDos !== undefined && operandos.length === 2) {
    return new Set(Array.from(a).flatMap((uno) => Array.from(b).flatMap((otro) => conDos(uno, otro))));
  }
  const deUno = CON_UNO[operacion];
  return deUno === undefined ? todos : new Set(Array.from(a, deUno));
}

/** El signo de cada número. Sirve para saber, por ejemplo, que un divisor no es cero. */
export function signos(funcion: FuncionIr): AnalisisDeFlujo<PorRegistro<Signos>> {
  const todos = (registro: number | null): Signos => {
    const tipo = registro === null ? undefined : funcion.registros[registro]?.tipo;
    return tipo === 'i64' ? deEnt : tipo === 'f64' ? deNum : NINGUNO;
  };
  return porRegistro<Signos>(funcion, {
    juntar: union,
    iguales: mismosElementos,
    deConstante: (valor) =>
      typeof valor === 'bigint' || typeof valor === 'number' ? new Set([signoDe(valor)]) : NINGUNO,
    cualquiera: todos,
    calcular: (instruccion, datos) => signosDe(instruccion, datos, todos(instruccion.destino)),
    escribir: (dato) =>
      dato.size === 0 ? 'no es un número' : SIGNOS.filter((uno) => dato.has(uno)).join(' o '),
  });
}
