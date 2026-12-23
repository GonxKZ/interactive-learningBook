// Lo que pasa dentro de un SM, para la mesa `techo`: cuántas teselas caben a la vez, cuántos bytes por ciclo da la
// memoria compartida según el ancho de cada lectura, y cuántas operaciones por ciclo hacen las unidades cuando no
// tienen que esperar ningún dato.
//
// Las teselas son las de `techo.cu`, que se incluye entero para que sea el mismo kernel. Todo se mide en ciclos de los
// SM, así que no depende del reloj que lleven.
//
// Salida, una línea por medida:
//   «caben <lado de la tesela> <bloques>»         los que dice CUDA que caben en un SM
//   «compartida <bytes por lectura> <bytes>»      por ciclo, sumando los 36 SM
//   «unidades <float|double> <suma|fma> <FLOP>»   por ciclo, sumando los 36 SM
#pragma nv_diag_suppress 940
#pragma GCC diagnostic ignored "-Wreturn-type"
#define main medir_los_programas
#include "techo.cu"
#undef main

static const int LECTURAS = 32, VUELTAS = 400, CADENAS = 4;

/** Los ciclos de un bloque, desde que salen todos sus hilos hasta que llega el último. */
__device__ __forceinline__ void apuntar(long long* ciclos, long long empieza) {
  __syncthreads();
  if (threadIdx.x == 0) ciclos[blockIdx.x] = clock64() - empieza;
}

// Escritas en PTX para que el compilador no parta la lectura en dos ni se quede solo con lo que se usa.
__device__ __forceinline__ float leer(uint32_t donde, float) {
  float a;
  asm volatile("ld.volatile.shared.f32 %0, [%1];" : "=f"(a) : "r"(donde));
  return a;
}
__device__ __forceinline__ float leer(uint32_t donde, float2) {
  float a, b;
  asm volatile("ld.volatile.shared.v2.f32 {%0, %1}, [%2];" : "=f"(a), "=f"(b) : "r"(donde));
  return a + b;
}
__device__ __forceinline__ float leer(uint32_t donde, float4) {
  float a, b, c, d;
  asm volatile("ld.volatile.shared.v4.f32 {%0, %1, %2, %3}, [%4];" : "=f"(a), "=f"(b), "=f"(c), "=f"(d) : "r"(donde));
  return a + b + c + d;
}

/** Los carriles de un warp leen números seguidos, así que no hay dos en el mismo banco. */
template <typename V>
__global__ void leerCompartida(long long* ciclos, float* salida) {
  __shared__ __align__(16) float numeros[4096];
  constexpr int cuantos = 4096 / (sizeof(V) / sizeof(float));
  for (int k = threadIdx.x; k < 4096; k += blockDim.x) numeros[k] = 1e-3f * k;
  const uint32_t base = static_cast<uint32_t>(__cvta_generic_to_shared(numeros));
  const int carril = threadIdx.x & 31;
  float suma = 0;
  __syncthreads();
  const long long empieza = clock64();
  for (int v = 0; v < VUELTAS; ++v) {
#pragma unroll
    for (int k = 0; k < LECTURAS; ++k)
      suma += leer(base + sizeof(V) * ((carril + 32 * (3 * v + 5 * k)) & (cuantos - 1)), V{});
  }
  if (suma == -1) salida[threadIdx.x] = suma;
  apuntar(ciclos, empieza);
}

template <typename T, bool FMA>
__global__ void operar(long long* ciclos, T* salida, T b, T c) {
  T a[CADENAS];
#pragma unroll
  for (int i = 0; i < CADENAS; ++i) a[i] = threadIdx.x + i;
  __syncthreads();
  const long long empieza = clock64();
  for (int v = 0; v < VUELTAS / 4; ++v) {
#pragma unroll
    for (int k = 0; k < 64; ++k)
#pragma unroll
      for (int i = 0; i < CADENAS; ++i) a[i] = cuenta<FMA>(a[i], b, c);
  }
  T suma = 0;
#pragma unroll
  for (int i = 0; i < CADENAS; ++i) suma += a[i];
  if (suma == T(-1)) salida[threadIdx.x] = suma;
  apuntar(ciclos, empieza);
}

static long long* ciclos;

/** Lo que hacen los 36 SM en un ciclo. De cada vez cuenta la mediana de los SM, y de todas las veces, la mejor. */
template <typename F>
static double porCiclo(double cuanto, F lanzar) {
  double mejor = 0;
  for (int r = 0; r < 12; ++r) {
    lanzar();
    std::vector<long long> suyos(SM);
    OK(cudaMemcpy(suyos.data(), ciclos, SM * sizeof(long long), cudaMemcpyDeviceToHost));
    std::sort(suyos.begin(), suyos.end());
    mejor = std::max(mejor, SM * cuanto / double(suyos[SM / 2]));
  }
  return mejor;
}

template <int R>
static void contarTeselas() {
  int bloques = 0;
  OK(cudaOccupancyMaxActiveBlocksPerMultiprocessor(&bloques, matrizPorMatriz<R>, 256, 0));
  std::printf("caben %d %d\n", 16 * R, bloques);
}

template <typename V>
static void medirCompartida(float* salida) {
  const double suyos = double(HILOS) * VUELTAS * LECTURAS * sizeof(V);
  std::printf("compartida %d %.0f\n", int(sizeof(V)),
              porCiclo(suyos, [&] { leerCompartida<V><<<SM, HILOS>>>(ciclos, salida); }));
}

template <typename T, bool FMA>
static void medirUnidades(const char* nombre, float* salida) {
  const double suyas = double(HILOS) * (VUELTAS / 4) * 64 * CADENAS * (FMA ? 2 : 1);
  std::printf("unidades %s %.0f\n", nombre, porCiclo(suyas, [&] {
                operar<T, FMA><<<SM, HILOS>>>(ciclos, reinterpret_cast<T*>(salida), T(0.999), T(1e-3));
              }));
}

int main() {
  float* salida;
  OK(cudaMalloc(&ciclos, SM * sizeof(long long)));
  OK(cudaMalloc(&salida, HILOS * sizeof(double)));
  contarTeselas<1>(), contarTeselas<2>(), contarTeselas<4>(), contarTeselas<8>();
  medirCompartida<float>(salida), medirCompartida<float2>(salida), medirCompartida<float4>(salida);
  medirUnidades<float, false>("float suma", salida), medirUnidades<float, true>("float fma", salida);
  medirUnidades<double, false>("double suma", salida), medirUnidades<double, true>("double fma", salida);
}
