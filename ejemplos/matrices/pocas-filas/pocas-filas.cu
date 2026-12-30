#include <cublas_v2.h>
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>

constexpr int LADO = 128, FONDO = 1 << 18, HONDO = 8, HILOS = 256;

// region: kernels
// C es de 128 x 128. Cada bloque hace la tesela entera con un tramo de K, y deja su parte aparte.
__global__ void un_tramo(const float *A, const float *B, float *partes, int tramo) {
    __shared__ float4 a[HONDO][LADO / 4], b[HONDO][LADO / 4];
    int t = threadIdx.x, fila = t / 16 * 8, columna = t % 16 * 8;
    auto cuatro = [](const float *p) { return *reinterpret_cast<const float4 *>(p); };
    float suma[8][8] = {};
    int primera = blockIdx.x * tramo;
    for (int k0 = primera; k0 < primera + tramo; k0 += HONDO) {
        float4 v = cuatro(&A[t / 2 * FONDO + k0 + t % 2 * 4]);
        float *en_a = reinterpret_cast<float *>(a[t % 2 * 4]) + t / 2;
        en_a[0] = v.x, en_a[LADO] = v.y, en_a[2 * LADO] = v.z, en_a[3 * LADO] = v.w;
        b[t / 32][t % 32] = cuatro(&B[(k0 + t / 32) * LADO + t % 32 * 4]);
        __syncthreads();
#pragma unroll
        for (int k = 0; k < HONDO; k++) {
            float4 a0 = a[k][fila / 4], a1 = a[k][fila / 4 + 1];
            float4 b0 = b[k][columna / 4], b1 = b[k][columna / 4 + 1];
            float de_a[8] = {a0.x, a0.y, a0.z, a0.w, a1.x, a1.y, a1.z, a1.w};
            float de_b[8] = {b0.x, b0.y, b0.z, b0.w, b1.x, b1.y, b1.z, b1.w};
            for (int i = 0; i < 8; i++)
                for (int j = 0; j < 8; j++) suma[i][j] += de_a[i] * de_b[j];
        }
        __syncthreads();
    }
    float *mia = partes + blockIdx.x * LADO * LADO;
    for (int i = 0; i < 8; i++)
        for (int j = 0; j < 8; j++) mia[(fila + i) * LADO + columna + j] = suma[i][j];
}

__global__ void juntar(const float *partes, int cuantas, float *C) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    float suma = 0;
    for (int p = 0; p < cuantas; p++) suma += partes[p * LADO * LADO + i];
    C[i] = suma;
}
// endregion

int main() {
    const size_t numeros = size_t(LADO) * FONDO;
    std::vector<float> a(numeros), b(numeros), buena(LADO * LADO), salida(LADO * LADO);
    unsigned azar = 1;
    for (auto *v : {&a, &b})
        for (float &x : *v) azar = azar * 1664525u + 1013904223u, x = (azar >> 9) / 4194304.0f - 1.0f;
    float *A, *B, *C, *partes;
    cudaMalloc(&A, numeros * sizeof(float));
    cudaMalloc(&B, numeros * sizeof(float));
    cudaMalloc(&C, LADO * LADO * sizeof(float));
    cudaMalloc(&partes, 1024 * LADO * LADO * sizeof(float));
    cudaMemcpy(A, a.data(), numeros * sizeof(float), cudaMemcpyHostToDevice);
    cudaMemcpy(B, b.data(), numeros * sizeof(float), cudaMemcpyHostToDevice);
    cublasHandle_t cublas;
    cublasCreate(&cublas);
    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    std::printf("128 x 2^18 por 2^18 x 128\n");
    for (int bloques : {0, 1, 4, 16, 36, 64, 256}) {
        if (bloques == 36) continue;
        float menor = 1e9f;
        for (int vez = 0; vez < 15; vez++) {
            cudaEventRecord(antes);
            if (bloques == 0) {
                const float uno = 1, cero = 0;
                cublasSgemm(cublas, CUBLAS_OP_N, CUBLAS_OP_N, LADO, LADO, FONDO, &uno, B, LADO, A, FONDO, &cero, C, LADO);
            } else {
                un_tramo<<<bloques, HILOS>>>(A, B, partes, FONDO / bloques);
                juntar<<<LADO * LADO / 256, 256>>>(partes, bloques, C);
            }
            cudaEventRecord(despues);
            cudaEventSynchronize(despues);
            float ms;
            cudaEventElapsedTime(&ms, antes, despues);
            menor = std::min(menor, ms);
        }
        cudaMemcpy(salida.data(), C, LADO * LADO * sizeof(float), cudaMemcpyDeviceToHost);
        if (bloques == 0) buena = salida;
        double mayor = 0;
        for (int i = 0; i < LADO * LADO; i++) mayor = std::max(mayor, std::abs(double(salida[i]) - buena[i]));
        if (bloques == 0) std::printf("cuBLAS        ");
        else std::printf("%3d bloques   ", bloques);
        std::printf("%8.2f ms %8.2f TFLOP/s   se aparta %.1e\n", menor, 2.0 * LADO * LADO * FONDO / menor * 1e-9, mayor);
    }
}
