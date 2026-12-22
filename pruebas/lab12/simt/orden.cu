// Lo que CUDA no promete y la RTX 4070 hace siempre: quién gana cuando varios carriles escriben en el mismo sitio,
// en qué orden van los atómicos, qué rama de un `if` se recorre antes y cuánto cuesta separarse.
//
// Salida, una línea por medida:
//   «choques donde bajo otro»     en cuántos sitios quedó lo del carril más bajo de los que escribieron, y en cuántos no
//   «atomicos orden otro»         en cuántos lanzamientos sumaron los carriles por su número, y en cuántos no
//   «ramas bucle menos mas a-la-vez»
//                                 en cuántos empezó la rama con menos carriles, en cuántos la otra y en cuántos
//                                 empezó la segunda antes de que acabara la primera. Sin contar los de 16 y 16
//   «vueltas todos uno cada»      ciclos de `vueltas` si todos dan 12, si uno da 12 y los demás 2, y si dan de 1 a 12
#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <vector>

#define COMPROBAR(llamada)                                                     \
  do {                                                                         \
    const cudaError_t error = (llamada);                                       \
    if (error != cudaSuccess) {                                                \
      std::fprintf(stderr, "%s: %s\n", #llamada, cudaGetErrorString(error));   \
      std::exit(1);                                                            \
    }                                                                          \
  } while (0)

constexpr int CARRILES = 32;
constexpr int LANZAMIENTOS = 400;

enum Bucle { SIN_NADA, CON_ATOMICO, CON_LECTURA_VOLATIL, CON_ESCRITURA_VOLATIL };

__global__ void enLaGlobal(int* a, uint32_t mascara, int sitios) {
  const int i = threadIdx.x;
  if (mascara >> i & 1) a[i % sitios] = i;
}

__global__ void enLaCompartida(int* a, uint32_t mascara, int sitios) {
  __shared__ int s[CARRILES];
  const int i = threadIdx.x;
  __syncthreads();
  if (mascara >> i & 1) s[i % sitios] = i;
  __syncthreads();
  a[i] = s[i];
}

__global__ void sumar(int* a, int* cuenta, uint32_t mascara) {
  const int i = threadIdx.x;
  if (mascara >> i & 1) a[i] = atomicAdd(cuenta, 1);
}

struct Paso {
  long long empieza, acaba;
};

template <Bucle BUCLE>
__device__ __forceinline__ int trabajar(int x, int entre, int* aparte) {
  for (int k = 0; k < 20 + (x & 3); ++k) {
    x = x / (k + entre) + threadIdx.x * 77;
    if (BUCLE == CON_ATOMICO) atomicAdd(aparte, 1);
    if (BUCLE == CON_LECTURA_VOLATIL) x += *const_cast<volatile int*>(aparte);
    if (BUCLE == CON_ESCRITURA_VOLATIL) *const_cast<volatile int*>(aparte + 1) = x;
  }
  return x;
}

/** Las dos ramas tardan parecido, y cada carril apunta cuándo empieza y cuándo acaba la suya. */
template <Bucle BUCLE, bool AL_REVES>
__global__ void ramas(int* a, int* aparte, Paso* pasos, uint32_t mascara) {
  const int i = threadIdx.x;
  int x = a[i];
  __syncthreads();
  if ((mascara >> i & 1) != AL_REVES) {
    pasos[i].empieza = clock64();
    x = trabajar<BUCLE>(x, 3, aparte);
    pasos[i].acaba = clock64();
  } else {
    pasos[i].empieza = clock64();
    x = trabajar<BUCLE>(x, 5, aparte);
    pasos[i].acaba = clock64();
  }
  a[i] = x;
}

/** El kernel `vueltas` de la mesa, con el cronómetro por fuera. */
__global__ void vueltas(int* a, int* b, long long* ciclos) {
  const int i = blockIdx.x * blockDim.x + threadIdx.x;
  __syncthreads();
  const long long empieza = clock64();
  int suma = 0;
  int n = a[i];
  for (int k = 0; k < n; k++) {
    suma += k * k;
  }
  b[i] = suma;
  __syncthreads();
  if (i == 0) *ciclos = clock64() - empieza;
}

template <typename T>
T* reservar(int cuantos) {
  T* en = nullptr;
  COMPROBAR(cudaMalloc(&en, cuantos * sizeof(T)));
  return en;
}

template <typename T>
std::vector<T> traer(const T* de, int cuantos) {
  std::vector<T> suyos(cuantos);
  COMPROBAR(cudaMemcpy(suyos.data(), de, cuantos * sizeof(T), cudaMemcpyDeviceToHost));
  return suyos;
}

int main() {
  std::mt19937 azar(12);
  int* const a = reservar<int>(CARRILES);
  int* const b = reservar<int>(CARRILES);
  Paso* const pasos = reservar<Paso>(CARRILES);
  long long* const ciclos = reservar<long long>(1);

  const auto chocar = [&](const char* donde, auto kernel) {
    int bajo = 0, otro = 0;
    for (int r = 0; r < LANZAMIENTOS; ++r) {
      const uint32_t mascara = r % 4 == 0 ? ~0u : uint32_t(azar());
      const int sitios = 1 << r % 4;
      COMPROBAR(cudaMemset(a, 0xff, CARRILES * sizeof(int)));
      kernel<<<1, CARRILES>>>(a, mascara, sitios);
      const std::vector<int> queda = traer(a, CARRILES);
      for (int sitio = 0; sitio < sitios; ++sitio) {
        std::vector<int> suyos;
        for (int i = sitio; i < CARRILES; i += sitios)
          if (mascara >> i & 1) suyos.push_back(i);
        if (suyos.size() > 1) ++(queda[sitio] == suyos.front() ? bajo : otro);
      }
    }
    std::printf("choques %s %d %d\n", donde, bajo, otro);
  };
  chocar("global", enLaGlobal);
  chocar("compartida", enLaCompartida);

  int enOrden = 0;
  for (int r = 0; r < LANZAMIENTOS; ++r) {
    const uint32_t mascara = azar();
    COMPROBAR(cudaMemset(b, 0, sizeof(int)));
    sumar<<<1, CARRILES>>>(a, b, mascara);
    const std::vector<int> vio = traer(a, CARRILES);
    int espera = 0;
    bool bien = true;
    for (int i = 0; i < CARRILES; ++i)
      if (mascara >> i & 1) bien = bien && vio[i] == espera++;
    enOrden += bien;
  }
  std::printf("atomicos %d %d\n", enOrden, LANZAMIENTOS - enOrden);

  const auto separar = [&](const char* bucle, auto derecho, auto alReves) {
    int menos = 0, mas = 0, aLaVez = 0;
    for (int r = 0; r < LANZAMIENTOS; ++r) {
      const int cumplen = 1 + r % (CARRILES - 1);
      if (cumplen == CARRILES / 2) continue;
      std::vector<int> datos(CARRILES), orden(CARRILES);
      for (int i = 0; i < CARRILES; ++i) datos[i] = azar() % 1000, orden[i] = i;
      std::shuffle(orden.begin(), orden.end(), azar);
      uint32_t mascara = 0;
      for (int n = 0; n < cumplen; ++n) mascara |= 1u << orden[n];
      COMPROBAR(cudaMemcpy(a, datos.data(), CARRILES * sizeof(int), cudaMemcpyHostToDevice));
      COMPROBAR(cudaMemset(b, 0, sizeof(int)));
      if (r % 2) derecho<<<1, CARRILES>>>(a, b, pasos, mascara);
      else alReves<<<1, CARRILES>>>(a, b, pasos, mascara);
      const std::vector<Paso> suyos = traer(pasos, CARRILES);
      Paso rama[2] = {{INT64_MAX, 0}, {INT64_MAX, 0}};
      for (int i = 0; i < CARRILES; ++i) {
        Paso& suya = rama[mascara >> i & 1];
        suya = {std::min(suya.empieza, suyos[i].empieza), std::max(suya.acaba, suyos[i].acaba)};
      }
      const bool antesLosQueCumplen = rama[1].empieza < rama[0].empieza;
      const int primeros = antesLosQueCumplen ? cumplen : CARRILES - cumplen;
      ++(primeros < CARRILES / 2 ? menos : mas);
      aLaVez += rama[antesLosQueCumplen].acaba > rama[!antesLosQueCumplen].empieza;
    }
    std::printf("ramas %s %d %d %d\n", bucle, menos, mas, aLaVez);
  };
  separar("sin-nada", ramas<SIN_NADA, false>, ramas<SIN_NADA, true>);
  separar("con-atomico", ramas<CON_ATOMICO, false>, ramas<CON_ATOMICO, true>);
  separar("lee-volatil", ramas<CON_LECTURA_VOLATIL, false>, ramas<CON_LECTURA_VOLATIL, true>);
  separar("escribe-volatil", ramas<CON_ESCRITURA_VOLATIL, false>, ramas<CON_ESCRITURA_VOLATIL, true>);

  std::printf("vueltas");
  for (int reparto = 0; reparto < 3; ++reparto) {
    std::vector<int> datos(CARRILES);
    for (int i = 0; i < CARRILES; ++i) datos[i] = reparto == 0 || (reparto == 1 && i == 0) ? 12 : reparto == 1 ? 2 : 1 + i % 12;
    COMPROBAR(cudaMemcpy(a, datos.data(), CARRILES * sizeof(int), cudaMemcpyHostToDevice));
    std::vector<long long> suyos;
    for (int r = 0; r < 41; ++r) {
      vueltas<<<1, CARRILES>>>(a, b, ciclos);
      suyos.push_back(traer(ciclos, 1).front());
    }
    std::sort(suyos.begin(), suyos.end());
    std::printf(" %lld", suyos[suyos.size() / 2]);
  }
  std::printf("\n");
}
