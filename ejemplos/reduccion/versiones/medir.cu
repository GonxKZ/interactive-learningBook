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
#include "version-2-con-resto.cu"
#include "version-3.cu"
#include "version-4.cu"
#include "version-5.cu"
#include "version-5-con-espera.cu"
#include "version-6.cu"
#include "version-7.cu"
#include "version-8.cu"
#include "version-9.cu"
#include "version-9-sin-sueltos.cu"

constexpr int HILOS = 128, VECES = 21;
constexpr int BASURA = 24 << 20;  // 96 MiB de enteros, tres veces la L2

int *datos, *a, *b, *basura, *resultado, *nada;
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
    if (vaciar) cub::DeviceReduce::Sum(hueco, cuanto_hueco, basura, nada, BASURA);
    cudaEventRecord(antes);
    version.second(cuantos);
    cudaEventRecord(despues);
    cudaEventSynchronize(despues);
    float ms = 0;
    cudaEventElapsedTime(&ms, antes, despues);
    return ms;
}
// endregion

long long suma_de(int cuantos) {
    long long decenas = cuantos / 10, resto = cuantos % 10;
    return decenas * 45 + resto * (resto - 1) / 2;
}

int lo_que_da(const Version &version, int cuantos) {
    version.second(cuantos);
    int suma = 0;
    cudaMemcpy(&suma, resultado, sizeof(int), cudaMemcpyDeviceToHost);
    return suma;
}

int main(int textos, char **) {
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
    cudaMalloc(&basura, BASURA * sizeof(int));
    cudaMemset(basura, 0, BASURA * sizeof(int));
    cudaMalloc(&nada, sizeof(int));
    cudaMemcpy(datos, v.data(), grande * sizeof(int), cudaMemcpyHostToDevice);
    cub::DeviceReduce::Sum(nullptr, cuanto_hueco, datos, a, grande);
    cudaMalloc(&hueco, cuanto_hueco);

    auto de_un_lanzamiento = [&] { cudaMemsetAsync(resultado = a, 0, sizeof(int)); };
    const std::vector<Version> versiones = {
        {"1", [&](int n) { por_niveles(version_1, n, HILOS); }},
        {"1, sin %", [&](int n) { por_niveles(version_1_con_mascara, n, HILOS); }},
        {"2", [&](int n) { por_niveles(version_2, n, HILOS); }},
        {"2, con %", [&](int n) { por_niveles(version_2_con_resto, n, HILOS); }},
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
             version_9<<<6 * sm, 256>>>(datos, a, n);
         }},
        {"CUB", [&](int n) { cub::DeviceReduce::Sum(hueco, cuanto_hueco, datos, resultado = a, n); }},
        {"Thrust", [&](int n) {
             int suma = thrust::reduce(thrust::device, datos, datos + n, 0);
             cudaMemsetAsync(resultado = a, 0, sizeof(int));
             cudaMemcpy(a, &suma, sizeof(int), cudaMemcpyHostToDevice);
         }},
    };

    if (textos > 1) {
        // region: longitudes
        auto las_que_se_prueban = versiones;
        las_que_se_prueban.push_back({"9, sin sueltos", [&](int n) {
             de_un_lanzamiento();
             version_9_sin_sueltos<<<6 * sm, 256>>>(datos, a, n);
         }});
        for (const Version &version : las_que_se_prueban) {
            std::printf("%-15s", version.first);
            int mal = 0;
            for (int n : {2, 3, 5, 127, 129, 255, 257, 1000, 1000001, 1000002, 1000003, 16777215})
                if (int suma = lo_que_da(version, n); suma != suma_de(n) && mal++ == 0)
                    std::printf(" con %d da %d y son %lld;", n, suma, suma_de(n));
            std::printf(" %d mal de 12\n", mal);
        }
        // endregion
        return 0;
    }

    struct Caso { int cuantos; bool vaciar; };
    const Caso casos[] = {{pequeno, false}, {pequeno, true}, {grande, false}};
    std::vector<std::vector<std::vector<float>>> tiempos(3, std::vector<std::vector<float>>(versiones.size()));
    for (int vez = 0; vez <= VECES; vez++)
        for (int caso = 0; caso < 3; caso++)
            for (size_t n = 0; n < versiones.size(); n++) {
                const auto [cuantos, vaciar] = casos[caso];
                if (int suma = lo_que_da(versiones[n], cuantos); suma != suma_de(cuantos)) {
                    std::printf("la version %s suma mal: %d\n", versiones[n].first, suma);
                    return 1;
                }
                float ms = milisegundos(versiones[n], cuantos, vaciar);
                if (vez > 0) tiempos[caso][n].push_back(ms);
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
