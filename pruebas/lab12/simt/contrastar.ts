/**
 * Ejecuta en la GPU los mismos kernels que el modelo y guarda qué carriles estaban activos en cada
 * sentencia, leídos con `__activemask()`, y lo que queda en la memoria.
 *
 *     node pruebas/lab12/simt/contrastar.ts
 */
import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compilar, ejecutar, guardar, herramientas } from '../comun/gpu.ts';
import { AL_AZAR, casos, ejecutarModelo, instrumentar } from './casos.ts';
import type { Caso } from './casos.ts';

const OPCIONES = ['-O3', '-std=c++17', '-arch=sm_89'];
/** Kernels por programa: compilarlos todos juntos pide mucha memoria. */
const POR_TANDA = 60;
const APUNTES = 4096;

export const resumir = (texto: string): string =>
  createHash('sha256').update(texto).digest('hex').slice(0, 16);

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
const medidos: { nombre: string; memoria: string; mascaras: string; apuntes: number }[] = [];
const distintos: string[] = [];
let fuentes = '';

for (let desde = 0; desde < lista.length; desde += POR_TANDA) {
  const tanda = lista.slice(desde, desde + POR_TANDA);
  const fuente = programa(tanda);
  fuentes += fuente;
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
    // Cuántas vueltas da quien espera a otro hilo depende del reparto de turnos, que no está documentado.
    const comparables = caso.nombre !== 'aviso';
    const iguales =
      !comparables || modelo.trazas.every((traza, carril) => traza.join(' ') === trazas[carril]);
    if (!iguales || suya.join('\n') !== memoria.join('\n')) {
      distintos.push(caso.nombre);
      writeFileSync(
        join(carpeta, `${caso.nombre}.txt`),
        `${caso.fuente}\n\nGPU\n${memoria.join('\n')}\n${trazas.join('\n')}\n\nMODELO\n${suya.join('\n')}\n${modelo.trazas.map((traza) => traza.join(' ')).join('\n')}\n`,
      );
    }
    medidos.push({
      nombre: caso.nombre,
      memoria: resumir(memoria.join('\n')),
      mascaras: comparables ? resumir(trazas.join('\n')) : '',
      apuntes: comparables ? trazas.join(' ').split(' ').length : 0,
    });
  }
}

await guardar(new URL('./medido.json', import.meta.url), {
  herramientas: versiones,
  opciones: OPCIONES,
  alAzar: AL_AZAR,
  programas: resumir(fuentes),
  kernels: medidos,
});
process.stderr.write(
  distintos.length === 0
    ? `Los ${lista.length} kernels coinciden con el modelo en cada máscara y en cada resultado.\n`
    : `${distintos.length} de ${lista.length} kernels no coinciden: ${distintos.join(', ')}. Los detalles están en ${carpeta}\n`,
);
