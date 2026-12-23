#include <cub/cub.cuh>
#include <thrust/execution_policy.h>
#include <thrust/reduce.h>
#include <algorithm>
#include <cstdio>
#include <functional>
#include <utility>
#include <vector>
#include "version-1.cu"
#include "version-1-con-mascara.cu"
#include "version-2.cu"
#include "version-3.cu"
#include "version-4.cu"
#include "version-5.cu"
#include "version-5-con-espera.cu"
#include "version-6.cu"
#include "version-7.cu"
#include "version-8.cu"
#include "version-9.cu"

constexpr int HILOS = 128, VECES = 21;
constexpr size_t BASURA = 96 << 20;  // tres veces la L2

int *datos, *a, *b, *basura, *resultado;
void *hueco;
size_t cuanto_hueco;
cudaEvent_t antes, despues;

template <class Kernel>
void por_niveles(Kernel kernel, int cuantos, int por_bloque) {
    const int *origen = datos;
    int *destino = a;
    while (cuantos > 1) {
        int bloques = (cuantos + por_bloque - 1) / por_bloque;
        kernel<<<bloques, HILOS>>>(origen, destino, cuantos);
        origen = resultado = destino;
        destino = destino == a ? b : a;
        cuantos = bloques;
    }
}

using Version = std::pair<const char *, std::function<void(int)>>;

// region: vaciar
float milisegundos(const Version &version, int cuantos, bool vaciar) {
    if (vaciar) cudaMemsetAsync(basura, 1, BASURA);
    cudaEventRecord(antes);
    version.second(cuantos);
    cudaEventRecord(despues);
    cudaEventSynchronize(despues);
    float ms = 0;
    cudaEventElapsedTime(&ms, antes, despues);
    return ms;
}
// endregion

int main() {
    const int grande = 1 << 26, pequeno = 1 << 22;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    cudaDeviceProp gpu;
    cudaGetDeviceProperties(&gpu, 0);
    const int sm = gpu.multiProcessorCount;
    std::vector<int> v(grande);
    for (int i = 0; i < grande; i++) v[i] = i % 10;
    cudaMalloc(&datos, grande * sizeof(int));
    cudaMalloc(&a, grande / HILOS * sizeof(int));
    cudaMalloc(&b, grande / HILOS * sizeof(int));
    cudaMalloc(&basura, BASURA);
    cudaMemcpy(datos, v.data(), grande * sizeof(int), cudaMemcpyHostToDevice);
    cub::DeviceReduce::Sum(nullptr, cuanto_hueco, datos, a, grande);
    cudaMalloc(&hueco, cuanto_hueco);

    auto de_un_lanzamiento = [&] { cudaMemsetAsync(resultado = a, 0, sizeof(int)); };
    const std::vector<Version> versiones = {
        {"1", [&](int n) { por_niveles(version_1, n, HILOS); }},
        {"1, sin %", [&](int n) { por_niveles(version_1_con_mascara, n, HILOS); }},
        {"2", [&](int n) { por_niveles(version_2, n, HILOS); }},
        {"3", [&](int n) { por_niveles(version_3, n, HILOS); }},
        {"4", [&](int n) { por_niveles(version_4, n, 2 * HILOS); }},
        {"5", [&](int n) { por_niveles(version_5, n, 2 * HILOS); }},
        {"5, esperando", [&](int n) { por_niveles(version_5_con_espera, n, 2 * HILOS); }},
        {"6", [&](int n) { por_niveles(version_6<HILOS>, n, 2 * HILOS); }},
        {"7", [&](int n) {
             version_7<HILOS><<<16 * sm, HILOS>>>(datos, b, n);
             version_7<HILOS><<<1, HILOS>>>(b, resultado = a, 16 * sm);
         }},
        {"8", [&](int n) {
             de_un_lanzamiento();
             version_8<<<6 * sm, 256>>>(datos, a, n);
         }},
        {"9", [&](int n) {
             de_un_lanzamiento();
             version_9<<<6 * sm, 256>>>(reinterpret_cast<const int4 *>(datos), a, n);
         }},
        {"CUB", [&](int n) { cub::DeviceReduce::Sum(hueco, cuanto_hueco, datos, resultado = a, n); }},
        {"Thrust", [&](int n) {
             int suma = thrust::reduce(thrust::device, datos, datos + n, 0);
             cudaMemsetAsync(resultado = a, 0, sizeof(int));
             cudaMemcpy(a, &suma, sizeof(int), cudaMemcpyHostToDevice);
         }},
    };

    struct Caso { int cuantos; bool vaciar; };
    const Caso casos[] = {{pequeno, false}, {pequeno, true}, {grande, false}};
    std::vector<std::vector<std::vector<float>>> tiempos(3, std::vector<std::vector<float>>(versiones.size()));
    for (int caso = 0; caso < 3; caso++)
        for (int vez = 0; vez <= VECES; vez++)
            for (size_t n = 0; n < versiones.size(); n++) {
                float ms = milisegundos(versiones[n], casos[caso].cuantos, casos[caso].vaciar);
                if (vez > 0) tiempos[caso][n].push_back(ms);
                int suma = 0;
                cudaMemcpy(&suma, resultado, sizeof(int), cudaMemcpyDeviceToHost);
                long long decenas = casos[caso].cuantos / 10, resto = casos[caso].cuantos % 10;
                if (suma != decenas * 45 + resto * (resto - 1) / 2) {
                    std::printf("la version %s suma mal: %d\n", versiones[n].first, suma);
                    return 1;
                }
            }

    std::printf("%-13s %16s %16s %16s\n", "ms (GB/s)", "16 MiB en la L2", "16 MiB, vaciada", "256 MiB");
    for (size_t n = 0; n < versiones.size(); n++) {
        std::printf("%-13s", versiones[n].first);
        for (int caso = 0; caso < 3; caso++) {
            float menor = *std::min_element(tiempos[caso][n].begin(), tiempos[caso][n].end());
            std::printf(" %9.3f (%4.0f)", menor, casos[caso].cuantos * 4e-6 / menor);
        }
        std::printf("\n");
    }
}
