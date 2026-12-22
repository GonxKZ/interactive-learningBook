// Ciclos que tarda una carga de memoria compartida de un warp, según la dirección de cada carril.
//
// Entrada, una línea por patrón: «bytes i0 i1 ... i31», el ancho de la carga (4, 8 o 16) y el
// elemento que lee cada carril (-1 si el carril no carga nada).
// Salida, una línea por patrón: el ancho y los ciclos por carga de cada repetición, la primera incluida.
//
// Cada SM recibe un bloque de 16 warps que repiten la misma carga 1024 veces seguidas. Los ciclos de
// cada bloque se cuentan con clock64 entre dos barreras y se dividen por todas las cargas del bloque;
// de los 36 SM se queda la mediana.
#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <vector>

constexpr int WARPS = 16;
constexpr int VUELTAS = 64;
constexpr int DESENROLLADO = 16;
constexpr int REPETICIONES = 4;
constexpr int PALABRAS = 12288;  // 48 KiB

#define COMPROBAR(llamada)                                                     \
  do {                                                                         \
    const cudaError_t error = (llamada);                                       \
    if (error != cudaSuccess) {                                                \
      std::fprintf(stderr, "%s: %s\n", #llamada, cudaGetErrorString(error));   \
      return 1;                                                                \
    }                                                                          \
  } while (0)

// Carga volátil para que el compilador no junte ni quite ninguna de las 1024 cargas.
template <int BYTES>
__device__ __forceinline__ uint32_t cargar(uint32_t direccion) {
  uint32_t a, b, c, d;
  if constexpr (BYTES == 4) {
    asm volatile("ld.volatile.shared.u32 %0, [%1];" : "=r"(a) : "r"(direccion));
    return a;
  } else if constexpr (BYTES == 8) {
    asm volatile("ld.volatile.shared.v2.u32 {%0, %1}, [%2];" : "=r"(a), "=r"(b) : "r"(direccion));
    return a ^ b;
  } else {
    asm volatile("ld.volatile.shared.v4.u32 {%0, %1, %2, %3}, [%4];"
                 : "=r"(a), "=r"(b), "=r"(c), "=r"(d)
                 : "r"(direccion));
    return a ^ b ^ c ^ d;
  }
}

template <int BYTES>
__global__ void medir(const int *indices, unsigned long long *ciclos, uint32_t *sumidero) {
  __shared__ uint32_t memoria[PALABRAS];
  for (int k = threadIdx.x; k < PALABRAS; k += blockDim.x) memoria[k] = k * 2654435761u;
  const int indice = indices[threadIdx.x & 31];
  const uint32_t direccion =
      static_cast<uint32_t>(__cvta_generic_to_shared(memoria)) + (indice < 0 ? 0 : indice) * BYTES;
  uint32_t acumulado = 0;
  __syncthreads();
  const unsigned long long inicio = clock64();
  if (indice >= 0) {
    for (int vuelta = 0; vuelta < VUELTAS; ++vuelta) {
#pragma unroll
      for (int u = 0; u < DESENROLLADO; ++u) acumulado ^= cargar<BYTES>(direccion);
    }
  }
  __syncthreads();
  const unsigned long long fin = clock64();
  if (threadIdx.x == 0) ciclos[blockIdx.x] = fin - inicio;
  if (acumulado == 0x12345678u) sumidero[0] = acumulado;
}

int main() {
  int sms = 0;
  COMPROBAR(cudaDeviceGetAttribute(&sms, cudaDevAttrMultiProcessorCount, 0));
  int *indices = nullptr;
  unsigned long long *ciclos = nullptr;
  uint32_t *sumidero = nullptr;
  COMPROBAR(cudaMalloc(&indices, 32 * sizeof(int)));
  COMPROBAR(cudaMalloc(&ciclos, sms * sizeof(unsigned long long)));
  COMPROBAR(cudaMalloc(&sumidero, sizeof(uint32_t)));
  std::vector<unsigned long long> porBloque(sms);
  int bytes = 0;
  while (std::scanf("%d", &bytes) == 1) {
    int elegidos[32];
    for (int &elegido : elegidos) {
      if (std::scanf("%d", &elegido) != 1) {
        std::fprintf(stderr, "falta el índice de algún carril\n");
        return 1;
      }
    }
    if (bytes != 4 && bytes != 8 && bytes != 16) {
      std::fprintf(stderr, "ancho de carga desconocido: %d\n", bytes);
      return 1;
    }
    COMPROBAR(cudaMemcpy(indices, elegidos, sizeof elegidos, cudaMemcpyHostToDevice));
    std::printf("%d", bytes);
    for (int repeticion = 0; repeticion < REPETICIONES; ++repeticion) {
      if (bytes == 4) medir<4><<<sms, 32 * WARPS>>>(indices, ciclos, sumidero);
      if (bytes == 8) medir<8><<<sms, 32 * WARPS>>>(indices, ciclos, sumidero);
      if (bytes == 16) medir<16><<<sms, 32 * WARPS>>>(indices, ciclos, sumidero);
      COMPROBAR(cudaGetLastError());
      COMPROBAR(cudaMemcpy(porBloque.data(), ciclos, sms * sizeof(unsigned long long), cudaMemcpyDeviceToHost));
      std::sort(porBloque.begin(), porBloque.end());
      const double cargas = double(VUELTAS) * DESENROLLADO * WARPS;
      std::printf(" %.3f", double(porBloque[sms / 2]) / cargas);
    }
    std::printf("\n");
  }
  return 0;
}
