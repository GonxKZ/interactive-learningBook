/**
 * Generar el resultado de un ejemplo: ejecutarlo dos veces aislado, juzgar y guardar.
 */
import { constants } from 'node:fs';
import { access, cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { jsonCanonico } from '#dominio/evidencia/huella.ts';
import {
  defectosDeEjemplo,
  defectosDelManifiesto,
  LIMITE_DE_MEMORIA,
  LIMITE_DE_SEGUNDOS,
} from '#dominio/evidencia/defectos.ts';
import type {
  EstadoDeLaMaquina,
  ManifiestoDeEjemplo,
  ResultadoDeEjemplo,
} from '#dominio/evidencia/evidencia.ts';
import { juzgarEjemplo, programasDeUnaOrden } from '#dominio/evidencia/juicio.ts';
import type { PasoEjecutado } from '#dominio/evidencia/juicio.ts';
import { carpetaDeEjemplo, identidadDeEstaMaquina, leerEjemplo } from '#infra/evidencia/carpetas.ts';
import { CARPETA_DENTRO, ejecutarAislado, KVM, tomarCerrojo } from './aislamiento.ts';
import type { Entorno } from './aislamiento.ts';
import { vigilarLaMaquina } from './estado.ts';
import type { Desenlace } from './reparto.ts';
import { versiones } from './versiones.ts';

export const CERROJO_DE_GPU = '/tmp/estratos-gpu.lock';
const DE_GPU = /\b(?:nvcc|compute-sanitizer|nvidia-smi|cuobjdump|nvdisasm)\b/u;

export const usaLaGpu = (manifiesto: ManifiestoDeEjemplo): boolean =>
  manifiesto.archivos.some((archivo) => archivo.endsWith('.cu')) ||
  manifiesto.pasos.some(({ orden }) => DE_GPU.test(orden));

const INCLUYE_KVM = /^\s*#\s*include\s*<linux\/kvm\.h>/mu;

/** Si algún archivo del ejemplo incluye la cabecera con la que se crean máquinas virtuales. */
async function usaKvm(origen: string, { archivos }: ManifiestoDeEjemplo): Promise<boolean> {
  const textos = await Promise.all(archivos.map((archivo) => readFile(join(origen, archivo), 'utf8')));
  return textos.some((texto) => INCLUYE_KVM.test(texto));
}

/** Por qué no se pueden crear máquinas virtuales aquí, o `null` si se puede. */
const sinMaquinasVirtuales = async (ruta: string): Promise<string | null> =>
  access(ruta, constants.R_OK | constants.W_OK).then(
    () => null,
    () => `crea una máquina virtual y aquí no se puede abrir ${ruta}. Ejecútalo en un equipo que lo tenga`,
  );

interface Dispositivos {
  readonly gpu: boolean;
  readonly kvm: boolean;
}

/** Una ejecución completa, en una copia nueva de los archivos declarados. */
async function ronda(
  entorno: Entorno,
  origen: string,
  manifiesto: ManifiestoDeEjemplo,
  dispositivos: Dispositivos,
): Promise<PasoEjecutado[]> {
  const copia = await mkdtemp(join(tmpdir(), 'estratos-ejemplo-'));
  try {
    for (const archivo of manifiesto.archivos) await cp(join(origen, archivo), join(copia, archivo));
    const pasos: PasoEjecutado[] = [];
    for (const paso of manifiesto.pasos) {
      const segundos = paso.limites?.segundos ?? LIMITE_DE_SEGUNDOS.omision;
      const memoriaMiB = paso.limites?.memoriaMiB ?? LIMITE_DE_MEMORIA.omision;
      const { codigo, senal, salida, errores, cortado } = await ejecutarAislado(entorno, {
        carpeta: copia,
        orden: paso.orden,
        segundos,
        memoriaMiB,
        ...dispositivos,
      });
      pasos.push({ codigo, senal, salida, errores, cortado });
    }
    return pasos;
  } finally {
    await rm(copia, { recursive: true, force: true });
  }
}

/** Lo guardado y lo nuevo son lo mismo si solo cambia cuándo se hizo y cómo estaba entonces la máquina. */
const sinFecha = ({ ejecutado: _, estado: __, ...resto }: ResultadoDeEjemplo): string => jsonCanonico(resto);

export interface OpcionesDeGenerar {
  readonly forzar?: boolean;
  /** Dónde se mira si hay KVM. Las pruebas ponen otra ruta para hacer de equipo que no lo tiene. */
  readonly dispositivoDeKvm?: string;
}

export async function generarEjemplo(
  entorno: Entorno,
  raiz: string,
  id: string,
  { forzar = false, dispositivoDeKvm = KVM }: OpcionesDeGenerar = {},
): Promise<Desenlace> {
  const lectura = await leerEjemplo(raiz, id);
  if (!lectura.bien) return { clase: 'fallo', errores: lectura.defectos };
  const { carpeta } = lectura;
  const { manifiesto } = carpeta;
  const delManifiesto = defectosDelManifiesto(carpeta);
  if (delManifiesto.length > 0 || carpeta.huella === null) return { clase: 'fallo', errores: delManifiesto };
  if (!forzar && defectosDeEjemplo(carpeta).length === 0) return { clase: 'al-dia' };

  const programas = [...new Set(manifiesto.pasos.flatMap(({ orden }) => programasDeUnaOrden(orden)))];
  const sinInstalar = programas.flatMap((programa) => entorno.faltan.get(programa) ?? []);
  if (sinInstalar.length > 0) return { clase: 'fallo', errores: sinInstalar };

  const origen = carpetaDeEjemplo(raiz, id);
  const kvm = await usaKvm(origen, manifiesto);
  const motivo = kvm ? await sinMaquinasVirtuales(dispositivoDeKvm) : null;
  if (motivo !== null) return { clase: 'saltado', motivo };
  const gpu = usaLaGpu(manifiesto);
  const soltar = gpu ? await tomarCerrojo(CERROJO_DE_GPU) : () => undefined;
  const terminar = await vigilarLaMaquina();
  let estado: EstadoDeLaMaquina;
  let rondas: readonly [PasoEjecutado[], PasoEjecutado[]];
  try {
    const unaRonda = (): Promise<PasoEjecutado[]> => ronda(entorno, origen, manifiesto, { gpu, kvm });
    rondas = [await unaRonda(), await unaRonda()];
  } finally {
    soltar();
    estado = await terminar();
  }
  const veredicto = juzgarEjemplo({
    manifiesto,
    rondas,
    maquina: { carpeta: CARPETA_DENTRO, casas: entorno.casas, ...identidadDeEstaMaquina() },
    huella: carpeta.huella,
    herramientas: await versiones(entorno, programas, gpu),
    estado,
    ejecutado: new Date().toISOString(),
  });
  if (!veredicto.bien) return { clase: 'fallo', errores: veredicto.errores };

  const anterior = carpeta.resultado.estado === 'leido' ? carpeta.resultado.valor : null;
  if (anterior?.huella === carpeta.huella.valor && sinFecha(anterior) === sinFecha(veredicto.resultado)) {
    return { clase: 'guardado', cambios: false };
  }
  const ruta = join(origen, 'resultados.json');
  const previo = await readFile(ruta, 'utf8').catch(() => null);
  await writeFile(ruta, `${JSON.stringify(veredicto.resultado, null, 2)}\n`);
  // Lo recién escrito tiene que pasar la misma comprobación que pasará en la integración continua.
  const relectura = await leerEjemplo(raiz, id);
  const despues = relectura.bien ? defectosDeEjemplo(relectura.carpeta) : relectura.defectos;
  if (despues.length > 0) {
    if (previo === null) await rm(ruta, { force: true });
    else await writeFile(ruta, previo);
    return { clase: 'fallo', errores: despues };
  }
  return { clase: 'guardado', cambios: true };
}
