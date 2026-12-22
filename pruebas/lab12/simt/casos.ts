/**
 * Los kernels que se comparan con la GPU: los de la mesa y cientos escritos al azar, con `if`, bucles,
 * `break`, `continue`, `return` y atómicos metidos unos en otros.
 */
import { createHash } from 'node:crypto';
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import { analizar } from '#dominio/laboratorios/lab12/simt/lenguaje/analizar.ts';
import type { Kernel, Sentencia } from '#dominio/laboratorios/lab12/simt/lenguaje/arbol.ts';
import { KERNELS } from '#dominio/laboratorios/lab12/simt/kernels.ts';
import {
  cicloDe,
  lanzar,
  haAcabado,
  preparar,
  warpQueToca,
} from '#dominio/laboratorios/lab12/simt/maquina.ts';
import type { Ejecucion, Planificacion } from '#dominio/laboratorios/lab12/simt/maquina.ts';
import { carrilesDe } from '#dominio/laboratorios/lab12/simt/mascara.ts';
import { traducir } from '#dominio/laboratorios/lab12/simt/programa.ts';

export const AL_AZAR = 400;
export const CON_SALIDAS = 120;
const SEMILLA = 2026;

export interface Caso {
  readonly nombre: string;
  readonly fuente: string;
  /** Contenido de cada vector al empezar. */
  readonly global: readonly (readonly number[])[];
}

/**
 * Un kernel al azar que siempre acaba: sus bucles tienen las vueltas contadas. Los de «salidas» no llevan
 * bucles, y la mitad de sus `if` acaban en `return`.
 */
function kernelAlAzar(
  nombre: string,
  clase: 'de todo' | 'salidas',
  tirar: (minimo: number, maximo: number) => number,
): string {
  const deTodo = clase === 'de todo';
  let bucles = 0;
  const conAtomicos = deTodo && tirar(0, 3) === 0;
  const elegir = (...opciones: readonly string[]): string => opciones[tirar(0, opciones.length - 1)] ?? '';
  const condicion = (): string =>
    elegir(
      `x % ${tirar(2, 5)} == 0`,
      `a[i] > ${tirar(1, 14)}`,
      `(x ^ i) & ${tirar(1, 7)}`,
      `i < ${tirar(1, 31)}`,
      `(a[i] + y) % ${tirar(2, 4)} != 0`,
      `x > y`,
    );
  const cambio = (): string =>
    elegir(
      `x = x * 3 + ${tirar(1, 9)};`,
      `y += a[i];`,
      `x ^= y + ${tirar(1, 9)};`,
      `y = (x + i) % 17;`,
      `x = x % 1000 + y % 100;`,
    );
  // Cada operación va a sus elementos, y así el resultado no depende de en qué orden lleguen los carriles.
  const atomico = (): string =>
    elegir(
      `atomicAdd(&c[x & 7], i + 1);`,
      `atomicSub(&c[i & 7], ${tirar(1, 9)});`,
      `atomicMax(&c[8 + (x & 3)], x);`,
      `atomicMin(&c[12 + (i & 3)], y);`,
    );
  const bloque = (hondura: number, enBucle: boolean, margen: string): string =>
    Array.from({ length: tirar(1, 3) }, () => sentencia(hondura, enBucle, margen)).join('\n');
  const sentencia = (hondura: number, enBucle: boolean, margen: string): string => {
    const dentro = `${margen}  `;
    const cual = hondura === 0 ? 0 : tirar(0, deTodo ? 9 : 6);
    if (cual >= 7) {
      bucles += 1;
      const k = `k${bucles}`;
      const cuantas = elegir(`${tirar(1, 4)}`, `a[i] % ${tirar(2, 5)}`, `(x & 3) + 1`);
      // El límite se calcula antes, para que nada de lo que cambie dentro alargue el bucle.
      return `${margen}int n${bucles} = ${cuantas};\n${margen}for (int ${k} = 0; ${k} < n${bucles}; ${k}++) {\n${bloque(hondura - 1, true, dentro)}\n${margen}}`;
    }
    if (cual >= 3) {
      const principio = `${margen}if (${condicion()}) {\n${bloque(hondura - 1, enBucle, dentro)}\n`;
      const salida = tirar(0, deTodo ? 5 : 1);
      const fuga =
        salida === 0
          ? `${dentro}b[i] = x - y;\n${dentro}return;\n`
          : salida <= 2 && enBucle
            ? `${dentro}${elegir('break', 'continue')};\n`
            : '';
      const sino = tirar(0, 1) === 0 ? '' : ` else {\n${bloque(hondura - 1, enBucle, dentro)}\n${margen}}`;
      return `${principio}${fuga}${margen}}${sino}`;
    }
    return `${margen}${conAtomicos && tirar(0, 2) === 0 ? atomico() : cambio()}`;
  };
  return `__global__ void ${nombre}(int *a, int *b, int *c) {
  int i = threadIdx.x;
  int x = a[i];
  int y = i * 5;
${bloque(3, false, '  ')}
  b[i] = x * 31 + y;
}`;
}

const enteros = (cuantos: number, valor: (posicion: number) => number): number[] =>
  Array.from({ length: cuantos }, (_, posicion) => valor(posicion));

export function casos(alAzar: number = AL_AZAR, conSalidas: number = CON_SALIDAS): readonly Caso[] {
  let azar = crearAzar(SEMILLA);
  const tirar = (minimo: number, maximo: number): number => {
    const tirada = tirarEntero(azar, minimo, maximo);
    azar = tirada.azar;
    return tirada.valor;
  };
  const nada = enteros(32, () => 0);
  const datos = (): number[] => enteros(32, () => tirar(0, 15));
  const deLaMesa = Object.entries(KERNELS).map(([nombre, fuente]): Caso => {
    if (nombre === 'numerar') return { nombre, fuente, global: [nada] };
    if (nombre === 'relevo') return { nombre, fuente, global: [nada, nada] };
    if (nombre === 'cadena') return { nombre, fuente, global: [enteros(32, (i) => (i * 7 + 5) % 32), nada] };
    return { nombre, fuente, global: [datos(), nada] };
  });
  const escribir = (cuantos: number, clase: 'de todo' | 'salidas', apellido: string): Caso[] =>
    Array.from({ length: cuantos }, (_, numero) => {
      const nombre = `${apellido}${numero}`;
      return { nombre, fuente: kernelAlAzar(nombre, clase, tirar), global: [datos(), nada, nada] };
    });
  return [...deLaMesa, ...escribir(alAzar, 'de todo', 'azar'), ...escribir(conSalidas, 'salidas', 'salidas')];
}

export function kernelDe({ nombre, fuente }: Pick<Caso, 'nombre' | 'fuente'>): Kernel {
  const analisis = analizar(fuente);
  if (!analisis.ok) {
    throw new Error(`${nombre}, línea ${analisis.error.linea}: ${analisis.error.mensaje}\n${fuente}`);
  }
  return analisis.kernel;
}

/** Instrucciones cuya máscara no se puede apuntar sin cambiar el kernel: lo que se prepara en un `for`. */
export function sinApuntar(caso: Caso): ReadonlySet<number> {
  return new Set(
    traducir(kernelDe(caso).cuerpo).flatMap(({ lugar }, numero) => {
      const texto = caso.fuente.slice(lugar.desde, lugar.hasta);
      const antes = caso.fuente.slice(0, lugar.desde);
      return /for\s*\(\s*$/u.test(antes) || /^[;,]/u.test(texto) ? [numero] : [];
    }),
  );
}

/** El mismo kernel, pero cada sentencia apunta antes su número y la máscara de carriles activos. */
export function instrumentar(caso: Caso): string {
  const callados = sinApuntar(caso);
  const cambios = traducir(kernelDe(caso).cuerpo).flatMap(({ operacion, lugar }, numero) => {
    if (callados.has(numero)) return [];
    const texto = caso.fuente.slice(lugar.desde, lugar.hasta);
    const apunta = `apunta(traza, ${numero})`;
    if (operacion.tipo === 'salto') return [{ lugar, texto: `${apunta}, (${texto})` }];
    if (operacion.tipo === 'simple') {
      const separa = /^(?:const|int)\b/u.test(texto) ? ';' : ',';
      return [{ lugar, texto: `${apunta}${separa} ${texto}` }];
    }
    return [{ lugar, texto: `{ ${apunta}; ${texto} }` }];
  });
  return cambios
    .sort((uno, otro) => otro.lugar.desde - uno.lugar.desde)
    .reduce(
      (fuente, { lugar, texto }) => fuente.slice(0, lugar.desde) + texto + fuente.slice(lugar.hasta),
      caso.fuente,
    )
    .replace(/\)\s*\{/u, ', Traza *traza) {');
}

export interface Recorrido {
  readonly final: Ejecucion;
  /** Lo que apuntaría cada carril: número de instrucción y máscara. */
  readonly trazas: readonly (readonly string[])[];
}

/** Ejecuta un caso en el modelo, con 32 hilos, y apunta lo mismo que el kernel instrumentado. */
export function ejecutarModelo(caso: Caso, planificacion: Planificacion): Recorrido {
  const callados = sinApuntar(caso);
  const trazas = enteros(32, () => 0).map((): string[] => []);
  let ejecucion = preparar({
    kernel: kernelDe(caso),
    planificacion,
    latencia: 0,
    hilosPorBloque: 32,
    bloques: 1,
    sms: 1,
    global: caso.global,
    parametros: [],
  });
  while (!haAcabado(ejecucion)) {
    const warp = warpQueToca(ejecucion);
    const avance = warp === null ? null : lanzar(ejecucion, warp);
    if (avance === null) throw new Error(`${caso.nombre} se queda parado sin decir por qué`);
    ejecucion = avance.ejecucion;
    if (cicloDe(ejecucion) > 100_000) throw new Error(`${caso.nombre} no acaba`);
    for (const suceso of avance.ocurrido) {
      if (suceso.tipo !== 'lanzada' || callados.has(suceso.instruccion)) continue;
      for (const carril of carrilesDe(suceso.mascara)) {
        trazas[carril]?.push(`${suceso.instruccion}:${suceso.mascara.toString(16).padStart(8, '0')}`);
      }
    }
  }
  return { final: ejecucion, trazas };
}

export const resumir = (texto: string): string =>
  createHash('sha256').update(texto).digest('hex').slice(0, 16);

/** Por qué sentencias pasa cada carril, sin mirar con quién. */
export const camino = (trazas: readonly (readonly string[])[]): string =>
  trazas.map((traza) => traza.map((apunte) => apunte.split(':')[0]).join(' ')).join('\n');

/** Cuántas vueltas da quien espera a otro hilo depende del reparto de turnos, que no está documentado. */
export const comparable = ({ nombre }: Caso): boolean => nombre !== 'relevo';

/** Si alguna sentencia de dentro de un bucle es de las que se buscan. */
function hayEnUnBucle(caso: Caso, seBusca: (sentencia: Sentencia) => boolean): boolean {
  const mirar = (lista: readonly Sentencia[], dentro: boolean): boolean =>
    lista.some((sentencia) => {
      if (dentro && seBusca(sentencia)) return true;
      if (sentencia.tipo === 'bucle') return mirar(sentencia.cuerpo, true);
      return sentencia.tipo === 'si' && (mirar(sentencia.entonces, dentro) || mirar(sentencia.sino, dentro));
    });
  return mirar(kernelDe(caso).cuerpo, false);
}

/** Si algún carril puede dejar un bucle, o una vuelta, a medias. Ahí nvcc reúne a los carriles a su manera. */
export const dejaBuclesAMedias = (caso: Caso): boolean =>
  hayEnUnBucle(caso, ({ tipo }) => tipo === 'romper' || tipo === 'continuar' || tipo === 'volver');

/** Con un atómico dentro, el planificador no da por hecho que los carriles se junten al salir del bucle. */
export const llevaAtomicosEnUnBucle = (caso: Caso): boolean =>
  hayEnUnBucle(caso, (sentencia) => sentencia.tipo === 'evaluar' && sentencia.expresion.tipo === 'atomica');
