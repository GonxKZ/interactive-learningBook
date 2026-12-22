// Mide en la GPU los programas de la mesa `techo` (laboratorio 12). Lee un caso por línea:
//
//   <id> cuentas <float|double> <suma|fma> <cuentas por dato> <bytes de la región>
//   <id> copia | escalar | matriz-vector
//   <id> matriz-matriz <lado de la tesela> <disperso|filas|cuadro>
//
// y escribe por cada uno una línea JSON con las operaciones (FLOP), los bytes que pide y, por repetición,
// los nanosegundos, la frecuencia de los SM mientras duraba y los GB/s que daba la memoria en ese momento.
//
// `cuentas` recorre una y otra vez una región y hace un número fijo de operaciones con cada dato. Con 64 KiB
// la región cabe en la L1 de cada SM; con unos MiB, en la L2; con 256 MiB, solo en la memoria de la tarjeta.
// Los bytes de la multiplicación de matrices son los que piden los SM, sin contar lo que se reutiliza en la L2.
#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>

#define OK(x)                                                                             \
  do {                                                                                    \
    cudaError_t error_ = (x);                                                             \
    if (error_ != cudaSuccess) {                                                          \
      std::fprintf(stderr, "error de CUDA «%s» en %s\n", cudaGetErrorString(error_), #x); \
      std::exit(1);                                                                       \
    }                                                                                     \
  } while (0)

static const int SM = 36, HILOS = 1024;
static const size_t MIB = size_t{1} << 20;

// Cada bloque apunta cuándo empieza y cuándo acaba, en ciclos de su SM y en nanosegundos. Con lo primero
// entre lo segundo sale la frecuencia de verdad, sin preguntársela a nadie.
struct Marca {
  long long ciclos0, ciclos1, ns0, ns1;
};

__device__ __forceinline__ long long nanosegundos() {
  long long t;
  asm volatile("mov.u64 %0, %%globaltimer;" : "=l"(t));
  return t;
}
__device__ __forceinline__ void entrar(Marca* marcas) {
  if (threadIdx.x == 0) {
    marcas[blockIdx.x].ns0 = nanosegundos();
    marcas[blockIdx.x].ciclos0 = clock64();
  }
}
__device__ __forceinline__ void salir(Marca* marcas) {
  __syncthreads();
  if (threadIdx.x == 0) {
    marcas[blockIdx.x].ciclos1 = clock64();
    marcas[blockIdx.x].ns1 = nanosegundos();
  }
}

template <typename T> struct Grupo;
template <> struct Grupo<float> { using tipo = float4; static const int n = 4; };
template <> struct Grupo<double> { using tipo = double2; static const int n = 2; };

template <bool FMA, typename T>
__device__ __forceinline__ T cuenta(T a, T b, T c) {
  if constexpr (FMA) return std::is_same_v<T, float> ? T(__fmaf_rn(a, b, c)) : T(__fma_rn(a, b, c));
  else return a + c;
}

// K cuentas con cada dato: la primera lo usa y las demás siguen con el resultado, para que el compilador no
// pueda quitar ninguna.
template <typename T, bool FMA, int K, typename V>
__device__ __forceinline__ void trabajar(T* a, V v, T b, T c) {
  const T* datos = reinterpret_cast<const T*>(&v);
  for (int i = 0; i < Grupo<T>::n; ++i) a[i] = cuenta<FMA>(a[i], b, datos[i]);
  if constexpr (K <= 32) {
#pragma unroll
    for (int k = 1; k < K; ++k)
      for (int i = 0; i < Grupo<T>::n; ++i) a[i] = cuenta<FMA>(a[i], b, c);
  } else {
    for (int vuelta = 0; vuelta < K / 32; ++vuelta) {
#pragma unroll
      for (int k = 0; k < 32; ++k)
        for (int i = 0; i < Grupo<T>::n; ++i)
          if (vuelta + k > 0) a[i] = cuenta<FMA>(a[i], b, c);
    }
  }
}

// Un bloque de 1024 hilos por SM. En cada vuelta lee cuatro tandas seguidas de 16 KiB.
template <typename T, bool FMA, int K>
__global__ void cuentas(const typename Grupo<T>::tipo* x, unsigned mascara, int vueltas, T b, T c, T* salida,
                        Marca* marcas) {
  entrar(marcas);
  const int hilo = threadIdx.x;
  T a[Grupo<T>::n] = {};
  for (int v = 0; v < vueltas; ++v) {
    const auto* p = x + size_t((unsigned(v) * (SM + 1) + blockIdx.x) & mascara) * (4 * HILOS) + hilo;
    trabajar<T, FMA, K>(a, p[0], b, c);
    trabajar<T, FMA, K>(a, p[HILOS], b, c);
    trabajar<T, FMA, K>(a, p[2 * HILOS], b, c);
    trabajar<T, FMA, K>(a, p[3 * HILOS], b, c);
  }
  T suma = 0;
  for (T una : a) suma += una;
  if (suma == T(-1)) salida[hilo] = suma;
  salir(marcas);
}

__global__ void copia(const float4* x, float4* y, int vueltas, int bloques, Marca* marcas) {
  entrar(marcas);
  for (int v = 0; v < vueltas; ++v) {
    size_t i = (size_t(v) * bloques + blockIdx.x) * HILOS + threadIdx.x;
    y[i] = x[i];
  }
  salir(marcas);
}

__global__ void escalar(const float4* x, const float4* y, int vueltas, int bloques, float* salida,
                        Marca* marcas) {
  entrar(marcas);
  float4 a = {};
  for (int v = 0; v < vueltas; ++v) {
    size_t i = (size_t(v) * bloques + blockIdx.x) * HILOS + threadIdx.x;
    float4 p = x[i], q = y[i];
    a.x = __fmaf_rn(p.x, q.x, a.x);
    a.y = __fmaf_rn(p.y, q.y, a.y);
    a.z = __fmaf_rn(p.z, q.z, a.z);
    a.w = __fmaf_rn(p.w, q.w, a.w);
  }
  atomicAdd(salida, a.x + a.y + a.z + a.w);
  salir(marcas);
}

// Cada warp multiplica una fila de la matriz por el vector.
__global__ void matrizPorVector(const float4* m, const float4* x, int lado, float* y, Marca* marcas) {
  entrar(marcas);
  const int fila = blockIdx.x * (HILOS / 32) + threadIdx.x / 32, calle = threadIdx.x % 32;
  const float4* suya = m + size_t(fila) * (lado / 4);
  float4 a = {};
  for (int j = calle; j < lado / 4; j += 32) {
    float4 p = suya[j], q = x[j];
    a.x = __fmaf_rn(p.x, q.x, a.x);
    a.y = __fmaf_rn(p.y, q.y, a.y);
    a.z = __fmaf_rn(p.z, q.z, a.z);
    a.w = __fmaf_rn(p.w, q.w, a.w);
  }
  float s = a.x + a.y + a.z + a.w;
  for (int salto = 16; salto > 0; salto /= 2) s += __shfl_down_sync(0xffffffffu, s, salto);
  if (calle == 0) y[fila] = s;
  salir(marcas);
}

// Una tesela de B × B del resultado por bloque de 256 hilos, y R × R resultados en los registros de cada hilo.
// De A y de B se traen paneles de B × 32 a la memoria compartida. `disperso`, `filas` y `cuadro` dicen qué
// teselas se calculan a la vez: ninguna comparte panel, todas comparten el de A, o van en cuadros de 6 × 6.
static const int FONDO = 32;
template <int R>
__global__ void matrizPorMatriz(const float* a, const float* b, float* c, int lado, int orden, Marca* marcas) {
  entrar(marcas);
  constexpr int B = 16 * R;
  __shared__ float pa[FONDO][B], pb[FONDO][B];
  const int cuantas = lado / B, t = blockIdx.x, hilo = threadIdx.x;
  int filaDeTeselas, columnaDeTeselas;
  if (orden == 0) {
    filaDeTeselas = t % cuantas;
    columnaDeTeselas = (t + t / cuantas) % cuantas;
  } else if (orden == 1) {
    filaDeTeselas = t / cuantas;
    columnaDeTeselas = t % cuantas;
  } else {
    const int cuadros = cuantas / 6, cuadro = t / 36, dentro = t % 36;
    filaDeTeselas = (cuadro / cuadros) * 6 + dentro / 6;
    columnaDeTeselas = (cuadro % cuadros) * 6 + dentro % 6;
  }
  const int fila = filaDeTeselas * B, columna = columnaDeTeselas * B;
  const int hy = (hilo / 16) * R, hx = (hilo % 16) * R;
  float s[R][R] = {};
  for (int k = 0; k < lado; k += FONDO) {
    // A está guardada por columnas y B por filas: los dos paneles son 32 líneas seguidas de B números.
#pragma unroll
    for (int i = 0; i < FONDO * B / 4 / 256 + (FONDO * B / 4 % 256 != 0); ++i) {
      int e = i * 256 + hilo;
      if (e < FONDO * B / 4) {
        int linea = e / (B / 4), sitio = e % (B / 4) * 4;
        *reinterpret_cast<float4*>(&pa[linea][sitio]) =
            *reinterpret_cast<const float4*>(&a[size_t(k + linea) * lado + fila + sitio]);
        *reinterpret_cast<float4*>(&pb[linea][sitio]) =
            *reinterpret_cast<const float4*>(&b[size_t(k + linea) * lado + columna + sitio]);
      }
    }
    __syncthreads();
#pragma unroll
    for (int q = 0; q < FONDO; ++q) {
      float ra[R], rb[R];
      if constexpr (R >= 4) {
#pragma unroll
        for (int i = 0; i < R; i += 4) {
          *reinterpret_cast<float4*>(&ra[i]) = *reinterpret_cast<const float4*>(&pa[q][hy + i]);
          *reinterpret_cast<float4*>(&rb[i]) = *reinterpret_cast<const float4*>(&pb[q][hx + i]);
        }
      } else {
#pragma unroll
        for (int i = 0; i < R; ++i) ra[i] = pa[q][hy + i], rb[i] = pb[q][hx + i];
      }
#pragma unroll
      for (int i = 0; i < R; ++i)
#pragma unroll
        for (int j = 0; j < R; ++j) s[i][j] = __fmaf_rn(ra[i], rb[j], s[i][j]);
    }
    __syncthreads();
  }
  for (int i = 0; i < R; ++i)
    for (int j = 0; j < R; ++j) c[size_t(fila + hy + i) * lado + columna + hx + j] = s[i][j];
  salir(marcas);
}

// Números cualesquiera entre 0 y 1.
__global__ void rellenar(float* p, unsigned semilla) {
  size_t i = size_t(blockIdx.x) * blockDim.x + threadIdx.x;
  unsigned v = (unsigned(i) + semilla) * 1664525u + 1013904223u;
  v ^= v >> 15;
  p[i] = float((v * 2246822519u) >> 9) * (1.0f / 8388608.0f);
}

struct Medida {
  double ns, mhz;
  double memoria = 0;
};
static Marca* marcas;
static std::vector<Marca> leidas(1 << 16);

template <typename F>
static Medida cronometrar(int bloques, F lanzar) {
  lanzar();
  OK(cudaDeviceSynchronize());
  OK(cudaMemcpy(leidas.data(), marcas, bloques * sizeof(Marca), cudaMemcpyDeviceToHost));
  long long desde = leidas[0].ns0, hasta = leidas[0].ns1;
  double ciclos = 0, ns = 0;
  for (int i = 0; i < bloques; ++i) {
    desde = std::min(desde, leidas[i].ns0);
    hasta = std::max(hasta, leidas[i].ns1);
    ciclos += leidas[i].ciclos1 - leidas[i].ciclos0;
    ns += leidas[i].ns1 - leidas[i].ns0;
  }
  return {double(hasta - desde), 1000 * ciclos / ns};
}

static void escribir(const std::string& id, double flop, double bytes, const std::vector<Medida>& medidas) {
  std::printf("{\"id\":\"%s\",\"flop\":%.0f,\"bytes\":%.0f,\"repeticiones\":[", id.c_str(), flop, bytes);
  for (size_t i = 0; i < medidas.size(); ++i)
    std::printf("%s{\"ns\":%.0f,\"mhz\":%.0f,\"memoria\":%.1f}", i ? "," : "", medidas[i].ns, medidas[i].mhz,
                medidas[i].memoria);
  std::printf("]}\n");
  std::fflush(stdout);
}

static const size_t REGION = 256 * MIB;
static const int LADO = 8192;
static float *x, *y, *z, *otra;

// Lo último que leyó una medida sigue en la L2, y la siguiente lo encontraría allí. Leer 64 MiB que no usa
// nadie la deja llena de otra cosa.
static const size_t RELLENO = 64 * MIB;
static void vaciarLaL2() {
  const size_t trozos = RELLENO / (4 * HILOS * sizeof(float4));
  cuentas<float, false, 1><<<SM, HILOS>>>((float4*)otra, unsigned(trozos) - 1, int(trozos / SM) + 1, 0.999f,
                                         1e-3f, z, marcas);
}

// La memoria de un portátil cambia de velocidad según el consumo, y lo que dice el controlador llega tarde.
// Antes y después de cada repetición se lee una región que solo cabe en ella, para saber cuánto daba.
static double memoriaAhora() {
  const int vueltas = REGION / (SM * 4 * HILOS * sizeof(float4)) + 1;
  vaciarLaL2();
  Medida m = cronometrar(SM, [&] {
    cuentas<float, false, 1><<<SM, HILOS>>>((float4*)x, unsigned(REGION / (4 * HILOS * sizeof(float4))) - 1,
                                           vueltas, 0.999f, 1e-3f, z, marcas);
  });
  return double(vueltas) * SM * 4 * HILOS * sizeof(float4) / m.ns;
}

// Cinco repeticiones en las que la memoria no haya cambiado de velocidad por el camino.
static const int REPETICIONES = 5, INTENTOS = 40;
template <typename F>
static std::vector<Medida> repetir(int bloques, F lanzar) {
  std::vector<Medida> medidas;
  cronometrar(bloques, lanzar);
  double antes = memoriaAhora();
  for (int i = 0; i < INTENTOS && medidas.size() < REPETICIONES; ++i) {
    vaciarLaL2();
    Medida m = cronometrar(bloques, lanzar);
    double despues = memoriaAhora();
    m.memoria = (antes + despues) / 2;
    if (std::abs(antes / despues - 1) < 0.03) medidas.push_back(m);
    antes = despues;
  }
  return medidas;
}

template <typename T, bool FMA, int K>
static void medirCuentas(const std::string& id, size_t region) {
  using V = typename Grupo<T>::tipo;
  const unsigned mascara = unsigned(region / (4 * HILOS * sizeof(V))) - 1;
  int vueltas = 64;
  auto lanzar = [&] {
    cuentas<T, FMA, K><<<SM, HILOS>>>(reinterpret_cast<const V*>(x), mascara, vueltas, T(0.999), T(1e-3),
                                     reinterpret_cast<T*>(z), marcas);
  };
  // Las vueltas que hagan falta para que dure unos 3 ms, y al menos una pasada entera por la región.
  cronometrar(SM, lanzar);
  double ns = cronometrar(SM, lanzar).ns;
  vueltas = std::max(int(64 * 3e6 / ns), int(mascara + 1) / SM + 1);
  double datos = double(SM) * vueltas * 4 * HILOS * Grupo<T>::n;
  escribir(id, datos * K * (FMA ? 2 : 1), datos * sizeof(T), repetir(SM, lanzar));
}

template <typename T, bool FMA>
static bool porCuentas(const std::string& id, int k, size_t region) {
  switch (k) {
    case 1: medirCuentas<T, FMA, 1>(id, region); return true;
    case 2: medirCuentas<T, FMA, 2>(id, region); return true;
    case 4: medirCuentas<T, FMA, 4>(id, region); return true;
    case 8: medirCuentas<T, FMA, 8>(id, region); return true;
    case 16: medirCuentas<T, FMA, 16>(id, region); return true;
    case 32: medirCuentas<T, FMA, 32>(id, region); return true;
    case 64: medirCuentas<T, FMA, 64>(id, region); return true;
    case 128: medirCuentas<T, FMA, 128>(id, region); return true;
    case 256: medirCuentas<T, FMA, 256>(id, region); return true;
  }
  return false;
}

template <int R>
static void medirMatrices(const std::string& id, int orden) {
  const int lado = 16 * R, cuantas = LADO / lado;
  int teselas = SM * 2;
  auto lanzar = [&] { matrizPorMatriz<R><<<teselas, 256>>>(x, y, z, LADO, orden, marcas); };
  double ns = cronometrar(teselas, lanzar).ns;
  teselas = std::min({int(teselas * 10e6 / ns) / SM * SM + SM, cuantas * cuantas / SM * SM, 1 << 16});
  double cuentas = double(teselas) * lado * lado * LADO;
  escribir(id, 2 * cuentas, double(teselas) * 2 * lado * LADO * sizeof(float), repetir(teselas, lanzar));
}

int main() {
  OK(cudaMalloc(&x, REGION));
  OK(cudaMalloc(&y, REGION));
  OK(cudaMalloc(&z, REGION));
  OK(cudaMalloc(&otra, RELLENO));
  OK(cudaMalloc(&marcas, leidas.size() * sizeof(Marca)));
  rellenar<<<REGION / sizeof(float) / HILOS, HILOS>>>(x, 1);
  rellenar<<<REGION / sizeof(float) / HILOS, HILOS>>>(y, 2);
  OK(cudaDeviceSynchronize());
  const int bloques = 4 * SM, vueltas = int(REGION / (sizeof(float4) * HILOS * bloques));
  const double numeros = double(vueltas) * bloques * HILOS * 4;
  std::string linea;
  // Se calienta antes: la primera medida de un kernel sale a dos tercios del reloj.
  for (int i = 0; i < 40; ++i) copia<<<bloques, HILOS>>>((float4*)x, (float4*)z, vueltas, bloques, marcas);
  while (std::getline(std::cin, linea)) {
    std::istringstream campos(linea);
    std::string id, que;
    campos >> id >> que;
    bool bien = true;
    if (que == "cuentas") {
      std::string precision, operacion;
      int k = 0;
      size_t region = 0;
      campos >> precision >> operacion >> k >> region;
      if (region < 64 * 1024 || region > REGION || (region & (region - 1))) bien = false;
      else if (precision == "float")
        bien = operacion == "fma" ? porCuentas<float, true>(id, k, region) : porCuentas<float, false>(id, k, region);
      else
        bien = operacion == "fma" ? porCuentas<double, true>(id, k, region) : porCuentas<double, false>(id, k, region);
    } else if (que == "copia") {
      escribir(id, 0, numeros * 8, repetir(bloques, [&] {
                 copia<<<bloques, HILOS>>>((float4*)x, (float4*)z, vueltas, bloques, marcas);
               }));
    } else if (que == "escalar") {
      escribir(id, numeros * 2, numeros * 8, repetir(bloques, [&] {
                 escalar<<<bloques, HILOS>>>((float4*)x, (float4*)y, vueltas, bloques, z, marcas);
               }));
    } else if (que == "matriz-vector") {
      escribir(id, 2.0 * LADO * LADO, 4.0 * LADO * LADO, repetir(LADO / 32, [&] {
                 matrizPorVector<<<LADO / 32, HILOS>>>((float4*)x, (float4*)y, LADO, z, marcas);
               }));
    } else if (que == "matriz-matriz") {
      int lado = 0;
      std::string orden;
      campos >> lado >> orden;
      int cual = orden == "disperso" ? 0 : orden == "filas" ? 1 : 2;
      switch (lado) {
        case 16: medirMatrices<1>(id, cual); break;
        case 32: medirMatrices<2>(id, cual); break;
        case 64: medirMatrices<4>(id, cual); break;
        case 128: medirMatrices<8>(id, cual); break;
        default: bien = false;
      }
    } else {
      bien = false;
    }
    if (!bien) {
      std::fprintf(stderr, "no entiendo el caso «%s»\n", linea.c_str());
      return 1;
    }
  }
}
