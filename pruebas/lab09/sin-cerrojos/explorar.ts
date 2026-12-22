/**
 * Recorre todas las maneras de intercalar unos hilos, con cada estructura y cada manera de recuperar la memoria, y
 * comprueba en cada estado lo que la mesa promete y que lo guardado es lo que tenía que quedar:
 *
 *   node pruebas/lab09/sin-cerrojos/explorar.ts [--limite 20000000] [--solo cola-peligro]
 *
 * Con las que esperan, y con el contador, no puede fallar nada. Liberando en el acto tiene que haber de todo:
 * hilos que leen memoria liberada, nodos que se pierden y resultados que no se explican.
 *
 * Con la cola son dos programas. En el primero nadie vuelve a pedir un nodo mientras otro lo tiene como final a medio
 * meter, y sin eso no se nota si `meter` deja de comprobarlo. En el segundo, sí.
 *
 * Deja el resumen en `resultados/exploracion.json`, que las pruebas comparan con lo que se espera. Se guarda
 * después de cada recorrido. Con `--solo` se rehace una combinación y se conservan las demás.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { z } from 'zod';
import { llamada } from '#dominio/laboratorios/lab09/sin-cerrojos/codigo.ts';
import {
  avanzar,
  contenido,
  haHechoSuEfecto,
  nodoEn,
  operacionDe,
  recoger,
} from '#dominio/laboratorios/lab09/sin-cerrojos/maquina.ts';
import { motor } from '#dominio/laboratorios/lab09/sin-cerrojos/motor.ts';
import type {
  Accion,
  Configuracion,
  Direccion,
  Estado,
  Operacion,
  Puntero,
} from '#dominio/laboratorios/lab09/sin-cerrojos/tipos.ts';

const { values } = parseArgs({
  options: { limite: { type: 'string', default: '20000000' }, solo: { type: 'string', default: '' } },
});
const LIMITE = Number(values.limite);

const alternativas = (estado: Estado): readonly Accion[] => motor.alternativas?.(estado) ?? [];
/** El mismo paso que da `motor.reducir`, sin preparar lo que se cuenta: aquí se dan millones y no se lee ninguno. */
const dar = (estado: Estado, accion: Accion): Estado =>
  (accion.tipo === 'recoger' ? recoger(estado) : avanzar(estado, accion.hilo))?.estado ?? estado;

const SACAR: Operacion = { tipo: 'sacar' };
const LEER: Operacion = { tipo: 'leer' };
const meter = (valor: number): Operacion => ({ tipo: 'meter', valor });
const publicar = (valor: number): Operacion => ({ tipo: 'publicar', valor });

type Programa = Pick<Configuracion, 'hilos' | 'inicial'>;
const PROGRAMAS: Readonly<Record<Configuracion['estructura'], readonly Programa[]>> = {
  pila: [
    {
      hilos: [
        [SACAR, meter(4)],
        [SACAR, meter(5)],
        [SACAR, SACAR],
      ],
      inicial: [1, 2],
    },
  ],
  cola: [
    {
      hilos: [
        [SACAR, meter(4)],
        [meter(5), SACAR],
        [SACAR, SACAR],
      ],
      inicial: [1],
    },
    {
      hilos: [
        [meter(7), SACAR],
        [meter(8), SACAR, meter(9)],
      ],
      inicial: [],
    },
  ],
  publicado: [
    {
      hilos: [
        [LEER, LEER],
        [publicar(2), publicar(3)],
        [LEER, publicar(4)],
      ],
      inicial: [1],
    },
  ],
};

/** `sacar() meter(4) | sacar()`: lo que hace cada hilo. */
const escribirPrograma = ({ hilos }: Programa): string =>
  hilos.map((suyas) => suyas.map(llamada).join(' ')).join(' | ');

/** 53 bits de un texto, para recordar millones de estados sin guardarlos. */
function resumir(texto: string): number {
  let [uno, otro] = [0xdeadbeef, 0x41c6ce57];
  for (let indice = 0; indice < texto.length; indice += 1) {
    const letra = texto.charCodeAt(indice);
    uno = Math.imul(uno ^ letra, 2_654_435_761);
    otro = Math.imul(otro ^ letra, 1_597_334_677);
  }
  uno = Math.imul(uno ^ (uno >>> 16), 2_246_822_507) ^ Math.imul(otro ^ (otro >>> 13), 3_266_489_909);
  otro = Math.imul(otro ^ (otro >>> 16), 2_246_822_507) ^ Math.imul(uno ^ (uno >>> 13), 3_266_489_909);
  return 4_294_967_296 * (2_097_151 & otro) + (uno >>> 0);
}

/**
 * Qué puede haber hecho ya cada operación que está a medias. Cada caso es lo que habría guardado si las
 * operaciones se hicieran de una en una y, por hilo, lo que devolverá la suya si ya ha hecho su efecto. Mientras
 * quede algún caso, la historia se explica. Es la misma pregunta que contesta `historia.ts` por otro camino, y al
 * final de cada historia las dos respuestas tienen que coincidir.
 */
interface Caso {
  readonly valores: readonly number[];
  readonly efectos: readonly (number | null | undefined)[];
}

const claveDeCaso = ({ valores, efectos }: Caso): string =>
  `${valores.join()}/${efectos.map((uno) => (uno === undefined ? '?' : String(uno))).join()}`;

/** Lo que devuelve una operación hecha de golpe, y lo que queda guardado. */
function deGolpe(
  estructura: Configuracion['estructura'],
  valores: readonly number[],
  operacion: Operacion,
): readonly [devuelve: number | null, quedan: readonly number[]] {
  if (operacion.tipo === 'publicar') return [null, [operacion.valor]];
  if (operacion.tipo === 'meter') {
    return [null, estructura === 'cola' ? [...valores, operacion.valor] : [operacion.valor, ...valores]];
  }
  return [valores[0] ?? null, operacion.tipo === 'leer' ? valores : valores.slice(1)];
}

/** Añade los casos en los que alguna operación a medias hace ya su efecto. */
function ampliar(estado: Estado, casos: readonly Caso[]): readonly Caso[] {
  const todos = new Map(casos.map((caso) => [claveDeCaso(caso), caso]));
  for (const { valores, efectos } of todos.values()) {
    for (const [orden, { paso }] of estado.marcha.entries()) {
      const operacion = operacionDe(estado, orden + 1);
      if (paso === null || operacion === undefined || efectos[orden] !== undefined) continue;
      const [devuelve, quedan] = deGolpe(estado.estructura, valores, operacion);
      const otro = {
        valores: quedan,
        efectos: efectos.map((uno, cual) => (cual === orden ? devuelve : uno)),
      };
      // Recorrer un `Map` pasa también por lo que se añade mientras tanto.
      todos.set(claveDeCaso(otro), otro);
    }
  }
  return [...todos.values()];
}

/** Los casos que quedan después de un paso. */
function despuesDe(antes: Estado, casos: readonly Caso[], accion: Accion, despues: Estado): readonly Caso[] {
  if (accion.tipo === 'recoger') return casos;
  const orden = accion.hilo - 1;
  const [estaba, esta] = [antes.marcha[orden], despues.marcha[orden]];
  if (estaba === undefined || esta === undefined) return casos;
  // En los casos cuenta que la operación ha empezado, aunque acabe en este mismo paso.
  const empezada: Estado = {
    ...antes,
    marcha: antes.marcha.map((uno, cual) => (cual === orden ? { ...uno, paso: uno.paso ?? 'crear' } : uno)),
  };
  const ampliados = ampliar(empezada, casos);
  if (esta.acabadas === estaba.acabadas) return ampliados;
  const devuelto = esta.historia.at(-1)?.resultado;
  return ampliados
    .filter(({ efectos }) => efectos[orden] === devuelto)
    .map(({ valores, efectos }) => ({
      valores,
      efectos: efectos.map((uno, cual) => (cual === orden ? undefined : uno)),
    }));
}

const GUARDADO = 'lo que hay guardado es lo que dejaría alguna fila';

/** Si en algún caso queda guardado lo que hay, con las operaciones que ya han cambiado la estructura y ninguna más. */
function seExplicaLoGuardado(estado: Estado, casos: readonly Caso[]): boolean {
  const hay = contenido(estado).join();
  return casos.some(
    ({ valores, efectos }) =>
      valores.join() === hay &&
      estado.marcha.every(
        (hilo, orden) =>
          operacionDe(estado, orden + 1)?.tipo === 'leer' ||
          (efectos[orden] !== undefined) === haHechoSuEfecto(hilo),
      ),
  );
}

/**
 * Lo que decide cómo puede seguir la historia, y nada más. Las direcciones se nombran por el orden en que se
 * llega a ellas y las épocas se cuentan desde la actual, así que dos estados que solo se diferencian en eso son
 * el mismo.
 */
function claveDe(estado: Estado, casos: readonly Caso[]): number {
  const { nodos, cabeza, final, epoca, marcha, retirados, rotura } = estado;
  const nombres = new Map<Direccion, number>();
  const partes: string[] = [];
  const nombrar = (a: Direccion | null): string => {
    if (a === null) return '-';
    const suyo = nombres.get(a);
    if (suyo !== undefined) return String(suyo);
    nombres.set(a, nombres.size);
    return String(nombres.size - 1);
  };
  const puntero = ({ a, cuenta }: Puntero): string => `${nombrar(a)}.${cuenta}`;
  partes.push(puntero(cabeza), puntero(final));
  for (const { acabadas, paso, registros, valor, peligros, dentro, cajon } of marcha) {
    partes.push(
      `${acabadas}${paso ?? ''}`,
      ...(['nuevo', 'viejo', 'final', 'siguiente'] as const).map((cual) => {
        const suyo = registros[cual];
        return suyo === undefined ? '' : puntero(suyo);
      }),
      `${valor ?? ''};${peligros.map(nombrar).join()};${dentro === null ? '' : dentro - epoca};${cajon.map(nombrar).join()}`,
    );
  }
  for (const uno of retirados) {
    partes.push(`${nombrar(uno.direccion)}:${uno.hilo}:${uno.epoca - epoca}:${uno.lectores.join()}`);
  }
  // Los nodos a los que nadie llega ya no cuentan. Al recorrer los que sí, pueden salir otros.
  for (const [direccion] of nombres) {
    const nodo = nodoEn(nodos, direccion);
    if (nodo !== undefined) partes.push(`${nodo.estado}${nodo.valor}${puntero(nodo.siguiente)}`);
  }
  return resumir(`${partes.join(' ')}|${casos.map(claveDeCaso).sort().join(' ')}|${rotura?.hilo ?? ''}`);
}

const recorrido = z.object({
  estructura: z.enum(['pila', 'cola', 'publicado']),
  recuperacion: z.enum(['nunca', 'contador', 'peligro', 'epocas', 'rcu', 'inmediata']),
  /** Lo que hace cada hilo. */
  programa: z.string(),
  estados: z.number(),
  finales: z.number(),
  /** Si se han mirado todos. */
  enteros: z.boolean(),
  /** Estados en los que falla cada comprobación. */
  fallos: z.record(z.string(), z.number()),
});
type Recorrido = z.infer<typeof recorrido>;

const [LINEALIZABLE, ...LAS_DEMAS] = motor.invariantes;

function recorrer(configuracion: Configuracion): Recorrido {
  const inicial = motor.iniciar(configuracion);
  // Un `Set` admite 2^24 elementos: se reparten en varios.
  const vistos = Array.from({ length: 16 }, () => new Set<number>());
  const esNuevo = (estado: Estado, casos: readonly Caso[]): boolean => {
    const clave = claveDe(estado, casos);
    const cajon = vistos[clave % vistos.length];
    if (cajon === undefined || cajon.has(clave)) return false;
    cajon.add(clave);
    return true;
  };
  const primeros: readonly Caso[] = [
    { valores: configuracion.inicial, efectos: configuracion.hilos.map(() => undefined) },
  ];
  esNuevo(inicial, primeros);
  const pendientes: (readonly [Estado, readonly Caso[]])[] = [[inicial, primeros]];
  const fallos: Record<string, number> = {};
  const falla = (nombre: string): void => {
    fallos[nombre] = (fallos[nombre] ?? 0) + 1;
  };
  let [estados, finales] = [0, 0];
  for (let turno = pendientes.pop(); turno !== undefined; turno = pendientes.pop()) {
    const [estado, casos] = turno;
    estados += 1;
    for (const { nombre, seCumple } of LAS_DEMAS) if (!seCumple(estado)) falla(nombre);
    if (estado.rotura === null) {
      if (casos.length === 0 && LINEALIZABLE !== undefined) falla(LINEALIZABLE.nombre);
      if (!seExplicaLoGuardado(estado, casos)) falla(GUARDADO);
    }
    const acciones = alternativas(estado);
    if (acciones.length === 0) {
      finales += 1;
      if (estado.rotura === null && LINEALIZABLE?.seCumple(estado) !== casos.length > 0) {
        throw new Error(`las dos cuentas no coinciden: ${JSON.stringify(estado)}`);
      }
    }
    if (estados + pendientes.length >= LIMITE) break;
    for (const accion of acciones) {
      const siguiente = dar(estado, accion);
      const quedan = despuesDe(estado, casos, accion, siguiente);
      if (esNuevo(siguiente, quedan)) pendientes.push([siguiente, quedan]);
    }
  }
  const { estructura, recuperacion } = configuracion;
  const programa = escribirPrograma(configuracion);
  return { estructura, recuperacion, programa, estados, finales, enteros: pendientes.length === 0, fallos };
}

const ARCHIVO = new URL('resultados/exploracion.json', import.meta.url);
type Combinacion = Pick<Recorrido, 'estructura' | 'recuperacion'>;
const nombreDe = ({ estructura, recuperacion }: Combinacion): string => `${estructura}-${recuperacion}`;
const claveDeRecorrido = (uno: Combinacion & Pick<Recorrido, 'programa'>): string =>
  `${nombreDe(uno)}: ${uno.programa}`;

const COMBINACIONES = recorrido.shape.estructura.options.flatMap((estructura) =>
  recorrido.shape.recuperacion.options
    // El objeto publicado se cambia con `exchange`, que no compara nada: un contador no pinta nada ahí.
    .filter((recuperacion) => estructura !== 'publicado' || recuperacion !== 'contador')
    .flatMap((recuperacion) =>
      PROGRAMAS[estructura].map((programa) => ({ estructura, recuperacion, ...programa })),
    ),
);

/** Guarda un recorrido en su sitio, sin tocar los demás. */
function guardar(hecho: Recorrido): void {
  const antes = existsSync(ARCHIVO)
    ? z.object({ recorridos: z.array(recorrido) }).parse(JSON.parse(readFileSync(ARCHIVO, 'utf8'))).recorridos
    : [];
  const porClave = new Map([...antes, hecho].map((uno) => [claveDeRecorrido(uno), uno]));
  const recorridos = COMBINACIONES.flatMap(
    (una) => porClave.get(claveDeRecorrido({ ...una, programa: escribirPrograma(una) })) ?? [],
  );
  writeFileSync(ARCHIVO, `${JSON.stringify({ limite: LIMITE, recorridos }, null, 2)}\n`);
}

for (const combinacion of COMBINACIONES) {
  if (values.solo !== '' && values.solo !== nombreDe(combinacion)) continue;
  const hecho = recorrer({ ...combinacion, turnos: [] });
  process.stdout.write(`${JSON.stringify(hecho)}\n`);
  guardar(hecho);
}
