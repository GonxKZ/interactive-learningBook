// Ejecuta en la GPU los programas que simula la mesa `envios` (laboratorio 12) y mide cuánto tardan.
//
// Lee un caso por línea de la entrada estándar:
//
//   <id> <fijada|paginable> <bytes> <trozos> <streams> <ligero|pesado> <espera> <usar: 0|1>
//
// donde la espera es al-final, cada-trozo, por-evento o ninguna, y escribe por cada uno una línea JSON con
// el tiempo total de cada repetición, del primer `cudaMemcpyAsync` hasta que el procesador ha terminado: ha esperado a la GPU
// y, si el caso lo pide, ha sumado cada resultado. Al lado va la frecuencia
// de la GPU en ese momento.
//
// `viejos` dice cuántos resultados sumó el procesador antes de que llegaran. Para saberlo, cada resultado
// se vuelve a sumar cuando ya no queda nada en marcha, y si la suma ha cambiado, es que se leyó antes.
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

// Es un portátil, y en él hay más programas: el enlace PCIe y el reloj de la GPU bajan solos cuando creen
// que no hacen falta o cuando hace calor. Antes y después de cada repetición se copian 16 MiB, para saber si
// el enlace va a su velocidad, y se gira un número fijo de ciclos, para saber a qué frecuencia va la GPU.
static const size_t TESTIGO = size_t{16} << 20;
static const long long CICLOS = 3000000;

__global__ void girar(long long ciclos) {
  long long inicio = clock64();
  while (clock64() - inicio < ciclos) {
  }
}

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
  cudaEvent_t antes, despues;
};

struct Resultado {
  double ns;
  int viejos;
};

static Resultado ejecutar(const Caso& c, Memoria& m) {
  char* entrada = c.fijada ? m.fijada_entrada : m.paginable_entrada;
  char* salida = c.fijada ? m.fijada_salida : m.paginable_salida;
  std::vector<size_t> tamanos = partir(c.bytes, c.trozos);
  std::vector<double> sumas(c.trozos);
  OK(cudaDeviceSynchronize());
  if (c.usar) std::memset(salida, 0, c.bytes);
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
      if (c.usar) sumas[i] = sumar(reinterpret_cast<const float*>(salida + inicio), t / 4);
    }
    inicio += t;
  }
  if (c.espera == "al-final" || c.espera == "ninguna") {
    if (c.espera == "al-final") OK(cudaDeviceSynchronize());
    inicio = 0;
    for (int i = 0; i < c.trozos; ++i) {
      if (c.usar) sumas[i] = sumar(reinterpret_cast<const float*>(salida + inicio), tamanos[i] / 4);
      inicio += tamanos[i];
    }
  }
  if (c.espera == "por-evento") {
    inicio = 0;
    for (int i = 0; i < c.trozos; ++i) {
      OK(cudaEventSynchronize(m.eventos[i]));
      if (c.usar) sumas[i] = sumar(reinterpret_cast<const float*>(salida + inicio), tamanos[i] / 4);
      inicio += tamanos[i];
    }
  }
  if (c.espera == "ninguna") OK(cudaDeviceSynchronize());
  auto t1 = reloj::now();
  int viejos = 0;
  inicio = 0;
  for (int i = 0; i < c.trozos; ++i) {
    if (c.usar) viejos += sumas[i] != sumar(reinterpret_cast<const float*>(salida + inicio), tamanos[i] / 4);
    inicio += tamanos[i];
  }
  return {std::chrono::duration<double, std::nano>(t1 - t0).count(), viejos};
}

struct Testigo {
  double copia_ns;
  double mhz;
};

// Va en su propio stream, el último, para poder distinguirlo en una traza.
static Testigo testigo(Memoria& m) {
  cudaStream_t s = m.streams[31];
  OK(cudaEventRecord(m.antes, s));
  girar<<<1, 1, 0, s>>>(CICLOS);
  OK(cudaEventRecord(m.despues, s));
  OK(cudaDeviceSynchronize());
  float ms;
  OK(cudaEventElapsedTime(&ms, m.antes, m.despues));
  auto t0 = reloj::now();
  OK(cudaMemcpyAsync(m.dispositivo, m.fijada_entrada, TESTIGO, cudaMemcpyHostToDevice, s));
  OK(cudaDeviceSynchronize());
  return {std::chrono::duration<double, std::nano>(reloj::now() - t0).count(), CICLOS / (ms * 1e3)};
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
  OK(cudaEventCreate(&m.antes));
  OK(cudaEventCreate(&m.despues));
  double mejor = 1e18;
  for (int i = 0; i < 50; ++i) mejor = std::min(mejor, testigo(m).copia_ns);
  // Calentar: carga el módulo del kernel y despierta el enlace.
  Caso calentar{"calentar", true, size_t{64} << 20, 4, 4, VUELTAS_LIGERO, "al-final", false};
  ejecutar(calentar, m);

  char id[64], memoria[16], calculo[16], espera[16];
  unsigned long long bytes;
  int trozos, streams, usar;
  while (std::scanf("%63s %15s %llu %d %d %15s %15s %d", id, memoria, &bytes, &trozos, &streams, calculo, espera, &usar) == 8) {
    Caso c{id, std::strcmp(memoria, "fijada") == 0, static_cast<size_t>(bytes), trozos, streams,
           std::strcmp(calculo, "pesado") == 0 ? VUELTAS_PESADO : VUELTAS_LIGERO, espera, usar != 0};
    if (c.bytes > MAXIMO || c.trozos < 1 || c.trozos > 1024 || c.streams < 1 || c.streams > 31) {
      std::fprintf(stderr, "caso fuera de rango: %s\n", id);
      return 1;
    }
    // Solo valen las repeticiones con el enlace a su velocidad antes y después. Si en cien intentos no hay
    // cinco, se guardan las que haya, y puede que ninguna.
    std::printf("{\"id\": \"%s\", \"repeticiones\": [", id);
    int viejos = 0;
    for (int rep = 0, intentos = 0; rep < 5 && intentos < 100; ++intentos) {
      Testigo antes = testigo(m);
      if (antes.copia_ns > 1.04 * mejor) continue;
      ejecutar(c, m);  // calienta: el plan se cronometra la segunda vez seguida que se ejecuta
      Resultado r = ejecutar(c, m);
      Testigo despues = testigo(m);
      if (despues.copia_ns > 1.04 * mejor) continue;
      std::printf("%s{\"ns\": %.0f, \"mhz\": %.0f}", rep == 0 ? "" : ", ", r.ns, (antes.mhz + despues.mhz) / 2);
      viejos = std::max(viejos, r.viejos);
      ++rep;
    }
    std::printf("], \"viejos\": %d}\n", viejos);
    std::fflush(stdout);
  }
  return 0;
}
