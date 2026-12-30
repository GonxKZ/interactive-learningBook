#include <algorithm>
#include <chrono>
#include <cstdio>
#include <vector>

const int HILOS = 216 * 256, LETRAS = 1024, CLASES = 16;

// region: con-indice
__global__ void con_indice(const char *texto, int *cuentas) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    int cuenta[CLASES] = {};
    for (int k = 0; k < LETRAS; ++k)
        ++cuenta[texto[k * HILOS + i]];
    for (int c = 0; c < CLASES; ++c)
        cuentas[c * HILOS + i] = cuenta[c];
}
// endregion

// region: comparando
__global__ void comparando(const char *texto, int *cuentas) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    int cuenta[CLASES] = {};
    for (int k = 0; k < LETRAS; ++k) {
        int letra = texto[k * HILOS + i];
        for (int c = 0; c < CLASES; ++c)
            cuenta[c] += letra == c;
    }
    for (int c = 0; c < CLASES; ++c)
        cuentas[c * HILOS + i] = cuenta[c];
}
// endregion

__global__ void con_margen(const char *texto, int *cuentas) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    int cuenta[CLASES] = {};
    for (int k = 0; k < LETRAS; ++k)
        // region: con-margen
        ++cuenta[texto[k * HILOS + i] & (CLASES - 1)];
        // endregion
    for (int c = 0; c < CLASES; ++c)
        cuentas[c * HILOS + i] = cuenta[c];
}

using Kernel = void (*)(const char *, int *);

int main() {
    const Kernel kernels[] = {con_indice, comparando, con_margen};
    const char *nombres[] = {"con indice", "comparando", "con & 15"};
    std::vector<char> aqui(HILOS * LETRAS);
    std::vector<int> bien(CLASES * HILOS), leidas(CLASES * HILOS);
    unsigned azar = 1;
    for (size_t k = 0; k < aqui.size(); ++k) {
        azar = azar * 1664525u + 1013904223u;
        aqui[k] = azar >> 28;
        ++bien[aqui[k] * HILOS + k % HILOS];
    }
    char *texto;
    int *cuentas;
    cudaMalloc(&texto, aqui.size());
    cudaMalloc(&cuentas, CLASES * HILOS * sizeof(int));
    cudaMemcpy(texto, aqui.data(), aqui.size(), cudaMemcpyHostToDevice);
    double mejor[3] = {1e9, 1e9, 1e9};
    for (int vez = 0; vez < 40; ++vez)
        for (int c = 0; c < 3; ++c) {
            auto antes = std::chrono::steady_clock::now();
            kernels[c]<<<HILOS / 256, 256>>>(texto, cuentas);
            cudaDeviceSynchronize();
            std::chrono::duration<double, std::milli> ms =
                std::chrono::steady_clock::now() - antes;
            mejor[c] = std::min(mejor[c], ms.count());
            cudaMemcpy(leidas.data(), cuentas, CLASES * HILOS * sizeof(int),
                       cudaMemcpyDeviceToHost);
            if (leidas != bien) return std::printf("%s: mal\n", nombres[c]), 1;
        }
    std::printf("            registros  memoria local     ms\n");
    for (int c = 0; c < 3; ++c) {
        cudaFuncAttributes a;
        cudaFuncGetAttributes(&a, kernels[c]);
        std::printf("%-12s %6d %12zu B %9.2f\n", nombres[c], a.numRegs,
                    a.localSizeBytes, mejor[c]);
    }
    cudaFree(texto);
    cudaFree(cuentas);
}
