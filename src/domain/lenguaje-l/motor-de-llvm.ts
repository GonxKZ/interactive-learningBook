/** El emisor de LLVM IR, instrucción a instrucción (`ins-emisor-llvm-de-l`). */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { Invariante, PiezaViva, RelacionViva } from '../laboratorios/nucleo/motor.ts';
import { emitirIr, type SucesoDeIr } from './emisor-llvm.ts';
import { codigo, type ErrorDeL } from './errores.ts';
import { citar, motorDeGuion, numeroDe, pieza, type MotorDeGuion } from './guion.ts';
import { nombresLocales, type InstruccionDeIr } from './ir-llvm.ts';
import { examinarError, idsDeErrores } from './piezas-de-error.ts';
import { decirPosicion, type Tramo } from './posicion.ts';
import { preparar } from './preparar.ts';

/** Un suceso del emisor con el trozo del programa del que habla. */
export type SucesoDeEmision = SucesoDeIr & { readonly trozo: string; readonly tramo: Tramo };

export interface InstruccionEscrita extends InstruccionDeIr {
  /** Desde el 1, en el orden en que se escriben. */
  readonly numero: number;
  readonly trozo: string;
  readonly tramo: Tramo;
  readonly bloque: number;
}
export interface BloqueEscrito {
  readonly funcion: number;
  readonly etiqueta: string | null;
  /** Los números de sus instrucciones, en el orden en que se leen. */
  readonly instrucciones: readonly number[];
}
export interface FuncionEscrita {
  readonly nombre: string;
  readonly cabecera: string;
  readonly trozo: string;
  /** Cuántos huecos lleva: van todos al principio, aunque se pidan más tarde. */
  readonly huecos: number;
  readonly acabada: boolean;
}
/** Lo que ha dado ya una expresión y todavía no ha usado nadie. */
export interface Operando {
  readonly nodo: number;
  readonly trozo: string;
  readonly valor: string;
}
export interface VistaDeIr {
  readonly funciones: readonly FuncionEscrita[];
  readonly bloques: readonly BloqueEscrito[];
  readonly instrucciones: readonly InstruccionEscrita[];
  /** Lo que se está traduciendo, de fuera adentro, y cuántos operandos había al empezar. */
  readonly esperan: readonly { readonly nodo: number; readonly trozo: string; readonly habia: number }[];
  readonly operandos: readonly Operando[];
  readonly errores: readonly ErrorDeL[];
}

const cambiarUltima = <Dato>(lista: readonly Dato[], cambiar: (dato: Dato) => Dato): readonly Dato[] =>
  lista.map((dato, lugar) => (lugar === lista.length - 1 ? cambiar(dato) : dato));

function escribirInstruccion(
  vista: VistaDeIr,
  { instruccion, hueco, trozo, tramo }: Extract<SucesoDeEmision, { readonly tipo: 'instruccion' }>,
): VistaDeIr {
  const { funciones, bloques, instrucciones } = vista;
  const numero = instrucciones.length + 1;
  const huecos = funciones.at(-1)?.huecos ?? 0;
  const primero = bloques.findIndex(({ funcion }) => funcion === funciones.length);
  const bloque = hueco ? primero + 1 : bloques.length;
  return {
    ...vista,
    funciones: hueco
      ? cambiarUltima(funciones, (funcion) => ({ ...funcion, huecos: huecos + 1 }))
      : funciones,
    bloques: bloques.map((uno, lugar) =>
      lugar === bloque - 1
        ? {
            ...uno,
            instrucciones: hueco
              ? uno.instrucciones.toSpliced(huecos, 0, numero)
              : [...uno.instrucciones, numero],
          }
        : uno,
    ),
    instrucciones: [...instrucciones, { ...instruccion, numero, trozo, tramo, bloque }],
  };
}

function aplicar(vista: VistaDeIr, suceso: SucesoDeEmision): VistaDeIr {
  const { funciones, bloques, esperan, operandos } = vista;
  const { trozo } = suceso;
  switch (suceso.tipo) {
    case 'funcion': {
      const { nombre, cabecera } = suceso;
      const bloque = { funcion: funciones.length + 1, etiqueta: null, instrucciones: [] };
      return {
        ...vista,
        funciones: [...funciones, { nombre, cabecera, trozo, huecos: 0, acabada: false }],
        bloques: [...bloques, bloque],
      };
    }
    case 'bloque': {
      const { etiqueta } = suceso;
      return {
        ...vista,
        bloques: [...bloques, { funcion: funciones.length, etiqueta, instrucciones: [] }],
      };
    }
    case 'instruccion':
      return escribirInstruccion(vista, suceso);
    case 'fin':
      return { ...vista, funciones: cambiarUltima(funciones, (funcion) => ({ ...funcion, acabada: true })) };
    case 'entra':
      return { ...vista, esperan: [...esperan, { nodo: suceso.nodo, trozo, habia: operandos.length }] };
    case 'vale':
      return { ...vista, operandos: [...operandos, { nodo: suceso.nodo, trozo, valor: suceso.valor }] };
    case 'sale': {
      const { nodo, valor } = suceso;
      const quedan = operandos.slice(0, esperan.at(-1)?.habia);
      return {
        ...vista,
        esperan: esperan.slice(0, -1),
        operandos: valor === null ? quedan : [...quedan, { nodo, trozo, valor }],
      };
    }
  }
}

function contar(suceso: SucesoDeEmision): string {
  const trozo = codigo(suceso.trozo);
  switch (suceso.tipo) {
    case 'funcion':
      return `Empieza la función ${codigo(suceso.nombre)}.`;
    case 'fin':
      return `La función ${codigo(suceso.nombre)} ya está entera.`;
    case 'bloque':
      return `Empieza el bloque ${codigo(suceso.etiqueta)}.`;
    case 'instruccion':
      return `Escribe ${codigo(suceso.instruccion.texto)}. ${suceso.instruccion.glosa}`;
    case 'entra':
      return `Se pone con ${trozo}.`;
    case 'vale':
      return `Para ${trozo} no hay que escribir ninguna instrucción. Donde se use se pondrá ${codigo(suceso.valor)}.`;
    case 'sale':
      return suceso.valor === null
        ? `Ya está traducido ${trozo}.`
        : `Lo que vale ${trozo} está en ${codigo(suceso.valor)}.`;
  }
}

function anunciar(suceso: SucesoDeEmision): string {
  const trozo = codigo(suceso.trozo);
  switch (suceso.tipo) {
    case 'funcion':
      return `Empezar la función ${codigo(suceso.nombre)}`;
    case 'fin':
      return `Cerrar la función ${codigo(suceso.nombre)}`;
    case 'bloque':
      return `Empezar el bloque ${codigo(suceso.etiqueta)}`;
    case 'instruccion':
      return `Escribir ${codigo(suceso.instruccion.texto)}`;
    case 'entra':
      return `Traducir ${trozo}`;
    case 'vale':
      return `Usar ${trozo} tal cual`;
    case 'sale':
      return `Terminar con ${trozo}`;
  }
}

/** La función en la que está una instrucción, por su número. */
const funcionDe = ({ bloques }: VistaDeIr, { bloque }: InstruccionEscrita): number | undefined =>
  bloques[bloque - 1]?.funcion;

function examinarInstruccion(vista: VistaDeIr, id: IdPieza, numero: number): PiezaViva | null {
  const instruccion = vista.instrucciones[numero - 1];
  if (instruccion === undefined) return null;
  const { texto, define, glosa, trozo, tramo, bloque } = instruccion;
  const funcion = funcionDe(vista, instruccion);
  const usados = new Set(nombresLocales(texto).filter((nombre) => nombre !== define));
  const datos = vista.instrucciones
    .filter((otra) => otra.define !== null && usados.has(otra.define) && funcionDe(vista, otra) === funcion)
    .map((otra): RelacionViva => ({
      tipo: 'necesita',
      hacia: `instruccion-${otra.numero}`,
      explicacion: `De ella sale ${codigo(otra.define ?? '')}.`,
    }));
  const saltos = vista.bloques.flatMap((otro, lugar): readonly RelacionViva[] =>
    otro.funcion === funcion && otro.etiqueta !== null && usados.has(`%${otro.etiqueta}`)
      ? [
          {
            tipo: texto.includes('phi') ? 'necesita' : 'precede',
            hacia: `bloque-${lugar + 1}`,
            explicacion: texto.includes('phi')
              ? 'Mira si se ha llegado desde ese bloque.'
              : 'El programa puede seguir por ahí.',
          },
        ]
      : [],
  );
  return pieza({
    id,
    padre: `bloque-${bloque}`,
    nombre: `Instrucción de ${codigo(trozo)}`,
    valor: codigo(texto),
    explicacion: glosa,
    cifras: [{ nombre: 'sale de', valor: decirPosicion(tramo.inicio), categoria: 'implementacion' }],
    relaciones: [...datos, ...saltos],
  });
}

function examinar(vista: VistaDeIr, id: IdPieza): PiezaViva | null {
  const { funciones, bloques, esperan, operandos } = vista;
  const deFuncion = numeroDe(id, 'funcion');
  const funcion = deFuncion === null ? undefined : funciones[deFuncion - 1];
  if (funcion !== undefined) {
    return pieza({
      id,
      nombre: `Función ${codigo(funcion.nombre)}`,
      valor: codigo(funcion.cabecera),
      explicacion: `Sale de ${codigo(funcion.trozo)}. ${
        funcion.acabada ? 'Ya está entera.' : 'Se está escribiendo.'
      }`,
      partes: bloques.flatMap((bloque, lugar) =>
        bloque.funcion === deFuncion ? [`bloque-${lugar + 1}` as const] : [],
      ),
    });
  }
  const deBloque = numeroDe(id, 'bloque');
  const bloque = deBloque === null ? undefined : bloques[deBloque - 1];
  if (bloque !== undefined) {
    const { etiqueta, instrucciones } = bloque;
    return pieza({
      id,
      padre: `funcion-${bloque.funcion}`,
      nombre: etiqueta === null ? 'Primer bloque' : `Bloque ${codigo(etiqueta)}`,
      valor: instrucciones.length === 1 ? '1 instrucción' : `${instrucciones.length} instrucciones`,
      explicacion:
        'Se ejecuta en orden, de la primera instrucción a la última, salvo que una llamada pare el programa. La última dice por dónde sigue.',
      partes: instrucciones.map((numero) => `instruccion-${numero}` as const),
    });
  }
  const deInstruccion = numeroDe(id, 'instruccion');
  if (deInstruccion !== null) return examinarInstruccion(vista, id, deInstruccion);
  const deEspera = numeroDe(id, 'espera');
  const lugar = esperan.findIndex(({ nodo }) => nodo === deEspera);
  const espera = esperan[lugar];
  if (espera !== undefined) {
    const dentro = esperan[lugar + 1];
    return pieza({
      id,
      nombre: 'Trozo a medio traducir',
      valor: codigo(espera.trozo),
      explicacion: 'Le faltan instrucciones, suyas o de sus partes.',
      relaciones:
        dentro === undefined
          ? []
          : [{ tipo: 'espera', hacia: `espera-${dentro.nodo}`, explicacion: 'Es una de sus partes.' }],
    });
  }
  const deOperando = numeroDe(id, 'operando');
  const operando = operandos.find(({ nodo }) => nodo === deOperando);
  if (operando !== undefined) {
    return pieza({
      id,
      nombre: `Lo que vale ${codigo(operando.trozo)}`,
      valor: codigo(operando.valor),
      explicacion: 'Está calculado y espera a la instrucción que lo va a usar.',
    });
  }
  return examinarError(vista.errores, id);
}

const TERMINA = /^(?:br|ret|unreachable)\b/u;

const INVARIANTES: readonly Invariante<VistaDeIr>[] = [
  {
    nombre: 'cada registro se define una sola vez en su función, contando sus parámetros',
    seCumple: (vista) => {
      const parametros = vista.funciones.flatMap(({ cabecera }, lugar) =>
        nombresLocales(cabecera).map((nombre) => `${lugar + 1} ${nombre}`),
      );
      const definidos = vista.instrucciones
        .filter(({ define }) => define !== null)
        .map((instruccion) => `${funcionDe(vista, instruccion)} ${instruccion.define}`);
      return new Set([...parametros, ...definidos]).size === parametros.length + definidos.length;
    },
  },
  {
    nombre: 'un registro con número se usa después de definirlo',
    seCumple: (vista) => {
      const hechos = new Set<string>();
      return vista.instrucciones.every((instruccion) => {
        const { texto, define } = instruccion;
        const funcion = funcionDe(vista, instruccion);
        const usados = nombresLocales(texto).filter((nombre) => /^%[1-9]/u.test(nombre) && nombre !== define);
        const estan = usados.every((nombre) => hechos.has(`${funcion} ${nombre}`));
        hechos.add(`${funcion} ${define}`);
        return estan;
      });
    },
  },
  {
    nombre: 'un bloque acaba con un salto o un `ret`, y no tiene ninguno antes',
    seCumple: ({ funciones, bloques, instrucciones }) =>
      bloques.every(({ funcion, instrucciones: suyas }, lugar) => {
        const finales = suyas.map((numero) => TERMINA.test(instrucciones[numero - 1]?.texto ?? ''));
        const abierto = lugar === bloques.length - 1 && funciones[funcion - 1]?.acabada !== true;
        return finales.lastIndexOf(true) === finales.indexOf(true) && (abierto || finales.at(-1) === true);
      }),
  },
];

function prepararEmision({ fuente }: { readonly fuente: string }): {
  readonly guion: readonly SucesoDeEmision[];
  readonly vista: VistaDeIr;
} {
  const { analisis, preparado } = preparar(fuente);
  const guion: SucesoDeEmision[] = [];
  if (preparado !== null) {
    const { comprobado, nodo } = preparado;
    let ultimo = comprobado.programa.id;
    emitirIr(comprobado, (suceso) => {
      if (suceso.tipo === 'instruccion') ultimo = suceso.instruccion.nodo;
      else if ('nodo' in suceso) ultimo = suceso.nodo;
      const origen = nodo(ultimo);
      guion.push({ ...suceso, trozo: citar(comprobado.texto, origen.tramo), tramo: origen.tramo });
    });
  }
  const { errores } = analisis;
  return {
    guion,
    vista: { funciones: [], bloques: [], instrucciones: [], esperan: [], operandos: [], errores },
  };
}

export const motorDeLlvm: MotorDeGuion<{ readonly fuente: string }, VistaDeIr, SucesoDeEmision> =
  motorDeGuion({
    id: 'ins-emisor-llvm-de-l',
    preparar: prepararEmision,
    aplicar,
    nivel: ({ tipo }) =>
      tipo === 'entra' || tipo === 'funcion' ? 1 : tipo === 'sale' || tipo === 'fin' ? -1 : 0,
    abierto: ({ esperan, funciones }) => {
      const trozo = esperan.at(-1)?.trozo;
      const funcion = funciones.at(-1);
      if (trozo !== undefined) return codigo(trozo);
      return funcion === undefined || funcion.acabada ? null : `la función ${codigo(funcion.nombre)}`;
    },
    anunciar,
    narrar: (suceso) => ({ texto: contar(suceso) }),
    // Los bloques son partes de su función, y las instrucciones, de su bloque.
    piezas: ({ funciones, esperan, operandos, errores }) => [
      ...funciones.map((_, lugar) => `funcion-${lugar + 1}` as const),
      ...esperan.map(({ nodo }) => `espera-${nodo}` as const),
      ...operandos.map(({ nodo }) => `operando-${nodo}` as const),
      ...idsDeErrores(errores),
    ],
    examinar,
    invariantes: INVARIANTES,
  });
