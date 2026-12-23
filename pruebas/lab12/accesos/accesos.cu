// Cuántos sectores de 32 bytes cuesta una lectura de la memoria global, según la dirección de cada carril.
//
// Entrada, una línea por lectura: «bytes avance d0 d1 ... d31», el ancho de la carga (4, 8 o 16), los
// bytes que separan a un warp del siguiente y el desplazamiento de cada carril dentro de su trozo.
//
// Salida, una línea por lectura con todas sus repeticiones, cada una en sectores por warp. La última
// línea empieza por «referencia» y da los ciclos del reloj de la memoria que cuesta un sector, la mediana
// de todas las referencias de la tanda.
//
// El portátil baja el reloj de la memoria cuando se calienta (de 8001 a 7001 y a 6001 MHz), y con él baja
// el caudal. Por eso no se guardan segundos. Antes y después de cada repetición se mide una lectura de
// referencia en la que cada carril tiene su propio sector: 32 por warp, sin nada que discutir. Si las dos
// referencias tardan lo mismo, el reloj no se ha movido, y la lectura cuesta en sectores lo que tarda
// dividido por lo que tarda uno. Si no, la repetición no vale.
//
// Se repite hasta que tres repeticiones coinciden en un 1 %: el escritorio también usa la tarjeta y a
// veces se cuela en medio. Las repeticiones válidas salen todas, también las que no coinciden.
//
// El kernel solo lee: suma lo leído en un registro y no escribe nada, para que por el bus no pase otra
// cosa. Cada hilo deja ocho cargas en vuelo, así que el tiempo lo decide el caudal y no la espera.
#include <nvml.h>

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <vector>

constexpr size_t MEMORIA = size_t(2) << 30;
constexpr size_t MAXIMO_DE_WARPS = size_t(1) << 20;
constexpr size_t WARPS_DE_REFERENCIA = size_t(1) << 18;
constexpr int SECTORES_DE_REFERENCIA = 32;
constexpr int COINCIDENCIAS = 3;
constexpr double TOLERANCIA = 0.01;
constexpr int INTENTOS = 400;
constexpr int EN_VUELO = 8;

#define COMPROBAR(llamada)                                                     \
  do {                                                                         \
    const cudaError_t error = (llamada);                                       \
    if (error != cudaSuccess) {                                                \
      std::fprintf(stderr, "%s: %s\n", #llamada, cudaGetErrorString(error));   \
      std::exit(1);                                                            \
    }                                                                          \
  } while (0)

template <int BYTES>
__device__ __forceinline__ uint32_t cargar(const char *direccion) {
  uint32_t a = 0, b = 0, c = 0, d = 0;
  if constexpr (BYTES == 4) asm volatile("ld.global.u32 %0, [%1];" : "=r"(a) : "l"(direccion));
  if constexpr (BYTES == 8)
    asm volatile("ld.global.v2.u32 {%0, %1}, [%2];" : "=r"(a), "=r"(b) : "l"(direccion));
  if constexpr (BYTES == 16)
    asm volatile("ld.global.v4.u32 {%0, %1, %2, %3}, [%4];"
                 : "=r"(a), "=r"(b), "=r"(c), "=r"(d)
                 : "l"(direccion));
  return a ^ b ^ c ^ d;
}

template <int BYTES>
__global__ void leer(const char *__restrict__ memoria, const int *desplazamientos, size_t avance,
                     size_t lecturas, uint32_t *sumidero) {
  const size_t porBloque = blockDim.x / 32;
  const size_t warp = blockIdx.x * porBloque + threadIdx.x / 32;
  const size_t warps = gridDim.x * porBloque;
  const char *mio = memoria + desplazamientos[threadIdx.x & 31];
  uint32_t acumulado = 0;
  size_t lectura = warp;
  while (lectura < lecturas) {
    uint32_t leido[EN_VUELO];
#pragma unroll
    for (int k = 0; k < EN_VUELO; ++k) {
      leido[k] = lectura < lecturas ? cargar<BYTES>(mio + lectura * avance) : 0;
      lectura += warps;
    }
#pragma unroll
    for (int k = 0; k < EN_VUELO; ++k) acumulado ^= leido[k];
  }
  if (acumulado == 0x12345678u) sumidero[0] = acumulado;
}

struct Lectura {
  int bytes;
  size_t avance;
  size_t warps;
  int *desplazamientos;  // en la tarjeta
};

struct Banco {
  char *memoria = nullptr;
  uint32_t *sumidero = nullptr;
  cudaEvent_t antes, despues;
  int bloques = 0;
  nvmlDevice_t tarjeta;

  // Milisegundos que tarda una lectura.
  double medir(const Lectura &lectura) {
    const auto [bytes, avance, warps, desplazamientos] = lectura;
    COMPROBAR(cudaEventRecord(antes));
    if (bytes == 4) leer<4><<<bloques, 256>>>(memoria, desplazamientos, avance, warps, sumidero);
    if (bytes == 8) leer<8><<<bloques, 256>>>(memoria, desplazamientos, avance, warps, sumidero);
    if (bytes == 16) leer<16><<<bloques, 256>>>(memoria, desplazamientos, avance, warps, sumidero);
    COMPROBAR(cudaGetLastError());
    COMPROBAR(cudaEventRecord(despues));
    COMPROBAR(cudaEventSynchronize(despues));
    float milisegundos = 0;
    COMPROBAR(cudaEventElapsedTime(&milisegundos, antes, despues));
    return milisegundos;
  }

  unsigned megahercios() const {
    unsigned reloj = 0;
    return nvmlDeviceGetClockInfo(tarjeta, NVML_CLOCK_MEM, &reloj) == NVML_SUCCESS ? reloj : 0;
  }
};

// Si hay tres repeticiones que se llevan entre sí menos de lo tolerado.
bool coinciden(std::vector<double> medidas) {
  std::sort(medidas.begin(), medidas.end());
  for (size_t k = 0; k + COINCIDENCIAS <= medidas.size(); ++k)
    if (medidas[k + COINCIDENCIAS - 1] <= (1 + TOLERANCIA) * medidas[k]) return true;
  return false;
}

int main() {
  Banco banco;
  if (nvmlInit_v2() != NVML_SUCCESS || nvmlDeviceGetHandleByIndex_v2(0, &banco.tarjeta) != NVML_SUCCESS) {
    std::fprintf(stderr, "NVML no contesta\n");
    return 1;
  }
  int sms = 0;
  COMPROBAR(cudaDeviceGetAttribute(&sms, cudaDevAttrMultiProcessorCount, 0));
  banco.bloques = 6 * sms;
  COMPROBAR(cudaMalloc(&banco.memoria, MEMORIA));
  COMPROBAR(cudaMemset(banco.memoria, 0x5a, MEMORIA));
  COMPROBAR(cudaMalloc(&banco.sumidero, sizeof(uint32_t)));
  COMPROBAR(cudaEventCreate(&banco.antes));
  COMPROBAR(cudaEventCreate(&banco.despues));

  Lectura referencia{4, 32 * SECTORES_DE_REFERENCIA, WARPS_DE_REFERENCIA, nullptr};
  Lectura lectura{4, 0, 0, nullptr};
  int propios[32];
  for (int carril = 0; carril < 32; ++carril) propios[carril] = 32 * carril;
  COMPROBAR(cudaMalloc(&referencia.desplazamientos, sizeof propios));
  COMPROBAR(cudaMalloc(&lectura.desplazamientos, sizeof propios));
  COMPROBAR(cudaMemcpy(referencia.desplazamientos, propios, sizeof propios, cudaMemcpyHostToDevice));
  for (int k = 0; k < 20; ++k) banco.medir(referencia);

  const double sectores = double(WARPS_DE_REFERENCIA) * SECTORES_DE_REFERENCIA;
  std::vector<double> ciclos;
  double previa = banco.medir(referencia);
  unsigned reloj = banco.megahercios();
  while (std::scanf("%d %zu", &lectura.bytes, &lectura.avance) == 2) {
    int elegidos[32];
    for (int &elegido : elegidos) {
      if (std::scanf("%d", &elegido) != 1) {
        std::fprintf(stderr, "falta el desplazamiento de algún carril\n");
        return 1;
      }
    }
    const int ultimo = *std::max_element(elegidos, elegidos + 32) + lectura.bytes;
    lectura.warps = std::min(MAXIMO_DE_WARPS, (MEMORIA - ultimo) / lectura.avance);
    COMPROBAR(cudaMemcpy(lectura.desplazamientos, elegidos, sizeof elegidos, cudaMemcpyHostToDevice));
    std::vector<double> medidas;
    for (int intento = 0; intento < INTENTOS && !coinciden(medidas); ++intento) {
      const double suya = banco.medir(lectura);
      const double siguiente = banco.medir(referencia);
      const unsigned relojSiguiente = banco.megahercios();
      const double una = (previa + siguiente) / 2;
      const bool quieto = std::fabs(previa - siguiente) <= TOLERANCIA * una;
      if (quieto) {
        medidas.push_back(suya / una * sectores / double(lectura.warps));
        std::printf("%s%.3f", medidas.size() == 1 ? "" : " ", medidas.back());
        if (reloj == relojSiguiente) ciclos.push_back(una * reloj * 1000 / sectores);
      }
      previa = siguiente;
      reloj = relojSiguiente;
    }
    if (!coinciden(medidas)) {
      std::fprintf(stderr, "no hay tres repeticiones que coincidan\n");
      return 1;
    }
    std::printf("\n");
  }
  if (ciclos.empty()) {
    std::fprintf(stderr, "el reloj de la memoria no para quieto\n");
    return 1;
  }
  std::sort(ciclos.begin(), ciclos.end());
  std::printf("referencia %.4f\n", ciclos[ciclos.size() / 2]);
  return 0;
}
