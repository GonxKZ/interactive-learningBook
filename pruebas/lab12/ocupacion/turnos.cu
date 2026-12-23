// Los kernels de la mesa «ocupacion», con los warps de cada SM saliendo todos a la vez.
//
// «cadenas»: cada hilo lleva C cuentas independientes, y cada una espera a la anterior de su cadena. Con GUARDA > 0
// lleva además valores que no usa hasta el final, para que el compilador le tenga que dar más registros.
//
// «tesela»: un producto de matrices en el que cada hilo guarda en sus registros una tesela de T × T del resultado.
// En cada paso lee de la memoria compartida T números de A y T de B, sin que dos carriles vayan al mismo banco, y
// hace con ellos T·T multiplicaciones con suma. Con TOPE se le dice al compilador cuántos registros puede usar.
//
// Cada SM recibe unos cuantos bloques. Los que caben se esperan unos a otros antes de empezar, y los demás entran
// según acaban. Cada bloque apunta en qué SM ha estado y cuándo ha empezado y acabado.
//
// Salida, una línea por caso: «clave registros marco pedidos caben cuentas sms fin fin…», con los registros y los
// bytes de pila que le ha puesto el compilador a cada hilo, las cuentas que hace cada hilo, los SM que han recibido
// justo esos bloques y, de cada bloque por orden de llegada a la meta, los ciclos desde que salió el primero. De
// cada SM y cada repetición sale una cifra, y se escribe la mediana.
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
  int sm;
};

/** Dónde se apunta cada bloque al llegar, y a cuántos tiene que esperar. */
struct Salida {
  int* llegados;
  int esperar;
};

constexpr int HILOS = 128;
constexpr int BLOQUES = 12;
constexpr int SEGUIDOS = 4;
constexpr int VUELTAS = 256;
constexpr int REPETICIONES = 4;
constexpr int FILAS = 32;
constexpr long long PACIENCIA = 50000000;

// Volátil, para que el compilador no se ahorre las lecturas que se repiten.
__device__ __forceinline__ float leer(uint32_t direccion) {
  float x;
  asm volatile("ld.volatile.shared.f32 %0, [%1];" : "=f"(x) : "r"(direccion));
  return x;
}

__device__ __forceinline__ int miSm() {
  int sm;
  asm volatile("mov.u32 %0, %%smid;" : "=r"(sm));
  return sm;
}

/** Espera a que hayan llegado al SM todos los bloques que tienen que salir juntos. */
__device__ __forceinline__ void salir(const Salida salida) {
  if (threadIdx.x == 0) {
    int* const llegados = salida.llegados + miSm();
    const long long desde = clock64();
    if (atomicAdd(llegados, 1) < salida.esperar) {
      while (*const_cast<volatile int*>(llegados) < salida.esperar && clock64() - desde < PACIENCIA) {
      }
    }
  }
  __syncthreads();
}

__device__ __forceinline__ void apuntar(Marca* marcas, long long empieza) {
  __syncthreads();
  if (threadIdx.x == 0) marcas[blockIdx.x] = {empieza, clock64(), miSm()};
}

/** Cuentas de cada cadena en una vuelta del bucle: unas 64 en total, para que el bucle casi no pese. */
template <int C>
constexpr int LARGO = C >= 64 ? 1 : 64 / C;

template <int C, int GUARDA>
__global__ void cadenas(volatile float* nada, Marca* marcas, Salida salida, float a, float b) {
  float c[C];
#pragma unroll
  for (int i = 0; i < C; ++i) c[i] = threadIdx.x + i;
  // Lo que valgan da igual: basta con que haya que tenerlos en registros mientras se hacen las cuentas.
  __shared__ float cosas[GUARDA + 1];
  const uint32_t suyas = static_cast<uint32_t>(__cvta_generic_to_shared(cosas));
  float guardados[GUARDA + 1];
#pragma unroll
  for (int i = 0; i < GUARDA; ++i) guardados[i] = leer(suyas + 4 * i);
  salir(salida);
  const long long empieza = clock64();
  for (int vuelta = 0; vuelta < VUELTAS; ++vuelta) {
#pragma unroll
    for (int k = 0; k < LARGO<C>; ++k)
#pragma unroll
      for (int i = 0; i < C; ++i) c[i] = fmaf(c[i], a, b);
  }
  float suma = 0;
#pragma unroll
  for (int i = 0; i < C; ++i) suma += c[i];
  if (suma == 12345.f) nada[0] = suma;
  apuntar(marcas, empieza);
#pragma unroll
  for (int i = 0; i < GUARDA; ++i) const_cast<volatile float*>(cosas)[i] = guardados[i];
}

template <int T, int TOPE>
__global__ void __maxnreg__(TOPE) tesela(volatile float* nada, Marca* marcas, Salida salida) {
  __shared__ float numeros[32 * FILAS];
  for (int k = threadIdx.x; k < 32 * FILAS; k += blockDim.x) numeros[k] = 1e-3f * k;
  // La columna del carril: con ella, los 32 carriles de un warp van siempre a 32 bancos.
  const uint32_t mia = static_cast<uint32_t>(__cvta_generic_to_shared(numeros)) + 4 * (threadIdx.x & 31);
  float c[T][T];
#pragma unroll
  for (int i = 0; i < T; ++i)
#pragma unroll
    for (int j = 0; j < T; ++j) c[i][j] = threadIdx.x + i * T + j;
  salir(salida);
  const long long empieza = clock64();
  for (int vuelta = 0; vuelta < VUELTAS; ++vuelta) {
#pragma unroll
    for (int k = 0; k < SEGUIDOS; ++k) {
      float a[T], b[T];
#pragma unroll
      for (int i = 0; i < T; ++i) a[i] = leer(mia + 128 * ((2 * k * T + i) % FILAS));
#pragma unroll
      for (int j = 0; j < T; ++j) b[j] = leer(mia + 128 * (((2 * k + 1) * T + j) % FILAS));
#pragma unroll
      for (int i = 0; i < T; ++i)
#pragma unroll
        for (int j = 0; j < T; ++j) c[i][j] = fmaf(a[i], b[j], c[i][j]);
    }
  }
  float suma = 0;
#pragma unroll
  for (int i = 0; i < T; ++i)
#pragma unroll
    for (int j = 0; j < T; ++j) suma += c[i][j];
  if (suma == 12345.f) nada[0] = suma;
  apuntar(marcas, empieza);
}

int sms = 0;
float* nada = nullptr;
Marca* marcas = nullptr;
int* llegados = nullptr;

template <typename Kernel, typename Lanzar>
void medir(const char* clave, int cuentas, Kernel* kernel, Lanzar lanzar) {
  cudaFuncAttributes suyo;
  COMPROBAR(cudaFuncGetAttributes(&suyo, kernel));
  int caben = 0;
  COMPROBAR(cudaOccupancyMaxActiveBlocksPerMultiprocessor(&caben, kernel, HILOS, 0));
  for (int pedidos = 1; pedidos <= BLOQUES; ++pedidos) {
    // De los que no caben todos a la vez basta con uno.
    if (pedidos > caben && pedidos < BLOQUES) continue;
    const int lanzados = pedidos * sms;
    std::vector<std::vector<double>> fines(pedidos);
    for (int r = 0; r <= REPETICIONES; ++r) {
      COMPROBAR(cudaMemset(llegados, 0, sms * sizeof(int)));
      lanzar(lanzados, Salida{llegados, std::min(pedidos, caben)});
      std::vector<Marca> todas(lanzados);
      COMPROBAR(cudaMemcpy(todas.data(), marcas, lanzados * sizeof(Marca), cudaMemcpyDeviceToHost));
      if (r == 0) continue;  // De calentamiento.
      for (int sm = 0; sm < sms; ++sm) {
        std::vector<Marca> suyas;
        for (const Marca& m : todas)
          if (m.sm == sm) suyas.push_back(m);
        if (static_cast<int>(suyas.size()) != pedidos) continue;
        std::sort(suyas.begin(), suyas.end(), [](const Marca& a, const Marca& b) { return a.acaba < b.acaba; });
        long long primero = INT64_MAX;
        for (const Marca& m : suyas) primero = std::min(primero, m.empieza);
        for (int n = 0; n < pedidos; ++n) fines[n].push_back(double(suyas[n].acaba - primero));
      }
    }
    std::printf("%s %d %d %d %d %d %d", clave, suyo.numRegs, int(suyo.localSizeBytes), pedidos, caben, cuentas,
                int(fines[0].size()));
    for (std::vector<double>& uno : fines) {
      std::sort(uno.begin(), uno.end());
      std::printf(" %.0f", uno.empty() ? 0. : uno[uno.size() / 2]);
    }
    std::printf("\n");
    std::fflush(stdout);
  }
}

template <int T, int TOPE = 255>
void medirTesela(const char* clave) {
  medir(clave, T * T * SEGUIDOS * VUELTAS, tesela<T, TOPE>, [](int bloques, Salida salida) {
    tesela<T, TOPE><<<bloques, HILOS>>>(nada, marcas, salida);
  });
}

template <int C, int GUARDA = 0>
void medirCadenas(const char* clave) {
  medir(clave, C * LARGO<C> * VUELTAS, cadenas<C, GUARDA>, [](int bloques, Salida salida) {
    cadenas<C, GUARDA><<<bloques, HILOS>>>(nada, marcas, salida, 0.999f, 0.001f);
  });
}

int main() {
  COMPROBAR(cudaDeviceGetAttribute(&sms, cudaDevAttrMultiProcessorCount, 0));
  COMPROBAR(cudaMalloc(&nada, 256 * sizeof(float)));
  COMPROBAR(cudaMemset(nada, 0, 256 * sizeof(float)));
  COMPROBAR(cudaMalloc(&marcas, BLOQUES * sms * sizeof(Marca)));
  COMPROBAR(cudaMalloc(&llegados, sms * sizeof(int)));
  medirCadenas<1>("cadenas-1"), medirCadenas<2>("cadenas-2");
  medirCadenas<4>("cadenas-4"), medirCadenas<8>("cadenas-8");
  medirCadenas<1, 28>("cadenas-1"), medirCadenas<1, 32>("cadenas-1");
  medirCadenas<1, 80>("cadenas-1"), medirCadenas<4, 80>("cadenas-4");
  medirTesela<4>("tesela-4"), medirTesela<4, 40>("tesela-4-40");
  medirTesela<6>("tesela-6"), medirTesela<6, 40>("tesela-6-40");
  medirTesela<8>("tesela-8"), medirTesela<8, 64>("tesela-8-64");
  medirTesela<12>("tesela-12");
}
