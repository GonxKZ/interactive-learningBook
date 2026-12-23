/**
 * Historias al azar de un grupo de Raft, siempre las mismas para la misma semilla. Las usan el programa que
 * se las cuenta a libraft y la prueba que compara el motor con lo que contestó.
 *
 * El azar está dirigido: casi siempre se entrega un mensaje, y de vez en cuando se acaba un plazo, llega una
 * orden, se reinicia alguien o se corta un cable. Con sucesos elegidos por igual, los mandatos se suceden sin
 * que dé tiempo a copiar nada y no se llega a los casos difíciles.
 */
import { createHash } from 'node:crypto';
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { AccionDeRaft } from '#dominio/laboratorios/lab11/raft/acciones.ts';
import { lideres } from '#dominio/laboratorios/lab11/raft/estado.ts';
import type { ConfiguracionDeRaft, EstadoDeRaft } from '#dominio/laboratorios/lab11/raft/estado.ts';
import { motorDeRaft } from '#dominio/laboratorios/lab11/raft/motor.ts';
import { GRUPO } from '#dominio/laboratorios/lab11/raft/reglas.ts';
import type { Carga, IdServidor, Regla } from '#dominio/laboratorios/lab11/raft/reglas.ts';
import type { SucesoDeRaft } from '#dominio/laboratorios/lab11/raft/sucesos.ts';

export const SEMILLA = 20_261_222;

/** Un sorteo con su propio estado, para recorrer una historia. */
export function crearSorteo(semilla: number): (minimo: number, maximo: number) => number {
  let azar = crearAzar(semilla);
  return (minimo, maximo) => {
    const tirada = tirarEntero(azar, minimo, maximo);
    ({ azar } = tirada);
    return tirada.valor;
  };
}

/** Un grupo sin reloj en el que todos tienen la misma primera entrada. */
export const grupoDe = (cuantos: number, quitadas: readonly Regla[] = []): ConfiguracionDeRaft => ({
  grano: 'mensaje',
  semilla: SEMILLA,
  plazo: { minimo: 150, maximo: 300 },
  latido: 75,
  viaje: { minimo: 4, maximo: 10 },
  perdida: 0,
  quitadas,
  topes: { mandato: 0, ordenes: 0, reinicios: 0 },
  alcance: 'todos',
  servidores: GRUPO.slice(0, cuantos).map((id) => ({
    id,
    mandato: 1,
    voto: null,
    registro: [1],
    lider: false,
  })),
  confirmadas: 0,
  guion: [],
});

type Sorteo = ReturnType<typeof crearSorteo>;

function elegir<Dato>(lista: readonly Dato[], sorteo: Sorteo): Dato | undefined {
  return lista.length === 0 ? undefined : lista[sorteo(0, lista.length - 1)];
}

/** Lo siguiente que ocurre en una historia al azar. */
export function accionAlAzar(estado: EstadoDeRaft, sorteo: Sorteo): AccionDeRaft {
  const alguien = elegir(estado.servidores, sorteo)?.id ?? 's1';
  const otro = elegir(estado.servidores, sorteo)?.id ?? 's2';
  const mensaje = elegir(estado.red.mensajes, sorteo)?.id;
  const suerte = sorteo(0, 99);
  if (mensaje !== undefined && suerte < 68) return { tipo: 'entregar', mensaje };
  if (mensaje !== undefined && suerte < 72) return { tipo: 'perder', mensaje };
  if (mensaje !== undefined && suerte < 75) return { tipo: 'duplicar', mensaje };
  if (suerte < 84) {
    const manda = elegir(lideres(estado), sorteo)?.id;
    if (manda !== undefined) return { tipo: suerte < 80 ? 'pedir' : 'adelantar', servidor: manda };
  }
  if (suerte < 92) return { tipo: 'adelantar', servidor: alguien };
  if (suerte < 95) return { tipo: 'reiniciar', servidor: alguien, disco: 'intacto' };
  if (suerte < 97) return { tipo: 'cortar', uno: alguien, otro };
  return { tipo: 'reparar-todo' };
}

export interface Paso {
  readonly accion: AccionDeRaft;
  readonly estado: EstadoDeRaft;
  readonly sucesos: readonly SucesoDeRaft[];
}

/** Recorre una historia al azar paso a paso, sin guardar nada. */
export function* historia(
  configuracion: ConfiguracionDeRaft,
  pasos: number,
  semilla: number,
): Generator<Paso> {
  const sorteo = crearSorteo(semilla);
  let estado = motorDeRaft.iniciar(configuracion);
  for (let paso = 0; paso < pasos; paso += 1) {
    const accion = accionAlAzar(estado, sorteo);
    const { estado: siguiente, sucesos } = motorDeRaft.reducir(estado, accion);
    yield { accion, estado: siguiente, sucesos };
    estado = siguiente;
  }
}

const numero = (id: IdServidor | null): number => (id === null ? 0 : Number(id.slice(1)));
const PAPELES = { seguidor: 1, candidato: 2, lider: 3 } as const;

function comoSuceso(a: IdServidor, de: IdServidor, carga: Carga): string {
  const [i, j] = [numero(a), numero(de)];
  switch (carga.tipo) {
    case 'pide-voto':
      return `V ${i} ${j} ${carga.mandato} ${carga.ultimaPosicion} ${carga.ultimoMandato}`;
    case 'voto':
      return `v ${i} ${j} ${carga.mandato} ${carga.concedido ? 1 : 0}`;
    case 'entradas':
      return `A ${i} ${j} ${carga.mandato} ${carga.posicionAnterior} ${carga.mandatoAnterior} ${carga.confirmado} ${[carga.entradas.length, ...carga.entradas.map(({ mandato }) => mandato)].join(' ')}`;
    case 'acuse':
      return `a ${i} ${j} ${carga.mandato} ${carga.aceptadas ? 1 : 0} ${carga.posicion}`;
  }
}

/** A quién le ha pasado algo y cómo se le cuenta a libraft; `null` si ningún servidor se entera. */
function sucesoDe({ accion, sucesos }: Paso): { readonly quien: IdServidor; readonly linea: string } | null {
  const [suceso] = sucesos;
  if (suceso?.tipo === 'llega') {
    const { de, a, carga } = suceso.mensaje;
    return { quien: a, linea: comoSuceso(a, de, carga) };
  }
  if (suceso?.tipo === 'se-presenta') {
    return { quien: suceso.servidor, linea: `T ${numero(suceso.servidor)}` };
  }
  if (suceso?.tipo === 'apunta') return { quien: suceso.lider, linea: `S ${numero(suceso.lider)}` };
  if (suceso?.tipo === 'se-apaga' && accion.tipo === 'reiniciar') {
    return { quien: suceso.servidor, linea: `R ${numero(suceso.servidor)}` };
  }
  return null;
}

/** Lo que contesta un servidor a lo que acaba de recibir, como lo escribe `referencia.c`. */
function respuestaDe({ estado, sucesos }: Paso): string {
  const [suceso] = sucesos;
  if (suceso?.tipo !== 'llega') return '';
  const contesta = estado.red.mensajes.find(({ id }) => id === suceso.contesta)?.carga;
  if (contesta?.tipo === 'voto') return ` v${contesta.mandato},${contesta.concedido ? 1 : 0}`;
  if (contesta?.tipo === 'acuse') return ` a${contesta.mandato},${contesta.aceptadas ? 1 : 0}`;
  return '';
}

/**
 * El artículo dice que cualquier respuesta con un mandato mayor hace pasar a ese mandato. libraft no abre un
 * acuse si ya no es líder. Con un voto que llega a quien ya no es candidato hace una cosa u otra: mira
 * `candidate_state.in_pre_vote`, que está en una unión, y en un seguidor ese byte es parte del puntero al
 * nombre del líder. Del mandato se entera de todas formas por otro mensaje, así que los dos caminos valen.
 */
function noLaAbre({ servidores, red }: EstadoDeRaft, accion: AccionDeRaft): boolean {
  if (accion.tipo !== 'entregar') return false;
  const mensaje = red.mensajes.find(({ id }) => id === accion.mensaje);
  const quien = servidores.find(({ id }) => id === mensaje?.a);
  if (mensaje === undefined || quien === undefined || mensaje.carga.mandato <= quien.mandato) return false;
  return (
    (mensaje.carga.tipo === 'voto' && quien.papel !== 'candidato') ||
    (mensaje.carga.tipo === 'acuse' && quien.papel !== 'lider')
  );
}

/**
 * Quien acaba de ganar en libraft, si tiene entradas sin confirmar, apunta enseguida una suya que no pide
 * nadie. Así puede confirmar las de antes sin esperar a un cliente. Aquí se le pide una orden en ese momento.
 */
function recienElegido(antes: EstadoDeRaft, despues: EstadoDeRaft): IdServidor | null {
  const nuevo = lideres(despues).find(
    ({ id, mandato }) => !lideres(antes).some((otro) => otro.id === id && otro.mandato === mandato),
  );
  return nuevo !== undefined && nuevo.registro.length > Math.max(1, nuevo.confirmado) ? nuevo.id : null;
}

export interface Contada {
  /** Respuestas que libraft no abriría, y que en estas historias se pierden por el camino. */
  readonly sinAbrir: number;
  /** Lo que se le cuenta a libraft. */
  readonly entrada: readonly string[];
  /** Cómo queda en el modelo el servidor que lo ha vivido, después de cada suceso. */
  readonly salida: readonly string[];
}

export const HISTORIAS = 4000;
export const PASOS = 80;
export const HISTORIAS_POR_HUELLA = 50;

export function contar(cual: number): Contada {
  const cuantos = cual % 2 === 0 ? 3 : 5;
  const entrada = [`H ${cuantos}`];
  const salida = ['H'];
  const sorteo = crearSorteo(SEMILLA + cual);
  let sinAbrir = 0;
  let estado = motorDeRaft.iniciar(grupoDe(cuantos));
  for (let vez = 0; vez < PASOS; vez += 1) {
    const elegida = accionAlAzar(estado, sorteo);
    const seQueda = noLaAbre(estado, elegida);
    if (seQueda) sinAbrir += 1;
    const accion: AccionDeRaft =
      seQueda && elegida.tipo === 'entregar' ? { tipo: 'perder', mensaje: elegida.mensaje } : elegida;
    const { estado: siguiente, sucesos } = motorDeRaft.reducir(estado, accion);
    const elegido = recienElegido(estado, siguiente);
    estado =
      elegido === null
        ? siguiente
        : motorDeRaft.reducir(siguiente, { tipo: 'pedir', servidor: elegido }).estado;
    const paso: Paso = { accion, estado, sucesos };
    const suceso = sucesoDe(paso);
    const servidor = estado.servidores.find(({ id }) => id === suceso?.quien);
    if (suceso === null || servidor === undefined) continue;
    entrada.push(suceso.linea);
    const { papel, mandato, voto, confirmado, registro } = servidor;
    // libraft da por confirmada desde que arranca la primera entrada, que es la lista de servidores.
    salida.push(
      `${PAPELES[papel]} ${mandato} ${numero(voto)} ${Math.max(1, confirmado)} ${registro.length}:${registro.map((una) => una.mandato).join(',')}${respuestaDe(paso)}`,
    );
  }
  return { entrada, salida, sinAbrir };
}

export const huella = (lineas: readonly string[]): string =>
  createHash('sha256').update(lineas.join('\n')).digest('hex').slice(0, 16);
