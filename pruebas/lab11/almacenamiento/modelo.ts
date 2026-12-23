/**
 * Los dos motores de `lab11/almacenamiento` contra el modelo más simple que hay: un `Map` con lo último que
 * se confirmó de cada clave. Las historias mezclan escrituras, borrados y consultas con cortes de luz en
 * cualquier momento, también a mitad de escribir una página. De paso se comprueban las garantías de la mesa.
 */
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { Medidas, Operacion, Regla } from '#dominio/laboratorios/lab11/almacenamiento/comun.ts';
import { contenido } from '#dominio/laboratorios/lab11/almacenamiento/estado.ts';
import type {
  AccionDeAlmacen,
  ConfiguracionDeAlmacen,
} from '#dominio/laboratorios/lab11/almacenamiento/estado.ts';
import type { FormaDeLsm } from '#dominio/laboratorios/lab11/almacenamiento/lsm.ts';
import { motorDeAlmacen } from '#dominio/laboratorios/lab11/almacenamiento/motor.ts';
import type { SucesoDeAlmacen } from '#dominio/laboratorios/lab11/almacenamiento/sucesos.ts';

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

export const PEQUENAS: Medidas = { pagina: 512, celda: 100, clave: 92, cabeceraDeApunte: 24 };
export const FORMA: FormaDeLsm = {
  politica: 'niveles',
  enMemoria: 5,
  enNivelCero: 2,
  razon: 3,
  porTabla: 6,
  porPagina: 4,
  bitsPorClave: 6,
};

export const MOTORES = ['arbol', 'niveles', 'tamanos'] as const;
export type Motor = (typeof MOTORES)[number];

export const configuracionDe = (
  motor: Motor,
  pedidos: readonly Operacion[],
  quitadas: readonly Regla[] = [],
): ConfiguracionDeAlmacen => ({
  motor: motor === 'arbol' ? 'arbol' : 'lsm',
  medidas: PEQUENAS,
  marcos: 5,
  controlCada: 7,
  forma: motor === 'tamanos' ? { ...FORMA, politica: 'tamanos' } : FORMA,
  deUnaVez: 0,
  quitadas,
  cortes: 0,
  previas: [],
  pedidos,
  guion: [],
});

function operacionAlAzar(sorteo: ReturnType<typeof crearSorteo>, claves: number): Operacion {
  const clave = sorteo(1, claves);
  const suerte = sorteo(1, 20);
  if (suerte <= 9) return { tipo: 'pon', clave };
  if (suerte <= 12) return { tipo: 'borra', clave };
  return suerte <= 18 ? { tipo: 'lee', clave } : { tipo: 'recorre', clave, hasta: clave + sorteo(0, 12) };
}

export interface Resultado {
  readonly operaciones: number;
  readonly cortes: number;
  readonly aMedias: number;
  /** Lo primero que ha contestado mal, o que faltaba al revisar todo lo guardado; `null` si nada. */
  readonly fallo: string | null;
}

/** El modelo solo mira los sucesos: apunta lo que se confirma y comprueba lo que se contesta. */
function contrastar(modelo: Map<number, number>, suceso: SucesoDeAlmacen): string | null {
  if (suceso.tipo === 'confirma') {
    const { clave, version, borra } = suceso.escritura;
    if (borra) modelo.delete(clave);
    else modelo.set(clave, version);
  }
  if (suceso.tipo === 'responde') {
    const debia = modelo.get(suceso.clave) ?? null;
    if (suceso.version !== debia) {
      return `de la clave ${suceso.clave} contesta ${suceso.version ?? 'que no está'} y era ${debia ?? 'que no está'}`;
    }
  }
  if (suceso.tipo === 'responde-tramo') {
    const habia = [...modelo.keys()].filter((una) => una >= suceso.desde && una <= suceso.hasta).length;
    if (suceso.cuantas !== habia) {
      return `entre ${suceso.desde} y ${suceso.hasta} encuentra ${suceso.cuantas} y había ${habia}`;
    }
  }
  return null;
}

/** Recorre una historia y se para en el primer fallo. */
export function recorrer(
  motor: Motor,
  semilla: number,
  cuantas: number,
  claves: number,
  quitadas: readonly Regla[] = [],
): Resultado {
  const sorteo = crearSorteo(semilla);
  const modelo = new Map<number, number>();
  let estado = motorDeAlmacen.iniciar(configuracionDe(motor, [], quitadas));
  let [cortes, aMedias] = [0, 0];
  const garantias = (): string | null => {
    const rota = motorDeAlmacen.invariantes.find(
      ({ seCumple, exigible }) => (exigible?.(estado) ?? true) && !seCumple(estado),
    );
    return rota === undefined ? null : `no se cumple que ${rota.nombre}`;
  };
  const hacer = (accion: AccionDeAlmacen): string | null => {
    const { estado: siguiente, sucesos } = motorDeAlmacen.reducir(estado, accion);
    estado = siguiente;
    for (const suceso of sucesos) {
      if (suceso.tipo === 'se-va-la-luz') {
        cortes += 1;
        if (suceso.aMedias !== null) aMedias += 1;
      }
      const fallo = contrastar(modelo, suceso);
      if (fallo !== null) return fallo;
    }
    // Mirarlas todas en cada paso tarda demasiado. Las tablas de un nivel solo cambian al estrenar otras.
    return sucesos.some(({ tipo }) => tipo === 'estrena') ? garantias() : null;
  };
  const revisar = (): string | null => {
    const hay = contenido(estado);
    if (hay.length !== modelo.size) {
      return `guarda ${hay.length} claves y se habían confirmado ${modelo.size}`;
    }
    const otra = hay.find(({ clave, version }) => modelo.get(clave) !== version);
    if (otra === undefined) return garantias();
    return `guarda la versión ${otra.version} de la clave ${otra.clave} y se había confirmado la ${modelo.get(otra.clave) ?? 'de nadie'}`;
  };
  for (let hechas = 0; hechas < cuantas; hechas += 1) {
    let fallo = hacer({ tipo: 'pedir', operacion: operacionAlAzar(sorteo, claves) });
    while (fallo === null && motorDeAlmacen.siguiente(estado) !== null) {
      // Un corte cada sesenta pasos. La mitad intentan pillar una página a medio escribir. Otras veces, una
      // página del árbol pasa al disco por su cuenta, quizá antes de haber contestado al cliente.
      const suerte = sorteo(1, 60);
      if (suerte > 3) {
        fallo = hacer({ tipo: 'seguir' });
        continue;
      }
      if (suerte > 1) {
        fallo = hacer({ tipo: 'escribir-pagina', pagina: sorteo(1, 20) });
        continue;
      }
      fallo = hacer({ tipo: 'cortar-la-luz', aMedias: sorteo(1, 2) === 1 });
      // Si no se estaba escribiendo ninguna página, no hay ninguna que romper: es un corte como los demás.
      if (estado.luz) fallo = hacer({ tipo: 'cortar-la-luz', aMedias: false });
      fallo ??= hacer({ tipo: 'encender' });
      while (fallo === null && estado.tarea?.tipo === 'recupera') fallo = hacer({ tipo: 'seguir' });
      fallo ??= revisar();
    }
    if (fallo === null && hechas % 50 === 0) fallo = revisar();
    if (fallo !== null) return { operaciones: hechas + 1, cortes, aMedias, fallo };
  }
  return { operaciones: cuantas, cortes, aMedias, fallo: revisar() };
}
