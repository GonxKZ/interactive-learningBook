// Lo que tarda cada cosa dentro de un SM, medido suelto. Con estos números simula los turnos la mesa «ocupacion».
//
// Salida, una línea por medida:
//   «cuenta n»      ciclos hasta que se puede usar el resultado de una multiplicación con suma
//   «lectura n»     ciclos hasta que se puede usar un número leído de la memoria compartida
//   «leer n»        ciclos que ocupa la memoria una lectura de un warp, con 32 warps leyendo sin parar
//   «traer sms n»   lo mismo, para un resultado que no cabía en los registros, con uno o con todos los SM trabajando
//   «guardar sms n» lo que la ocupa guardarlo
//   «acaban bloques warps fin fin…»
//                   de una de las cuatro partes de un SM, en qué ciclo acaba cada warp, con unos cuantos bloques de unos
//                   cuantos warps que hacen una cadena de cuentas cada hilo. Van por bloques, en el orden en que acaban
#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <map>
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
  int sm;
};

constexpr int VUELTAS = 200;
constexpr int REPETICIONES = 12;
constexpr int SEGUIDAS = 256;
constexpr int EN_PILA = 16;
constexpr int NUMEROS = 1024;
constexpr long long PACIENCIA = 50000000;

__device__ __forceinline__ int miSm() {
  int sm;
  asm volatile("mov.u32 %0, %%smid;" : "=r"(sm));
  return sm;
}

/** Los ciclos de un bloque, de cuando salen todos sus hilos a cuando ha llegado el último. */
__device__ __forceinline__ void apuntar(long long* ciclos, long long empieza) {
  __syncthreads();
  if (threadIdx.x == 0) ciclos[blockIdx.x] = clock64() - empieza;
}

__global__ void cuenta(long long* ciclos, volatile float* nada, float a, float b) {
  float x = threadIdx.x;
  __syncthreads();
  const long long empieza = clock64();
  for (int vuelta = 0; vuelta < VUELTAS; ++vuelta) {
#pragma unroll
    for (int k = 0; k < SEGUIDAS; ++k) x = fmaf(x, a, b);
  }
  if (x == 12345.f) nada[0] = x;
  apuntar(ciclos, empieza);
}

/** Cada número leído es la dirección del siguiente, y los carriles de un warp van siempre a bancos distintos. */
__global__ void lectura(long long* ciclos, volatile float* nada) {
  __shared__ uint32_t siguiente[NUMEROS];
  const uint32_t base = static_cast<uint32_t>(__cvta_generic_to_shared(siguiente));
  for (int k = threadIdx.x; k < NUMEROS; k += blockDim.x) siguiente[k] = base + 4 * ((k + 32) % NUMEROS);
  uint32_t donde = base + 4 * threadIdx.x;
  __syncthreads();
  const long long empieza = clock64();
  for (int vuelta = 0; vuelta < VUELTAS; ++vuelta) {
#pragma unroll
    for (int k = 0; k < SEGUIDAS; ++k)
      asm volatile("ld.volatile.shared.u32 %0, [%1];" : "=r"(donde) : "r"(donde));
  }
  if (donde == 1) nada[0] = 1;
  apuntar(ciclos, empieza);
}

__global__ void leer(long long* ciclos, volatile float* nada) {
  __shared__ float numeros[NUMEROS];
  const uint32_t mia = static_cast<uint32_t>(__cvta_generic_to_shared(numeros)) + 4 * (threadIdx.x & 31);
  __syncthreads();
  const long long empieza = clock64();
  for (int vuelta = 0; vuelta < VUELTAS; ++vuelta) {
#pragma unroll
    for (int k = 0; k < SEGUIDAS; ++k) {
      [[maybe_unused]] float x;
      asm volatile("ld.volatile.shared.f32 %0, [%1];" : "=f"(x) : "r"(mia + 128 * (k % (NUMEROS / 32))));
    }
  }
  apuntar(ciclos, empieza);
}

/** Va y viene de la pila del hilo, que es donde deja el compilador lo que no cabe en los registros. */
template <bool GUARDA>
__global__ void pila(long long* ciclos, volatile float* nada, int n) {
  volatile int suyos[EN_PILA];
#pragma unroll
  for (int k = 0; k < EN_PILA; ++k) suyos[k] = k + n;
  int x = n;
  __syncthreads();
  const long long empieza = clock64();
  for (int vuelta = 0; vuelta < VUELTAS; ++vuelta) {
#pragma unroll
    for (int k = 0; k < EN_PILA; ++k) {
      if (GUARDA) suyos[k] = x + k;
      else x += suyos[k];
    }
  }
  if (x == 12345) nada[0] = x;
  apuntar(ciclos, empieza);
}

__global__ void acaban(Marca* marcas, int* llegados, int bloques, volatile float* nada, float a, float b) {
  float x = threadIdx.x;
  if (threadIdx.x == 0) {
    int* const suyos = llegados + miSm();
    const long long desde = clock64();
    if (atomicAdd(suyos, 1) < bloques)
      while (*const_cast<volatile int*>(suyos) < bloques && clock64() - desde < PACIENCIA) {
      }
  }
  __syncthreads();
  const long long empieza = clock64();
  for (int vuelta = 0; vuelta < VUELTAS / 4; ++vuelta) {
#pragma unroll
    for (int k = 0; k < SEGUIDAS; ++k) x = fmaf(x, a, b);
  }
  if (x == 12345.f) nada[0] = x;
  if (threadIdx.x % 32 == 0)
    marcas[(blockIdx.x * blockDim.x + threadIdx.x) / 32] = {empieza, clock64(), miSm()};
}

int main() {
  int sms = 0;
  COMPROBAR(cudaDeviceGetAttribute(&sms, cudaDevAttrMultiProcessorCount, 0));
  long long* ciclos = nullptr;
  float* nada = nullptr;
  Marca* marcas = nullptr;
  int* llegados = nullptr;
  COMPROBAR(cudaMalloc(&ciclos, sms * sizeof(long long)));
  COMPROBAR(cudaMalloc(&nada, sizeof(float)));
  COMPROBAR(cudaMalloc(&marcas, 64 * sms * sizeof(Marca)));
  COMPROBAR(cudaMalloc(&llegados, sms * sizeof(int)));

  // La mediana de los bloques, y de unas cuantas veces la menor: en las otras, la pantalla también usaba la tarjeta.
  const auto medir = [&](int bloques, double cuantas, auto lanzar) {
    long long menor = INT64_MAX;
    for (int r = 0; r < REPETICIONES; ++r) {
      lanzar();
      std::vector<long long> suyos(bloques);
      COMPROBAR(cudaMemcpy(suyos.data(), ciclos, bloques * sizeof(long long), cudaMemcpyDeviceToHost));
      std::sort(suyos.begin(), suyos.end());
      menor = std::min(menor, suyos[bloques / 2]);
    }
    return menor / cuantas;
  };
  const double todas = double(VUELTAS) * SEGUIDAS;
  std::printf("cuenta %.2f\n", medir(1, todas, [&] { cuenta<<<1, 32>>>(ciclos, nada, 0.999f, 0.001f); }));
  std::printf("lectura %.2f\n", medir(1, todas, [&] { lectura<<<1, 32>>>(ciclos, nada); }));
  std::printf("leer %.2f\n", medir(1, 32 * todas, [&] { leer<<<1, 1024>>>(ciclos, nada); }));
  for (const int cuantos : {1, sms}) {
    const double viajes = 32. * VUELTAS * EN_PILA;
    std::printf("traer %d %.2f\n", cuantos,
                medir(cuantos, viajes, [&] { pila<false><<<cuantos, 1024>>>(ciclos, nada, 1); }));
    std::printf("guardar %d %.2f\n", cuantos,
                medir(cuantos, viajes, [&] { pila<true><<<cuantos, 1024>>>(ciclos, nada, 1); }));
  }

  for (const auto& [bloques, warps] : {std::pair{5, 4}, std::pair{1, 20}}) {
    const int lanzados = bloques * sms;
    std::vector<Marca> todos(lanzados * warps);
    for (int r = 0; r < 2; ++r) {
      COMPROBAR(cudaMemset(llegados, 0, sms * sizeof(int)));
      acaban<<<lanzados, 32 * warps>>>(marcas, llegados, bloques, nada, 0.999f, 0.001f);
      COMPROBAR(cudaMemcpy(todos.data(), marcas, todos.size() * sizeof(Marca), cudaMemcpyDeviceToHost));
    }
    // Basta un SM que haya recibido justo esos bloques: los demás hacen lo mismo.
    for (int sm = 0; sm < sms; ++sm) {
      std::map<int, std::vector<long long>> porBloque;
      long long primero = INT64_MAX;
      for (int n = 0; n < int(todos.size()); ++n) {
        if (todos[n].sm != sm) continue;
        primero = std::min(primero, todos[n].empieza);
        if (n % warps % 4 == 0) porBloque[n / warps].push_back(todos[n].acaba);
      }
      if (int(porBloque.size()) != bloques) continue;
      std::vector<std::vector<long long>> fines;
      for (auto& [bloque, suyos] : porBloque) {
        std::sort(suyos.begin(), suyos.end());
        fines.push_back(suyos);
      }
      std::sort(fines.begin(), fines.end(), [](const auto& a, const auto& b) { return a.back() < b.back(); });
      std::printf("acaban %d %d", bloques, warps);
      for (const auto& suyos : fines)
        for (const long long fin : suyos) std::printf(" %lld", fin - primero);
      std::printf("\n");
      break;
    }
  }
}
