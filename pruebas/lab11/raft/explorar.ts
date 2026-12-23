/**
 * Miles de historias al azar en busca de una que rompa alguna garantía. Con todas las reglas no tiene que
 * aparecer ninguna. Sin una de ellas tiene que aparecer, y así se sabe que la búsqueda ve los fallos.
 */
import type { AccionDeRaft } from '#dominio/laboratorios/lab11/raft/acciones.ts';
import type { ConfiguracionDeRaft, EstadoDeRaft } from '#dominio/laboratorios/lab11/raft/estado.ts';
import { invariantesDeRaft } from '#dominio/laboratorios/lab11/raft/invariantes.ts';
import { motorDeRaft } from '#dominio/laboratorios/lab11/raft/motor.ts';
import { comienzoSin } from '#dominio/laboratorios/lab11/raft/escenarios.ts';
import type { Regla } from '#dominio/laboratorios/lab11/raft/reglas.ts';
import { crearSorteo, grupoDe, historia } from './casos.ts';

/** Por rondas se llega mucho más lejos en los mismos pasos: cada uno es una votación o una copia. */
const porRondas = (cuantos: number, quitadas: readonly Regla[]): ConfiguracionDeRaft => ({
  ...grupoDe(cuantos, quitadas),
  grano: 'ronda',
  alcance: 'justos',
  topes: { mandato: 12, ordenes: 12, reinicios: 12 },
});

/** El comienzo de `quitar-una-regla`, con un líder que no sabe que ya no lo es, y sitio para seguir. */
const conDosLideres = (quitadas: readonly Regla[]): ConfiguracionDeRaft => ({
  ...comienzoSin(quitadas),
  topes: { mandato: 8, ordenes: 6, reinicios: 4 },
});

function* historiaPorRondas(
  configuracion: ConfiguracionDeRaft,
  pasos: number,
  semilla: number,
): Generator<EstadoDeRaft> {
  const sorteo = crearSorteo(semilla);
  let estado = motorDeRaft.iniciar(configuracion);
  for (let paso = 0; paso < pasos; paso += 1) {
    const posibles = motorDeRaft.alternativas?.(estado) ?? [];
    // Primero qué clase de cosa ocurre y después cuál: si no, casi todo serían votaciones.
    const clases = [...new Set(posibles.map(({ tipo }) => tipo))];
    const clase = clases[sorteo(0, Math.max(0, clases.length - 1))];
    const suyas = posibles.filter(({ tipo }) => tipo === clase);
    const accion: AccionDeRaft | undefined = suyas[sorteo(0, Math.max(0, suyas.length - 1))];
    if (accion === undefined) return;
    ({ estado } = motorDeRaft.reducir(estado, accion));
    yield estado;
  }
}

export interface Exploracion {
  readonly historias: number;
  readonly estados: number;
  /** En qué historia y en qué paso, contando desde cero, se ha roto por primera vez cada garantía. */
  readonly rotas: readonly { readonly nombre: string; readonly historia: number; readonly paso: number }[];
}

const PASOS = 60;

function* historiaPorMensajes(
  cuantos: number,
  quitadas: readonly Regla[],
  pasos: number,
  semilla: number,
): Generator<EstadoDeRaft> {
  for (const { estado } of historia(grupoDe(cuantos, quitadas), pasos, semilla)) yield estado;
}

/**
 * Por turnos: con tres y con cinco servidores recién encendidos, por mensajes (con pérdidas, copias y cables
 * cortados) y por rondas, y desde un grupo que ya está en un aprieto.
 */
function recorrer(cual: number, quitadas: readonly Regla[], semilla: number): Generator<EstadoDeRaft> {
  switch (cual % 5) {
    case 0:
      return historiaPorRondas(porRondas(3, quitadas), PASOS, semilla);
    case 1:
      return historiaPorMensajes(3, quitadas, PASOS, semilla);
    case 2:
      return historiaPorRondas(porRondas(5, quitadas), PASOS, semilla);
    case 3:
      return historiaPorMensajes(5, quitadas, PASOS, semilla);
    default:
      return historiaPorRondas(conDosLideres(quitadas), PASOS, semilla);
  }
}

export function explorar(
  quitadas: readonly Regla[],
  historias: number,
  semilla: number,
  primera = 0,
): Exploracion {
  const rotas = new Map<string, { readonly historia: number; readonly paso: number }>();
  let estados = 0;
  for (let cual = primera; cual < primera + historias; cual += 1) {
    let paso = 0;
    for (const estado of recorrer(cual, quitadas, semilla + cual)) {
      estados += 1;
      for (const { nombre, seCumple } of invariantesDeRaft) {
        if (!rotas.has(nombre) && !seCumple(estado)) rotas.set(nombre, { historia: cual, paso });
      }
      paso += 1;
    }
  }
  return {
    historias,
    estados,
    rotas: invariantesDeRaft.flatMap(({ nombre }) => {
      const donde = rotas.get(nombre);
      return donde === undefined ? [] : [{ nombre, ...donde }];
    }),
  };
}
