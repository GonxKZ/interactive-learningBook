#include "turnos.cu"
#include "medir.h"
#include <cstdio>
#include <vector>

const int BLOQUES = 1 << 16, HILOS = BLOQUES * 256;

int main() {
    std::vector<int> x(HILOS), copia(HILOS);
    unsigned semilla = 1;
    long suma = 0, cuantos = 0;
    for (int &v : x) {
        semilla = semilla * 1664525 + 1013904223;
        v = semilla >> 16;
        if (v % 2 == 0) suma += v, ++cuantos;
    }
    int *en_gpu, *pares, *fin;
    cudaMalloc(&en_gpu, HILOS * 4L);
    cudaMalloc(&pares, HILOS * 4L);
    cudaMalloc(&fin, 4);
    cudaMemcpy(en_gpu, x.data(), HILOS * 4L, cudaMemcpyHostToDevice);
    std::printf("%d números, %ld pares\n\n", HILOS, cuantos);
    auto probar = [&](const char *nombre, auto lanzar) {
        float ms = medir([&] { cudaMemset(fin, 0, 4); lanzar(); });
        int hay;
        cudaMemcpy(&hay, fin, 4, cudaMemcpyDeviceToHost);
        cudaMemcpy(copia.data(), pares, hay * 4L, cudaMemcpyDeviceToHost);
        long total = 0;
        for (int i = 0; i < hay; ++i) total += copia[i];
        std::printf("%-34s%6.2f ms  %s\n", nombre, ms, hay == cuantos && total == suma ? "están todos" : "MAL");
    };
    probar("un atómico por hilo", [&] { aparta_pares_sueltos<<<BLOQUES, 256>>>(en_gpu, pares, fin, 1); });
    probar("atomicAdd(fin, 1)", [&] { aparta_pares<<<BLOQUES, 256>>>(en_gpu, pares, fin); });
    probar("con coalesced_threads", [&] { aparta_pares_juntos<<<BLOQUES, 256>>>(en_gpu, pares, fin); });
}
