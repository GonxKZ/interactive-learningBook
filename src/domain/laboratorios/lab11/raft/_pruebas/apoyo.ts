/** Configuraciones pequeñas y atajos para las pruebas de la mesa. */
import type { AccionDeRaft } from '../acciones.ts';
import { iniciar } from '../estado.ts';
import type { ConfiguracionDeRaft, EstadoDeRaft, Partida } from '../estado.ts';
import { motorDeRaft } from '../motor.ts';
import { GRUPO } from '../reglas.ts';
import type { IdServidor, Servidor } from '../reglas.ts';
import type { SucesoDeRaft } from '../sucesos.ts';

export const seguidor = (id: IdServidor, mandato = 1, registro: readonly number[] = [1]): Partida => ({
  id,
  mandato,
  voto: null,
  registro,
  lider: false,
});

export const lider = (id: IdServidor, mandato = 1, registro: readonly number[] = [1]): Partida => ({
  id,
  mandato,
  voto: id,
  registro,
  lider: true,
});

export const configuracion = (cambios: Partial<ConfiguracionDeRaft> = {}): ConfiguracionDeRaft => ({
  grano: 'reloj',
  semilla: 5,
  plazo: { minimo: 150, maximo: 300 },
  latido: 75,
  viaje: { minimo: 4, maximo: 10 },
  perdida: 0,
  quitadas: [],
  topes: { mandato: 3, ordenes: 3, reinicios: 0 },
  alcance: 'todos',
  servidores: [lider('s1'), ...GRUPO.slice(1).map((id) => seguidor(id))],
  confirmadas: 1,
  guion: [],
  ...cambios,
});

export const deTres = (cambios: Partial<ConfiguracionDeRaft> = {}): ConfiguracionDeRaft =>
  configuracion({ servidores: [lider('s1'), seguidor('s2'), seguidor('s3')], ...cambios });

export interface Recorrido {
  readonly estado: EstadoDeRaft;
  /** Los sucesos de la última acción. */
  readonly sucesos: readonly SucesoDeRaft[];
}

export function hacer(
  partida: ConfiguracionDeRaft | EstadoDeRaft,
  ...acciones: readonly AccionDeRaft[]
): Recorrido {
  const inicial = 'historia' in partida ? partida : iniciar(partida);
  return acciones.reduce<Recorrido>(({ estado }, accion) => motorDeRaft.reducir(estado, accion), {
    estado: inicial,
    sucesos: [],
  });
}

/** Lo que se lee después de la última acción. */
export const contado = ({ sucesos }: Recorrido): string =>
  sucesos.map((suceso) => motorDeRaft.narrar(suceso).texto).join(' ');

export function el(estado: EstadoDeRaft, id: IdServidor): Servidor {
  const servidor = estado.servidores.find((uno) => uno.id === id);
  if (servidor === undefined) throw new Error(`No hay ningún ${id}`);
  return servidor;
}

/** Repite `seguir` hasta que se cumpla algo; falla si no se cumple en 200 pasos. */
export function seguirHasta(partida: EstadoDeRaft, condicion: (recorrido: Recorrido) => boolean): Recorrido {
  let actual: Recorrido = { estado: partida, sucesos: [] };
  for (let paso = 0; paso < 200; paso += 1) {
    actual = motorDeRaft.reducir(actual.estado, { tipo: 'seguir' });
    if (condicion(actual)) return actual;
  }
  throw new Error('En 200 pasos no se ha cumplido');
}
