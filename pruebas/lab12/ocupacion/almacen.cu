// Cuántos bloques caben a la vez en un SM, según los registros de cada hilo y los hilos de cada bloque.
//
// Para cada kernel escribe los registros que le ha puesto el compilador y, para cada tamaño de bloque, los
// bloques que dice cudaOccupancyMaxActiveBlocksPerMultiprocessor. Con unos cuantos lo comprueba además en
// marcha: cada bloque apunta en qué SM está y cuándo empieza y acaba, y se cuentan los que han coincidido.
//
// Salida: «reservada bytes», con lo que CUDA se queda de la memoria compartida de cada bloque; «caben registros hilos
// compartida bloques» y «juntos registros hilos previstos vistos».
#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <utility>
#include <vector>

#define COMPROBAR(llamada)                                                     \
  do {                                                                         \
    const cudaError_t error = (llamada);                                       \
    if (error != cudaSuccess) {                                                \
      std::fprintf(stderr, "%s: %s\n", #llamada, cudaGetErrorString(error));   \
      std::exit(1);                                                            \
    }                                                                          \
  } while (0)

struct Marca {
  long long empieza, acaba;
  unsigned sm;
};

constexpr int COMPARTIDAS[] = {0, 1000, 4096, 10000, 20480, 50000};
constexpr long long CICLOS = 400000;

// VIVOS valores que se leen al principio y se escriben al final: el compilador no puede tenerlos en otro sitio
// que no sea un registro.
template <int VIVOS>
__global__ void ocupar(volatile const float* de, volatile float* a, Marca* marcas) {
  float v[VIVOS];
#pragma unroll
  for (int k = 0; k < VIVOS; ++k) v[k] = de[k];
  const long long empieza = clock64();
  while (clock64() - empieza < CICLOS) {
  }
#pragma unroll
  for (int k = 0; k < VIVOS; ++k) a[k] = v[k];
  if (threadIdx.x == 0) {
    unsigned sm;
    asm volatile("mov.u32 %0, %%smid;" : "=r"(sm));
    marcas[blockIdx.x] = {empieza, clock64(), sm};
  }
}

int sms = 0;
float *de = nullptr, *a = nullptr;
Marca* marcas = nullptr;

template <int VIVOS>
void mirar() {
  cudaFuncAttributes suyo;
  COMPROBAR(cudaFuncGetAttributes(&suyo, ocupar<VIVOS>));
  // Sin pedirlo, un bloque no puede tener más de 48 KiB de memoria compartida.
  COMPROBAR(cudaFuncSetAttribute(ocupar<VIVOS>, cudaFuncAttributeMaxDynamicSharedMemorySize, 50000));
  const int muchos = std::min(1024, suyo.maxThreadsPerBlock);
  for (int hilos = 32; hilos <= muchos; hilos += hilos < 256 ? 32 : 128) {
    for (const int compartida : COMPARTIDAS) {
      int bloques = 0;
      if (cudaOccupancyMaxActiveBlocksPerMultiprocessor(&bloques, ocupar<VIVOS>, hilos, compartida) != cudaSuccess) {
        bloques = 0;
      }
      std::printf("caben %d %d %d %d\n", suyo.numRegs, hilos, compartida, bloques);
    }
  }
  if (VIVOS % 24 != 0) return;
  for (const int hilos : {32, 96, 128, 256, 480}) {
    int bloques = 0;
    if (hilos > muchos) break;
    COMPROBAR(cudaOccupancyMaxActiveBlocksPerMultiprocessor(&bloques, ocupar<VIVOS>, hilos, 0));
    const int lanzados = 4 * bloques * sms;
    ocupar<VIVOS><<<lanzados, hilos>>>(de, a, marcas);
    std::vector<Marca> suyas(lanzados);
    COMPROBAR(cudaMemcpy(suyas.data(), marcas, lanzados * sizeof(Marca), cudaMemcpyDeviceToHost));
    std::vector<std::vector<std::pair<long long, int>>> bordes(sms);
    for (const Marca& m : suyas) {
      bordes[m.sm].push_back({m.empieza, 1});
      bordes[m.sm].push_back({m.acaba, -1});
    }
    int vistos = 0;
    for (auto& suyos : bordes) {
      std::sort(suyos.begin(), suyos.end());
      int ahora = 0;
      for (const auto& [cuando, cambio] : suyos) vistos = std::max(vistos, ahora += cambio);
    }
    std::printf("juntos %d %d %d %d\n", suyo.numRegs, hilos, bloques, vistos);
  }
}

template <int... VIVOS>
void todos(std::integer_sequence<int, VIVOS...>) {
  (mirar<VIVOS + 1>(), ...);
}

int main() {
  COMPROBAR(cudaDeviceGetAttribute(&sms, cudaDevAttrMultiProcessorCount, 0));
  int reservada = 0;
  COMPROBAR(cudaDeviceGetAttribute(&reservada, cudaDevAttrReservedSharedMemoryPerBlock, 0));
  std::printf("reservada %d\n", reservada);
  COMPROBAR(cudaMalloc(&de, 256 * sizeof(float)));
  COMPROBAR(cudaMalloc(&a, 256 * sizeof(float)));
  COMPROBAR(cudaMemset(de, 0, 256 * sizeof(float)));
  COMPROBAR(cudaMalloc(&marcas, 4 * 64 * sms * sizeof(Marca)));
  todos(std::make_integer_sequence<int, 240>{});
}
