/**
 * El analizador sintáctico paso a paso, en dos instrumentos con las mismas piezas: el descenso recursivo de un
 * programa entero (`ins-descenso-recursivo-de-l`) y el método de Pratt con una sola expresión y una tabla de
 * fuerzas que se puede cambiar (`ins-pratt-de-l`).
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { Invariante, Narracion, PiezaViva, RelacionViva } from '../laboratorios/nucleo/motor.ts';
import { enOrden, sinRebotes } from './analisis.ts';
import { NOMBRE_DE_NODO, type NodoPlano } from './arbol.ts';
import { codigo, type ErrorDeL } from './errores.ts';
import { decirFicha } from './fichas.ts';
import { motorDeGuion, numeroDe, pieza, type Etapa, type MotorDeGuion } from './guion.ts';
import { partirEnFichas, type ResultadoLexico } from './lexico.ts';
import { examinarError, idsDeErrores } from './piezas-de-error.ts';
import { decirPosicion, type Tramo } from './posicion.ts';
import { FUERZAS_DE_L, type TablaDeFuerzas } from './pratt.ts';
import {
  analizarExpresion,
  analizarSintaxis,
  type OpcionesDeSintaxis,
  type ReglaSintactica,
  type SucesoSintactico,
} from './sintactico.ts';

/** Un suceso del analizador con la ficha que tenía delante, para poder contarlo. */
export type SucesoDeLectura = SucesoSintactico & { readonly viene: string };

export interface ReglaAbierta {
  /** Cuántas reglas se habían abierto antes que esta. */
  readonly numero: number;
  readonly regla: ReglaSintactica;
  /** La ficha con la que empezó. */
  readonly desde: number;
  readonly minimo: number | null;
}

export interface Comparacion {
  readonly operador: string;
  readonly fuerza: number;
  readonly minimo: number;
  readonly entra: boolean;
}

export interface VistaDeLectura {
  readonly texto: string;
  readonly fichas: readonly { readonly escrita: string; readonly tramo: Tramo }[];
  /** La ficha que está mirando. */
  readonly lugar: number;
  /** Las reglas en las que está metido, de fuera adentro: es la pila de llamadas del analizador. */
  readonly pila: readonly ReglaAbierta[];
  readonly abiertasEnTotal: number;
  /** En el orden en que se han hecho: los hijos, antes que su padre. */
  readonly nodos: readonly NodoPlano[];
  /** Los nodos que todavía no cuelgan de ninguno. */
  readonly sueltos: readonly number[];
  readonly comparacion: Comparacion | null;
  readonly errores: readonly ErrorDeL[];
}

/** Cómo se llama en una frase lo que lee cada regla. */
export const LO_QUE_LEE: Readonly<Record<ReglaSintactica, string>> = {
  programa: 'el programa',
  estructura: 'una estructura',
  funcion: 'una función',
  regla: 'una regla',
  firma: 'los parámetros y el resultado',
  tipo: 'un tipo',
  bloque: 'un bloque',
  ligadura: 'una declaración',
  asignacion: 'una asignación',
  si: 'un `si`',
  para: 'un `para`',
  devuelve: 'un `devuelve`',
  'expresion-suelta': 'una sentencia que es solo una expresión',
  expresion: 'una expresión',
  inicializadores: 'los campos de una estructura',
};

function aplicar(vista: VistaDeLectura, suceso: SucesoDeLectura): VistaDeLectura {
  const { pila, abiertasEnTotal, nodos, sueltos, errores } = vista;
  switch (suceso.tipo) {
    case 'abre': {
      const { regla, ficha: desde, minimo } = suceso;
      const abierta = { numero: abiertasEnTotal, regla, desde, minimo };
      return { ...vista, pila: [...pila, abierta], abiertasEnTotal: abiertasEnTotal + 1, lugar: desde };
    }
    case 'cierra':
      return { ...vista, pila: pila.slice(0, -1), lugar: suceso.ficha };
    case 'toma':
    case 'salta':
      return { ...vista, lugar: suceso.ficha + 1, comparacion: null };
    case 'compara': {
      const { operador, fuerza, minimo, entra } = suceso;
      return { ...vista, comparacion: { operador, fuerza, minimo, entra } };
    }
    case 'nodo': {
      const { nodo } = suceso;
      const hijos = new Set(nodo.hijos.map((hijo) => hijo.nodo));
      return {
        ...vista,
        nodos: [...nodos, nodo],
        sueltos: [...sueltos.filter((suelto) => !hijos.has(suelto)), nodo.id],
      };
    }
    case 'error':
      return { ...vista, errores: enOrden([...errores, suceso.error]) };
  }
}

function contar(suceso: SucesoDeLectura): string {
  switch (suceso.tipo) {
    case 'abre': {
      const { regla, minimo, viene } = suceso;
      const entra = `Mira ${viene} y entra a leer ${LO_QUE_LEE[regla]}.`;
      return minimo === null || minimo === 0
        ? entra
        : `${entra} Solo se quedará con operadores de fuerza ${minimo} o más.`;
    }
    case 'cierra':
      return `Termina de leer ${LO_QUE_LEE[suceso.regla]}.`;
    case 'toma':
      return `Toma ${suceso.viene}.`;
    case 'salta':
      return `Salta ${suceso.viene} en busca de un sitio desde el que seguir.`;
    case 'compara': {
      const { operador, fuerza, minimo, entra } = suceso;
      return entra
        ? `${codigo(operador)} atrae con fuerza ${fuerza} y aquí basta con ${minimo}: esta expresión se lo queda.`
        : `${codigo(operador)} atrae con fuerza ${fuerza} y aquí hacen falta ${minimo}: esta expresión acaba, y el operador será de otra más de fuera.`;
    }
    case 'nodo': {
      const { clase, rotulo, hijos } = suceso.nodo;
      const cuelgan =
        hijos.length === 0 ? '' : hijos.length === 1 ? ', con un hijo' : `, con ${hijos.length} hijos`;
      return `Hace un nodo del árbol: ${NOMBRE_DE_NODO[clase]} ${codigo(rotulo)}${cuelgan}.`;
    }
    case 'error':
      return suceso.error.mensaje;
  }
}

function anunciar(suceso: SucesoDeLectura): string {
  switch (suceso.tipo) {
    case 'abre':
      return `Entrar a leer ${LO_QUE_LEE[suceso.regla]}`;
    case 'cierra':
      return `Acabar de leer ${LO_QUE_LEE[suceso.regla]}`;
    case 'toma':
      return `Tomar ${suceso.viene}`;
    case 'salta':
      return `Saltar ${suceso.viene}`;
    case 'compara':
      return `Comparar la fuerza de ${codigo(suceso.operador)} con la que hace falta`;
    case 'nodo':
      return `Hacer el nodo ${codigo(suceso.nodo.rotulo)}`;
    case 'error':
      return 'Avisar de un error';
  }
}

const padreDe = ({ nodos }: VistaDeLectura, id: number): NodoPlano | undefined =>
  nodos.find(({ hijos }) => hijos.some(({ nodo }) => nodo === id));

function examinarNodo(vista: VistaDeLectura, id: IdPieza, numero: number): PiezaViva | null {
  const nodo = vista.nodos.find((otro) => otro.id === numero);
  if (nodo === undefined) return null;
  const padre = padreDe(vista, numero);
  const papel = padre?.hijos.find((hijo) => hijo.nodo === numero)?.papel;
  return pieza({
    id,
    padre: padre === undefined ? null : `nodo-${padre.id}`,
    nombre: NOMBRE_DE_NODO[nodo.clase],
    valor: codigo(nodo.rotulo),
    explicacion:
      papel === undefined
        ? 'Todavía no cuelga de ningún otro nodo.'
        : `En el nodo que lo contiene hace de «${papel}».`,
    cifras: [{ nombre: 'empieza en', valor: decirPosicion(nodo.tramo.inicio), categoria: 'implementacion' }],
    partes: nodo.hijos.map((hijo) => `nodo-${hijo.nodo}`),
  });
}

function examinarRegla(vista: VistaDeLectura, id: IdPieza, numero: number): PiezaViva | null {
  const lugar = vista.pila.findIndex((abierta) => abierta.numero === numero);
  const abierta = vista.pila[lugar];
  if (abierta === undefined) return null;
  const { regla, desde, minimo } = abierta;
  const dentro = vista.pila[lugar + 1];
  const espera: readonly RelacionViva[] =
    dentro === undefined
      ? []
      : [{ tipo: 'espera', hacia: `regla-${dentro.numero}`, explicacion: 'No sigue hasta que esa termine.' }];
  return pieza({
    id,
    padre: 'pila',
    nombre: `Regla ${codigo(regla)}`,
    valor: `desde ${vista.fichas[desde]?.escrita ?? ''}`,
    explicacion: `Está leyendo ${LO_QUE_LEE[regla]}.${
      dentro === undefined ? ' Es la que trabaja ahora.' : ''
    }`,
    cifras:
      minimo === null
        ? []
        : [{ nombre: 'fuerza mínima', valor: String(minimo), categoria: 'implementacion' }],
    relaciones: espera,
  });
}

function examinarFicha(vista: VistaDeLectura, id: IdPieza, numero: number): PiezaViva | null {
  const ficha = vista.fichas[numero];
  if (ficha === undefined) return null;
  const { lugar, comparacion, nodos } = vista;
  const hoja = nodos.find(
    ({ tramo, hijos }) => hijos.length === 0 && tramo.inicio.indice === ficha.tramo.inicio.indice,
  );
  const comparada =
    numero === lugar && comparacion !== null
      ? [
          { nombre: 'fuerza', valor: String(comparacion.fuerza), categoria: 'implementacion' as const },
          { nombre: 'hacen falta', valor: String(comparacion.minimo), categoria: 'implementacion' as const },
        ]
      : [];
  return pieza({
    id,
    nombre: `Ficha ${numero + 1}`,
    valor: ficha.escrita,
    explicacion:
      numero < lugar ? 'Ya está leída.' : numero === lugar ? 'Es la que está mirando.' : 'Queda por leer.',
    cifras: comparada,
    relaciones:
      hoja === undefined
        ? []
        : [
            {
              tipo: 'transforma',
              hacia: `nodo-${hoja.id}`,
              explicacion: 'La hoja del árbol que sale de ella.',
            },
          ],
  });
}

function examinar(vista: VistaDeLectura, id: IdPieza): PiezaViva | null {
  if (id === 'pila') {
    const { pila } = vista;
    return pieza({
      id,
      nombre: 'Reglas abiertas',
      valor: String(pila.length),
      explicacion:
        'Cada regla de la gramática es una función del analizador. Las que están abiertas forman su pila de llamadas.',
      partes: pila.map(({ numero }) => `regla-${numero}`),
    });
  }
  const nodo = numeroDe(id, 'nodo');
  if (nodo !== null) return examinarNodo(vista, id, nodo);
  const regla = numeroDe(id, 'regla');
  if (regla !== null) return examinarRegla(vista, id, regla);
  const ficha = numeroDe(id, 'ficha');
  if (ficha !== null) return examinarFicha(vista, id, ficha);
  return examinarError(vista.errores, id);
}

const INVARIANTES: readonly Invariante<VistaDeLectura>[] = [
  {
    nombre: 'cada nodo se hace después que sus hijos',
    seCumple: ({ nodos }) => {
      const lugares = new Map(nodos.map(({ id }, lugar) => [id, lugar]));
      return nodos.every(({ hijos }, lugar) =>
        hijos.every(({ nodo }) => (lugares.get(nodo) ?? Infinity) < lugar),
      );
    },
  },
  {
    nombre: 'los nodos sueltos son los que no tienen padre',
    seCumple: (vista) => {
      const colgados = new Set(vista.nodos.flatMap(({ hijos }) => hijos.map(({ nodo }) => nodo)));
      const sinPadre = vista.nodos.filter(({ id }) => !colgados.has(id));
      const sueltos = new Set(vista.sueltos);
      return sinPadre.length === sueltos.size && sinPadre.every(({ id }) => sueltos.has(id));
    },
  },
  {
    nombre: 'las reglas abiertas no empiezan después de donde se está leyendo',
    seCumple: ({ pila, lugar }) => pila.every(({ desde }) => desde <= lugar),
  },
];

type Lector = (
  lexico: ResultadoLexico,
  opciones: OpcionesDeSintaxis,
) => { readonly errores: readonly ErrorDeL[] };

function leer(
  fuente: string,
  lector: Lector,
  fuerzas: TablaDeFuerzas,
): ReturnType<EtapaDeLectura['preparar']> {
  const lexico = partirEnFichas(fuente);
  const { texto, fichas } = lexico;
  const sucesos: SucesoDeLectura[] = [];
  const { errores } = lector(lexico, {
    fuerzas,
    alSuceder: (suceso) => {
      sucesos.push({ ...suceso, viene: decirFicha(fichas[suceso.ficha] ?? fichas[0]) });
    },
  });
  // Los rebotes de un error de léxico no se enseñan, y así la lista es la misma que da `analizar`.
  const ciertos = new Set(sinRebotes(lexico, errores));
  const guion = sucesos.filter((suceso) => suceso.tipo !== 'error' || ciertos.has(suceso.error));
  const vista: VistaDeLectura = {
    texto,
    fichas: fichas.map((ficha) => ({ escrita: decirFicha(ficha), tramo: ficha.tramo })),
    lugar: 0,
    pila: [],
    abiertasEnTotal: 0,
    nodos: [],
    sueltos: [],
    comparacion: null,
    errores: lexico.errores,
  };
  return { guion, vista };
}

type EtapaDeLectura = Etapa<{ readonly fuente: string }, VistaDeLectura, SucesoDeLectura>;

const COMUN: Omit<EtapaDeLectura, 'id' | 'preparar'> = {
  aplicar,
  nivel: ({ tipo }) => (tipo === 'abre' ? 1 : tipo === 'cierra' ? -1 : 0),
  abierto: ({ pila }) => {
    const ultima = pila.at(-1);
    return ultima === undefined ? null : LO_QUE_LEE[ultima.regla];
  },
  anunciar,
  narrar: (suceso): Narracion => ({ texto: contar(suceso) }),
  piezas: ({ fichas, sueltos, errores }) => [
    'pila',
    ...fichas.map((_, i) => `ficha-${i}`),
    ...sueltos.map((id) => `nodo-${id}`),
    ...idsDeErrores(errores),
  ],
  examinar,
  invariantes: INVARIANTES,
};

export const motorDescensoRecursivo: MotorDeGuion<
  { readonly fuente: string },
  VistaDeLectura,
  SucesoDeLectura
> = motorDeGuion({
  ...COMUN,
  id: 'ins-descenso-recursivo-de-l',
  preparar: ({ fuente }: { readonly fuente: string }) => leer(fuente, analizarSintaxis, FUERZAS_DE_L),
  // De un programa entero solo se enseña la ficha que toca. Las demás están en el nodo que las ha usado.
  piezas: ({ lugar, sueltos, errores }) => [
    'pila',
    `ficha-${lugar}`,
    ...sueltos.map((id) => `nodo-${id}`),
    ...idsDeErrores(errores),
  ],
  examinar: (vista, id) => {
    const ficha = numeroDe(id, 'ficha');
    return ficha !== null && ficha !== vista.lugar ? null : examinar(vista, id);
  },
});

export interface ConfiguracionDePratt {
  /** Una expresión de L. */
  readonly fuente: string;
  /** Por omisión, las de L. */
  readonly fuerzas?: TablaDeFuerzas;
}

export const motorPratt: MotorDeGuion<ConfiguracionDePratt, VistaDeLectura, SucesoDeLectura> = motorDeGuion({
  ...COMUN,
  id: 'ins-pratt-de-l',
  preparar: ({ fuente, fuerzas = FUERZAS_DE_L }: ConfiguracionDePratt) =>
    leer(fuente, analizarExpresion, fuerzas),
});
