#include <cublas_v2.h>
#include <algorithm>
#include <cstdio>
#include <vector>
#include "por-warps.cu"

int main() {
    const int MAYOR = 4096;
    float *A, *B, *C;
    for (float **p : {&A, &B, &C}) {
        cudaMalloc(p, size_t(MAYOR) * MAYOR * sizeof(float));
        cudaMemset(*p, 0, size_t(MAYOR) * MAYOR * sizeof(float));
    }
    cublasHandle_t cublas;
    cublasCreate(&cublas);
    const float uno = 1, cero = 0;
    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    std::printf("%6s %18s %18s %10s\n", "lado", "version 7, us", "cuBLAS, us", "TFLOP/s");
    for (int n = 128; n <= MAYOR; n *= 2) {
        float menor[2] = {1e9f, 1e9f};
        for (int vez = 0; vez < 20; vez++)
            for (int cual : {0, 1}) {
                cudaEventRecord(antes);
                if (cual == 0) por_warps<<<dim3(n / 128, n / 128), 256>>>(n, A, B, C);
                else cublasSgemm(cublas, CUBLAS_OP_N, CUBLAS_OP_N, n, n, n, &uno, B, n, A, n, &cero, C, n);
                cudaEventRecord(despues);
                cudaEventSynchronize(despues);
                float ms;
                cudaEventElapsedTime(&ms, antes, despues);
                menor[cual] = std::min(menor[cual], ms);
            }
        std::printf("%6d %18.0f %18.0f %10.2f\n", n, menor[0] * 1000, menor[1] * 1000, 2.0 * n * n * n / menor[1] * 1e-9);
    }
}
