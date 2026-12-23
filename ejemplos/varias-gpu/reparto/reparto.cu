// El seno de 64 millones de números, entre la CPU y la GPU a la vez. Los datos salen de la RAM y vuelven a ella.
#include <algorithm>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <functional>
#include <thread>
#include <vector>

constexpr size_t N = size_t(1) << 26, TROZO = size_t(1) << 17;
constexpr int TROZOS = N / TROZO, STREAMS = 4, DE_GOLPE = 8;

__host__ __device__ inline float seno(float x) {
    float termino = x, suma = x;
#pragma unroll
    for (int k = 1; k < 12; k++) {
        termino *= -x * x / float(2 * k * (2 * k + 1));
        suma += termino;
    }
    return suma;
}

__global__ void senos(const float *x, float *y, size_t n) {
    const size_t i = blockIdx.x * size_t(blockDim.x) + threadIdx.x;
    if (i < n) y[i] = seno(x[i]);
}

void comprobar(bool bien, const char *que) {
    if (bien) return;
    std::fprintf(stderr, "ha fallado %s\n", que);
    std::exit(1);
}

struct Taller {
    float *x, *y, *en_gpu_x, *en_gpu_y;
    cudaStream_t streams[STREAMS];
    int hilos = std::thread::hardware_concurrency() - 1;

    Taller() {
        comprobar(cudaMallocHost(&x, 4 * N) == cudaSuccess && cudaMallocHost(&y, 4 * N) == cudaSuccess, "la memoria fijada");
        comprobar(cudaMalloc(&en_gpu_x, 4 * N) == cudaSuccess && cudaMalloc(&en_gpu_y, 4 * N) == cudaSuccess, "la de la GPU");
        for (auto &s : streams) cudaStreamCreate(&s);
        for (size_t i = 0; i < N; i++) x[i] = float(i % 6283) * 1e-3f - 3.1415f;
    }

    void en_la_cpu(int trozo) {
        for (size_t i = trozo * TROZO; i < (trozo + 1) * TROZO; i++) y[i] = seno(x[i]);
    }
    /** Sube unos trozos, los calcula y los baja, sin esperar a que acabe. */
    void en_la_gpu(int primero, int cuantos, cudaStream_t s) {
        const size_t de = primero * TROZO, n = cuantos * TROZO;
        cudaMemcpyAsync(en_gpu_x + de, x + de, 4 * n, cudaMemcpyHostToDevice, s);
        senos<<<(n + 255) / 256, 256, 0, s>>>(en_gpu_x + de, en_gpu_y + de, n);
        cudaMemcpyAsync(y + de, en_gpu_y + de, 4 * n, cudaMemcpyDeviceToHost, s);
    }
};

struct Medida {
    double cpu, gpu;  // cuándo acaba cada una, en ms
    int de_gpu;       // trozos que ha hecho la GPU
    double total() const { return std::max(cpu, gpu); }
};

using Reloj = std::chrono::steady_clock;
double desde(Reloj::time_point antes) {
    return std::chrono::duration<double, std::milli>(Reloj::now() - antes).count();
}

// region: cola
/** Nadie tiene un reparto. Quien acaba coge lo siguiente que haya. */
Medida cola(Taller &t) {
    const auto antes = Reloj::now();
    std::atomic<int> siguiente = 0;
    int de_gpu = 0;
    double cpu = 0, gpu = 0;
    std::vector<std::jthread> hilos;
    std::atomic<int> quedan = t.hilos;
    for (int h = 0; h < t.hilos; h++)
        hilos.emplace_back([&] {
            for (int mio; (mio = siguiente++) < TROZOS;) t.en_la_cpu(mio);
            if (--quedan == 0) cpu = desde(antes);
        });
    for (int turno = 0;; turno++) {
        const cudaStream_t s = t.streams[turno % STREAMS];
        cudaStreamSynchronize(s);  // hasta que acabe lo que le dimos
        const int primero = siguiente.fetch_add(DE_GOLPE);
        if (primero >= TROZOS) break;
        const int cuantos = std::min(DE_GOLPE, TROZOS - primero);
        t.en_la_gpu(primero, cuantos, s);
        de_gpu += cuantos;
    }
    cudaDeviceSynchronize();
    gpu = desde(antes);
    hilos.clear();  // espera a los de la CPU
    return {cpu, gpu, de_gpu};
}
// endregion

// region: fijo
/** Los primeros trozos, a la GPU. Los demás, a partes iguales entre los
    hilos de la CPU. */
Medida fijo(Taller &t, int de_gpu) {
    const auto antes = Reloj::now();
    double cpu = 0;
    std::vector<std::jthread> hilos;
    std::atomic<int> quedan = t.hilos;
    for (int h = 0; h < t.hilos; h++)
        hilos.emplace_back([&, h] {
            const int de_cpu = TROZOS - de_gpu;
            const int de = de_gpu + de_cpu * h / t.hilos;
            const int hasta = de_gpu + de_cpu * (h + 1) / t.hilos;
            for (int trozo = de; trozo < hasta; trozo++) t.en_la_cpu(trozo);
            if (--quedan == 0) cpu = desde(antes);
        });
    for (int i = 0; i < de_gpu; i += DE_GOLPE)
        t.en_la_gpu(i, std::min(DE_GOLPE, de_gpu - i), t.streams[i / DE_GOLPE % STREAMS]);
    cudaDeviceSynchronize();
    const double gpu = de_gpu == 0 ? 0 : desde(antes);
    hilos.clear();
    return {de_gpu == TROZOS ? 0 : cpu, gpu, de_gpu};
}
// endregion

Medida mediana(Taller &t, const std::function<Medida()> &una) {
    std::vector<Medida> medidas;
    for (int vez = 0; vez < 15; vez++) {
        std::fill(t.y, t.y + N, 9.0f);
        medidas.push_back(una());
        for (size_t i = 0; i < N; i += 97) comprobar(std::fabs(t.y[i] - std::sin(t.x[i])) < 1e-5f, "el resultado");
    }
    std::sort(medidas.begin(), medidas.end(), [](auto &a, auto &b) { return a.total() < b.total(); });
    return medidas[medidas.size() / 2];
}

int main() {
    Taller t;
    fijo(t, TROZOS / 2);  // para despertar a la GPU
    auto tabla = [&](const char *titulo) {
        std::printf("%-28s %10s %14s %14s %10s\n", titulo, "tarda", "acaba la CPU", "acaba la GPU", "la GPU hace");
        auto fila = [&](const char *nombre, const std::function<Medida()> &una) {
            const Medida m = mediana(t, una);
            std::printf("%-28s %7.1f ms %11.1f ms %11.1f ms %8.0f %%\n", nombre, m.total(), m.cpu, m.gpu,
                        100.0 * m.de_gpu / TROZOS);
        };
        fila("  todo en la CPU", [&] { return fijo(t, 0); });
        fila("  todo en la GPU", [&] { return fijo(t, TROZOS); });
        for (int parte : {30, 40, 50, 60}) {
            char nombre[40];
            std::snprintf(nombre, sizeof nombre, "  fijo, %d %% a la GPU", parte);
            fila(nombre, [&] { return fijo(t, TROZOS * parte / 100); });
        }
        fila("  sobre la marcha", [&] { return cola(t); });
    };
    tabla("con la CPU libre");
    std::printf("\n");
    // Lo mismo, con otro trabajo que ocupa la mitad de los hilos de la CPU.
    std::atomic<bool> seguir = true;
    std::vector<std::jthread> ajenos;
    for (int i = 0; i < (t.hilos + 1) / 2; i++)
        ajenos.emplace_back([&] {
            volatile unsigned vueltas = 0;
            while (seguir) vueltas = vueltas + 1;
        });
    tabla("con media CPU ocupada");
    seguir = false;
}
