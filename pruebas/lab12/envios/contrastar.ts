/**
 * Contraste de la mesa de los envíos con la GPU de la máquina.
 *
 *   node pruebas/lab12/envios/contrastar.ts              mide todo
 *   node pruebas/lab12/envios/contrastar.ts --azar 200   con menos planes al azar
 *
 * 1. `parametros.cu` mide cuánto tardan las copias y las llamadas, y una traza de Nsight Systems, cuánto
 *    tardan los kernels y lo que pasa entre una orden y la siguiente. Con eso se escribe `medidas.ts`, que
 *    es todo lo que el motor sabe de esta máquina.
 * 2. `tuberia.cu` ejecuta los planes de `casos.ts` y sus tiempos se guardan en `medido.json`.
 *
 * `contraste.prueba.ts` compara después cada tiempo con el que predice el motor, sin necesitar la GPU.
 */
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { format, resolveConfig } from 'prettier';
import { z } from 'zod';
import type { Medicion } from '#dominio/evidencia/evidencia.ts';
import { interpolar } from '#dominio/laboratorios/lab12/comun/serie.ts';
import type { Serie } from '#dominio/laboratorios/lab12/comun/serie.ts';
import type { MedidasDeEnvios } from '#dominio/laboratorios/lab12/envios/maquina.ts';
import { compilar, ejecutar, entorno, herramientas, huella, mediana } from '../comun/gpu.ts';
import { AL_AZAR, SEMILLA, casos, huellaDeLosCasos, linea } from './casos.ts';
import { trazar } from './traza.ts';
import type { Trazado } from './traza.ts';

const PARAMETROS = new URL('./parametros.cu', import.meta.url);
const TUBERIA = new URL('./tuberia.cu', import.meta.url);
const OPCIONES = ['-O3', '-arch=sm_89', '-std=c++20', '-Xcompiler', '-march=native'];
const AISLAMIENTO =
  'flock sobre el cerrojo de la GPU y nice -n 10; copia testigo antes y después de cada repetición; cinco repeticiones por plan';
const TRAMO = 2 ** 20;
/** Frecuencia de la GPU a la que se guardan los tiempos de los kernels. */
const MHZ = 2400;

const { values } = parseArgs({ options: { azar: { type: 'string', default: String(AL_AZAR) } } });

const conBytes = { bytes: z.number() };
const salidaDeParametros = z.object({
  gpu: z.string(),
  vueltasLigero: z.number(),
  vueltasPesado: z.number(),
  copias: z.array(z.object({ ...conBytes, sentido: z.enum(['ida', 'vuelta']), ns: z.number() })),
  aisladas: z.array(
    z.object({
      ...conBytes,
      memoria: z.enum(['fijada', 'paginable']),
      sentido: z.enum(['ida', 'vuelta']),
      gpuNs: z.number(),
      vuelveNs: z.number(),
      enteraNs: z.number(),
    }),
  ),
  ternas: z.array(z.object({ ...conBytes, ns: z.number() })),
  aLaVez: z.array(
    z.object({
      ...conBytes,
      idaSolaNs: z.number(),
      vueltaSolaNs: z.number(),
      idaJuntaNs: z.number(),
      vueltaJuntaNs: z.number(),
    }),
  ),
  llamadas: z.object({
    copiaNs: z.number(),
    lanzamientoNs: z.number(),
    eventoNs: z.number(),
    sincronizarVacioNs: z.number(),
  }),
  usar: z.array(z.object({ ...conBytes, ns: z.number() })),
});
type Parametros = z.infer<typeof salidaDeParametros>;

/**
 * Lo mejor de varias tandas. Cada parámetro se mide en tres momentos distintos y se guarda el menor tiempo:
 * cuando el enlace PCIe o la memoria bajan de velocidad, o la máquina está ocupada, todo tarda más, nunca menos.
 */
function loMejor(tandas: readonly Parametros[]): Parametros {
  const [primera, ...otras] = tandas;
  if (primera === undefined) throw new Error('No se ha medido ninguna tanda');
  type Fila = Readonly<Record<string, number | string>>;
  const menor = <F extends Fila>(fila: F, iguales: readonly (Fila | undefined)[]): F => ({
    ...fila,
    ...Object.fromEntries(
      Object.entries(fila)
        .filter(([campo]) => /ns$/iu.test(campo))
        .map(([campo, ns]) => [campo, Math.min(...[ns, ...iguales.map((una) => una?.[campo])].map(Number))]),
    ),
  });
  const filas = <F extends Fila>(cuales: (una: Parametros) => readonly F[]): F[] =>
    cuales(primera).map((fila, i) =>
      menor(
        fila,
        otras.map((una) => cuales(una)[i]),
      ),
    );
  return {
    ...primera,
    copias: filas((una) => una.copias),
    aisladas: filas((una) => una.aisladas),
    ternas: filas((una) => una.ternas),
    aLaVez: filas((una) => una.aLaVez),
    llamadas: menor(
      primera.llamadas,
      otras.map((una) => una.llamadas),
    ),
    usar: filas((una) => una.usar),
  };
}

/** Lo mismo con las trazas: de cada kernel, el menor tiempo de los tres; de lo demás, la mediana. */
function mejorTraza(trazas: readonly Trazado[]): Trazado {
  const [primera] = trazas;
  if (primera === undefined) throw new Error('No hay ninguna traza');
  const medianas = <C extends string>(
    cuales: (una: Trazado) => Readonly<Record<C, number>>,
    campos: readonly C[],
  ) =>
    Object.fromEntries(
      campos.map((campo) => [campo, redonda(mediana(trazas.map((una) => cuales(una)[campo])))]),
    );
  const tamanos = [...new Set(trazas.flatMap(({ kernels }) => kernels.map(({ bytes }) => bytes)))];
  return {
    kernels: tamanos
      .sort((a, b) => a - b)
      .map((bytes) => ({
        bytes,
        ns: Math.min(
          ...trazas.flatMap(({ kernels }) =>
            kernels.filter((uno) => uno.bytes === bytes).map(({ ns }) => ns),
          ),
        ),
      })),
    arranque: { ...primera.arranque, ...medianas((una) => una.arranque, ['ida', 'calculo', 'vuelta']) },
    traspaso: {
      ...primera.traspaso,
      ...medianas((una) => una.traspaso, ['ida-calculo', 'calculo-vuelta', 'vuelta-ida']),
    },
    aviso: { ...primera.aviso, ...medianas((una) => una.aviso, ['stream', 'evento', 'todo']) },
  };
}

const TANDAS = 3;
const enTandas = <T>(medir: () => T): readonly T[] => Array.from({ length: TANDAS }, medir);

const redonda = (ns: number): number => Math.round(ns);

/** Una serie con los nanosegundos redondeados, que no baja al crecer el tamaño. */
function serie(puntos: readonly { readonly bytes: number; readonly ns: number }[]): Serie {
  let mayor = 0;
  const ns = puntos.map((punto) => (mayor = Math.max(mayor, redonda(punto.ns))));
  return { bytes: puntos.map(({ bytes }) => bytes), ns };
}

/**
 * Nsight Systems alarga un poco los traspasos, porque apunta cada orden. El total sale de las ternas, que se
 * miden sin él, y la traza dice cómo se reparte entre los tres.
 */
function traspasos(
  p: Parametros,
  ida: Serie,
  vuelta: Serie,
  { traspaso, kernels }: Trazado,
): Trazado['traspaso'] {
  const kernel = serie(kernels);
  const total = mediana(
    p.ternas.map(
      ({ bytes, ns }) => ns - [ida, vuelta, kernel].reduce((suma, una) => suma + interpolar(una, bytes), 0),
    ),
  );
  const enLaTraza = Object.values(traspaso).reduce((suma, ns) => suma + ns, 0);
  const parte = (ns: number): number => redonda((ns * total) / enLaTraza);
  return {
    'ida-calculo': parte(traspaso['ida-calculo']),
    'calculo-vuelta': parte(traspaso['calculo-vuelta']),
    'vuelta-ida': parte(traspaso['vuelta-ida']),
  };
}

function medidasDe(p: Parametros, ligero: Trazado, pesado: Trazado): MedidasDeEnvios {
  const copia = (sentido: 'ida' | 'vuelta'): Serie =>
    serie(p.copias.filter((una) => una.sentido === sentido));
  const [ida, vuelta] = [copia('ida'), copia('vuelta')];
  const aislada = (memoria: string, sentido: string) =>
    p.aisladas.filter((una) => una.memoria === memoria && una.sentido === sentido);
  // Hasta un tramo, la llamada vuelve cuando el procesador ha llenado un solo búfer.
  const llenar = aislada('paginable', 'ida')
    .filter(({ bytes }) => bytes <= TRAMO)
    .map(({ bytes, vuelveNs }) => ({ bytes, ns: Math.max(0, vuelveNs - p.llamadas.copiaNs) }));
  // A la vuelta, lo que tarda de más que la fijada, sin contar que el procesador tiene que despertarse.
  const fijadas = aislada('fijada', 'vuelta');
  const vaciar = aislada('paginable', 'vuelta')
    .filter(({ bytes }) => bytes <= TRAMO)
    .map(({ bytes, enteraNs }, i) => ({
      bytes,
      ns: Math.max(0, enteraNs - (fijadas[i]?.enteraNs ?? 0) - ligero.aviso.stream),
    }));
  // Entre 16 y 64 MiB hay 48 tramos más: lo que cada uno tarda de más que una copia fijada es el hueco.
  const hueco = (sentido: 'ida' | 'vuelta'): number => {
    const de = (mib: number): number =>
      aislada('paginable', sentido).find(({ bytes }) => bytes === mib * TRAMO)?.enteraNs ?? 0;
    return redonda((de(64) - de(16)) / 48 - interpolar(sentido === 'ida' ? ida : vuelta, TRAMO));
  };
  const juntas = p.aLaVez.map((una) => ({
    ida: una.idaSolaNs / una.idaJuntaNs,
    vuelta: una.vueltaSolaNs / una.vueltaJuntaNs,
  }));
  const tresCifras = (valor: number): number => Math.round(valor * 1000) / 1000;
  return {
    gpu: p.gpu,
    mhz: MHZ,
    llamadas: {
      copia: redonda(p.llamadas.copiaNs),
      lanzamiento: redonda(p.llamadas.lanzamientoNs),
      evento: redonda(p.llamadas.eventoNs),
      sincronizar: redonda(p.llamadas.sincronizarVacioNs),
    },
    arranque: ligero.arranque,
    traspaso: traspasos(p, ida, vuelta, ligero),
    aviso: ligero.aviso,
    ida,
    vuelta,
    escondida: {
      tramo: TRAMO,
      buferes: 2,
      llenar: serie(llenar),
      vaciar: serie(vaciar),
      hueco: { ida: hueco('ida'), vuelta: hueco('vuelta') },
    },
    calculo: { ligero: serie(ligero.kernels), pesado: serie(pesado.kernels) },
    vueltasDelCalculo: { ligero: p.vueltasLigero, pesado: p.vueltasPesado },
    usar: serie(p.usar),
    aLaVez: {
      ida: tresCifras(mediana(juntas.map((una) => una.ida))),
      vuelta: tresCifras(mediana(juntas.map((una) => una.vuelta))),
    },
  };
}

/** Guarda con el formato del repositorio, para que volver a medir no cambie más que los datos. */
async function guardar(destino: URL, texto: string, parser: 'json' | 'typescript'): Promise<void> {
  const configuracion = (await resolveConfig(destino)) ?? {};
  writeFileSync(destino, await format(texto, { ...configuracion, parser }));
}

const versiones = herramientas();
process.stdout.write(`Midiendo los parámetros en ${versiones.gpu}…\n`);
const tuberia = compilar(TUBERIA, OPCIONES);
const deParametros = compilar(PARAMETROS, OPCIONES);
const parametros = loMejor(enTandas(() => salidaDeParametros.parse(JSON.parse(ejecutar(deParametros, '')))));
const paraLaTraza = (calculo: 'ligero' | 'pesado'): string =>
  Array.from({ length: 15 }, (_, i) => 2 ** (12 + i))
    .flatMap((trozo) =>
      (['al-final', 'cada-trozo', 'por-evento'] as const).map((espera) => ({
        memoria: 'fijada' as const,
        bytes: 4 * trozo,
        trozos: 4,
        streams: [1, 1, 1, 1],
        calculo,
        espera,
        usar: false,
      })),
    )
    .map((plan, i) => `${linea({ grupo: 'rejilla', streams: 1, plan }, `t${i}`)}\n`)
    .join('');
process.stdout.write('Trazando la tubería con Nsight Systems…\n');
const medidas = medidasDe(
  parametros,
  mejorTraza(enTandas(() => trazar(tuberia, paraLaTraza('ligero'), MHZ))),
  mejorTraza(enTandas(() => trazar(tuberia, paraLaTraza('pesado'), MHZ))),
);
// Si el procesador está muy repartido, las llamadas y los avisos tardan varias veces más y lo que se midiera
// después no valdría. Con la máquina tranquila una copia se encola en unos 2 µs y el aviso llega en unos 4.
if (medidas.llamadas.copia > 3000 || medidas.aviso.stream > 7000) {
  throw new Error(
    `La máquina está demasiado ocupada para medir: encolar una copia tarda ${medidas.llamadas.copia} ns y enterarse de que ha acabado, ${medidas.aviso.stream} ns`,
  );
}
await guardar(
  new URL('../../../src/domain/laboratorios/lab12/envios/medidas.ts', import.meta.url),
  `/**
 * Lo que tarda cada cosa en ${versiones.gpu}, con nvcc ${versiones.nvcc} y el controlador ${versiones.controlador}.
 * Lo escribe \`pruebas/lab12/envios/contrastar.ts\` con lo que miden \`parametros.cu\` y Nsight Systems: no se
 * edita a mano. Todo en nanosegundos.
 */
import type { MedidasDeEnvios } from './maquina.ts';

export const MEDIDAS: MedidasDeEnvios = ${JSON.stringify(medidas)};
`,
  'typescript',
);

const lista = casos(Number(values.azar));
process.stdout.write(`Ejecutando ${lista.length} planes…\n`);
// En lotes, para soltar la GPU de vez en cuando: la comparten más equipos.
const LOTE = 60;
const lineas = Array.from({ length: Math.ceil(lista.length / LOTE) }, (_, lote) =>
  lista.slice(lote * LOTE, (lote + 1) * LOTE).map((uno, i) => `${linea(uno, String(lote * LOTE + i))}\n`),
).flatMap((lote) => ejecutar(tuberia, lote.join('')).trim().split('\n'));
const repeticion = z.object({ ns: z.number(), mhz: z.number() });
const tiempos = lineas.map((texto, i) => {
  const { id, repeticiones, viejos } = z
    .object({ id: z.string(), viejos: z.number(), repeticiones: z.array(repeticion) })
    .parse(JSON.parse(texto));
  if (id !== String(i)) throw new Error(`La línea ${i + 1} no corresponde al plan medido: ${texto}`);
  return { repeticiones, viejos };
});
if (tiempos.length !== lista.length) throw new Error(`Faltan planes: ${tiempos.length} de ${lista.length}`);

const fuente = huella(TUBERIA);
const medio = entorno(versiones, OPCIONES.join(' '), AISLAMIENTO);
await guardar(
  new URL('./medido.json', import.meta.url),
  JSON.stringify({
    programa: 'tuberia.cu',
    huella: fuente,
    huellaDeLosParametros: huella(PARAMETROS),
    herramientas: versiones,
    entorno: medio,
    semilla: SEMILLA,
    alAzar: Number(values.azar),
    huellaDeLosCasos: huellaDeLosCasos(lista),
    ns: tiempos.map(({ repeticiones }) => repeticiones.map(({ ns }) => ns)),
    mhz: tiempos.map(({ repeticiones }) => repeticiones.map(({ mhz }) => mhz)),
    viejos: tiempos.map(({ viejos }) => viejos),
  }),
  'json',
);

const curva = (calculo: 'ligero' | 'pesado') => {
  const [primero, ...resto] = lista.flatMap(({ grupo, plan }, i) => {
    const [una, ...otras] = tiempos[i]?.repeticiones ?? [];
    return grupo === 'trozos' && plan.calculo === calculo && una !== undefined
      ? [{ x: plan.trozos, repeticiones: [una.ns, ...otras.map(({ ns }) => ns)] as const }]
      : [];
  });
  if (primero === undefined) throw new Error('No se ha medido la curva de los trozos');
  return [primero, ...resto] as const;
};
const medicion: Medicion = {
  id: 'streams-y-grafos/tiempo-por-trozos',
  huella: fuente,
  pregunta: '¿Cuánto se tarda en subir, calcular y bajar los mismos 16 MiB partidos en más y más trozos?',
  magnitud: 'Tiempo total',
  unidad: 'ns',
  variable: 'Trozos, repartidos entre 4 streams',
  entorno: medio,
  series: [
    { nombre: 'Kernel de 16 vueltas por elemento', puntos: curva('ligero') },
    { nombre: 'Kernel de 2048 vueltas por elemento', puntos: curva('pesado') },
  ],
  amenazas: [
    'El reloj de la GPU cambia con la carga y la temperatura, y con él lo que tardan los kernels; las copias dependen del enlace PCIe y apenas cambian.',
    'El procesador comparte la máquina con otros programas: con cientos de trozos, lo que tardan las llamadas pesa tanto como la GPU.',
  ],
};
await guardar(new URL('./medidas.json', import.meta.url), JSON.stringify(medicion), 'json');
process.stdout.write('Guardados medidas.ts, medido.json y medidas.json.\n');
