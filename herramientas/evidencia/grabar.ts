/**
 * Grabar la ejecución de un ejemplo: compilarlo, seguirlo dos veces con el depurador, comprobar que las dos
 * cuentan lo mismo y que escribe lo que escribe sin depurador, y guardar.
 */
import { spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defectosDelManifiesto, LIMITE_DE_MEMORIA } from '#dominio/evidencia/defectos.ts';
import {
  defectosDeEjecucion,
  defectosDeLaConfiguracion,
  lineasPedidas,
} from '#dominio/evidencia/ejecucion.ts';
import type { CarpetaDeEjecucion } from '#dominio/evidencia/ejecucion.ts';
import type {
  ConfiguracionDeEjecucion,
  Ejecucion,
  InstanteDeEjecucion,
} from '#dominio/evidencia/evidencia.ts';
import { jsonCanonico } from '#dominio/evidencia/huella.ts';
import { programasDeUnaOrden } from '#dominio/evidencia/juicio.ts';
import { limpiarEscrito } from '#dominio/evidencia/limpieza.ts';
import type { MaquinaDeEjecucion } from '#dominio/evidencia/limpieza.ts';
import { sustituirDirecciones } from '#dominio/evidencia/direcciones.ts';
import { leerTraspasos } from '#dominio/evidencia/traspasos.ts';
import { BYTE_DE_RELLENO, compararInstantes, componerInstantes } from '#dominio/evidencia/observacion.ts';
import { carpetaDeEjemplo, identidadDeEstaMaquina } from '#infra/evidencia/carpetas.ts';
import { leerEjecucion } from '#infra/evidencia/ejecuciones.ts';
import { CARPETA_DENTRO, ejecutarAislado, TALLER_DENTRO } from './aislamiento.ts';
import type { Entorno } from './aislamiento.ts';
import { leerObservacion } from './esquema-de-observacion.ts';
import type { Grabada } from './esquema-de-observacion.ts';
import type { Desenlace } from './reparto.ts';
import { versiones } from './versiones.ts';

const INSTANTES = 500;
/** Lo que puede durar una grabación. Después, el observador para él solo y lo cuenta. */
const SEGUNDOS = 120;
/** La guardia de publicación no deja pasar un archivo de más de 4 MiB. */
const MAYOR_ARCHIVO = 3.5 * 1024 * 1024;
const APOYO = fileURLToPath(new URL('.', import.meta.url));

/** Lo que rustc deja además del programa: su forma intermedia y el objeto sin la biblioteca. */
const MIR = '.estratos.mir';
const OBJETO = '.estratos.o';
/**
 * Rust guarda en la información de depuración dónde está cada variable, pero no cuándo deja de valer. Se le pide
 * además el MIR con su línea y su columna, que solo da con las opciones de desarrollo abiertas.
 */
const CON_MIR = [
  'rustc() {',
  '  command rustc "$@" &&',
  `    RUSTC_BOOTSTRAP=1 command rustc "$@" -Awarnings -Ccodegen-units=1 -Zmir-include-spans=on --emit=mir=${CARPETA_DENTRO}/${MIR},obj=${CARPETA_DENTRO}/${OBJETO};`,
  '}',
].join('\n');

/** Un fallo que se le cuenta al autor tal cual. */
class NoSePuedeGrabar extends Error {}

/** registro.so, que apunta cada malloc y cada free. Se compila una vez por orden. */
export async function prepararRegistro(): Promise<string> {
  const carpeta = await mkdtemp(join(tmpdir(), 'estratos-registro-'));
  const destino = join(carpeta, 'registro.so');
  const compilar = spawnSync(
    'gcc',
    ['-std=c23', '-O2', '-g', '-shared', '-fPIC', join(APOYO, 'registro.c'), '-o', destino],
    { encoding: 'utf8' },
  );
  if (compilar.status !== 0) throw new Error(`No se ha podido compilar registro.c:\n${compilar.stderr}`);
  return destino;
}

interface Taller {
  readonly entorno: Entorno;
  readonly registro: string;
}

/** Sigue el programa con el depurador. Si recibe la primera pasada, hace la segunda, con la memoria rellena. */
async function observar(
  { entorno, registro }: Taller,
  compilado: string,
  { manifiesto, fuentes }: CarpetaDeEjecucion,
  configuracion: ConfiguracionDeEjecucion,
  primera: Grabada | null,
): Promise<Grabada> {
  const carpeta = await mkdtemp(join(tmpdir(), 'estratos-ejemplo-'));
  const taller = await mkdtemp(join(tmpdir(), 'estratos-taller-'));
  try {
    await cp(compilado, carpeta, { recursive: true });
    await cp(registro, join(taller, 'registro.so'));
    for (const guion of ['observar_gdb.py', 'rust_en_gdb.py'])
      await cp(join(APOYO, guion), join(taller, guion));
    const mir = await readFile(join(compilado, MIR), 'utf8').catch(() => null);
    await writeFile(
      join(taller, 'configuracion.json'),
      JSON.stringify({
        lenguaje: configuracion.lenguaje,
        programa: configuracion.programa,
        archivos: manifiesto.archivos,
        funciones: configuracion.funciones ?? [],
        lineas: lineasPedidas(manifiesto, fuentes),
        instantes: configuracion.instantes ?? INSTANTES,
        segundos: SEGUNDOS,
        relleno: primera === null ? null : BYTE_DE_RELLENO,
        alineacion: primera?.alineacion ?? null,
        vidas: mir === null ? null : leerTraspasos(mir, fuentes),
        objeto: mir === null ? null : `${CARPETA_DENTRO}/${OBJETO}`,
        registro: `${TALLER_DENTRO}/registro.so`,
        salida: `${TALLER_DENTRO}/salida.txt`,
        resultado: `${TALLER_DENTRO}/resultado.json`,
      }),
    );
    const { errores, cortado } = await ejecutarAislado(entorno, {
      carpeta,
      taller,
      orden: `ESTRATOS_OBSERVAR=${TALLER_DENTRO}/configuracion.json gdb -q -batch -nx -x ${TALLER_DENTRO}/observar_gdb.py > /dev/null`,
      segundos: SEGUNDOS + 60,
      memoriaMiB: LIMITE_DE_MEMORIA.omision,
      gpu: false,
    });
    const resultado = await readFile(join(taller, 'resultado.json'), 'utf8').catch(() => null);
    if (resultado === null) {
      const motivo = cortado === null ? errores.trim() : `se cortó por el límite de ${cortado}`;
      throw new NoSePuedeGrabar(`el depurador no ha podido seguir «${configuracion.programa}»: ${motivo}`);
    }
    return leerObservacion(JSON.parse(resultado));
  } finally {
    await rm(carpeta, { recursive: true, force: true });
    await rm(taller, { recursive: true, force: true });
  }
}

/** Compila en una carpeta nueva y devuelve dónde ha quedado todo. */
async function compilar(
  entorno: Entorno,
  origen: string,
  archivos: readonly string[],
  { lenguaje, preparar: orden }: ConfiguracionDeEjecucion,
): Promise<string> {
  const copia = await mkdtemp(join(tmpdir(), 'estratos-ejemplo-'));
  for (const archivo of archivos) {
    await mkdir(join(copia, archivo, '..'), { recursive: true });
    await cp(join(origen, archivo), join(copia, archivo));
  }
  if (orden === undefined) return copia;
  const { codigo, errores, salida } = await ejecutarAislado(entorno, {
    carpeta: copia,
    orden: lenguaje === 'rust' ? `${CON_MIR}\n${orden}` : orden,
    segundos: SEGUNDOS,
    memoriaMiB: LIMITE_DE_MEMORIA.omision,
    gpu: false,
  });
  if (codigo !== 0) {
    await rm(copia, { recursive: true, force: true });
    throw new NoSePuedeGrabar(
      `la orden de «preparar» ha fallado (${orden}): ${(errores || salida).trim() || `terminó con ${String(codigo)}`}`,
    );
  }
  return copia;
}

/** Lo que escribe el programa cuando nadie lo mira, con búfer de línea como en una terminal. */
async function escribirSinDepurador(entorno: Entorno, compilado: string, programa: string): Promise<string> {
  const { salida } = await ejecutarAislado(entorno, {
    carpeta: compilado,
    // Si lo mata una señal, lo que dice bash de ello no lo ha escrito el programa.
    orden: `stdbuf -oL ${programa} ${programa.includes('<') ? '' : '< /dev/null'} 2>&1`,
    segundos: SEGUNDOS,
    memoriaMiB: LIMITE_DE_MEMORIA.omision,
    gpu: false,
  });
  return salida;
}

function mismaSalida(una: string, otra: string, maquina: MaquinaDeEjecucion): boolean {
  const limpiar = (salida: string) => limpiarEscrito({ salida, errores: '' }, maquina);
  const [primera, segunda] = sustituirDirecciones(limpiar(una), limpiar(otra));
  return primera.salida === segunda.salida;
}

function desenlaceDe({ fin, codigo, senal }: Grabada): NonNullable<Ejecucion['desenlace']> {
  if (fin === 'termina' && senal !== null) return { clase: 'muere-por', senal };
  if (fin === 'termina' && codigo !== null) return { clase: 'termina', codigo };
  return { clase: fin === 'bloqueo' ? 'se-bloquea' : 'se-corta' };
}

const sinFecha = ({ generado: _, ...resto }: Ejecucion): string => jsonCanonico(resto);

export async function grabarEjecucion(
  taller: Taller,
  raiz: string,
  id: string,
  forzar: boolean,
): Promise<Desenlace> {
  const { entorno } = taller;
  const lectura = await leerEjecucion(raiz, id);
  if (!lectura.bien) return { clase: 'fallo', errores: lectura.defectos };
  const { carpeta } = lectura;
  const { manifiesto, fuentes, huella } = carpeta;
  const configuracion = manifiesto.ejecucion;
  if (configuracion === undefined)
    return { clase: 'fallo', errores: ['su manifiesto no tiene la clave «ejecucion»'] };
  const mal = [
    ...defectosDelManifiesto({ id, manifiesto, presentes: [...fuentes.keys()] }),
    ...defectosDeLaConfiguracion(manifiesto, fuentes),
  ];
  if (mal.length > 0 || huella === null) return { clase: 'fallo', errores: mal };
  if (!forzar && defectosDeEjecucion(carpeta).length === 0) return { clase: 'al-dia' };

  const origen = carpetaDeEjemplo(raiz, id);
  const maquina = { carpeta: CARPETA_DENTRO, casas: entorno.casas, ...identidadDeEstaMaquina() };
  let compilado: string | null = null;
  try {
    compilado = await compilar(entorno, origen, manifiesto.archivos, configuracion);
    const vista = await observar(taller, compilado, carpeta, configuracion, null);
    const rellena = await observar(taller, compilado, carpeta, configuracion, vista);
    const instantes = componerInstantes(vista, rellena, maquina);
    comprobar(vista, configuracion);
    if (manifiesto.determinista) {
      const diferencia = compararInstantes(instantes, componerInstantes(rellena, rellena, maquina));
      if (diferencia !== null) {
        throw new NoSePuedeGrabar(
          `el manifiesto dice que el ejemplo es determinista, pero ${diferencia}: la segunda vez se rellena la memoria sin inicializar y se cambian las direcciones, así que el programa depende de una de esas dos cosas`,
        );
      }
    }
    // Un programa que no ha acabado delante del depurador puede no acabar nunca sin él.
    if (manifiesto.determinista && vista.fin === 'termina') {
      const libre = await escribirSinDepurador(entorno, compilado, configuracion.programa);
      if (!mismaSalida(vista.salida, libre, maquina)) {
        throw new NoSePuedeGrabar(
          `con el depurador escribe «${vista.salida.trim()}», y sin él, «${libre.trim()}»`,
        );
      }
    }
    const [primero, ...demas] = instantes;
    if (primero === undefined) {
      throw new NoSePuedeGrabar(
        'el depurador no se ha parado en ninguna línea: comprueba que se compila con -g y, si pides funciones o una región, que el programa pasa por ellas',
      );
    }
    const ejecucion: Ejecucion = {
      id: manifiesto.id,
      huella: huella.valor,
      huellas: huella.fuentes,
      generado: new Date().toISOString(),
      herramientas: await versiones(
        entorno,
        ['gdb', ...programasDeUnaOrden(configuracion.preparar ?? '')],
        false,
      ),
      instantes: [primero, ...demas],
      desenlace: desenlaceDe(vista),
    };
    return await guardar(raiz, id, carpeta, ejecucion);
  } catch (error) {
    if (error instanceof NoSePuedeGrabar) return { clase: 'fallo', errores: [error.message] };
    throw error;
  } finally {
    if (compilado !== null) await rm(compilado, { recursive: true, force: true });
  }
}

function comprobar({ fin, instantes }: Grabada, configuracion: ConfiguracionDeEjecucion): void {
  const consejo = 'mira solo una parte con «funciones» o «region»';
  if (fin === 'tiempo') {
    throw new NoSePuedeGrabar(
      `la grabación lleva ${String(SEGUNDOS)} s y el programa no ha terminado: ${consejo}, o acorta los bucles`,
    );
  }
  if (fin === 'instantes' && configuracion.instantes === undefined) {
    throw new NoSePuedeGrabar(
      `el programa pasa de ${String(INSTANTES)} instantes, y nadie los va a recorrer: ${consejo}, o di con «instantes» dónde se corta`,
    );
  }
  if (instantes.length === 0) return;
}

/** Un instante por línea, para que un cambio se pueda leer en el historial. */
function escribir({ instantes, ...resto }: Ejecucion): string {
  const cabecera = JSON.stringify(resto).slice(0, -1);
  const lineas = instantes.map((instante: InstanteDeEjecucion) => JSON.stringify(instante));
  return `${cabecera},"instantes":[\n${lineas.join(',\n')}\n]}\n`;
}

async function guardar(
  raiz: string,
  id: string,
  { ejecucion: anterior }: CarpetaDeEjecucion,
  nueva: Ejecucion,
): Promise<Desenlace> {
  const cuantos = nueva.instantes.length;
  const detalle = `${String(cuantos)} instante${cuantos === 1 ? '' : 's'}`;
  if (anterior.estado === 'leido' && sinFecha(anterior.valor) === sinFecha(nueva)) {
    return { clase: 'guardado', cambios: false, detalle };
  }
  const texto = escribir(nueva);
  if (texto.length > MAYOR_ARCHIVO) {
    const pesa = (texto.length / 1024 / 1024).toFixed(1).replace('.', ',');
    throw new NoSePuedeGrabar(
      `la grabación ocupa ${pesa} MiB y el máximo son 3,5: mira menos instantes con «funciones», «region» o «instantes», o usa arrays más pequeños`,
    );
  }
  const ruta = join(carpetaDeEjemplo(raiz, id), 'ejecucion.json');
  const previo = await readFile(ruta, 'utf8').catch(() => null);
  await writeFile(ruta, texto);
  // Lo recién escrito tiene que pasar la misma comprobación que pasará en la integración continua.
  const relectura = await leerEjecucion(raiz, id);
  const defectos = relectura.bien ? defectosDeEjecucion(relectura.carpeta) : relectura.defectos;
  if (defectos.length > 0) {
    if (previo === null) await rm(ruta, { force: true });
    else await writeFile(ruta, previo);
    return { clase: 'fallo', errores: defectos };
  }
  return { clase: 'guardado', cambios: true, detalle };
}
