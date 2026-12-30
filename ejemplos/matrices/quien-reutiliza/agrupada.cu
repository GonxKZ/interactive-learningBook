#include <algorithm>
#include <cstdio>
#include <vector>

constexpr int N = 4096;

// region: leer
template <bool POR_LA_L1>
__device__ float leer(const float *p) {
    if constexpr (POR_LA_L1) return *p;
    float valor;
    asm volatile("ld.global.cg.f32 %0, [%1];" : "=f"(valor) : "l"(p));  // la caché más cercana es la L2
    return valor;
}
// endregion

template <bool L1_PARA_A, bool L1_PARA_B>
__global__ void agrupada(int n, const float *A, const float *B, float *C) {
    int fila = blockIdx.y * blockDim.y + threadIdx.y, columna = blockIdx.x * 32 + threadIdx.x;
    float suma = 0;
    for (int k = 0; k < n; k++) suma += leer<L1_PARA_A>(&A[fila * n + k]) * leer<L1_PARA_B>(&B[k * n + columna]);
    C[fila * n + columna] = suma;
}

int main() {
    const size_t numeros = size_t(N) * N, bytes = numeros * sizeof(float);
    std::vector<float> unos(numeros, 1.0f), salida(numeros);
    float *A, *B, *C;
    for (float **p : {&A, &B, &C}) cudaMalloc(p, bytes);
    cudaMemcpy(A, unos.data(), bytes, cudaMemcpyHostToDevice);
    cudaMemcpy(B, unos.data(), bytes, cudaMemcpyHostToDevice);
    struct Caso {
        const char *nombre;
        void (*kernel)(int, const float *, const float *, float *);
        int alto;
        float ms = 1e9f;
    };
    Caso casos[] = {{"bloques de 32 x 32", agrupada<true, true>, 32},
                    {"  sin L1 para A", agrupada<false, true>, 32},
                    {"  sin L1 para B", agrupada<true, false>, 32},
                    {"  sin L1 para ninguna", agrupada<false, false>, 32},
                    {"bloques de un warp", agrupada<true, true>, 1}};
    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    for (int vez = 0; vez < 7; vez++)
        for (Caso &caso : casos) {
            cudaMemset(C, 0xff, bytes);
            cudaEventRecord(antes);
            caso.kernel<<<dim3(N / 32, N / caso.alto), dim3(32, caso.alto)>>>(N, A, B, C);
            cudaEventRecord(despues);
            cudaEventSynchronize(despues);
            float ms;
            cudaEventElapsedTime(&ms, antes, despues);
            caso.ms = std::min(caso.ms, ms);
            if (vez > 0) continue;
            cudaMemcpy(salida.data(), C, bytes, cudaMemcpyDeviceToHost);
            for (float x : salida)
                if (x != N) return std::printf("%s: esta mal\n", caso.nombre), 1;
        }
    std::printf("%-24s %8s\n", "la segunda version", "ms");
    for (const Caso &caso : casos) std::printf("%-24s %8.1f\n", caso.nombre, caso.ms);
}
