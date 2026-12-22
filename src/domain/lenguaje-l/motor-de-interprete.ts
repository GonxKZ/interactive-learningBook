/** El intérprete de árbol de L, nodo a nodo (`ins-interprete-de-l`). */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '../laboratorios/nucleo/motor.ts';
import { NOMBRE_DE_NODO } from './arbol.ts';
import type { Nodo } from './ast.ts';
import { codigo, enumerar } from './errores.ts';
import { citar, numeroDe, pieza } from './guion.ts';
import {
  nucleoDeInterprete,
  type EstadoDeInterprete,
  type MarcoDeInterprete,
  type Tarea,
  type Variable,
} from './interprete-a-pasos.ts';
import { cifrasDeCampos, motorDeEjecucion, type MotorDeEjecucion } from './motor-de-ejecucion.ts';
import type { Tramo } from './posicion.ts';
import type { ProgramaPreparado } from './preparar.ts';
import { buscar } from './tablas.ts';
import { mostrarValor, type Valor } from './valores.ts';

/** Lo que ha hecho una tarea. */
export interface DetalleDeTarea {
  readonly hacer: Tarea['hacer'];
  readonly nodo: number;
  readonly tramo: Tramo;
  /** El trozo del programa, en una línea. */
  readonly trozo: string;
  /** Lo que se cuenta de ella. */
  readonly relato: string;
}

const trozoDeNodo = ({ comprobado: { texto } }: ProgramaPreparado, { tramo }: Nodo): string =>
  codigo(citar(texto, tramo));

const nombreDeFuncion = ({ comprobado }: ProgramaPreparado, funcion: number | null): string => {
  if (funcion === null) return 'el programa';
  const { nombre } = buscar(comprobado.nombres.funciones, funcion);
  return nombre === '' ? 'una función sin nombre' : codigo(nombre);
};

const encima = ({ valores }: EstadoDeInterprete): string => codigo(mostrarValor(valores.at(-1) ?? null));

// Lo que se cuenta de cada paso

function relatarEntrada(nodo: Nodo, despues: EstadoDeInterprete, preparado: ProgramaPreparado): string {
  const trozo = trozoDeNodo(preparado, nodo);
  const partes = (...hijos: readonly Nodo[]): string =>
    enumerar(hijos.map((hijo) => trozoDeNodo(preparado, hijo)));
  switch (nodo.clase) {
    case 'entero':
    case 'real':
    case 'texto':
    case 'bool':
      return `${trozo} es un literal: vale lo que pone.`;
    case 'identificador':
      return `${trozo} vale ${encima(despues)}.`;
    case 'funcion-anonima': {
      const { capturas } = buscar(preparado.comprobado.nombres.funciones, nodo.id);
      const suyas = enumerar(capturas.map(({ nombre }) => codigo(nombre)));
      const celdas = `${capturas.length === 1 ? 'la celda' : 'las celdas'} de ${suyas}, que usa de fuera`;
      return `Crea la función${capturas.length === 0 ? '' : ` y le da ${celdas}`}. Su cuerpo no se ejecuta todavía.`;
    }
    case 'bloque': {
      const { length: cuantas } = nodo.sentencias;
      if (cuantas === 0) return 'El bloque está vacío: no hay nada que hacer.';
      return cuantas === 1
        ? 'Entra en el bloque. Tiene una sentencia.'
        : `Entra en el bloque. Tiene ${cuantas} sentencias, que se hacen en orden.`;
    }
    case 'unaria':
      return `Para calcular ${trozo} hace falta antes ${partes(nodo.operando)}.`;
    case 'binaria':
      return nodo.operador === 'y' || nodo.operador === 'o'
        ? `Empieza por la izquierda, ${partes(nodo.izquierdo)}. Puede que la derecha no haga falta.`
        : `Para calcular ${trozo} hacen falta antes ${partes(nodo.izquierdo, nodo.derecho)}, por ese orden.`;
    case 'llamada': {
      const { funcion, argumentos } = nodo;
      // Una función de la biblioteca se sabe cuál es sin calcular nada.
      const quien = preparado.comprobado.tipos.nativas.has(nodo.id) ? [] : [`la función ${partes(funcion)}`];
      const con =
        argumentos.length === 0
          ? []
          : [`${argumentos.length === 1 ? 'el argumento' : 'los argumentos'} ${partes(...argumentos)}`];
      const antes = enumerar([...quien, ...con]);
      return quien.length + argumentos.length === 1
        ? `Para la llamada ${trozo} hace falta antes ${antes}.`
        : `Para la llamada ${trozo} hacen falta antes ${antes}, por ese orden.`;
    }
    case 'campo':
      return `Para leer el campo ${codigo(nodo.campo)} hace falta antes ${partes(nodo.objeto)}.`;
    case 'literal-estructura':
      return `Para hacer un ${codigo(nodo.nombre)} calcula antes sus campos, en el orden en que están escritos.`;
    case 'con':
      return `Para copiar ${partes(nodo.base)} con cambios hacen falta antes el original y los valores nuevos.`;
    case 'ligadura':
    case 'asignacion':
      return `Antes de dar valor a ${codigo(nodo.nombre)} hay que calcular ${partes(nodo.valor)}.`;
    case 'expresion':
      return `Calcula ${partes(nodo.expresion)} por lo que hace, no por lo que vale.`;
    case 'si':
      return `Lo primero de un \`si\` es su condición, ${partes(nodo.condicion)}.`;
    case 'para':
      return `Los límites del \`para\`, ${partes(nodo.desde, nodo.hasta)}, se calculan una sola vez, antes de la primera vuelta.`;
    case 'devuelve':
      return nodo.valor === null
        ? 'Vuelve de la función sin ningún valor.'
        : `Antes de volver hay que calcular ${partes(nodo.valor)}.`;
    case 'programa':
    case 'estructura':
    case 'funcion':
    case 'regla':
    case 'parametro':
    case 'campo-declarado':
    case 'inicializador':
    case 'tipo-con-nombre':
    case 'tipo-funcion':
      return `Entra en ${trozo}.`;
  }
}

function relatarFinal(
  nodo: Nodo,
  antes: EstadoDeInterprete,
  despues: EstadoDeInterprete,
  preparado: ProgramaPreparado,
): string {
  const trozo = trozoDeNodo(preparado, nodo);
  switch (nodo.clase) {
    case 'binaria':
      if (nodo.operador !== 'y' && nodo.operador !== 'o') return `${trozo} vale ${encima(despues)}.`;
      return despues.tareas.length < antes.tareas.length
        ? `La izquierda es ${encima(antes)}, y con eso basta: ${trozo} vale ${encima(despues)} sin mirar la derecha.`
        : `La izquierda es ${encima(antes)}, así que decide la derecha, ${trozoDeNodo(preparado, nodo.derecho)}.`;
    case 'llamada': {
      if (despues.marcos.length === antes.marcos.length) return `${trozo} devuelve ${encima(despues)}.`;
      const funcion = despues.marcos.at(-1)?.funcion ?? null;
      const primero =
        nodo.argumentos.length === 0 ? 'Las' : 'Sus parámetros ya valen lo que se le ha pasado, y las';
      return `Abre una llamada a ${nombreDeFuncion(preparado, funcion)}. ${primero} variables de quien llama se quedan esperando.`;
    }
    case 'ligadura':
      return `Desde aquí existe ${codigo(nodo.nombre)}, y vale ${encima(antes)}.`;
    case 'asignacion':
      return `${codigo(nodo.nombre)} pasa a valer ${encima(antes)}.`;
    case 'expresion':
      return `Olvida el resultado, ${encima(antes)}, porque nadie lo usa.`;
    case 'si':
      if (antes.valores.at(-1) === true) return 'La condición es cierta: entra en el primer bloque.';
      return nodo.sino === null
        ? 'La condición es falsa y no hay `sino`: sigue adelante.'
        : 'La condición es falsa: va por el `sino`.';
    case 'para': {
      const [desde = null, hasta = null] = antes.valores.slice(-2);
      return `El bucle va desde ${codigo(mostrarValor(desde))} hasta antes de ${codigo(mostrarValor(hasta))}.`;
    }
    case 'devuelve':
      return `Vuelve de la función con ${encima(antes)}.`;
    case 'unaria':
    case 'campo':
    case 'literal-estructura':
    case 'con':
    case 'entero':
    case 'real':
    case 'texto':
    case 'bool':
    case 'identificador':
    case 'funcion-anonima':
    case 'bloque':
    case 'programa':
    case 'estructura':
    case 'funcion':
    case 'regla':
    case 'parametro':
    case 'campo-declarado':
    case 'inicializador':
    case 'tipo-con-nombre':
    case 'tipo-funcion':
      return `${trozo} vale ${encima(despues)}.`;
  }
}

function relatar(
  tarea: Tarea,
  antes: EstadoDeInterprete,
  despues: EstadoDeInterprete,
  preparado: ProgramaPreparado,
): string {
  const nodo = preparado.nodo(tarea.nodo);
  switch (tarea.hacer) {
    case 'entrar':
      return relatarEntrada(nodo, despues, preparado);
    case 'acabar':
      return relatarFinal(nodo, antes, despues, preparado);
    case 'vuelta': {
      const variable = nodo.clase === 'para' ? codigo(nodo.variable) : 'la variable';
      return tarea.actual < tarea.limite
        ? `Empieza una vuelta con ${variable} a ${codigo(tarea.actual.toString())}. Gasta una unidad de presupuesto.`
        : `Ya no quedan vueltas: ${codigo(tarea.actual.toString())} no es menor que ${codigo(tarea.limite.toString())}.`;
    }
    case 'cerrar': {
      const olvidadas = (antes.marcos.at(-1)?.variables ?? []).slice(tarea.variables);
      return olvidadas.length === 0
        ? 'Sale del bloque, que no había declarado nada.'
        : `Sale del bloque y olvida ${enumerar(olvidadas.map(({ simbolo }) => nombreDeVariable(preparado, simbolo)))}.`;
    }
    case 'volver':
      return 'La función ha llegado al final sin ningún `devuelve`: vuelve sin valor.';
  }
}

const nombreDeVariable = ({ comprobado }: ProgramaPreparado, simbolo: number): string =>
  codigo(buscar(comprobado.nombres.simbolos, simbolo).nombre);

function detallar(
  antes: EstadoDeInterprete,
  despues: EstadoDeInterprete,
  preparado: ProgramaPreparado,
): DetalleDeTarea {
  const tarea = antes.tareas.at(-1);
  if (tarea === undefined) throw new TypeError('No hay ninguna tarea que contar.');
  const nodo = preparado.nodo(tarea.nodo);
  return {
    hacer: tarea.hacer,
    nodo: nodo.id,
    tramo: nodo.tramo,
    trozo: citar(preparado.comprobado.texto, nodo.tramo),
    relato: relatar(tarea, antes, despues, preparado),
  };
}

/** Lo que suele ser demasiado largo para citarlo. */
const ENTERO: Readonly<Partial<Record<Nodo['clase'], string>>> = {
  bloque: 'el bloque',
  si: 'el `si`',
  para: 'el `para`',
};

/** Qué queda por hacer con un nodo, sin punto. */
function decirTarea(tarea: Tarea, preparado: ProgramaPreparado): string {
  const nodo = preparado.nodo(tarea.nodo);
  const trozo = ENTERO[nodo.clase] ?? trozoDeNodo(preparado, nodo);
  switch (tarea.hacer) {
    case 'entrar':
      return `Entrar en ${trozo}`;
    case 'acabar':
      return `Acabar ${trozo}`;
    case 'vuelta':
      return nodo.clase === 'para'
        ? `Otra vuelta de \`para\`, con ${codigo(nodo.variable)} a ${codigo(tarea.actual.toString())}`
        : 'Otra vuelta';
    case 'cerrar':
      return 'Salir del bloque';
    case 'volver':
      return `Volver de ${nombreDeFuncion(preparado, tarea.nodo)}`;
  }
}

// Las piezas

function haciaCeldas(valor: Valor): readonly RelacionViva[] {
  if (typeof valor !== 'object' || valor?.clase !== 'clausura') return [];
  return Array.from(new Set(valor.celdas), (numero) => ({
    tipo: 'apunta',
    hacia: `celda-${numero}`,
    explicacion: 'La función usa una variable de fuera, y está en esa celda.',
  }));
}

function examinarLlamada(
  { marcos }: EstadoDeInterprete,
  preparado: ProgramaPreparado,
  id: IdPieza,
  numero: number,
): PiezaViva | null {
  const marco = marcos[numero];
  if (marco === undefined) return null;
  const { funcion, variables, capturas } = marco;
  const espera = numero < marcos.length - 1;
  return pieza({
    id,
    nombre: funcion === null ? 'Fuera de las funciones' : `Llamada ${numero + 1}`,
    valor: nombreDeFuncion(preparado, funcion),
    explicacion: espera
      ? 'Está a medias, a la espera de la función que ha llamado. Sus variables siguen aquí.'
      : 'Es la que se está ejecutando. Solo ve sus variables y las que se trajo de fuera.',
    cifras: [{ nombre: 'variables', valor: String(variables.length), categoria: 'implementacion' }],
    partes: variables.map((_, lugar) => `variable-${numero}-${lugar}`),
    relaciones: [
      ...(espera
        ? [
            {
              tipo: 'espera' as const,
              hacia: `llamada-${numero + 1}`,
              explicacion: 'Ha llamado a esa función.',
            },
          ]
        : []),
      ...Array.from(new Set(capturas), (celda) => ({
        tipo: 'apunta' as const,
        hacia: `celda-${celda}`,
        explicacion: 'Ahí está una variable de fuera que usa esta función.',
      })),
    ],
  });
}

function examinarVariable(
  { celdas }: EstadoDeInterprete,
  preparado: ProgramaPreparado,
  id: IdPieza,
  padre: IdPieza,
  variable: Variable,
): PiezaViva {
  const { nombre, mutable } = buscar(preparado.comprobado.nombres.simbolos, variable.simbolo);
  const enCelda = 'celda' in variable;
  const valor = enCelda ? (celdas[variable.celda] ?? null) : variable.valor;
  return pieza({
    id,
    padre,
    nombre: `Variable ${codigo(nombre)}`,
    valor: codigo(mostrarValor(valor)),
    cifras: cifrasDeCampos(preparado, valor),
    explicacion: `${mutable ? 'Se declaró con `var` y puede cambiar.' : 'No cambia mientras exista.'}${
      enCelda ? ' Otra función también la usa, así que su valor está en una celda.' : ''
    }`,
    relaciones: enCelda
      ? [{ tipo: 'apunta', hacia: `celda-${variable.celda}`, explicacion: 'Ahí está su valor.' }]
      : haciaCeldas(valor),
  });
}

/** La llamada a la que pertenece lo que hay en un lugar de una de las dos listas. */
const duenoDe = (
  marcos: readonly MarcoDeInterprete[],
  lugar: number,
  debajo: 'tareasDebajo' | 'valoresDebajo',
): number =>
  Math.max(
    0,
    marcos.findLastIndex((marco) => marco[debajo] <= lugar),
  );

function examinar(estado: EstadoDeInterprete, preparado: ProgramaPreparado, id: IdPieza): PiezaViva | null {
  const { marcos, tareas, valores, celdas } = estado;
  const deLlamada = numeroDe(id, 'llamada');
  if (deLlamada !== null) return examinarLlamada(estado, preparado, id, deLlamada);
  const [, llamada = '', lugar = ''] = /^variable-(\d+)-(\d+)$/u.exec(id) ?? [];
  const variable = llamada === '' ? undefined : marcos[Number(llamada)]?.variables[Number(lugar)];
  if (variable !== undefined && id === `variable-${Number(llamada)}-${Number(lugar)}`) {
    return examinarVariable(estado, preparado, id, `llamada-${llamada}`, variable);
  }
  const deTarea = numeroDe(id, 'tarea');
  const tarea = deTarea === null ? undefined : tareas[deTarea];
  if (deTarea !== null && tarea !== undefined) {
    const nodo = preparado.nodo(tarea.nodo);
    const toca = deTarea === tareas.length - 1;
    return pieza({
      id,
      nombre: `Tarea ${deTarea + 1}: ${NOMBRE_DE_NODO[nodo.clase]}`,
      valor: decirTarea(tarea, preparado),
      explicacion: toca
        ? 'Es la siguiente que se hace.'
        : 'Se hará cuando terminen todas las que tiene encima. En un intérprete normal este recuerdo está en la pila de llamadas.',
      cifras: [{ nombre: 'línea', valor: String(nodo.tramo.inicio.linea), categoria: 'implementacion' }],
      relaciones: [
        {
          tipo: 'necesita',
          hacia: `llamada-${duenoDe(marcos, deTarea, 'tareasDebajo')}`,
          explicacion: 'Se hace con las variables de esa llamada.',
        },
      ],
    });
  }
  const deValor = numeroDe(id, 'valor');
  const valor = deValor === null ? undefined : valores[deValor];
  if (deValor !== null && valor !== undefined) {
    return pieza({
      id,
      nombre: `Valor calculado ${deValor + 1}`,
      valor: codigo(mostrarValor(valor)),
      cifras: cifrasDeCampos(preparado, valor),
      explicacion: 'Ya se sabe cuánto vale, y espera a que lo use la operación que lo pidió.',
      relaciones: haciaCeldas(valor),
    });
  }
  const deCelda = numeroDe(id, 'celda');
  const guardado = deCelda === null ? undefined : celdas[deCelda];
  if (deCelda === null || guardado === undefined) return null;
  return pieza({
    id,
    nombre: `Celda ${deCelda + 1}`,
    valor: codigo(mostrarValor(guardado)),
    explicacion:
      'Guarda una variable que usan varias funciones. Así sigue viva aunque termine la llamada que la declaró.',
    relaciones: haciaCeldas(guardado).filter(({ hacia }) => hacia !== id),
  });
}

/** El intérprete de árbol, con sus tareas pendientes y sus variables a la vista. */
export const motorDeInterprete: MotorDeEjecucion<EstadoDeInterprete, DetalleDeTarea> = motorDeEjecucion({
  id: 'ins-interprete-de-l',
  nucleo: nucleoDeInterprete,
  hondura: ({ marcos }) => marcos.length,
  sitio: ({ tareas }, preparado) => {
    const tarea = tareas.at(-1);
    // Cerrar un bloque o volver no es de ninguna línea en concreto.
    if (tarea === undefined || tarea.hacer === 'cerrar' || tarea.hacer === 'volver') return null;
    const { linea, columna } = preparado.nodo(tarea.nodo).tramo.inicio;
    return { linea, columna };
  },
  compartidas: ({ celdas }) => celdas,
  detallar,
  anunciar: ({ tareas }, preparado) => {
    const tarea = tareas.at(-1);
    return tarea === undefined ? 'Terminar' : decirTarea(tarea, preparado);
  },
  narrar: ({ relato }) => ({ texto: relato }),
  piezas: ({ marcos, tareas, valores, celdas }) => [
    ...marcos.map((_, numero) => `llamada-${numero}`),
    ...tareas.map((_, numero) => `tarea-${numero}`),
    ...valores.map((_, numero) => `valor-${numero}`),
    ...celdas.map((_, numero) => `celda-${numero}`),
  ],
  examinar,
  invariantes: [
    {
      nombre: 'cada variable compartida tiene su celda',
      seCumple: ({ marcos, celdas }) =>
        marcos.every(({ variables, capturas }) =>
          [...variables.flatMap((v) => ('celda' in v ? [v.celda] : [])), ...capturas].every(
            (celda) => celda >= 0 && celda < celdas.length,
          ),
        ),
    },
    {
      nombre: 'una llamada no toca las tareas ni los valores de quien la ha hecho',
      seCumple: ({ marcos, tareas, valores }) =>
        marcos.every(
          ({ tareasDebajo, valoresDebajo }, i) =>
            tareasDebajo <= tareas.length &&
            valoresDebajo <= valores.length &&
            tareasDebajo >= (marcos[i - 1]?.tareasDebajo ?? 0) &&
            valoresDebajo >= (marcos[i - 1]?.valoresDebajo ?? 0),
        ),
    },
  ],
});
