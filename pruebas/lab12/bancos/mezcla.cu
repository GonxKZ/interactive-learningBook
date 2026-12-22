// Lo que tardan las cargas de memoria compartida cuando no son todas iguales, o cuando hay un warp solo.
//
// Entrada, una línea por prueba: «modo a0 ... a31 b0 ... b31», con la palabra que lee cada carril.
//   juntas  16 warps por SM: los pares repiten la carga A y los impares, la B.
//   sola    un warp por SM que repite la carga A sin esperar el dato.
//   espera  un warp por SM que repite la carga A y espera cada dato antes de pedir el siguiente.
// Salida, una línea por prueba: el modo y los ciclos por carga de cada repetición.
//
// Los ciclos se cuentan con clock64 entre dos barreras; de los 36 SM se queda la mediana.
#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <vector>

constexpr int VUELTAS = 64;
constexpr int DESENROLLADO = 16;
constexpr int REPETICIONES = 4;
constexpr int PALABRAS = 4096;

#define COMPROBAR(llamada)                                                     \
  do {                                                                         \
    const cudaError_t error = (llamada);                                       \
    if (error != cudaSuccess) {                                                \
      std::fprintf(stderr, "%s: %s\n", #llamada, cudaGetErrorString(error));   \
      return 1;                                                                \
    }                                                                          \
  } while (0)

__device__ __forceinline__ uint32_t cargar(uint32_t direccion) {
  uint32_t dato;
  asm volatile("ld.volatile.shared.u32 %0, [%1];" : "=r"(dato) : "r"(direccion));
  return dato;
}

// La memoria está a cero, así que sumar el dato a la dirección no la cambia: solo obliga a esperarlo.
template <bool ESPERA>
__global__ void medir(const int *indices, unsigned long long *ciclos, uint32_t *sumidero) {
  __shared__ uint32_t memoria[PALABRAS];
  for (int k = threadIdx.x; k < PALABRAS; k += blockDim.x) memoria[k] = 0;
  const int carga = 32 * ((threadIdx.x >> 5) & 1);
  const uint32_t direccion =
      static_cast<uint32_t>(__cvta_generic_to_shared(memoria)) + 4 * indices[carga + (threadIdx.x & 31)];
  uint32_t acumulado = 0;
  __syncthreads();
  const unsigned long long inicio = clock64();
  for (int vuelta = 0; vuelta < VUELTAS; ++vuelta) {
#pragma unroll
    for (int u = 0; u < DESENROLLADO; ++u) {
      if constexpr (ESPERA) acumulado = cargar(direccion + acumulado);
      else acumulado ^= cargar(direccion);
    }
  }
  __syncthreads();
  const unsigned long long fin = clock64();
  if (threadIdx.x == 0) ciclos[blockIdx.x] = fin - inicio;
  if (acumulado != 0) sumidero[0] = acumulado;
}

int main() {
  int sms = 0;
  COMPROBAR(cudaDeviceGetAttribute(&sms, cudaDevAttrMultiProcessorCount, 0));
  int *indices = nullptr;
  unsigned long long *ciclos = nullptr;
  uint32_t *sumidero = nullptr;
  COMPROBAR(cudaMalloc(&indices, 64 * sizeof(int)));
  COMPROBAR(cudaMalloc(&ciclos, sms * sizeof(unsigned long long)));
  COMPROBAR(cudaMalloc(&sumidero, sizeof(uint32_t)));
  std::vector<unsigned long long> porBloque(sms);
  char modo[16];
  while (std::scanf("%15s", modo) == 1) {
    int elegidos[64];
    for (int &elegido : elegidos) {
      if (std::scanf("%d", &elegido) != 1) {
        std::fprintf(stderr, "falta la palabra de algún carril\n");
        return 1;
      }
    }
    const bool juntas = std::strcmp(modo, "juntas") == 0;
    const bool espera = std::strcmp(modo, "espera") == 0;
    if (!juntas && !espera && std::strcmp(modo, "sola") != 0) {
      std::fprintf(stderr, "modo desconocido: %s\n", modo);
      return 1;
    }
    const int warps = juntas ? 16 : 1;
    COMPROBAR(cudaMemcpy(indices, elegidos, sizeof elegidos, cudaMemcpyHostToDevice));
    std::printf("%s", modo);
    for (int repeticion = 0; repeticion < REPETICIONES; ++repeticion) {
      if (espera) medir<true><<<sms, 32 * warps>>>(indices, ciclos, sumidero);
      else medir<false><<<sms, 32 * warps>>>(indices, ciclos, sumidero);
      COMPROBAR(cudaGetLastError());
      COMPROBAR(cudaMemcpy(porBloque.data(), ciclos, sms * sizeof(unsigned long long), cudaMemcpyDeviceToHost));
      std::sort(porBloque.begin(), porBloque.end());
      std::printf(" %.3f", double(porBloque[sms / 2]) / (double(VUELTAS) * DESENROLLADO * warps));
    }
    std::printf("\n");
  }
  return 0;
}
