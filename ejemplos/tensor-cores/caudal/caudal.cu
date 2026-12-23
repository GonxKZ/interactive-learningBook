#include <algorithm>
#include <cstdio>
#include <type_traits>

#include "mma.cuh"

constexpr int VUELTAS = 4096, CADENAS = 4, SM = 36, BLOQUES = 8 * SM, HILOS = 128;

// region: kernel
template <Formato F>
__global__ void encadenar(float *salida) {
    using Suma = std::conditional_t<F == Formato::TF32 || F == Formato::BF16 || F == Formato::FP16 ||
                                        F == Formato::FP8, float, unsigned>;
    const unsigned a[4] = {threadIdx.x, 1, 2, 3}, b[2] = {4, 5};
    Suma d[CADENAS][4] = {};
    for (int v = 0; v < VUELTAS; v++)
#pragma unroll
        for (int c = 0; c < CADENAS; c++) mma<F>(d[c], a, b);
    float total = 0;
    for (auto &cadena : d) total += cadena[0];
    if (total == 3) *salida = total;
}
// endregion

__global__ void solo_ffma(float *salida, float x) {
    float d[16] = {};
    for (int v = 0; v < VUELTAS; v++)
#pragma unroll
        for (float &suma : d) suma = fmaf(suma, x, 1.0f);
    float total = 0;
    for (float suma : d) total += suma;
    if (total == 3) *salida = total;
}

struct Medida {
    const char *nombre;
    double operaciones, mejor;
};

template <typename Lanzar>
void medir(Medida &m, Lanzar lanzar) {
    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    cudaEventRecord(antes);
    lanzar();
    cudaEventRecord(despues);
    cudaEventSynchronize(despues);
    float ms;
    cudaEventElapsedTime(&ms, antes, despues);
    cudaEventDestroy(antes);
    cudaEventDestroy(despues);
    m.mejor = std::max(m.mejor, m.operaciones / (ms * 1e9));
}

template <Formato F>
constexpr double en_total() {
    return 2.0 * productos(F) * VUELTAS * CADENAS * BLOQUES * (HILOS / 32);
}

int main() {
    float *nada;
    cudaMalloc(&nada, 4);
    using enum Formato;
    Medida m[] = {{"FFMA de FP32", 2.0 * VUELTAS * 16 * BLOQUES * HILOS, 0},
                  {"TF32, suma en FP32", en_total<TF32>(), 0},
                  {"BF16, suma en FP32", en_total<BF16>(), 0},
                  {"FP16, suma en FP32", en_total<FP16>(), 0},
                  {"FP16, suma en FP16", en_total<FP16_16>(), 0},
                  {"FP8, suma en FP32", en_total<FP8>(), 0},
                  {"FP8, suma en FP16", en_total<FP8_16>(), 0},
                  {"INT8, suma en INT32", en_total<INT8>(), 0}};
    for (int intento = 0; intento < 60; intento++) {
        medir(m[0], [&] { solo_ffma<<<BLOQUES, HILOS>>>(nada, 0.999f); });
        medir(m[1], [&] { encadenar<TF32><<<BLOQUES, HILOS>>>(nada); });
        medir(m[2], [&] { encadenar<BF16><<<BLOQUES, HILOS>>>(nada); });
        medir(m[3], [&] { encadenar<FP16><<<BLOQUES, HILOS>>>(nada); });
        medir(m[4], [&] { encadenar<FP16_16><<<BLOQUES, HILOS>>>(nada); });
        medir(m[5], [&] { encadenar<FP8><<<BLOQUES, HILOS>>>(nada); });
        medir(m[6], [&] { encadenar<FP8_16><<<BLOQUES, HILOS>>>(nada); });
        medir(m[7], [&] { encadenar<INT8><<<BLOQUES, HILOS>>>(nada); });
    }
    std::printf("%-22s %12s %10s\n", "", "billones/s", "veces FFMA");
    for (const Medida &x : m) std::printf("%-22s %12.1f %10.1f\n", x.nombre, x.mejor, x.mejor / m[0].mejor);
    std::printf("%s\n", cudaGetErrorString(cudaGetLastError()));
}
