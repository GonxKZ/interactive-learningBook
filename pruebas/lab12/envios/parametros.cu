// Mide en la GPU de esta máquina los parámetros del modelo de la mesa `envios` (laboratorio 12).
//
// Cada cifra sale de aquí y de ningún otro sitio: cuánto tarda cada copia según su tamaño, su sentido y
// la clase de memoria, cuánto tarda cada kernel, cuánto cuesta cada llamada en el procesador, cuánto se
// tarda en pasar de una operación a la siguiente de un stream y cuánto se frena la copia de vuelta
// cuando a la vez sube otra. `contrastar.ts` compila y ejecuta este programa con el cerrojo de la GPU y
// guarda lo que imprime, un objeto JSON, en `parametros.json`.
//
// Las operaciones que se miden en la GPU se encolan detrás de una «compuerta»: un kernel que gira unos
// milisegundos en otro stream y un evento. Así la GPU las encuentra todas en cola cuando la compuerta se
// abre, y lo que se mide es lo que tardan en la GPU, sin el ritmo al que el procesador las encola.
#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <cstring>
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
static double ns_entre(reloj::time_point a, reloj::time_point b) {
  return std::chrono::duration<double, std::nano>(b - a).count();
}

// El mismo kernel que la tubería: `vueltas` multiplicaciones y sumas encadenadas por elemento.
__global__ void trabajar(float* p, int n, int vueltas) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  if (i < n) {
    float x = p[i];
    for (int k = 0; k < vueltas; ++k) x = x * 1.0001f + 0.0001f;
    p[i] = x;
  }
}

// Gira hasta que pasan `ciclos` ciclos del reloj del SM.
__global__ void girar(long long ciclos) {
  long long inicio = clock64();
  while (clock64() - inicio < ciclos) {
  }
}

// Suma de un resultado en el procesador, la misma que hace la tubería al usar cada trozo.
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

static double mediana(std::vector<double> v) {
  std::sort(v.begin(), v.end());
  size_t m = v.size() / 2;
  return v.size() % 2 == 1 ? v[m] : (v[m - 1] + v[m]) / 2;
}

struct Recursos {
  char* fijada;
  char* paginable;
  char* dispositivo;
  size_t maximo;
  cudaStream_t compuerta;
  cudaStream_t s[8];
  cudaEvent_t abierta, antes, despues;
  long long ciclos_compuerta;
};

static void lanzar(int n, int vueltas, cudaStream_t s, float* p) {
  trabajar<<<(n + 255) / 256, 256, 0, s>>>(p, n, vueltas);
  OK(cudaGetLastError());
}

// Cierra la compuerta: un kernel que gira en su propio stream y un evento detrás de él.
static void cerrar_compuerta(Recursos& r, cudaStream_t detras) {
  girar<<<1, 1, 0, r.compuerta>>>(r.ciclos_compuerta);
  OK(cudaGetLastError());
  OK(cudaEventRecord(r.abierta, r.compuerta));
  OK(cudaStreamWaitEvent(detras, r.abierta, 0));
  OK(cudaEventRecord(r.antes, detras));
}

// Tiempo en la GPU, por operación, de `veces` operaciones encoladas detrás de la compuerta.
template <typename Encolar>
static double en_cola(Recursos& r, int veces, Encolar encolar) {
  std::vector<double> medidas;
  for (int rep = 0; rep < 5; ++rep) {
    OK(cudaDeviceSynchronize());
    cerrar_compuerta(r, r.s[0]);
    for (int k = 0; k < veces; ++k) encolar(k);
    OK(cudaEventRecord(r.despues, r.s[0]));
    OK(cudaEventSynchronize(r.despues));
    float ms;
    OK(cudaEventElapsedTime(&ms, r.antes, r.despues));
    medidas.push_back(ms * 1e6 / veces);
  }
  return mediana(medidas);
}

int main() {
  Recursos r;
  r.maximo = size_t{256} << 20;
  OK(cudaMallocHost(&r.fijada, r.maximo * 2));
  r.paginable = static_cast<char*>(std::malloc(r.maximo * 2));
  OK(cudaMalloc(&r.dispositivo, r.maximo * 2));
  std::memset(r.fijada, 1, r.maximo * 2);
  std::memset(r.paginable, 1, r.maximo * 2);
  OK(cudaMemset(r.dispositivo, 0, r.maximo * 2));
  OK(cudaStreamCreateWithFlags(&r.compuerta, cudaStreamNonBlocking));
  for (auto& s : r.s) OK(cudaStreamCreateWithFlags(&s, cudaStreamNonBlocking));
  OK(cudaEventCreate(&r.abierta));
  OK(cudaEventCreate(&r.antes));
  OK(cudaEventCreate(&r.despues));
  int khz = 0;
  OK(cudaDeviceGetAttribute(&khz, cudaDevAttrClockRate, 0));
  r.ciclos_compuerta = static_cast<long long>(khz) * 30;  // unos 30 ms al reloj base, menos si sube
  const int ligero = 16, pesado = 2048;

  // Calentar: la primera vez el controlador prepara cosas que no se repiten.
  for (int i = 0; i < 3; ++i) {
    OK(cudaMemcpy(r.dispositivo, r.fijada, r.maximo, cudaMemcpyHostToDevice));
    OK(cudaMemcpy(r.dispositivo, r.paginable, r.maximo, cudaMemcpyHostToDevice));
    OK(cudaMemcpy(r.paginable, r.dispositivo, r.maximo, cudaMemcpyDeviceToHost));
    lanzar(static_cast<int>(r.maximo / 4), ligero, r.s[0], reinterpret_cast<float*>(r.dispositivo));
    OK(cudaDeviceSynchronize());
  }

  std::vector<size_t> tamanos;
  for (size_t t = 4; t <= r.maximo; t *= 2) tamanos.push_back(t);

  std::printf("{\n");
  int cc_mayor = 0, cc_menor = 0, sms = 0, motores = 0, version = 0;
  OK(cudaDeviceGetAttribute(&cc_mayor, cudaDevAttrComputeCapabilityMajor, 0));
  OK(cudaDeviceGetAttribute(&cc_menor, cudaDevAttrComputeCapabilityMinor, 0));
  OK(cudaDeviceGetAttribute(&sms, cudaDevAttrMultiProcessorCount, 0));
  OK(cudaDeviceGetAttribute(&motores, cudaDevAttrAsyncEngineCount, 0));
  OK(cudaRuntimeGetVersion(&version));
  cudaDeviceProp p;
  OK(cudaGetDeviceProperties(&p, 0));
  std::printf("\"gpu\": \"%s\", \"capacidad\": \"%d.%d\", \"sms\": %d, \"motoresDeCopia\": %d, \"runtime\": %d,\n",
              p.name, cc_mayor, cc_menor, sms, motores, version);
  std::printf("\"vueltasLigero\": %d, \"vueltasPesado\": %d,\n", ligero, pesado);

  // 1. Copias fijadas: tiempo en la GPU de cada una cuando van seguidas en un stream. Con el enlace PCIe
  // despierto: si se encolan detrás de una compuerta, el enlace baja de velocidad mientras espera y las
  // primeras copias salen más lentas de lo normal.
  std::printf("\"copias\": [\n");
  bool primero = true;
  for (int ida = 1; ida >= 0; --ida) {
    for (size_t t : tamanos) {
      int veces = static_cast<int>(std::max<size_t>(8, std::min<size_t>(400, (size_t{64} << 20) / t)));
      std::vector<double> seguidas;
      for (int rep = 0; rep < 5; ++rep) {
        OK(cudaDeviceSynchronize());
        OK(cudaMemcpyAsync(r.dispositivo, r.fijada, 1 << 20, cudaMemcpyHostToDevice, r.s[0]));
        OK(cudaEventRecord(r.antes, r.s[0]));
        for (int k = 0; k < veces; ++k) {
          size_t o = (static_cast<size_t>(k) * t) % r.maximo;
          if (ida) OK(cudaMemcpyAsync(r.dispositivo + o, r.fijada + o, t, cudaMemcpyHostToDevice, r.s[0]));
          else OK(cudaMemcpyAsync(r.fijada + r.maximo + o, r.dispositivo + o, t, cudaMemcpyDeviceToHost, r.s[0]));
        }
        OK(cudaEventRecord(r.despues, r.s[0]));
        OK(cudaEventSynchronize(r.despues));
        float ms;
        OK(cudaEventElapsedTime(&ms, r.antes, r.despues));
        seguidas.push_back(ms * 1e6 / veces);
      }
      std::printf("%s{\"sentido\": \"%s\", \"bytes\": %zu, \"ns\": %.1f}", primero ? "" : ",\n", ida ? "ida" : "vuelta", t,
                  mediana(seguidas));
      primero = false;
    }
  }
  std::printf("\n],\n");

  // 2. Una sola copia con el stream vacío: cuándo vuelve la llamada, cuánto dura en la GPU y cuándo se
  // entera el procesador de que ha acabado. Con memoria paginable la llamada no vuelve enseguida.
  std::printf("\"aisladas\": [\n");
  primero = true;
  for (int fijada = 1; fijada >= 0; --fijada) {
    for (int ida = 1; ida >= 0; --ida) {
      char* anfitrion = fijada ? r.fijada : r.paginable;
      for (size_t t : tamanos) {
        std::vector<double> vuelve, dura, entera;
        int reps = t < (size_t{1} << 22) ? 21 : 5;
        for (int rep = 0; rep < reps; ++rep) {
          OK(cudaDeviceSynchronize());
          OK(cudaMemcpyAsync(r.dispositivo + r.maximo, r.fijada, 1 << 20, cudaMemcpyHostToDevice, r.s[1]));
          OK(cudaStreamSynchronize(r.s[1]));
          OK(cudaEventRecord(r.antes, r.s[0]));
          auto t0 = reloj::now();
          if (ida) OK(cudaMemcpyAsync(r.dispositivo, anfitrion, t, cudaMemcpyHostToDevice, r.s[0]));
          else OK(cudaMemcpyAsync(anfitrion, r.dispositivo, t, cudaMemcpyDeviceToHost, r.s[0]));
          auto t1 = reloj::now();
          OK(cudaEventRecord(r.despues, r.s[0]));
          OK(cudaEventSynchronize(r.despues));
          auto t2 = reloj::now();
          float ms;
          OK(cudaEventElapsedTime(&ms, r.antes, r.despues));
          vuelve.push_back(ns_entre(t0, t1));
          entera.push_back(ns_entre(t0, t2));
          dura.push_back(ms * 1e6);
        }
        std::printf("%s{\"memoria\": \"%s\", \"sentido\": \"%s\", \"bytes\": %zu, \"gpuNs\": %.1f, \"vuelveNs\": %.1f, \"enteraNs\": %.1f}",
                    primero ? "" : ",\n", fijada ? "fijada" : "paginable", ida ? "ida" : "vuelta", t, mediana(dura),
                    mediana(vuelve), mediana(entera));
        primero = false;
      }
    }
  }
  std::printf("\n],\n");

  // 3. Kernels: tiempo en la GPU de cada uno, encolados detrás de la compuerta para que no cuente el
  // ritmo al que el procesador los lanza. Aquí no interviene el enlace PCIe.
  std::printf("\"kernels\": [\n");
  primero = true;
  for (int vueltas : {ligero, pesado}) {
    for (size_t t : tamanos) {
      if (t < 4) continue;
      int n = static_cast<int>(t / 4);
      int veces = static_cast<int>(std::max<size_t>(4, std::min<size_t>(400, (size_t{64} << 20) / t)));
      if (vueltas == pesado) veces = std::max(2, veces / 16);
      double gpu = en_cola(r, veces, [&](int k) {
        size_t o = (static_cast<size_t>(k) * t) % r.maximo;
        lanzar(n, vueltas, r.s[0], reinterpret_cast<float*>(r.dispositivo + o));
      });
      std::printf("%s{\"vueltas\": %d, \"bytes\": %zu, \"ns\": %.1f}", primero ? "" : ",\n", vueltas, t, gpu);
      primero = false;
    }
  }
  std::printf("\n],\n");

  // 4. Paso de una operación a la siguiente del mismo stream: ternas ida, kernel, vuelta encadenadas.
  // Con trozos de 64 KiB o más la GPU va por detrás del procesador, así que se mide la GPU.
  std::printf("\"ternas\": [\n");
  primero = true;
  for (size_t t : {size_t{65536}, size_t{262144}, size_t{1} << 20, size_t{4} << 20}) {
    int n = static_cast<int>(t / 4);
    std::vector<double> medidas;
    const int veces = 100;
    for (int rep = 0; rep < 5; ++rep) {
      OK(cudaDeviceSynchronize());
      OK(cudaMemcpyAsync(r.dispositivo, r.fijada, 1 << 20, cudaMemcpyHostToDevice, r.s[0]));
      OK(cudaEventRecord(r.antes, r.s[0]));
      for (int k = 0; k < veces; ++k) {
        size_t o = (static_cast<size_t>(k) * t) % r.maximo;
        OK(cudaMemcpyAsync(r.dispositivo + o, r.fijada + o, t, cudaMemcpyHostToDevice, r.s[0]));
        lanzar(n, ligero, r.s[0], reinterpret_cast<float*>(r.dispositivo + o));
        OK(cudaMemcpyAsync(r.fijada + r.maximo + o, r.dispositivo + o, t, cudaMemcpyDeviceToHost, r.s[0]));
      }
      OK(cudaEventRecord(r.despues, r.s[0]));
      OK(cudaEventSynchronize(r.despues));
      float ms;
      OK(cudaEventElapsedTime(&ms, r.antes, r.despues));
      medidas.push_back(ms * 1e6 / veces);
    }
    std::printf("%s{\"bytes\": %zu, \"ns\": %.1f}", primero ? "" : ",\n", t, mediana(medidas));
    primero = false;
  }
  std::printf("\n],\n");

  // 5. Subir y bajar a la vez, con el enlace despierto: las dos copias salen con unos microsegundos de
  // diferencia en dos streams y se mide cuándo acaba cada una.
  std::printf("\"aLaVez\": [\n");
  primero = true;
  for (size_t t : {size_t{16} << 20, size_t{64} << 20, size_t{256} << 20}) {
    std::vector<double> ida_sola, vuelta_sola, ida_junta, vuelta_junta;
    cudaEvent_t a0, a1, b1;
    OK(cudaEventCreate(&a0));
    OK(cudaEventCreate(&a1));
    OK(cudaEventCreate(&b1));
    for (int rep = 0; rep < 5; ++rep) {
      float ms;
      for (int cual = 0; cual < 3; ++cual) {
        OK(cudaDeviceSynchronize());
        OK(cudaMemcpyAsync(r.dispositivo + r.maximo, r.fijada, 1 << 20, cudaMemcpyHostToDevice, r.s[2]));
        OK(cudaStreamSynchronize(r.s[2]));
        OK(cudaEventRecord(a0, r.s[0]));
        OK(cudaStreamWaitEvent(r.s[1], a0, 0));
        if (cual != 1) OK(cudaMemcpyAsync(r.dispositivo, r.fijada, t, cudaMemcpyHostToDevice, r.s[0]));
        if (cual != 0) OK(cudaMemcpyAsync(r.fijada + r.maximo, r.dispositivo + r.maximo, t, cudaMemcpyDeviceToHost, r.s[1]));
        OK(cudaEventRecord(a1, r.s[0]));
        OK(cudaEventRecord(b1, r.s[1]));
        OK(cudaDeviceSynchronize());
        if (cual == 0) { OK(cudaEventElapsedTime(&ms, a0, a1)); ida_sola.push_back(ms * 1e6); }
        if (cual == 1) { OK(cudaEventElapsedTime(&ms, a0, b1)); vuelta_sola.push_back(ms * 1e6); }
        if (cual == 2) {
          OK(cudaEventElapsedTime(&ms, a0, a1)); ida_junta.push_back(ms * 1e6);
          OK(cudaEventElapsedTime(&ms, a0, b1)); vuelta_junta.push_back(ms * 1e6);
        }
      }
    }
    std::printf("%s{\"bytes\": %zu, \"idaSolaNs\": %.1f, \"vueltaSolaNs\": %.1f, \"idaJuntaNs\": %.1f, \"vueltaJuntaNs\": %.1f}",
                primero ? "" : ",\n", t, mediana(ida_sola), mediana(vuelta_sola), mediana(ida_junta), mediana(vuelta_junta));
    primero = false;
  }
  std::printf("\n],\n");

  // 6. Lo que cuesta cada llamada en el procesador. La GPU está ocupada con un kernel largo en otro
  // stream y se encolan pocas operaciones, para que ninguna llamada espere a que haya sitio en la cola.
  {
    const int veces = 200;
    std::vector<double> copia, lanzamiento, evento, espera, vacio;
    for (int rep = 0; rep < 7; ++rep) {
      OK(cudaDeviceSynchronize());
      cerrar_compuerta(r, r.s[0]);
      auto t0 = reloj::now();
      for (int k = 0; k < veces; ++k) OK(cudaMemcpyAsync(r.dispositivo, r.fijada, 4096, cudaMemcpyHostToDevice, r.s[0]));
      auto t1 = reloj::now();
      for (int k = 0; k < veces; ++k) lanzar(1024, ligero, r.s[0], reinterpret_cast<float*>(r.dispositivo));
      auto t2 = reloj::now();
      for (int k = 0; k < veces; ++k) OK(cudaEventRecord(r.despues, r.s[0]));
      auto t3 = reloj::now();
      for (int k = 0; k < veces; ++k) OK(cudaStreamWaitEvent(r.s[1], r.despues, 0));
      auto t4 = reloj::now();
      OK(cudaDeviceSynchronize());
      auto t5 = reloj::now();
      for (int k = 0; k < veces; ++k) OK(cudaStreamSynchronize(r.s[0]));
      auto t6 = reloj::now();
      copia.push_back(ns_entre(t0, t1) / veces);
      lanzamiento.push_back(ns_entre(t1, t2) / veces);
      evento.push_back(ns_entre(t2, t3) / veces);
      espera.push_back(ns_entre(t3, t4) / veces);
      vacio.push_back(ns_entre(t5, t6) / veces);
    }
    std::printf("\"llamadas\": {\"copiaNs\": %.1f, \"lanzamientoNs\": %.1f, \"eventoNs\": %.1f, \"esperaEventoNs\": %.1f, \"sincronizarVacioNs\": %.1f},\n",
                mediana(copia), mediana(lanzamiento), mediana(evento), mediana(espera), mediana(vacio));
  }

  // 7. El procesador usa cada resultado: suma sus `float` con dieciséis acumuladores, que el compilador
  // convierte en instrucciones vectoriales. Cuánto tarda según el tamaño.
  std::printf("\"usar\": [\n");
  primero = true;
  for (size_t t = 4096; t <= r.maximo; t *= 4) {
    std::vector<double> dura;
    for (int rep = 0; rep < 7; ++rep) {
      auto t0 = reloj::now();
      double suma = sumar(reinterpret_cast<const float*>(r.fijada + r.maximo), t / 4);
      auto t1 = reloj::now();
      sumidero = suma;
      dura.push_back(ns_entre(t0, t1));
    }
    std::printf("%s{\"bytes\": %zu, \"ns\": %.1f}", primero ? "" : ",\n", t, mediana(dura));
    primero = false;
  }
  std::printf("\n]\n}\n");
  return 0;
}
