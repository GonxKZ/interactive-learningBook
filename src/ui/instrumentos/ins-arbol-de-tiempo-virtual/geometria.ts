/**
 * Por dónde pasa cada tarea mientras se da un paso. Sale del árbol y entra en el procesador; las que quedan se
 * recolocan; corre y su reloj avanza; vuelve a entrar por donde le toca y el árbol gira lo que haga falta.
 */
import {
  avanzar,
  iniciar,
  listas,
  medio,
  PESO_DE_CERO,
  siguiente,
} from '#dominio/instrumentos/ins-arbol-de-tiempo-virtual/maquina.ts';
import type {
  Configuracion,
  Estado,
  Suceso,
  Tarea,
} from '#dominio/instrumentos/ins-arbol-de-tiempo-virtual/maquina.ts';
import { enOrden } from '#dominio/instrumentos/ins-arbol-de-tiempo-virtual/arbol.ts';
import type { Arbol, Retoque } from '#dominio/instrumentos/ins-arbol-de-tiempo-virtual/arbol.ts';
import { escalaEntera, escalaPara } from '../linea-de-tiempo/tiempo.ts';
import type { Escala, Trecho } from '../linea-de-tiempo/tiempo.ts';

/* — A qué escala va el tiempo ——————————————————————————————————————————————— */

const EN_MS = 1000;

/** Lo más lejos que llega algo en la línea del tiempo virtual, en milisegundos. */
export const loMasLejos = ({ tareas, reglas }: Estado): number =>
  Math.max(0, ...tareas.map(({ virtual, plazo }) => (reglas.reparto === 'cfs' ? virtual : plazo))) / EN_MS;

export interface Escalas {
  /** La del procesador, igual para las dos historias. */
  readonly real: Escala;
  /** La de los relojes de cada historia. */
  readonly virtuales: readonly Escala[];
}

/** Los trozos del procesador, en milisegundos. */
export const trozosDe = ({ ratos }: Pick<Estado, 'ratos'>): readonly Trecho[] =>
  ratos.map(({ desde, hasta }) => ({ desde: desde / EN_MS, hasta: hasta / EN_MS }));

/** Los momentos por los que pasa una historia si nadie toca nada. */
function correr(configuracion: Configuracion, pasos: number): readonly Estado[] {
  const momentos = [iniciar(configuracion)];
  for (let paso = 0; paso < pasos; paso += 1) {
    const ultimo = momentos.at(-1);
    const accion = ultimo === undefined ? null : siguiente(ultimo);
    if (ultimo === undefined || accion === null) break;
    momentos.push(avanzar(ultimo, accion).estado);
  }
  return momentos;
}

/** Cuántas veces más larga que la otra puede ser una historia sin que la corta se quede en nada. */
const COMPARABLES = 4;

export function escalasDe(historias: readonly Configuracion[], pasos: number): Escalas {
  const corridas = historias.map((una) => correr(una, pasos));
  const lejos = corridas.map((momentos) => Math.max(...momentos.map(loMasLejos)));
  const juntas = Math.max(...lejos) <= COMPARABLES * Math.min(...lejos);
  return {
    real: escalaPara(
      corridas.flat().map((estado) => ({ trozos: trozosDe(estado), hasta: estado.ahora / EN_MS })),
    ),
    virtuales: lejos.map((suyo) => escalaEntera(juntas ? Math.max(...lejos) : suyo)),
  };
}

/**
 * La del procesador en este momento. Al cambiar un nice pueden salir trozos más cortos que los previstos: entonces el papel
 * se estira hasta que en ellos también quepa un dedo.
 */
export function escalaDeAhora(estado: Pick<Estado, 'ratos'>, prevista: Escala): Escala {
  const trozos = trozosDe(estado);
  const hastaCadaUno = trozos.map(({ hasta }, lugar) => ({ trozos: trozos.slice(0, lugar + 1), hasta }));
  const historias = [{ trozos: [], hasta: prevista.ventana }, ...hastaCadaUno];
  const { minima, salto } = escalaPara(historias, prevista.minima);
  return { ...prevista, minima, salto };
}

const RAYAS = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000] as const;

/**
 * Cada cuántos milisegundos de procesador lleva una raya la barra de un reloj. Las de la que más pesa son las más juntas,
 * y también se tienen que poder contar.
 */
export function cadaCuantos(ventana: number, tareas: readonly Pick<Tarea, 'peso'>[]): number {
  const pesada = Math.max(PESO_DE_CERO, ...tareas.map(({ peso }) => peso));
  return RAYAS.find((ms) => (ms * PESO_DE_CERO) / pesada >= ventana / 55) ?? 1000;
}

/* — El árbol en el papel ———————————————————————————————————————————————————— */

/** Lo que hay como poco entre una y la siguiente, en partes de la línea del tiempo. */
const SEPARACION = 0.085;

/**
 * Cada una donde marca su reloj, y si no hay sitio, lo más cerca que se pueda sin perder el orden. Las que se molestan
 * se reparten alrededor de su media.
 */
export function separar(metas: readonly number[], minima = SEPARACION): readonly number[] {
  const cuantas = metas.length;
  const hueco = cuantas < 2 ? 0 : Math.min(minima, 1 / (cuantas - 1));
  const grupos: { suma: number; cuantas: number }[] = [];
  const media = (grupo: { readonly suma: number; readonly cuantas: number }): number =>
    grupo.suma / grupo.cuantas;
  for (const [lugar, meta] of metas.entries()) {
    let grupo = { suma: meta - lugar * hueco, cuantas: 1 };
    for (
      let previo = grupos.at(-1);
      previo !== undefined && media(previo) > media(grupo);
      previo = grupos.at(-1)
    ) {
      grupo = { suma: grupo.suma + previo.suma, cuantas: grupo.cuantas + previo.cuantas };
      grupos.pop();
    }
    grupos.push(grupo);
  }
  const tope = 1 - hueco * Math.max(0, cuantas - 1);
  return grupos
    .flatMap((grupo) =>
      Array.from({ length: grupo.cuantas }, () => Math.min(tope, Math.max(0, media(grupo)))),
    )
    .map((sitio, lugar) => sitio + lugar * hueco);
}

/** Dónde está una tarea en un momento: en el árbol, corriendo o dormida en su carril. */
export interface Sitio {
  readonly donde: 'arbol' | 'procesador' | 'duerme';
  /** En qué parte de la línea del tiempo virtual. */
  readonly tiempo: number;
  /** El piso del árbol, desde arriba. */
  readonly piso: number;
  readonly rojo: boolean;
  readonly padre: string | null;
}
export type Sitios = ReadonlyMap<string, Sitio>;

function pisosDe(
  arbol: Arbol<string>,
  piso = 0,
  padre: string | null = null,
): readonly (readonly [string, Pick<Sitio, 'piso' | 'padre'>])[] {
  if (arbol === null) return [];
  return [
    [arbol.valor, { piso, padre }],
    ...pisosDe(arbol.izquierdo, piso + 1, arbol.valor),
    ...pisosDe(arbol.derecho, piso + 1, arbol.valor),
  ];
}

/** Los nodos de un árbol, colocados sobre una línea de tiempo de tantos milisegundos. */
export function colocar(arbol: Arbol<string>, ventana: number): Sitios {
  const nodos = enOrden(arbol);
  const tiempos = separar(nodos.map(({ clave }) => clave / EN_MS / ventana));
  const pisos = new Map(pisosDe(arbol));
  return new Map(
    nodos.map(({ valor, rojo }, lugar) => [
      valor,
      {
        donde: 'arbol' as const,
        tiempo: tiempos[lugar] ?? 0,
        rojo,
        ...(pisos.get(valor) ?? { piso: 0, padre: null }),
      },
    ]),
  );
}

/* — Los momentos de un paso ————————————————————————————————————————————————— */

/** En qué parte del paso acaba de salir la que va a correr, cuándo empieza a volver y cuándo está dentro. */
export const SALE = 0.14;
export const CORRE_HASTA = 0.6;
const SE_CIERRA = 0.36;

export interface Momento {
  readonly parte: number;
  readonly sitios: Sitios;
}

const fuera = (tarea: Tarea, donde: 'procesador' | 'duerme', ventana: number): Sitio => ({
  donde,
  tiempo: Math.min(1, tarea.virtual / EN_MS / ventana),
  piso: 0,
  rojo: false,
  padre: null,
});

/** Los momentos en los que algo cambia de sitio, del principio al final del paso. Entre uno y otro se va en línea recta. */
export function momentosDe(
  estado: Estado,
  anterior: Estado | null,
  sucesos: readonly Suceso[],
  ventana: number,
): readonly Momento[] {
  const buscar = ({ tareas }: Estado, nombre: string): Tarea | undefined =>
    tareas.find((tarea) => tarea.nombre === nombre);
  const dormidas = ({ tareas }: Estado, arbol: Arbol<string>): Sitios => {
    const dentro = new Set(enOrden(arbol).map(({ valor }) => valor));
    return new Map(
      tareas
        .filter(({ nombre }) => !dentro.has(nombre))
        .map((tarea) => [tarea.nombre, fuera(tarea, 'duerme', ventana)]),
    );
  };
  const enUnArbol = (de: Estado, arbol: Arbol<string>): Sitios =>
    new Map([...dormidas(de, arbol), ...colocar(arbol, ventana)]);

  if (anterior === null) return [{ parte: 0, sitios: enUnArbol(estado, estado.arbol) }];

  const alEmpezar = enUnArbol(anterior, anterior.arbol);
  const repartir = (
    retoques: readonly Retoque<string>[],
    desde: number,
    hasta: number,
    como: (arbol: Arbol<string>) => Sitios,
  ): readonly Momento[] =>
    retoques.map(({ arbol }, lugar) => ({
      parte: desde + ((hasta - desde) * (lugar + 1)) / retoques.length,
      sitios: como(arbol),
    }));
  const { retoques } = estado;
  const corre = sucesos.find((suceso) => suceso.tipo === 'corre');
  if (corre === undefined) {
    // Nadie sale a correr: o se ha despertado alguien o se ha cambiado un nice.
    const desde = sucesos.some(({ tipo }) => tipo === 'parado') ? CORRE_HASTA : 0;
    const quietos: readonly Momento[] = [
      { parte: 0, sitios: alEmpezar },
      ...(desde === 0 ? [] : [{ parte: desde, sitios: alEmpezar }]),
    ];
    // A la que cambia de nice se la saca y se la vuelve a meter. No se ha dormido: mientras tanto espera donde estaba.
    const cambia = sucesos.find((suceso) => suceso.tipo === 'nice')?.quien ?? '';
    const estaba = alEmpezar.get(cambia);
    const sinTumbarla = (sitios: Sitios): Sitios =>
      estaba?.donde === 'arbol' && sitios.get(cambia)?.donde === 'duerme'
        ? new Map([...sitios, [cambia, { ...estaba, padre: null }]])
        : sitios;
    return [...quietos, ...repartir(retoques, desde, 1, (arbol) => sinTumbarla(enUnArbol(estado, arbol)))];
  }

  const { quien } = corre;
  const suya = buscar(anterior, quien);
  const despues = buscar(estado, quien);
  if (suya === undefined || despues === undefined) return [{ parte: 0, sitios: alEmpezar }];
  const corriendo = (tarea: Tarea, sitios: Sitios): Sitios =>
    new Map([...sitios, [quien, fuera(tarea, 'procesador', ventana)]]);

  const entra = retoques.findIndex(({ que }) => que === 'entra');
  const alSalir = entra === -1 ? retoques : retoques.slice(0, entra);
  const alVolver = entra === -1 ? [] : retoques.slice(entra);
  const sinElla = alSalir.at(-1)?.arbol ?? null;
  const seDuerme = despues.despierta !== null;
  const recolocadas = corriendo(suya, enUnArbol(anterior, sinElla));
  // Si se duerme, lo primero es que se tumbe; los que despiertan entran después.
  const cuantosDespues = alVolver.length + (seDuerme ? 1 : 0);
  const seTumba = CORRE_HASTA + (1 - CORRE_HASTA) / cuantosDespues;
  return [
    { parte: 0, sitios: alEmpezar },
    { parte: SALE, sitios: corriendo(suya, alEmpezar) },
    ...repartir(alSalir, SALE, SE_CIERRA, (arbol) => corriendo(suya, enUnArbol(anterior, arbol))),
    { parte: CORRE_HASTA, sitios: recolocadas },
    ...(seDuerme ? [{ parte: seTumba, sitios: enUnArbol(estado, sinElla) }] : []),
    ...repartir(alVolver, seDuerme ? seTumba : CORRE_HASTA, 1, (arbol) => enUnArbol(estado, arbol)),
  ];
}

/* — De un momento a otro, escrito para la hoja de estilos ————————————————————— */

/** `--t1`, `--t2`…: cuánto se ha hecho de cada tramo, de 0 a 1. */
export const tramosDe = (momentos: readonly Momento[]): Readonly<Record<`--${string}`, string>> =>
  Object.fromEntries(
    momentos.slice(1).map(({ parte }, lugar) => {
      const desde = momentos[lugar]?.parte ?? 0;
      const dura = Math.max(1e-6, parte - desde);
      return [
        `--t${String(lugar + 1)}`,
        `clamp(0, (var(--parte) - ${desde.toFixed(4)}) / ${dura.toFixed(4)}, 1)`,
      ];
    }),
  );

const corto = (numero: number): string => String(Number(numero.toFixed(4)));

/** Un número que en cada momento vale una cosa. Lo que no cambia se queda en un número. */
export const alPasar = (valores: readonly number[]): string => {
  const [primero = 0, ...otros] = valores;
  const sumandos = otros.flatMap((valor, lugar) => {
    const cambio = valor - (valores[lugar] ?? valor);
    return Math.abs(cambio) < 1e-6 ? [] : [`${corto(cambio)} * var(--t${String(lugar + 1)})`];
  });
  return sumandos.length === 0 ? corto(primero) : `calc(${[corto(primero), ...sumandos].join(' + ')})`;
};

/** En los momentos en los que no vale nada, el de antes, y si no lo hay, el de después. */
export function rellenar(valores: readonly (number | null)[]): readonly number[] {
  const primero = valores.find((valor) => valor !== null) ?? 0;
  let ultimo = primero;
  return valores.map((valor) => {
    if (valor !== null) ultimo = valor;
    return ultimo;
  });
}

/** Desde qué momento está en el árbol la que acaba de despertar: entonces se le ha puesto el reloj en hora. */
export const cuandoEntra = (momentos: readonly Momento[], nombre: string): number =>
  momentos.findIndex(({ sitios }) => sitios.get(nombre)?.donde === 'arbol');

export const mediaEnMs = (estado: Estado): number => medio(listas(estado)) / EN_MS;
