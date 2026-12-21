// Ejecuta en la GPU los programas que simula la mesa `envios` (laboratorio 12) y mide cuánto tardan.
//
// Lee un caso por línea de la entrada estándar:
//
//   <id> <fijada|paginable> <bytes> <trozos> <streams> <ligero|pesado> <al-final|cada-trozo|por-evento> <usar: 0|1>
//
// y escribe por cada uno una línea JSON con el tiempo total, del primer `cudaMemcpyAsync` hasta que el
// procesador ha terminado: ha esperado a la GPU y, si el caso lo pide, ha sumado cada resultado. Cada
// caso se ejecuta una vez para calentar y tres veces más; se guarda la mediana.
//
// El trabajo se parte como lo parte el motor: trozos iguales, múltiplos de 256 bytes, y el último se
// queda con lo que sobra. El trozo i va al stream i módulo el número de streams.
#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>

#define OK(x)                                                                              \
  do {                                                                                     \
    cudaError_t error_ = (x);                                                                 \
    if (error_ != cudaSuccess) {                                                              \
      std::fprintf(stderr, "error de CUDA «%s» en %s\n", cudaGetErrorString(error_), #x);      \
      std::exit(1);                                                                        \
    }                                                                                      \
  } while (0)

using reloj = std::chrono::steady_clock;

__global__ void trabajar(float* p, int n, int vueltas) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  if (i < n) {
    float x = p[i];
    for (int k = 0; k < vueltas; ++k) x = x * 1.0001f + 0.0001f;
    p[i] = x;
  }
}

volatile double sumidero = 0;
static double sumar(const float* datos, size_t n) {
  float acumuladores[16] = {};
  size_t i = 0;
  for (; i + 16 <= n; i += 16)
    for (int j = 0; j < 16; ++j) acumuladores[j] += datos[i + j];
  double total = 0;
  for (; i < n; ++i) total += datos[i];
  for (float a : acumuladores) total += a;
  return total;
}

static const size_t MAXIMO = size_t{256} << 20;
static const int VUELTAS_LIGERO = 16, VUELTAS_PESADO = 2048;

struct Caso {
  std::string id;
  bool fijada;
  size_t bytes;
  int trozos, streams, vueltas;
  std::string espera;
  bool usar;
};

// Trozos iguales y múltiplos de 256 bytes; el último se queda con el resto.
static std::vector<size_t> partir(size_t bytes, int trozos) {
  size_t igual = (bytes / trozos) / 256 * 256;
  std::vector<size_t> tamanos(trozos, igual);
  tamanos.back() = bytes - igual * (trozos - 1);
  return tamanos;
}

struct Memoria {
  char *fijada_entrada, *fijada_salida, *paginable_entrada, *paginable_salida, *dispositivo;
  cudaStream_t streams[32];
  cudaEvent_t eventos[1024];
};

static double ejecutar(const Caso& c, Memoria& m) {
  char* entrada = c.fijada ? m.fijada_entrada : m.paginable_entrada;
  char* salida = c.fijada ? m.fijada_salida : m.paginable_salida;
  std::vector<size_t> tamanos = partir(c.bytes, c.trozos);
  OK(cudaDeviceSynchronize());
  auto t0 = reloj::now();
  size_t inicio = 0;
  for (int i = 0; i < c.trozos; ++i) {
    cudaStream_t s = m.streams[i % c.streams];
    size_t t = tamanos[i];
    int n = static_cast<int>(t / 4);
    OK(cudaMemcpyAsync(m.dispositivo + inicio, entrada + inicio, t, cudaMemcpyHostToDevice, s));
    trabajar<<<(n + 255) / 256, 256, 0, s>>>(reinterpret_cast<float*>(m.dispositivo + inicio), n, c.vueltas);
    OK(cudaGetLastError());
    OK(cudaMemcpyAsync(salida + inicio, m.dispositivo + inicio, t, cudaMemcpyDeviceToHost, s));
    if (c.espera == "por-evento") OK(cudaEventRecord(m.eventos[i], s));
    if (c.espera == "cada-trozo") {
      OK(cudaStreamSynchronize(s));
      if (c.usar) sumidero = sumar(reinterpret_cast<const float*>(salida + inicio), t / 4);
    }
    inicio += t;
  }
  if (c.espera == "al-final") {
    OK(cudaDeviceSynchronize());
    inicio = 0;
    for (int i = 0; i < c.trozos; ++i) {
      if (c.usar) sumidero = sumar(reinterpret_cast<const float*>(salida + inicio), tamanos[i] / 4);
      inicio += tamanos[i];
    }
  }
  if (c.espera == "por-evento") {
    inicio = 0;
    for (int i = 0; i < c.trozos; ++i) {
      OK(cudaEventSynchronize(m.eventos[i]));
      if (c.usar) sumidero = sumar(reinterpret_cast<const float*>(salida + inicio), tamanos[i] / 4);
      inicio += tamanos[i];
    }
  }
  auto t1 = reloj::now();
  return std::chrono::duration<double, std::nano>(t1 - t0).count();
}

int main() {
  Memoria m;
  OK(cudaMallocHost(&m.fijada_entrada, MAXIMO));
  OK(cudaMallocHost(&m.fijada_salida, MAXIMO));
  m.paginable_entrada = static_cast<char*>(std::malloc(MAXIMO));
  m.paginable_salida = static_cast<char*>(std::malloc(MAXIMO));
  OK(cudaMalloc(&m.dispositivo, MAXIMO));
  for (size_t i = 0; i < MAXIMO / 4; ++i) {
    reinterpret_cast<float*>(m.fijada_entrada)[i] = 1.0f;
    reinterpret_cast<float*>(m.paginable_entrada)[i] = 1.0f;
  }
  std::memset(m.fijada_salida, 0, MAXIMO);
  std::memset(m.paginable_salida, 0, MAXIMO);
  for (auto& stream : m.streams) OK(cudaStreamCreateWithFlags(&stream, cudaStreamNonBlocking));
  for (auto& evento : m.eventos) OK(cudaEventCreateWithFlags(&evento, cudaEventDisableTiming));
  // Calentar: carga el módulo del kernel y despierta el enlace.
  Caso calentar{"calentar", true, size_t{64} << 20, 4, 4, VUELTAS_LIGERO, "al-final", false};
  ejecutar(calentar, m);

  char id[64], memoria[16], calculo[16], espera[16];
  unsigned long long bytes;
  int trozos, streams, usar;
  while (std::scanf("%63s %15s %llu %d %d %15s %15s %d", id, memoria, &bytes, &trozos, &streams, calculo, espera, &usar) == 8) {
    Caso c{id, std::strcmp(memoria, "fijada") == 0, static_cast<size_t>(bytes), trozos, streams,
           std::strcmp(calculo, "pesado") == 0 ? VUELTAS_PESADO : VUELTAS_LIGERO, espera, usar != 0};
    if (c.bytes > MAXIMO || c.trozos < 1 || c.trozos > 1024 || c.streams < 1 || c.streams > 32) {
      std::fprintf(stderr, "caso fuera de rango: %s\n", id);
      return 1;
    }
    ejecutar(c, m);
    std::vector<double> medidas;
    for (int rep = 0; rep < 3; ++rep) medidas.push_back(ejecutar(c, m));
    std::sort(medidas.begin(), medidas.end());
    std::printf("{\"id\": \"%s\", \"ns\": %.0f, \"medidas\": [%.0f, %.0f, %.0f]}\n", id, medidas[1], medidas[0],
                medidas[1], medidas[2]);
    std::fflush(stdout);
  }
  return 0;
}
