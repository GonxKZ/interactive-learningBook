/**
 * Mide en la GPU de la máquina todos los programas de la mesa `techo`.
 *
 *   node pruebas/lab12/techo/contrastar.ts               mide y escribe
 *   node pruebas/lab12/techo/contrastar.ts --sumar       mide otra tanda y la añade a la guardada
 *   node pruebas/lab12/techo/contrastar.ts --dentro      mide solo `dentro.cu`, que va por ciclos, y escribe
 *   node pruebas/lab12/techo/contrastar.ts --sin-medir   vuelve a escribir con los tiempos guardados
 *
 * El techo de cada parte es lo más que se le ha visto dar, por ciclo: en los programas `cuentas`, que ejecuta
 * `techo.cu`, o en los de `dentro.cu`, que no salen del SM. El de la memoria es lo más que ha dado al leer una región
 * que solo cabe en ella. Con los techos y con lo que hace cada programa se escribe `medidas.ts`, que es todo lo que la
 * mesa sabe de esta máquina. Los tiempos quedan en `medido.json`, y `contraste.prueba.ts` los compara con los techos
 * sin necesitar la GPU.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { format, resolveConfig } from 'prettier';
import { z } from 'zod';
import type { Medicion } from '#dominio/evidencia/evidencia.ts';
import { gastoDe } from '#dominio/laboratorios/lab12/techo/programa.ts';
import type { Programa } from '#dominio/laboratorios/lab12/techo/programa.ts';
import { techoDe } from '#dominio/laboratorios/lab12/techo/tejados.ts';
import type { Momento, Tejados } from '#dominio/laboratorios/lab12/techo/tejados.ts';
import { compilar, ejecutar, entorno, herramientas, huella } from '../comun/gpu.ts';
import { CASOS, TANDA } from './casos.ts';
import { cercaDe, mediana, repeticionesDe } from './repeticiones.ts';
import type { Repeticion } from './repeticiones.ts';

const FUENTE = new URL('./techo.cu', import.meta.url);
const DENTRO = new URL('./dentro.cu', import.meta.url);
const OPCIONES = ['-O3', '-arch=sm_89', '-std=c++20'];
const AISLAMIENTO =
  'flock sobre el cerrojo de la GPU y nice -n 10; una vuelta de calentamiento y cinco repeticiones por programa, con una lectura de la memoria antes y después de cada una';

const salida = z.object({
  id: z.string(),
  flop: z.number(),
  bytes: z.number(),
  repeticiones: z.array(z.object({ ns: z.number(), mhz: z.number(), memoria: z.number() })).nonempty(),
});

/** Cuántas veces por nanosegundo se ha repetido lo más pequeño del programa. */
const ritmoDe = (
  { flop, bytes }: { readonly flop: number; readonly bytes: number },
  gasto: { readonly flop: number; readonly l2: number; readonly l1: number },
  ns: number,
): number => (gasto.flop > 0 ? flop / gasto.flop : bytes / Math.max(gasto.l2, gasto.l1)) / ns;

const herramientasGuardadas = z.object({
  nvcc: z.string(),
  controlador: z.string(),
  gpu: z.string(),
  capacidad: z.string(),
});
/** Lo que mide `dentro.cu`, por ciclo de los SM. */
const loDeDentro = z.object({
  huella: z.string(),
  /** De cada tesela, las que caben en un SM. */
  caben: z.record(z.string(), z.number()),
  /** Bytes que da la memoria compartida, según los que trae cada lectura. */
  compartida: z.record(z.string(), z.number()),
  /** Operaciones que hacen las unidades, con claves como `float fma`. */
  unidades: z.record(z.string(), z.number()),
});
const guardado = z.object({
  programa: z.string(),
  huella: z.string(),
  herramientas: herramientasGuardadas,
  entorno: z.object({
    procesador: z.string(),
    sistema: z.string(),
    compilador: z.string(),
    opciones: z.string(),
    aislamiento: z.string(),
    cargaInicial: z.number(),
    fecha: z.string(),
  }),
  dentro: loDeDentro,
  casos: z.array(
    z.object({
      clave: z.string(),
      ritmos: z.array(z.number()),
      mhz: z.array(z.number()),
      memoria: z.array(z.number()),
    }),
  ),
});
type Guardado = z.infer<typeof guardado>;

function medirDentro(): Guardado['dentro'] {
  const lineas = ejecutar(compilar(DENTRO, OPCIONES), '')
    .trim()
    .split('\n')
    .map((linea) => linea.split(' '));
  const de = (que: string): Readonly<Record<string, number>> =>
    Object.fromEntries(
      lineas
        .filter(([nombre]) => nombre === que)
        .map((linea) => [linea.slice(1, -1).join(' '), Number(linea.at(-1))]),
    );
  return {
    huella: huella(DENTRO),
    caben: de('caben'),
    compartida: de('compartida'),
    unidades: de('unidades'),
  };
}

/** Ejecuta todos los programas en la GPU. */
function medir(): Guardado {
  const versiones = herramientas();
  const binario = compilar(FUENTE, OPCIONES);
  const hechos: Guardado['casos'] = [];
  for (let desde = 0; desde < CASOS.length; desde += TANDA) {
    const tanda = CASOS.slice(desde, desde + TANDA);
    process.stdout.write(
      `Midiendo ${desde + tanda.length} de ${CASOS.length} programas en ${versiones.gpu}…\n`,
    );
    const lineas = ejecutar(binario, tanda.map(({ linea }) => `${linea}\n`).join(''))
      .trim()
      .split('\n');
    for (const [i, { clave, programa }] of tanda.entries()) {
      const uno = salida.parse(JSON.parse(lineas[i] ?? ''));
      if (uno.id !== String(desde + i)) throw new Error(`La línea ${i} no es la de «${clave}»`);
      const gasto = gastoDe(programa);
      hechos.push({
        clave,
        ritmos: uno.repeticiones.map(({ ns }) => Number(ritmoDe(uno, gasto, ns).toPrecision(6))),
        mhz: uno.repeticiones.map(({ mhz }) => mhz),
        memoria: uno.repeticiones.map(({ memoria }) => memoria),
      });
    }
  }
  return {
    programa: 'techo.cu',
    huella: huella(FUENTE),
    herramientas: versiones,
    entorno: entorno(versiones, OPCIONES.join(' '), AISLAMIENTO),
    dentro: medirDentro(),
    casos: hechos,
  };
}

async function guardar(destino: string, texto: string, parser: 'json' | 'typescript'): Promise<void> {
  const url = new URL(destino, import.meta.url);
  writeFileSync(url, await format(texto, { ...((await resolveConfig(url)) ?? {}), parser }));
}

const { values } = parseArgs({
  options: {
    'sin-medir': { type: 'boolean', default: false },
    sumar: { type: 'boolean', default: false },
    dentro: { type: 'boolean', default: false },
  },
});
const leer = (): Guardado => {
  const antes: unknown = JSON.parse(readFileSync(new URL('./medido.json', import.meta.url), 'utf8'));
  return guardado.parse(values.dentro ? { ...z.looseObject({}).parse(antes), dentro: medirDentro() } : antes);
};

/** Las repeticiones de dos tandas del mismo programa, juntas. */
function sumar(antes: Guardado, ahora: Guardado): Guardado {
  if (antes.huella !== ahora.huella) throw new Error('Lo guardado se midió con otro programa: no se suma');
  return {
    ...ahora,
    casos: ahora.casos.map((uno, i) => {
      const otro = antes.casos[i];
      if (otro?.clave !== uno.clave) throw new Error(`Falta la medida de «${uno.clave}»`);
      return {
        clave: uno.clave,
        ritmos: [...otro.ritmos, ...uno.ritmos],
        mhz: [...otro.mhz, ...uno.mhz],
        memoria: [...otro.memoria, ...uno.memoria],
      };
    }),
  };
}

const medido = ((): Guardado => {
  if (values['sin-medir'] || values.dentro) return leer();
  return values.sumar ? sumar(leer(), medir()) : medir();
})();

// Se guarda antes de resumirlo: si el resumen falla, se corrige y se repite con `--sin-medir`.
if (!values['sin-medir']) await guardar('./medido.json', JSON.stringify(medido), 'json');

interface Medido {
  readonly clave: string;
  readonly programa: Programa;
  readonly repeticiones: readonly Repeticion[];
}
const LECTURA = Math.max(...medido.casos.flatMap(({ memoria }) => memoria));
const medidos: readonly Medido[] = CASOS.map(({ clave, programa }, i) => {
  const suyo = medido.casos[i];
  if (suyo?.clave !== clave) throw new Error(`Falta la medida de «${clave}»`);
  return { clave, programa, repeticiones: repeticionesDe(suyo, LECTURA) };
});

/** Los SM al reloj que llevaban en la mitad de las medidas, y la memoria a lo más que ha dado al leerla. */
const NORMAL: Momento = {
  mhz: mediana(medidos.flatMap(({ repeticiones }) => repeticiones.map(({ mhz }) => mhz))),
  memoria: LECTURA,
};

const cuentas = medidos.filter(({ programa }) => programa.nombre === 'cuentas');
/** Lo más que se ha visto por ciclo en los programas que cumplen algo, o en los de `dentro.cu`. */
const mejor = (
  cual: (programa: Programa) => boolean,
  cuanto: (programa: Programa) => number,
  ...deDentro: readonly (number | undefined)[]
): number =>
  Math.ceil(
    Math.max(
      ...deDentro.map((uno) => uno ?? Number.NaN),
      ...cuentas
        .filter(({ programa }) => cual(programa))
        .flatMap(({ programa, repeticiones }) =>
          cercaDe(repeticiones, NORMAL.mhz).map(({ ritmo, mhz }) => (ritmo * cuanto(programa) * 1000) / mhz),
        ),
    ),
  );
const { compartida, unidades } = medido.dentro;
const enSitio = (sitio: 'l2' | 'l1', ...deDentro: readonly (number | undefined)[]): number =>
  mejor(
    (programa) => programa.sitio === sitio,
    (programa) => gastoDe(programa)[sitio],
    ...deDentro,
  );
const unidad = (precision: 'float' | 'double', operacion: 'suma' | 'fma'): number =>
  mejor(
    (programa) => programa.precision === precision && programa.operacion === operacion,
    (programa) => gastoDe(programa).flop,
    unidades[`${precision} ${operacion}`],
  );
const tejados: Tejados = {
  gpu: medido.herramientas.gpu,
  l1: { 4: compartida['4'] ?? Number.NaN, 8: enSitio('l1', compartida['8'], compartida['16']) },
  l2: enSitio('l2'),
  unidades: {
    float: { suma: unidad('float', 'suma'), fma: unidad('float', 'fma') },
    double: { suma: unidad('double', 'suma'), fma: unidad('double', 'fma') },
  },
};
// De cada programa se guarda qué parte de su techo alcanza, que apenas depende de los relojes.
const alcanza = Object.fromEntries(
  medidos.map(({ clave, programa, repeticiones }) => [
    clave,
    Math.round(
      1000 *
        Math.max(
          ...cercaDe(repeticiones, NORMAL.mhz).map(
            ({ ritmo, mhz, escalon }) =>
              ritmo / techoDe(programa, tejados, { mhz, memoria: NORMAL.memoria * escalon }).ritmo,
          ),
        ),
    ) / 1000,
  ]),
);

await guardar(
  '../../../src/domain/laboratorios/lab12/techo/medidas.ts',
  `/**
 * Lo que da de sí ${medido.herramientas.gpu}, con nvcc ${medido.herramientas.nvcc} y el controlador ${medido.herramientas.controlador}, y qué
 * parte de su techo alcanza cada programa. Lo escribe \`pruebas/lab12/techo/contrastar.ts\`: no se edita a mano.
 */
import type { Momento, Tejados } from './tejados.ts';

export const TEJADOS: Tejados = ${JSON.stringify(tejados)};

/** El reloj de los SM en la mitad de las medidas, y lo más que ha dado la memoria al leerla. */
export const NORMAL: Momento = ${JSON.stringify(NORMAL)};

/** Lo que alcanza en su mejor repetición. Uno es el techo. */
export const ALCANZA: Readonly<Record<string, number>> = ${JSON.stringify(alcanza)};
`,
  'typescript',
);
const curva = (sitio: 'memoria' | 'l2' | 'l1') => {
  const [primero, ...resto] = medidos.flatMap(({ programa, repeticiones }) => {
    const { nombre, precision, operacion, cuentas: x } = programa;
    const [una, ...otras] = repeticiones.map(({ ritmo }) => Math.round(ritmo * gastoDe(programa).flop * 1e9));
    return nombre === 'cuentas' &&
      precision === 'float' &&
      operacion === 'fma' &&
      programa.sitio === sitio &&
      una !== undefined
      ? [{ x: x / 2, repeticiones: [una, ...otras] as const }]
      : [];
  });
  if (primero === undefined) throw new Error('No se ha medido la curva');
  return [primero, ...resto] as const;
};
const medicion: Medicion = {
  id: 'ocupacion-y-techos/tejados',
  huella: medido.huella,
  pregunta: '¿Cuántas operaciones por segundo hace la GPU según las que hay que hacer con cada byte?',
  magnitud: 'Operaciones por segundo',
  unidad: 'FLOP/s',
  variable: 'FLOP por byte',
  entorno: medido.entorno,
  series: [
    { nombre: 'Datos en la L1 de cada SM (64 KiB)', puntos: curva('l1') },
    { nombre: 'Datos en la L2 (4 MiB)', puntos: curva('l2') },
    { nombre: 'Datos en la memoria de la tarjeta (256 MiB)', puntos: curva('memoria') },
  ],
  amenazas: [
    'El reloj de los SM baja con la carga y la temperatura, y la memoria tiene varias velocidades: cada repetición lleva apuntado cómo iban.',
    'Los bytes se cuentan por lo que pide el programa. Los contadores de la GPU necesitan permisos de administrador y no se han usado.',
  ],
};
await guardar('./medidas.json', JSON.stringify(medicion), 'json');
process.stdout.write('Guardados medidas.ts, medido.json y medidas.json.\n');
