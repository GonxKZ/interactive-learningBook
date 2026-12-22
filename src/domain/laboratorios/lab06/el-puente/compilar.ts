/** Lo que hace `javac` con las clases y las líneas de la mesa. */
import {
  borrar,
  compilar,
  descriptorDe,
  encaja,
  escribirTipo,
  linajeDe,
  sustituir,
} from '../comun/genericos-java.ts';
import type {
  ClaseCompilada,
  ClaseGenerica,
  MetodoCompilado,
  Puente,
  TipoGenerico,
} from '../comun/genericos-java.ts';
import { escribirLinea } from './nombres.ts';
import { COMPARABLE, NOMBRES_DE_PROGRAMA, programaDe, VALORES } from './programas.ts';
import type { NombreDePrograma } from './programas.ts';
import type { Configuracion, Linea } from './tipos.ts';

const COMPILADAS: ReadonlyMap<NombreDePrograma, readonly ClaseCompilada[]> = new Map(
  NOMBRES_DE_PROGRAMA.map((nombre) => [nombre, compilar(programaDe(nombre).clases)]),
);

/** Las clases compiladas, con sus puentes si los hay. */
export const clasesDe = ({
  programa,
  puentes,
}: Pick<Configuracion, 'programa' | 'puentes'>): readonly ClaseCompilada[] =>
  (COMPILADAS.get(programa) ?? []).map((una) => (puentes ? una : { ...una, puentes: [] }));

export type PasoDeCompilar = { readonly clase: ClaseGenerica } & (
  | { readonly que: 'metodo'; readonly metodo: MetodoCompilado }
  | { readonly que: 'puente'; readonly puente: Puente }
);

/** Un paso por método y otro por puente. `Comparable` ya viene compilada con Java. */
export const pasosDeCompilar = (configuracion: Configuracion): readonly PasoDeCompilar[] =>
  clasesDe(configuracion).flatMap(({ nombre, metodos, puentes }) => {
    const clase = programaDe(configuracion.programa).clases.find((una) => una.nombre === nombre);
    if (clase === undefined || clase === COMPARABLE) return [];
    return [
      ...metodos.map((metodo) => ({ clase, que: 'metodo', metodo }) as const),
      ...puentes.map((puente) => ({ clase, que: 'puente', puente }) as const),
    ];
  });

export interface LlamadaCompilada {
  readonly escrita: string;
  readonly metodo: Linea['metodo'];
  readonly instruccion: string;
  readonly descriptor: string;
  /** A qué clase se comprueba que pertenece lo que vuelve; nulo si no hace falta. */
  readonly alVolver: string | null;
  /** Si `javac` ha avisado de que no puede comprobar el argumento. */
  readonly sinComprobar: boolean;
}

export type LineaCompilada =
  | { readonly compila: true; readonly llamada: LlamadaCompilada }
  | { readonly compila: false; readonly escrita: string; readonly error: string };

const esCrudo = (tipo: TipoGenerico, { variables }: ClaseGenerica): boolean =>
  'clase' in tipo && tipo.argumentos.length === 0 && variables.length > 0;

/** Compila una línea mirando solo el tipo de la variable. Nulo si el programa no tiene esa variable. */
export function compilarLinea(programa: NombreDePrograma, linea: Linea): LineaCompilada | null {
  const { clases, vistas } = programaDe(programa);
  const tipo = vistas[linea.como];
  if (tipo === null || !('clase' in tipo)) return null;
  const declarada = clases.find(({ nombre }) => nombre === tipo.clase);
  if (declarada === undefined) return null;
  const cruda = esCrudo(tipo, declarada);
  const argumentos = new Map(
    declarada.variables.flatMap(({ nombre }, cual) => {
      const valor = tipo.argumentos[cual];
      return valor === undefined ? [] : [[nombre, valor] as const];
    }),
  );
  const encontrado = linajeDe(clases, declarada)
    .flatMap(({ clase, entorno }) => clase.metodos.map((metodo) => ({ clase, entorno, metodo })))
    .find(({ metodo }) => metodo.nombre === linea.metodo);
  if (encontrado === undefined) {
    return { compila: false, escrita: escribirLinea(programa, linea, null), error: 'cannot find symbol' };
  }

  const { clase, entorno, metodo } = encontrado;
  const borrado = (uno: TipoGenerico): TipoGenerico => borrar(uno, clase.variables);
  const visto = (uno: TipoGenerico): TipoGenerico =>
    cruda ? borrado(uno) : sustituir(sustituir(uno, entorno), argumentos);
  const devuelve = visto(metodo.devuelve);
  const escrita = escribirLinea(programa, linea, linea.metodo === 'dame' ? devuelve : null);

  if (linea.metodo !== 'dame') {
    const valor = VALORES[linea.argumento];
    const [pide] = metodo.parametros.map(visto);
    const sirve =
      pide !== undefined &&
      (cruda ? encaja(clases, borrado(valor.tipo), pide) : escribirTipo(valor.tipo) === escribirTipo(pide));
    if (!sirve) {
      const error = `incompatible types: ${valor.enElError} cannot be converted to ${escribirTipo(pide ?? valor.tipo)}`;
      return { compila: false, escrita, error };
    }
  }
  const descriptor = descriptorDe(metodo, clase.variables);
  return {
    compila: true,
    llamada: {
      escrita,
      metodo: linea.metodo,
      instruccion: `${declarada.esInterfaz ? 'invokeinterface' : 'invokevirtual'} ${declarada.nombre}.${metodo.nombre}:${descriptor}`,
      descriptor,
      alVolver: encaja(clases, borrado(metodo.devuelve), borrado(devuelve))
        ? null
        : escribirTipo(borrado(devuelve)),
      sinComprobar: cruda && linea.metodo !== 'dame',
    },
  };
}
