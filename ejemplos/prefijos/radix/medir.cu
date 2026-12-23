#include <cub/cub.cuh>
#include <thrust/execution_policy.h>
#include <thrust/sort.h>
#include <algorithm>
#include <chrono>
#include <cstdio>
#include <functional>
#include <vector>
#include "separar.cu"

int main() {
    const int cuantas = 1 << 24;
    std::vector<unsigned> v(cuantas), leidas(cuantas);
    unsigned azar = 3;
    for (auto &x : v) azar = azar * 1664525u + 1013904223u, x = azar ^ azar >> 13;

    std::vector<unsigned> ordenadas;
    double en_la_cpu = 1e9;
    for (int vez = 0; vez < 3; vez++) {
        ordenadas = v;
        const auto antes = std::chrono::steady_clock::now();
        std::sort(ordenadas.begin(), ordenadas.end());
        const std::chrono::duration<double, std::milli> tardo = std::chrono::steady_clock::now() - antes;
        en_la_cpu = std::min(en_la_cpu, tardo.count());
    }

    unsigned *original, *claves, *salida;
    int *es_cero, *ceros_antes;
    for (unsigned **p : {&original, &claves, &salida}) cudaMalloc(p, cuantas * sizeof(unsigned));
    for (int **p : {&es_cero, &ceros_antes}) cudaMalloc(p, (cuantas + 1) * sizeof(int));
    cudaMemcpy(original, v.data(), cuantas * sizeof(unsigned), cudaMemcpyHostToDevice);
    size_t para_sumar, para_ordenar;
    cub::DeviceScan::ExclusiveSum(nullptr, para_sumar, es_cero, ceros_antes, cuantas + 1);
    cub::DeviceRadixSort::SortKeys(nullptr, para_ordenar, claves, salida, cuantas);
    char *hueco;
    size_t bytes = std::max(para_sumar, para_ordenar);
    cudaMalloc(&hueco, bytes);

    struct Version { const char *nombre; std::function<unsigned *()> ordenar; };
    const Version versiones[] = {
        {"bit a bit, 32 pasadas",
         [&] {
             unsigned *de = claves, *a = salida;
             for (int bit = 0; bit < 32; bit++) {
                 marcar_ceros<<<cuantas / 256 + 1, 256>>>(de, es_cero, cuantas, bit);
                 cub::DeviceScan::ExclusiveSum(hueco, bytes, es_cero, ceros_antes, cuantas + 1);
                 separar<<<cuantas / 256, 256>>>(de, ceros_antes, a, cuantas, bit);
                 std::swap(de, a);
             }
             return de;
         }},
        {"CUB", [&] { cub::DeviceRadixSort::SortKeys(hueco, bytes, claves, salida, cuantas); return salida; }},
        {"Thrust", [&] { thrust::sort(thrust::device, claves, claves + cuantas); return claves; }},
    };
    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    std::printf("2^24 claves de 32 bits, milisegundos\n");
    for (const Version &version : versiones) {
        float menor = 1e9f;
        for (int vez = 0; vez < 11; vez++) {
            cudaMemcpy(claves, original, cuantas * sizeof(unsigned), cudaMemcpyDeviceToDevice);
            cudaEventRecord(antes);
            unsigned *resultado = version.ordenar();
            cudaEventRecord(despues);
            cudaEventSynchronize(despues);
            float ms;
            cudaEventElapsedTime(&ms, antes, despues);
            menor = std::min(menor, ms);
            if (vez > 0) continue;
            cudaMemcpy(leidas.data(), resultado, cuantas * sizeof(unsigned), cudaMemcpyDeviceToHost);
            if (leidas != ordenadas) return std::printf("%s: esta mal\n", version.nombre), 1;
        }
        std::printf("%-24s %8.1f\n", version.nombre, menor);
    }
    std::printf("%-24s %8.1f\n", "std::sort, un hilo", en_la_cpu);
}
