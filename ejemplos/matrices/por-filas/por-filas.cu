#include <cublas_v2.h>
#include <cstdio>

constexpr int M = 3, N = 5, K = 7;

int main() {
    float a[M * K], b[K * N], c[M * N] = {}, leida[M * N];
    for (int i = 0; i < M * K; i++) a[i] = i % 5;
    for (int i = 0; i < K * N; i++) b[i] = i % 4;
    for (int i = 0; i < M; i++)
        for (int j = 0; j < N; j++)
            for (int k = 0; k < K; k++) c[i * N + j] += a[i * K + k] * b[k * N + j];

    float *A, *B, *C;
    cudaMalloc(&A, sizeof(a));
    cudaMalloc(&B, sizeof(b));
    cudaMalloc(&C, sizeof(c));
    cudaMemcpy(A, a, sizeof(a), cudaMemcpyHostToDevice);
    cudaMemcpy(B, b, sizeof(b), cudaMemcpyHostToDevice);
    cublasHandle_t cublas;
    cublasCreate(&cublas);
    const float uno = 1, cero = 0;

    auto ensenar = [](const char *nombre, const float *m) {
        std::printf("%s\n", nombre);
        for (int i = 0; i < M; i++) {
            for (int j = 0; j < N; j++) std::printf("%5.0f", m[i * N + j]);
            std::printf("\n");
        }
    };
    ensenar("los tres bucles", c);
    // region: cambiadas
    cublasStatus_t estado =
        cublasSgemm(cublas, CUBLAS_OP_N, CUBLAS_OP_N, N, M, K, &uno, B, N, A, K, &cero, C, N);
    // endregion
    cudaMemcpy(leida, C, sizeof(c), cudaMemcpyDeviceToHost);
    ensenar("B delante y A detras", leida);
    std::printf("%s\n", cublasGetStatusString(estado));
    // region: sin-cambiar
    estado = cublasSgemm(cublas, CUBLAS_OP_N, CUBLAS_OP_N, M, N, K, &uno, A, M, B, K, &cero, C, M);
    // endregion
    cudaMemcpy(leida, C, sizeof(c), cudaMemcpyDeviceToHost);
    ensenar("sin cambiar nada de sitio", leida);
    std::printf("%s\n", cublasGetStatusString(estado));
}
