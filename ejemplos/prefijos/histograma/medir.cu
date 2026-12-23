#include <cub/cub.cuh>
#include <algorithm>
#include <cstdio>
#include <functional>
#include <vector>
#include "histograma.cu"

int main() {
    const int cuantos = 1 << 26, veces = 11;
    unsigned char *datos;
    unsigned *casillas;
    cudaMalloc(&datos, cuantos);
    cudaMalloc(&casillas, 256 * sizeof(unsigned));
    cudaDeviceProp gpu;
    cudaGetDeviceProperties(&gpu, 0);
    const int bloques = 6 * gpu.multiProcessorCount;
    size_t bytes;
    void *hueco;
    cub::DeviceHistogram::HistogramEven(nullptr, bytes, datos, casillas, 257, 0, 256, cuantos);
    cudaMalloc(&hueco, bytes);
    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);

    struct Version { const char *nombre; std::function<void()> lanzar; };
    const Version versiones[] = {
        {"atomicos en la memoria global", [&] { en_la_global<<<bloques, 256>>>(datos, casillas, cuantos); }},
        {"una copia por bloque", [&] { una_copia_por_bloque<<<bloques, 256>>>(datos, casillas, cuantos); }},
        {"lo mismo, de dos en dos", [&] { de_dos_en_dos<<<bloques, 256>>>(datos, casillas, cuantos); }},
        {"CUB", [&] { cub::DeviceHistogram::HistogramEven(hueco, bytes, datos, casillas, 257, 0, 256, cuantos); }},
    };
    float menores[4][2];
    for (int iguales = 0; iguales < 2; iguales++) {
        std::vector<unsigned char> v(cuantos, 7);
        unsigned azar = 5;
        if (!iguales)
            for (auto &x : v) x = (azar = azar * 1664525u + 1013904223u) >> 24;
        std::vector<unsigned> esperadas(256), leidas(256);
        for (auto x : v) esperadas[x]++;
        cudaMemcpy(datos, v.data(), cuantos, cudaMemcpyHostToDevice);
        for (int n = 0; n < 4; n++) {
            menores[n][iguales] = 1e9f;
            for (int vez = 0; vez < veces; vez++) {
                cudaMemset(casillas, 0, 256 * sizeof(unsigned));
                cudaEventRecord(antes);
                versiones[n].lanzar();
                cudaEventRecord(despues);
                cudaEventSynchronize(despues);
                float ms;
                cudaEventElapsedTime(&ms, antes, despues);
                menores[n][iguales] = std::min(menores[n][iguales], ms);
            }
            cudaMemcpy(leidas.data(), casillas, 256 * sizeof(unsigned), cudaMemcpyDeviceToHost);
            if (leidas != esperadas) return std::printf("%s: esta mal\n", versiones[n].nombre), 1;
        }
    }
    std::printf("%-30s %16s %16s\n", "milisegundos", "valores al azar", "todos iguales");
    for (int n = 0; n < 4; n++)
        std::printf("%-30s %16.2f %16.2f\n", versiones[n].nombre, menores[n][0], menores[n][1]);
}
