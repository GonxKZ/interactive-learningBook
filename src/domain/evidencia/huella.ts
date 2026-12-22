/**
 * Huellas: cómo se sabe, sin volver a ejecutar nada, si un resultado guardado sigue valiendo.
 *
 * Un resultado vale mientras no cambie nada de lo que lo produjo: el código y la parte del manifiesto que
 * decide qué se ejecuta. Los textos del autor (títulos, comentarios, la pregunta de una medición) no
 * cuentan, para que corregir una frase no obligue a compilar otra vez. Lo que se espera de cada paso
 * tampoco: se vuelve a comprobar contra el resultado guardado cada vez que se abre.
 *
 * El dominio decide qué entra en la huella; el cálculo del SHA-256 lo hace la infraestructura.
 */
import type {
  ConfiguracionDeEjecucion,
  HuellasDeFuentes,
  LimitesDePaso,
  ManifiestoDeEjemplo,
  ManifiestoDeRayosX,
} from './evidencia.ts';

/** JSON sin espacios y con las claves ordenadas: el mismo dato da siempre el mismo texto. */
export function jsonCanonico(valor: unknown): string {
  if (
    valor === null ||
    typeof valor === 'boolean' ||
    typeof valor === 'number' ||
    typeof valor === 'string'
  ) {
    return JSON.stringify(valor);
  }
  if (Array.isArray(valor)) {
    return `[${valor.map((uno: unknown) => (uno === undefined ? 'null' : jsonCanonico(uno))).join(',')}]`;
  }
  if (typeof valor === 'object') {
    const claves = Object.entries(valor)
      .filter(([, uno]) => uno !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : 1));
    return `{${claves.map(([clave, uno]) => `${JSON.stringify(clave)}:${jsonCanonico(uno)}`).join(',')}}`;
  }
  throw new RangeError(`Un manifiesto solo contiene datos de JSON, no un valor de tipo ${typeof valor}`);
}

interface PasoQueSeEjecuta {
  readonly id: string;
  readonly orden: string;
  readonly limites: LimitesDePaso | undefined;
}

export interface LoQueSeEjecuta {
  readonly id: string;
  readonly archivos: readonly string[];
  readonly determinista: boolean;
  readonly pasos: readonly PasoQueSeEjecuta[];
}

export interface LoQueSeObserva {
  readonly id: string;
  readonly archivos: readonly string[];
  readonly ejecucion: Omit<ConfiguracionDeEjecucion, 'comentarios'>;
}

export interface LoQueSeMide extends LoQueSeEjecuta {
  readonly medicion: { readonly paso: string };
}

const pasosQueSeEjecutan = (manifiesto: ManifiestoDeEjemplo): readonly PasoQueSeEjecuta[] =>
  manifiesto.pasos.map(({ id, orden, limites }) => ({ id, orden, limites }));

/** Lo que decide qué ocurre al ejecutar los pasos de un ejemplo. */
export function queSeEjecuta(manifiesto: ManifiestoDeEjemplo): LoQueSeEjecuta {
  const { id, archivos, determinista } = manifiesto;
  return { id, archivos, determinista, pasos: pasosQueSeEjecutan(manifiesto) };
}

/** Lo que decide qué ve el depurador. `null` si el ejemplo no se observa. */
export function queSeObserva(manifiesto: ManifiestoDeEjemplo): LoQueSeObserva | null {
  if (manifiesto.ejecucion === undefined) return null;
  const { comentarios: _, ...ejecucion } = manifiesto.ejecucion;
  return { id: manifiesto.id, archivos: manifiesto.archivos, ejecucion };
}

/** Lo que decide qué capas salen: todo menos los textos del autor, sus notas y las capas que explica él. */
export const queSeRadiografia = ({
  id,
  archivo,
  region,
  capas,
}: ManifiestoDeRayosX): Pick<ManifiestoDeRayosX, 'id' | 'archivo' | 'capas'> & {
  readonly region: string | undefined;
} => ({ id, archivo, region, capas });

/** Lo que decide qué se mide: el paso que mide y los que lo preparan. `null` si el ejemplo no mide. */
export function queSeMide(manifiesto: ManifiestoDeEjemplo): LoQueSeMide | null {
  const { medicion } = manifiesto;
  if (medicion === undefined) return null;
  const todos = pasosQueSeEjecutan(manifiesto);
  const hasta = todos.findIndex(({ id }) => id === medicion.paso);
  const pasos = hasta < 0 ? todos : todos.slice(0, hasta + 1);
  return { ...queSeEjecuta(manifiesto), pasos, medicion: { paso: medicion.paso } };
}

/** El texto cuyo SHA-256 es la huella. Cada campo va entre comillas de JSON, así que no se puede falsificar. */
export function materialDeHuella({ manifiesto, archivos }: HuellasDeFuentes): string {
  const lineas = [
    'estratos-evidencia 1',
    `manifiesto ${JSON.stringify(manifiesto)}`,
    ...archivos.map(({ nombre, huella }) => `archivo ${JSON.stringify(nombre)} ${JSON.stringify(huella)}`),
  ];
  return `${lineas.join('\n')}\n`;
}

/** Qué ha cambiado desde que se guardó un resultado, dicho de forma que el autor sepa dónde mirar. */
export function cambiosEntre(guardadas: HuellasDeFuentes, actuales: HuellasDeFuentes): readonly string[] {
  const antes = new Map(guardadas.archivos.map(({ nombre, huella }) => [nombre, huella]));
  const ahora = new Set(actuales.archivos.map(({ nombre }) => nombre));
  const cambios: string[] = [];
  if (guardadas.manifiesto !== actuales.manifiesto) {
    cambios.push('ha cambiado el manifiesto en algo que afecta al resultado');
  }
  for (const { nombre, huella } of actuales.archivos) {
    const anterior = antes.get(nombre);
    if (anterior === undefined) cambios.push(`se ha añadido ${nombre}`);
    else if (anterior !== huella) cambios.push(`ha cambiado ${nombre}`);
  }
  for (const { nombre } of guardadas.archivos)
    if (!ahora.has(nombre)) cambios.push(`se ha quitado ${nombre}`);
  const orden = (huellas: HuellasDeFuentes): string =>
    huellas.archivos.map(({ nombre }) => nombre).join('\n');
  if (cambios.length === 0 && orden(guardadas) !== orden(actuales)) {
    cambios.push('ha cambiado el orden de los archivos');
  }
  return cambios;
}
