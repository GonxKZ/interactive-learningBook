/**
 * Lo que tienen en común las órdenes que generan evidencia: elegir por su nombre lo que hay que generar,
 * repartirlo y contar en la terminal qué ha pasado con cada cosa.
 */
import { rm } from 'node:fs/promises';
import { buscarEjemplos } from '#infra/evidencia/carpetas.ts';
import { prepararEntorno } from './aislamiento.ts';
import type { Entorno } from './aislamiento.ts';

export type Desenlace =
  | { readonly clase: 'al-dia' }
  | { readonly clase: 'guardado'; readonly cambios: boolean; readonly detalle?: string }
  /** Aquí no se puede ejecutar, y no es culpa del ejemplo. Lo que hubiera guardado se queda como estaba. */
  | { readonly clase: 'saltado'; readonly motivo: string }
  | { readonly clase: 'fallo'; readonly errores: readonly string[] };

/** Ejemplos a la vez. La máquina es compartida: más no acaba antes para nadie. */
const A_LA_VEZ = 2;

export interface Encargo {
  /** Cómo se llama lo que se genera, para los mensajes: «ejecución» y «ejecuciones». */
  readonly nombre: { readonly uno: string; readonly varios: string };
  /** Lo que tiene que pedir un ejemplo para que esta orden lo atienda: «que pide una ejecución». */
  readonly cuales?: string;
  /** De dónde se elige. Por omisión, de los ejemplos del repositorio. */
  readonly todos?: () => Promise<readonly string[]>;
  /** Qué decir cuando no hay nada que generar, si no son ejemplos. */
  readonly ninguno?: { readonly hay: string; readonly encaja: string };
  /** De los ejemplos que encajan con el filtro, los que tienen que ver con esta orden. */
  readonly elegir?: (ids: readonly string[]) => Promise<readonly string[]>;
  readonly generar: (entorno: Entorno, id: string, forzar: boolean) => Promise<Desenlace>;
}

export async function repartir(
  { nombre, cuales, todos, ninguno, elegir, generar }: Encargo,
  argumentos: readonly string[],
): Promise<void> {
  const forzar = argumentos.includes('--forzar');
  const filtros = argumentos.filter((argumento) => !argumento.startsWith('--'));
  const hay = todos === undefined ? (await buscarEjemplos(process.cwd())).ejemplos : await todos();
  const encajan = hay.filter((id) => filtros.length === 0 || filtros.some((filtro) => id.includes(filtro)));
  const elegidos = elegir === undefined ? encajan : await elegir(encajan);
  if (elegidos.length === 0) {
    const deLos = cuales === undefined ? '' : ` ${cuales}`;
    console.error(
      filtros.length === 0
        ? (ninguno?.hay ?? `No hay ningún ejemplo${deLos} en ejemplos/.`)
        : `${ninguno?.encaja ?? `Ningún ejemplo${deLos} encaja`} con «${filtros.join('», «')}».`,
    );
    process.exitCode = 1;
    return;
  }

  const entorno = await prepararEntorno();
  let fallos = 0;
  const pendientes = [...elegidos];
  const trabajar = async (): Promise<void> => {
    for (let id = pendientes.shift(); id !== undefined; id = pendientes.shift()) {
      const inicio = performance.now();
      const desenlace = await generar(entorno, id, forzar);
      const segundos = ((performance.now() - inicio) / 1000).toFixed(1).replace('.', ',');
      switch (desenlace.clase) {
        case 'al-dia':
          console.log(`al día      ${id}`);
          break;
        case 'guardado': {
          const detalle = desenlace.detalle === undefined ? '' : `${desenlace.detalle}, `;
          console.log(`${desenlace.cambios ? 'guardado ' : 'sin cambios'} ${id} (${detalle}${segundos} s)`);
          break;
        }
        case 'saltado':
          console.warn(`saltado     ${id}: ${desenlace.motivo}`);
          break;
        case 'fallo':
          fallos += 1;
          console.error(`FALLA       ${id} (${segundos} s)`);
          for (const error of desenlace.errores) console.error(`  - ${error}`);
          break;
      }
    }
  };
  try {
    await Promise.all(Array.from({ length: Math.min(A_LA_VEZ, elegidos.length) }, trabajar));
  } finally {
    // Los /etc del aislamiento solo sirven mientras dura esta orden.
    await rm(entorno.etc, { recursive: true, force: true });
  }
  if (fallos > 0) {
    console.error(`\n${String(fallos)} ${fallos === 1 ? nombre.uno : nombre.varios} con problemas.`);
    process.exitCode = 1;
  }
}
