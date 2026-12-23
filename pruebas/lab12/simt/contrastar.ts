/**
 * Ejecuta en la GPU los mismos kernels que el modelo y guarda qué carriles estaban activos en cada
 * sentencia, leídos con `__activemask()`, y lo que queda en la memoria. De los kernels de la mesa apunta también
 * cuántos saltos les deja nvcc, porque un `if` corto lo quita y entonces no separa a nadie.
 *
 *     node pruebas/lab12/simt/contrastar.ts
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { KERNELS } from '#dominio/laboratorios/lab12/simt/kernels.ts';
import { compilar, ejecutar, guardar, herramientas } from '../comun/gpu.ts';
import {
  AL_AZAR,
  CON_SALIDAS,
  camino,
  casos,
  comparable,
  ejecutarModelo,
  instrumentar,
  resumir,
} from './casos.ts';
import type { Caso } from './casos.ts';

const OPCIONES = ['-O3', '-std=c++17', '-arch=sm_89'];
/** Kernels por programa: compilarlos todos juntos pide mucha memoria. */
const POR_TANDA = 60;
const APUNTES = 4096;

const programa = (lista: readonly Caso[]): string => `#include <cstdio>
#include <cstring>
struct Traza { int cuantos; unsigned numero[${APUNTES}]; unsigned mascara[${APUNTES}]; };
__device__ __forceinline__ void apunta(Traza *traza, unsigned numero) {
  unsigned mascara = __activemask();
  Traza &mia = traza[threadIdx.x];
  int cual = mia.cuantos;
  if (cual < ${APUNTES}) { mia.numero[cual] = numero; mia.mascara[cual] = mascara; }
  mia.cuantos = cual + 1;
}
${lista.map(instrumentar).join('\n')}
static Traza trazas[32];
template <typename F, typename... V> void medir(const char *nombre, F kernel, int (&datos)[sizeof...(V)][32], V... cuales) {
  int *en[sizeof...(V)]; Traza *traza;
  for (int v = 0; v < (int)sizeof...(V); ++v) { cudaMalloc(&en[v], 128); cudaMemcpy(en[v], datos[v], 128, cudaMemcpyHostToDevice); }
  cudaMalloc(&traza, sizeof trazas); cudaMemset(traza, 0, sizeof trazas);
  kernel<<<1, 32>>>(en[cuales]..., traza);
  cudaError_t error = cudaDeviceSynchronize();
  cudaMemcpy(trazas, traza, sizeof trazas, cudaMemcpyDeviceToHost);
  printf("kernel %s %d\\n", nombre, (int)error);
  for (int v = 0; v < (int)sizeof...(V); ++v) {
    cudaMemcpy(datos[v], en[v], 128, cudaMemcpyDeviceToHost); cudaFree(en[v]);
    for (int i = 0; i < 32; ++i) printf(i == 31 ? "%d\\n" : "%d ", datos[v][i]);
  }
  for (int i = 0; i < 32; ++i) {
    int cuantos = trazas[i].cuantos < ${APUNTES} ? trazas[i].cuantos : ${APUNTES};
    printf("%d", trazas[i].cuantos);
    for (int c = 0; c < cuantos; ++c) printf(" %u:%08x", trazas[i].numero[c], trazas[i].mascara[c]);
    printf("\\n");
  }
  cudaFree(traza);
}
int main() {
${lista
  .map(
    ({ nombre, global }) =>
      `  { int d[${global.length}][32] = {${global.map((datos) => `{${datos.join(',')}}`).join(',')}}; medir("${nombre}", ${nombre}, d, ${global.map((_, cual) => cual).join(', ')}); }`,
  )
  .join('\n')}
}
`;

const versiones = herramientas();
const lista = casos();
const carpeta = mkdtempSync(join(tmpdir(), 'simt-'));

/** Los saltos de cada kernel de la mesa, compilado tal cual. El que va a sí mismo cierra el código y no cuenta. */
function contarSaltos(): Record<string, number> {
  const archivo = join(carpeta, 'mesa.cu');
  writeFileSync(archivo, `${Object.values(KERNELS).join('\n')}\nint main() {}\n`);
  const codigo = execFileSync('cuobjdump', ['-sass', compilar(pathToFileURL(archivo), OPCIONES)], {
    encoding: 'utf8',
  });
  const funciones = codigo.split(/Function : /u).slice(1);
  return Object.fromEntries(
    Object.keys(KERNELS).map((nombre) => {
      const suyo = funciones.find((funcion) => new RegExp(`^_Z\\d+${nombre}P`, 'u').test(funcion));
      if (suyo === undefined) throw new Error(`cuobjdump no enseña el código de ${nombre}`);
      const saltos = [
        ...suyo.matchAll(/\/\*([0-9a-f]{4})\*\/\s+(?:@!?U?P\d\s+)?BRA\s+(?:\S+,\s*)?0x([0-9a-f]+)/gu),
      ];
      return [
        nombre,
        saltos.filter(
          ([, desde = '', hasta = '']) => Number.parseInt(desde, 16) !== Number.parseInt(hasta, 16),
        ).length,
      ];
    }),
  );
}
interface Medido {
  readonly nombre: string;
  /** Resúmenes del kernel, de lo que dejó en la memoria, del camino de cada carril y de sus máscaras. */
  readonly fuente: string;
  readonly memoria: string;
  readonly camino: string | null;
  readonly mascaras: string | null;
}

const medidos: Medido[] = [];
const distintos: string[] = [];

for (let desde = 0; desde < lista.length; desde += POR_TANDA) {
  const tanda = lista.slice(desde, desde + POR_TANDA);
  const fuente = programa(tanda);
  const archivo = join(carpeta, `kernels${desde}.cu`);
  writeFileSync(archivo, fuente);
  process.stderr.write(
    `Kernels ${desde} a ${desde + tanda.length - 1} de ${lista.length} en ${versiones.gpu}…\n`,
  );
  const lineas = ejecutar(compilar(pathToFileURL(archivo), OPCIONES), '')
    .trimEnd()
    .split('\n');
  for (const caso of tanda) {
    const [cabecera = ''] = lineas.splice(0, 1);
    if (cabecera !== `kernel ${caso.nombre} 0`)
      throw new Error(`Se esperaba ${caso.nombre} y ha salido «${cabecera}»`);
    const memoria = lineas.splice(0, caso.global.length);
    const trazas = lineas.splice(0, 32).map((linea) => linea.replace(/^\d+ ?/u, ''));
    const modelo = ejecutarModelo(caso, 'por-hilo');
    const suya = modelo.final.global.map((vector) => vector.join(' '));
    const comparado = comparable(caso);
    const iguales = !comparado || modelo.trazas.every((traza, carril) => traza.join(' ') === trazas[carril]);
    if (!iguales || suya.join('\n') !== memoria.join('\n')) {
      distintos.push(caso.nombre);
      const deCada = [memoria, trazas, suya, modelo.trazas.map((traza) => traza.join(' '))];
      writeFileSync(
        join(carpeta, `${caso.nombre}.txt`),
        [caso.fuente, ...deCada.map((lineas) => lineas.join('\n'))].join('\n\n'),
      );
    }
    medidos.push({
      nombre: caso.nombre,
      fuente: resumir(caso.fuente),
      memoria: resumir(memoria.join('\n')),
      camino: comparado ? resumir(camino(trazas.map((traza) => traza.split(' ')))) : null,
      mascaras: comparado ? resumir(trazas.join('\n')) : null,
    });
  }
}

await guardar(new URL('./medido.json', import.meta.url), {
  herramientas: versiones,
  opciones: OPCIONES,
  alAzar: AL_AZAR,
  conSalidas: CON_SALIDAS,
  saltos: contarSaltos(),
  kernels: medidos,
});
process.stderr.write(
  `${lista.length - distintos.length} de ${lista.length} kernels coinciden con el modelo en cada máscara y en cada resultado. Los demás están en ${carpeta}\n`,
);
