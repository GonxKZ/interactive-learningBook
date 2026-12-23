/**
 * El programa a un lado y, al otro, la vida de cada trozo, del renglón que lo pide al que lo libera. Las dos cosas van
 * por las mismas filas: lo que toca un trozo está a la altura de su barra.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { aplicar, compilar, empezar } from '#dominio/instrumentos/ins-quien-libera/maquina.ts';
import type { Configuracion, Estado, Suceso } from '#dominio/instrumentos/ins-quien-libera/maquina.ts';
import { renglones } from '#dominio/instrumentos/ins-quien-libera/piezas.ts';
import { idDeTrozo, idDeVariable } from '#dominio/instrumentos/ins-quien-libera/textos.ts';

/** Un paso ya dado: en qué fila estaba y qué ha hecho. */
export interface Dado {
  readonly fila: number;
  readonly suceso: Suceso;
}

export interface Etiqueta {
  readonly id: IdPieza;
  readonly nombre: string;
  readonly fila: number;
}

export interface Vida {
  readonly id: IdPieza;
  readonly nombre: string;
  readonly columna: number;
  readonly desde: number;
  /** La fila en la que se libera o, si sigue vivo, la última a la que ha llegado el programa. */
  readonly hasta: number;
  readonly liberado: boolean;
  /** El programa ha acabado sin liberarlo. */
  readonly perdido: boolean;
  /** Las variables que guardan su dirección, cada una donde se declara. */
  readonly etiquetas: readonly Etiqueta[];
  /** Los renglones que lo han usado y lo han devuelto como estaba. */
  readonly prestado: readonly number[];
  /** Hasta dónde sigue escrita su dirección en alguna variable, cuando ya no sirve. */
  readonly colgandoHasta: number | null;
  /** Donde algo ha intentado usarlo o liberarlo después. */
  readonly tropiezo: number | null;
}

export interface Dibujado {
  readonly dados: readonly Dado[];
  /** La fila del último paso dado, o `null` si no se ha dado ninguno. */
  readonly ultima: number | null;
  readonly siguiente: number | null;
  /** La fila de la llave que cierra el programa. */
  readonly cierre: number;
  readonly columnas: number;
  readonly vidas: readonly Vida[];
}

/** En qué fila cae cada paso del programa, contando desde 1. */
function filasDe(configuracion: Configuracion): ReadonlyMap<number, number> {
  return new Map(
    renglones(configuracion).flatMap(({ pasos }, i) => pasos.map((paso): [number, number] => [paso, i + 1])),
  );
}

/** Lo que se ha ejecutado hasta aquí. El programa no elige nada, así que se puede volver a contar. */
export function losDados({ configuracion, ahora, fin }: Estado): readonly Dado[] {
  const filas = filasDe(configuracion);
  const cierre = renglones(configuracion).length + 1;
  const dados: Dado[] = [];
  for (let estado = empezar(configuracion); estado.fin === null;) {
    if (estado.ahora === ahora && fin === null) break;
    const { estado: despues, sucesos } = aplicar(estado, { tipo: 'seguir' });
    dados.push({ fila: filas.get(estado.ahora) ?? cierre, suceso: sucesos[0] });
    estado = despues;
  }
  return dados;
}

export function dibujar(estado: Estado): Dibujado {
  const { configuracion, variables, trozos, fin, ahora } = estado;
  const dados = losDados(estado);
  const cierre = renglones(configuracion).length + 1;
  const ultima = dados.at(-1)?.fila ?? null;
  const filaDe = (cumple: (suceso: Suceso) => boolean): number | null =>
    dados.find(({ suceso }) => cumple(suceso))?.fila ?? null;
  const declarada = (nombre: string): number =>
    filaDe((uno) => (uno.tipo === 'crea' || uno.tipo === 'copia') && uno.variable === nombre) ?? 1;
  return {
    dados,
    ultima,
    siguiente: fin === null ? (filasDe(configuracion).get(ahora) ?? cierre) : null,
    cierre,
    columnas: compilar(configuracion).filter(({ hace }) => hace === 'crear').length,
    vidas: trozos.map(({ nombre, liberado }, columna): Vida => {
      const final = filaDe((uno) => (uno.tipo === 'libera' || uno.tipo === 'guarda') && uno.trozo === nombre);
      const llega = ultima ?? 1;
      return {
        id: idDeTrozo(nombre),
        nombre,
        columna: columna + 1,
        desde: declarada(nombre),
        hasta: final ?? llega,
        liberado,
        perdido: fin?.como === 'fuga' && fin.trozos.includes(nombre),
        etiquetas: variables
          .filter(({ trozo }) => trozo === nombre)
          .map((una) => ({ id: idDeVariable(una.nombre), nombre: una.nombre, fila: declarada(una.nombre) })),
        prestado: dados.flatMap(({ fila, suceso }) =>
          suceso.tipo === 'usa' && suceso.trozo === nombre ? [fila] : [],
        ),
        colgandoHasta: final !== null && llega > final ? llega : null,
        tropiezo: fin !== null && 'trozo' in fin && fin.trozo === nombre ? ultima : null,
      };
    }),
  };
}
