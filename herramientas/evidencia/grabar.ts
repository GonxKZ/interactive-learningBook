/**
 * Grabar la ejecución de un ejemplo: compilarlo, seguirlo dos veces, comprobar que las dos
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
  LenguajeObservable,
} from '#dominio/evidencia/evidencia.ts';
import { jsonCanonico } from '#dominio/evidencia/huella.ts';
import { programasDeUnaOrden } from '#dominio/evidencia/juicio.ts';
import { limpiarEscrito } from '#dominio/evidencia/limpieza.ts';
import type { MaquinaDeEjecucion } from '#dominio/evidencia/limpieza.ts';
import { sustituirDirecciones } from '#dominio/evidencia/direcciones.ts';
import { leerTraspasos } from '#dominio/evidencia/traspasos.ts';
import { componerObjetos } from '#dominio/evidencia/objetos.ts';
import { BYTE_DE_RELLENO, compararInstantes, componerInstantes } from '#dominio/evidencia/observacion.ts';
import { carpetaDeEjemplo, identidadDeEstaMaquina } from '#infra/evidencia/carpetas.ts';
import { leerEjecucion } from '#infra/evidencia/ejecuciones.ts';
import { CARPETA_DENTRO, ejecutarAislado, TALLER_DENTRO } from './aislamiento.ts';
import type { Entorno } from './aislamiento.ts';
import { leerObjetos } from './esquema-de-objetos.ts';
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
 * además el MIR con su línea y su columna. El programa que se sigue se compila sin que retoque ese MIR, porque al
 * retocarlo adelanta constantes y convierte movimientos en copias; todo eso pide las opciones de desarrollo.
 */
const DE_DESARROLLO = '-Ccodegen-units=1 -Zmir-opt-level=0 -Zmir-include-spans=on';
const PARA_SEGUIRLO = [
  'rustc() {',
  `  RUSTC_BOOTSTRAP=1 command rustc "$@" ${DE_DESARROLLO} &&`,
  `    RUSTC_BOOTSTRAP=1 command rustc "$@" ${DE_DESARROLLO} -Awarnings --emit=mir=${CARPETA_DENTRO}/${MIR},obj=${CARPETA_DENTRO}/${OBJETO};`,
  '}',
].join('\n');

/** Un fallo que se le cuenta al autor tal cual. */
class NoSePuedeGrabar extends Error {}

/**
 * La carpeta con registro.so, que apunta cada malloc y cada free de un programa en C, y con vidas.so, que dice
 * cuándo muere un objeto de Python. Se compilan una vez por orden.
 */
export async function prepararRegistros(): Promise<string> {
  const carpeta = await mkdtemp(join(tmpdir(), 'estratos-registro-'));
  for (const nombre of ['registro', 'vidas']) {
    const { status, stderr } = spawnSync(
      'gcc',
      [
        ...['-std=c23', '-O2', '-g', '-shared', '-fPIC'],
        ...[join(APOYO, `${nombre}.c`), '-o', join(carpeta, `${nombre}.so`)],
      ],
      { encoding: 'utf8' },
    );
    if (status !== 0) throw new Error(`No se ha podido compilar ${nombre}.c:\n${stderr}`);
  }
  return carpeta;
}

interface Taller {
  readonly entorno: Entorno;
  readonly registros: string;
}

/** Quien sabe seguir un programa: qué se deja en su taller y cómo se lanza. Escribe resultado.json. */
interface Observador {
  /** Por el nombre que tienen en el taller, los archivos que se copian. */
  readonly copia: Readonly<Record<string, string>>;
  /** Por su nombre, los que se escriben. */
  readonly escribe: Readonly<Record<string, string>>;
  readonly orden: string;
}

/** Lanza un observador sobre una copia de lo compilado y devuelve lo que ha visto. */
async function conObservador(
  entorno: Entorno,
  compilado: string,
  programa: string,
  { copia, escribe, orden }: Observador,
): Promise<unknown> {
  const carpeta = await mkdtemp(join(tmpdir(), 'estratos-ejemplo-'));
  const taller = await mkdtemp(join(tmpdir(), 'estratos-taller-'));
  try {
    await cp(compilado, carpeta, { recursive: true });
    for (const [nombre, origen] of Object.entries(copia)) await cp(origen, join(taller, nombre));
    for (const [nombre, texto] of Object.entries(escribe)) await writeFile(join(taller, nombre), texto);
    const { errores, cortado } = await ejecutarAislado(entorno, {
      carpeta,
      taller,
      orden,
      segundos: SEGUNDOS + 60,
      memoriaMiB: LIMITE_DE_MEMORIA.omision,
      gpu: false,
    });
    const resultado = await readFile(join(taller, 'resultado.json'), 'utf8').catch(() => null);
    if (resultado === null) {
      const motivo = cortado === null ? errores.trim() : `se cortó por el límite de ${cortado}`;
      throw new NoSePuedeGrabar(`el depurador no ha podido seguir «${programa}»: ${motivo}`);
    }
    return JSON.parse(resultado);
  } finally {
    await rm(carpeta, { recursive: true, force: true });
    await rm(taller, { recursive: true, force: true });
  }
}

const queSePide = (
  { manifiesto, fuentes }: CarpetaDeEjecucion,
  { programa, funciones, instantes }: ConfiguracionDeEjecucion,
) => ({
  programa,
  archivos: manifiesto.archivos,
  funciones: funciones ?? [],
  lineas: lineasPedidas(manifiesto, fuentes),
  instantes: instantes ?? INSTANTES,
  segundos: SEGUNDOS,
});
type Pedido = ReturnType<typeof queSePide>;

/** Sigue el programa con el depurador. Si recibe la primera pasada, hace la segunda, con la memoria rellena. */
async function observar(
  { entorno, registros }: Taller,
  compilado: string,
  carpeta: CarpetaDeEjecucion,
  configuracion: ConfiguracionDeEjecucion,
  primera: Grabada | null,
): Promise<Grabada> {
  const mir = await readFile(join(compilado, MIR), 'utf8').catch(() => null);
  const pedido = {
    ...queSePide(carpeta, configuracion),
    lenguaje: configuracion.lenguaje,
    relleno: primera === null ? null : BYTE_DE_RELLENO,
    alineacion: primera?.alineacion ?? null,
    vidas: mir === null ? null : leerTraspasos(mir, carpeta.fuentes),
    objeto: mir === null ? null : `${CARPETA_DENTRO}/${OBJETO}`,
    registro: `${TALLER_DENTRO}/registro.so`,
    salida: `${TALLER_DENTRO}/salida.txt`,
    resultado: `${TALLER_DENTRO}/resultado.json`,
  };
  const resultado = await conObservador(entorno, compilado, configuracion.programa, {
    copia: {
      'registro.so': join(registros, 'registro.so'),
      'observar_gdb.py': join(APOYO, 'observar_gdb.py'),
      'rust_en_gdb.py': join(APOYO, 'rust_en_gdb.py'),
    },
    escribe: { 'configuracion.json': JSON.stringify(pedido) },
    orden: `ESTRATOS_OBSERVAR=${TALLER_DENTRO}/configuracion.json gdb -q -batch -nx -x ${TALLER_DENTRO}/observar_gdb.py > /dev/null`,
  });
  return leerObservacion(resultado);
}

/** El pedido como lo lee Java, que no trae con qué leer JSON: en cada línea, una clave y su valor. */
const enLineas = (
  { programa, archivos, funciones, lineas, instantes, segundos }: Pedido,
  opciones: string,
): string =>
  [
    ['programa', programa],
    ...(opciones === '' ? [] : [['opciones', opciones]]),
    ...archivos.map((archivo) => ['archivo', archivo]),
    ...funciones.map((funcion) => ['funcion', funcion]),
    ...Object.entries(lineas ?? {}).map(([archivo, tramo]) => ['lineas', archivo, ...tramo.map(String)]),
    ['instantes', String(instantes)],
    ['segundos', String(segundos)],
  ]
    .map((partes) => `${partes.join('\t')}\n`)
    .join('');

/**
 * Los lenguajes en los que una variable lleva a un objeto sin dirección, y quién sabe seguirlos. En la segunda
 * pasada, Python reparte de otra manera los textos en los conjuntos y Java numera de otra manera sus objetos: lo
 * que dependa de eso no sale igual.
 */
const DE_OBJETOS: Partial<
  Record<LenguajeObservable, (registros: string, pedido: Pedido, segunda: boolean) => Observador>
> = {
  python: (registros, pedido, segunda) => ({
    copia: {
      'vidas.so': join(registros, 'vidas.so'),
      'observar_python.py': join(APOYO, 'observar_python.py'),
      // Python carga solo, antes que el programa, el archivo que se llame así.
      'sitecustomize.py': join(APOYO, 'seguir_python.py'),
    },
    escribe: { 'configuracion.json': JSON.stringify(pedido) },
    orden: `PYTHONHASHSEED=${segunda ? '2' : '1'} python3 ${TALLER_DENTRO}/observar_python.py ${TALLER_DENTRO}/configuracion.json`,
  }),
  java: (_, pedido, segunda) => ({
    copia: { 'ObservarJava.java': join(APOYO, 'ObservarJava.java') },
    escribe: {
      'pedido.txt': enLineas(pedido, segunda ? '-XX:+UnlockExperimentalVMOptions -XX:hashCode=0' : ''),
    },
    orden: `java --add-modules jdk.jdi --add-opens jdk.jdi/com.sun.tools.jdi=ALL-UNNAMED ${TALLER_DENTRO}/ObservarJava.java ${TALLER_DENTRO}/pedido.txt`,
  }),
};

interface Pasada extends Pick<Grabada, 'fin' | 'codigo' | 'senal' | 'salida'> {
  readonly instantes: readonly InstanteDeEjecucion[];
}

/** Sigue el programa dos veces, cada una en unas condiciones, y cuenta lo que se ha visto en cada una. */
async function seguirDosVeces(
  taller: Taller,
  compilado: string,
  carpeta: CarpetaDeEjecucion,
  configuracion: ConfiguracionDeEjecucion,
  maquina: MaquinaDeEjecucion,
): Promise<readonly [Pasada, Pasada]> {
  const observador = DE_OBJETOS[configuracion.lenguaje];
  if (observador === undefined) {
    const vista = await observar(taller, compilado, carpeta, configuracion, null);
    const rellena = await observar(taller, compilado, carpeta, configuracion, vista);
    return [
      { ...vista, instantes: componerInstantes(vista, rellena, maquina) },
      { ...rellena, instantes: componerInstantes(rellena, rellena, maquina) },
    ];
  }
  const seguir = async (segunda: boolean): Promise<Pasada> => {
    const { problema, instantes, ...resto } = leerObjetos(
      await conObservador(
        taller.entorno,
        compilado,
        configuracion.programa,
        observador(taller.registros, queSePide(carpeta, configuracion), segunda),
      ),
    );
    if (problema !== null) throw new NoSePuedeGrabar(problema);
    return { ...resto, instantes: componerObjetos(instantes, maquina) };
  };
  return [await seguir(false), await seguir(true)];
}

/** Compila en una carpeta nueva y devuelve dónde ha quedado todo. Con la orden del autor o, en Rust, para seguirlo. */
async function compilar(
  entorno: Entorno,
  origen: string,
  archivos: readonly string[],
  { lenguaje, preparar: orden }: ConfiguracionDeEjecucion,
  paraSeguirlo: boolean,
): Promise<string> {
  const copia = await mkdtemp(join(tmpdir(), 'estratos-ejemplo-'));
  for (const archivo of archivos) {
    await mkdir(join(copia, archivo, '..'), { recursive: true });
    await cp(join(origen, archivo), join(copia, archivo));
  }
  if (orden === undefined) return copia;
  const { codigo, errores, salida } = await ejecutarAislado(entorno, {
    carpeta: copia,
    orden: lenguaje === 'rust' && paraSeguirlo ? `${PARA_SEGUIRLO}\n${orden}` : orden,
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
    // «stdbuf» no llega a Python, que tiene su propio búfer.
    orden: `PYTHONUNBUFFERED=1 stdbuf -oL ${programa} ${programa.includes('<') ? '' : '< /dev/null'} 2>&1`,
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

function desenlaceDe({ fin, codigo, senal }: Pasada): NonNullable<Ejecucion['desenlace']> {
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
  const compilados: string[] = [];
  const compilada = async (paraSeguirlo: boolean): Promise<string> => {
    const compilado = await compilar(entorno, origen, manifiesto.archivos, configuracion, paraSeguirlo);
    compilados.push(compilado);
    return compilado;
  };
  try {
    const compilado = await compilada(true);
    const deObjetos = DE_OBJETOS[configuracion.lenguaje] !== undefined;
    const [vista, otra] = await seguirDosVeces(taller, compilado, carpeta, configuracion, maquina);
    const { instantes } = vista;
    comprobar(vista, configuracion);
    if (manifiesto.determinista) {
      const diferencia = compararInstantes(instantes, otra.instantes);
      if (diferencia !== null) {
        const porQue = deObjetos
          ? 'el programa depende de la hora, del azar, del orden de un conjunto o de dónde está un objeto'
          : 'la segunda vez se rellena la memoria sin inicializar y se cambian las direcciones, así que el programa depende de una de esas dos cosas';
        throw new NoSePuedeGrabar(
          `el manifiesto dice que el ejemplo es determinista, pero ${diferencia}: ${porQue}`,
        );
      }
    }
    // Un programa que no ha acabado delante del depurador puede no acabar nunca sin él.
    if (manifiesto.determinista && vista.fin === 'termina') {
      const suyo = configuracion.lenguaje === 'rust' ? await compilada(false) : compilado;
      const libre = await escribirSinDepurador(entorno, suyo, configuracion.programa);
      if (!mismaSalida(vista.salida, libre, maquina)) {
        throw new NoSePuedeGrabar(
          `con el depurador escribe «${vista.salida.trim()}», y sin él, «${libre.trim()}»`,
        );
      }
    }
    const [primero, ...demas] = instantes;
    if (primero === undefined) {
      throw new NoSePuedeGrabar(
        'el depurador no se ha parado en ninguna línea: comprueba que se compila con -g, que «archivos» nombra el código y, si pides funciones o una región, que el programa pasa por ellas',
      );
    }
    const ejecucion: Ejecucion = {
      id: manifiesto.id,
      huella: huella.valor,
      huellas: huella.fuentes,
      generado: new Date().toISOString(),
      herramientas: await versiones(
        entorno,
        [
          ...(deObjetos ? programasDeUnaOrden(configuracion.programa) : ['gdb']),
          ...programasDeUnaOrden(configuracion.preparar ?? ''),
        ],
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
    for (const compilado of compilados) await rm(compilado, { recursive: true, force: true });
  }
}

function comprobar({ fin }: Pasada, configuracion: ConfiguracionDeEjecucion): void {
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
