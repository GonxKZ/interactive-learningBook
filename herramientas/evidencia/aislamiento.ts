/**
 * Aislamiento: cada paso de un ejemplo se ejecuta en una copia de su carpeta, sin red, sin ver la
 * carpeta personal ni el resto del repositorio, con límites de tiempo, memoria, procesos y archivos.
 *
 * El programa lo escribe un autor de confianza, pero un error suyo no puede colgar la máquina, que
 * comparten muchas personas, ni dejar en lo publicado el nombre de quien lo ejecutó.
 *
 * Capas, de fuera adentro:
 * - systemd-run --user --scope: un grupo de control con memoria (también la de /tmp) y procesos limitados;
 * - prlimit: sin volcados de memoria, archivos de 256 MiB como mucho, 1.024 descriptores;
 * - bubblewrap: sistema de archivos de solo lectura, /home y /tmp vacíos, otra máquina («estratos»),
 *   otro usuario («usuario»), sin red y en su propia sesión;
 * - supervisor.py: el único que ve cómo acabó de verdad la orden, también si la mató una señal.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import type { Readable, Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

/** Dónde ve el programa su carpeta. */
export const CARPETA_DENTRO = '/tmp/ejemplo';
export const CASA_DENTRO = '/home/usuario';
export const USUARIO_DENTRO = 'usuario';
export const MAQUINA_DENTRO = 'estratos';
const HERRAMIENTAS_DENTRO = `${CASA_DENTRO}/.herramientas`;
const SUPERVISOR_DENTRO = '/run/estratos/supervisor.py';
export const TALLER_DENTRO = '/run/estratos/taller';
const SUPERVISOR = fileURLToPath(new URL('supervisor.py', import.meta.url));
const elGuion = (ruta: string): string => fileURLToPath(new URL(ruta, import.meta.url));

/** Las herramientas con un guion propio, que las instala en la carpeta personal y dice dónde con «--donde». */
const CON_GUION = [
  {
    programa: 'cortexm',
    guion: elGuion('cortexm/cortexm'),
    /** Dónde busca el guion lo instalado, al lado de su carpeta. */
    alLado: 'bibliotecas',
    para: 'ejecuta programas de Cortex-M4 con Unicorn',
  },
  {
    programa: 'miri',
    guion: elGuion('miri/miri'),
    alLado: 'cadena',
    para: 'ejecuta programas de Rust vigilando lo indefinido',
  },
  {
    programa: 'kani',
    guion: elGuion('kani/kani'),
    alLado: 'paquete',
    para: 'comprueba un programa de Rust con todos los datos posibles',
  },
  {
    programa: 'vectores',
    guion: elGuion('vectores/vectores'),
    alLado: 'bibliotecas',
    para: 'dice cómo compilar con Highway y con la biblioteca de Agner Fog',
  },
] as const;
/** Lo que se guarda de cada canal. Lo que pase de aquí se descarta y el paso falla. */
export const TOPE_DE_SALIDA = 1024 * 1024;
const MAYOR_ARCHIVO = 256 * 1024 * 1024;
/** El dispositivo con el que Linux deja crear máquinas virtuales. */
export const KVM = '/dev/kvm';
const DISPOSITIVOS_DE_GPU = ['/dev/nvidia0', '/dev/nvidiactl', '/dev/nvidia-uvm', '/dev/nvidia-uvm-tools'];

/** Lo que se prepara una vez y sirve para todos los pasos. */
export interface Entorno {
  /** Carpeta con los /etc/passwd, /etc/group, /etc/hostname y /etc/hosts de la máquina del aislamiento. */
  readonly etc: string;
  /** Herramientas instaladas en la carpeta personal, que se montan en la del aislamiento. */
  readonly montajes: readonly (readonly [fuera: string, dentro: string])[];
  readonly ruta: string;
  readonly uid: number;
  /** Carpetas personales que pueden aparecer en lo que escriba un programa. */
  readonly casas: readonly string[];
  /** Programas que un ejemplo puede pedir y que aquí no están instalados, con lo que hay que hacer. */
  readonly faltan: ReadonlyMap<string, string>;
}

/** La carpeta de una herramienta instalada para esta persona, si lo está: Rust con rustup, Node con nvm. */
function prefijoPersonal(programa: string, argumentos: readonly string[]): string | null {
  const respuesta = spawnSync(programa, argumentos, { encoding: 'utf8' });
  if (respuesta.status !== 0) return null;
  const prefijo = respuesta.stdout.trim();
  return prefijo.startsWith(`${homedir()}/`) ? prefijo : null;
}

export async function prepararEntorno(): Promise<Entorno> {
  const uid = process.getuid?.() ?? 1000;
  const gid = process.getgid?.() ?? 1000;
  const etc = await mkdtemp(join(tmpdir(), 'estratos-etc-'));
  await writeFile(
    join(etc, 'passwd'),
    `root:x:0:0:root:/root:/bin/bash\n${USUARIO_DENTRO}:x:${String(uid)}:${String(gid)}:${USUARIO_DENTRO}:${CASA_DENTRO}:/bin/bash\nnobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin\n`,
  );
  await writeFile(join(etc, 'group'), `root:x:0:\n${USUARIO_DENTRO}:x:${String(gid)}:\nnogroup:x:65534:\n`);
  await writeFile(join(etc, 'hostname'), `${MAQUINA_DENTRO}\n`);
  await writeFile(
    join(etc, 'hosts'),
    `127.0.0.1 localhost\n127.0.1.1 ${MAQUINA_DENTRO}\n::1 localhost ip6-localhost ip6-loopback\n`,
  );

  const montajes: (readonly [string, string])[] = [];
  const rutas: string[] = [];
  const rust = prefijoPersonal('rustc', ['--print', 'sysroot']);
  if (rust !== null) {
    montajes.push([rust, `${HERRAMIENTAS_DENTRO}/rust`]);
    rutas.push(`${HERRAMIENTAS_DENTRO}/rust/bin`);
  }
  const node = dirname(dirname(process.execPath));
  if (node.startsWith(`${homedir()}/`)) {
    montajes.push([node, `${HERRAMIENTAS_DENTRO}/node`]);
    rutas.push(`${HERRAMIENTAS_DENTRO}/node/bin`);
  }
  const faltan = new Map<string, string>();
  for (const { programa, guion, alLado, para } of CON_GUION) {
    const instalada = spawnSync(guion, ['--donde'], { encoding: 'utf8' });
    if (instalada.status === 0) {
      montajes.push([dirname(guion), `${HERRAMIENTAS_DENTRO}/${programa}/arnes`]);
      montajes.push([instalada.stdout.trim(), `${HERRAMIENTAS_DENTRO}/${programa}/${alLado}`]);
      rutas.push(`${HERRAMIENTAS_DENTRO}/${programa}/arnes`);
    } else {
      faltan.set(
        programa,
        `usa «${programa}», que ${para}, y aquí no está instalado: instálalo con «${relative(process.cwd(), guion)} --instalar»`,
      );
    }
  }
  // Las mismas herramientas del sistema que ve quien ejecuta, en el mismo orden: si tiene delante el
  // JDK 21, el ejemplo también. Lo que está en su carpeta personal no se ve.
  const delSistema = (process.env['PATH'] ?? '')
    .split(':')
    .filter(
      (carpeta) =>
        carpeta.startsWith('/') && !carpeta.startsWith(`${homedir()}/`) && !carpeta.startsWith('/tmp/'),
    );
  const comunes = [
    '/usr/local/cuda/bin',
    '/usr/local/sbin',
    '/usr/local/bin',
    '/usr/sbin',
    '/usr/bin',
    '/sbin',
    '/bin',
  ];
  for (const carpeta of [...delSistema, ...comunes]) {
    if (!rutas.includes(carpeta) && existsSync(carpeta)) rutas.push(carpeta);
  }
  return { etc, montajes, ruta: rutas.join(':'), uid, casas: [homedir(), CASA_DENTRO], faltan };
}

export interface Peticion {
  /** Carpeta de la máquina que el programa verá como /tmp/ejemplo. Se puede escribir en ella. */
  readonly carpeta: string;
  readonly orden: string;
  readonly segundos: number;
  readonly memoriaMiB: number;
  readonly gpu: boolean;
  /** Si el programa crea máquinas virtuales y tiene que ver /dev/kvm. Sin esto no lo ve. */
  readonly kvm?: boolean;
  /** Otra carpeta, con lo que necesita quien observa el programa. Se ve en TALLER_DENTRO y se puede escribir. */
  readonly taller?: string;
}

export interface Desenlace {
  /** `null` si la mató una señal. */
  readonly codigo: number | null;
  readonly senal: string | null;
  readonly salida: string;
  readonly errores: string;
  /** Si se cortó por pasarse de un límite. */
  readonly cortado: 'tiempo' | 'memoria' | 'salida' | null;
  readonly segundos: number;
}

const informe = z.object({
  codigo: z.int().nullable(),
  senal: z.string().nullable(),
  sinMemoria: z.boolean(),
});

let siguienteUnidad = 0;

/** Lee un canal hasta el tope. Devuelve el texto y si se pasó. */
function recoger(canal: Readable): () => { readonly texto: string; readonly desbordado: boolean } {
  const trozos: Buffer[] = [];
  let bytes = 0;
  let desbordado = false;
  canal.on('data', (trozo: Buffer) => {
    if (bytes + trozo.length > TOPE_DE_SALIDA) {
      desbordado = true;
      trozos.push(trozo.subarray(0, Math.max(0, TOPE_DE_SALIDA - bytes)));
      bytes = TOPE_DE_SALIDA;
      return;
    }
    trozos.push(trozo);
    bytes += trozo.length;
  });
  return () => ({ texto: new TextDecoder('utf-8').decode(Buffer.concat(trozos)), desbordado });
}

export function argumentos(entorno: Entorno, peticion: Peticion, unidad: string): readonly string[] {
  const eventos = `/sys/fs/cgroup/user.slice/user-${String(entorno.uid)}.slice/user@${String(entorno.uid)}.service/app.slice/${unidad}.scope/memory.events`;
  const gpu = peticion.gpu ? DISPOSITIVOS_DE_GPU.filter((dispositivo) => existsSync(dispositivo)) : [];
  const kvm = peticion.kvm === true ? [KVM] : [];
  const variables = {
    PATH: entorno.ruta,
    HOME: CASA_DENTRO,
    USER: USUARIO_DENTRO,
    LOGNAME: USUARIO_DENTRO,
    LANG: 'C.UTF-8',
    LC_ALL: 'C.UTF-8',
    TZ: 'UTC',
    TMPDIR: '/tmp',
    ESTRATOS_EVENTOS_DE_MEMORIA: eventos,
  };
  return [
    ...['systemd-run', '--user', '--scope', '--quiet', `--unit=${unidad}`],
    ...[
      '-p',
      `MemoryMax=${String(peticion.memoriaMiB)}M`,
      '-p',
      'MemorySwapMax=0',
      '-p',
      'TasksMax=512',
      '--',
    ],
    ...['prlimit', '--core=0', `--fsize=${String(MAYOR_ARCHIVO)}`, '--nofile=1024', '--'],
    ...['bwrap', '--die-with-parent', '--unshare-all', '--new-session', '--hostname', MAQUINA_DENTRO],
    ...['--ro-bind', '/', '/', '--dev', '/dev', '--tmpfs', '/dev/shm', '--proc', '/proc'],
    ...[...gpu, ...kvm].flatMap((dispositivo) => ['--dev-bind', dispositivo, dispositivo]),
    ...[
      '--tmpfs',
      '/tmp',
      '--tmpfs',
      '/var/tmp',
      '--tmpfs',
      '/home',
      '--tmpfs',
      '/run',
      '--dir',
      CASA_DENTRO,
    ],
    ...entorno.montajes.flatMap(([fuera, dentro]) => ['--ro-bind', fuera, dentro]),
    ...['passwd', 'group', 'hostname', 'hosts'].flatMap((nombre) => [
      '--ro-bind',
      join(entorno.etc, nombre),
      `/etc/${nombre}`,
    ]),
    ...[
      '--ro-bind',
      SUPERVISOR,
      SUPERVISOR_DENTRO,
      '--bind',
      peticion.carpeta,
      CARPETA_DENTRO,
      ...(peticion.taller === undefined ? [] : ['--bind', peticion.taller, TALLER_DENTRO]),
      '--chdir',
      CARPETA_DENTRO,
    ],
    '--clearenv',
    ...Object.entries(variables).flatMap(([nombre, valor]) => ['--setenv', nombre, valor]),
    ...['--', '/usr/bin/python3', '-I', '-S', SUPERVISOR_DENTRO, peticion.orden],
  ];
}

/** Ejecuta una orden dentro del aislamiento y cuenta cómo acabó. */
export function ejecutarAislado(entorno: Entorno, peticion: Peticion): Promise<Desenlace> {
  siguienteUnidad += 1;
  const unidad = `estratos-ejemplo-${String(process.pid)}-${String(siguienteUnidad)}`;
  const [programa = '', ...resto] = argumentos(entorno, peticion, unidad);
  const inicio = performance.now();
  const hijo = spawn(programa, resto, { stdio: ['ignore', 'pipe', 'pipe', 'pipe'], detached: true });
  const [, salida, errores, canalDelInforme] = hijo.stdio;
  if (salida === null || errores === null || !esLegible(canalDelInforme)) {
    throw new Error('no se pudieron abrir los canales del aislamiento');
  }
  const leerSalida = recoger(salida);
  const leerErrores = recoger(errores);
  const leerInforme = recoger(canalDelInforme);

  let agotado = false;
  const reloj = setTimeout(() => {
    agotado = true;
    try {
      if (hijo.pid !== undefined) process.kill(-hijo.pid, 'SIGKILL');
    } catch {
      // Ya había terminado.
    }
  }, peticion.segundos * 1000);

  return new Promise((resolver, rechazar) => {
    hijo.on('error', (error) => {
      clearTimeout(reloj);
      rechazar(error);
    });
    hijo.on('close', (codigo, senal) => {
      clearTimeout(reloj);
      const segundos = (performance.now() - inicio) / 1000;
      const deSalida = leerSalida();
      const deErrores = leerErrores();
      const leido = leerElInforme(leerInforme().texto);
      const cortado = ((): Desenlace['cortado'] => {
        if (agotado) return 'tiempo';
        if (leido?.success === true && leido.data.sinMemoria) return 'memoria';
        if (deSalida.desbordado || deErrores.desbordado) return 'salida';
        return null;
      })();
      if (leido?.success !== true) {
        // Sin informe, el aislamiento entero murió. Si fue por el reloj, lo matamos nosotros. Si lo mató
        // una señal, fue systemd al parar el grupo porque se quedó sin memoria. Si no, no llegó a arrancar.
        const parado = senal !== null || codigo === 128 + 9 || codigo === 128 + 15;
        if (!agotado && !parado) {
          rechazar(
            new Error(`El aislamiento no ha podido ejecutar «${peticion.orden}»:\n${deErrores.texto}`),
          );
          return;
        }
        resolver({
          codigo: null,
          senal: 'SIGKILL',
          salida: deSalida.texto,
          errores: deErrores.texto,
          cortado: agotado ? 'tiempo' : 'memoria',
          segundos,
        });
        return;
      }
      resolver({
        codigo: leido.data.codigo,
        senal: leido.data.senal,
        salida: deSalida.texto,
        errores: deErrores.texto,
        cortado,
        segundos,
      });
    });
  });
}

function leerElInforme(texto: string): ReturnType<typeof informe.safeParse> | null {
  try {
    return texto === '' ? null : informe.safeParse(JSON.parse(texto));
  } catch {
    return null;
  }
}

function esLegible(canal: Readable | Writable | null | undefined): canal is Readable {
  return canal !== null && canal !== undefined && 'read' in canal;
}

/**
 * Toma un cerrojo de la máquina, como /tmp/estratos-gpu.lock, y lo suelta al llamar a lo devuelto.
 * Mientras otro lo tenga, espera; esa espera no cuenta en el límite de tiempo del paso.
 */
export function tomarCerrojo(ruta: string): Promise<() => void> {
  const guardian = spawn('flock', [ruta, 'sh', '-c', 'echo listo; exec cat'], {
    stdio: ['pipe', 'pipe', 'inherit'],
  });
  return new Promise((resolver, rechazar) => {
    guardian.on('error', rechazar);
    guardian.on('exit', (codigo) => {
      rechazar(new Error(`No se ha podido tomar el cerrojo ${ruta} (flock terminó con ${String(codigo)})`));
    });
    guardian.stdout.once('data', () => {
      resolver(() => {
        guardian.stdin.end();
      });
    });
  });
}
