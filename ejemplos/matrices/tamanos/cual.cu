#include <cublas_v2.h>

// Una llamada con cada forma. Qué kernel lanza cuBLAS en cada una lo cuenta Nsight Systems.
int main() {
    const int formas[][3] = {{64, 64, 64},       {128, 128, 128},    {512, 512, 512},
                             {4096, 4096, 4096}, {4096, 4096, 64}, {128, 128, 262144}};
    float *A, *B, *C;
    for (float **p : {&A, &B, &C}) {
        cudaMalloc(p, sizeof(float) << 25);
        cudaMemset(*p, 0, sizeof(float) << 25);
    }
    cublasHandle_t cublas;
    cublasCreate(&cublas);
    const float uno = 1, cero = 0;
    // region: llamada
    // A es de m x k, B de k x n y C de m x n, las tres por filas.
    auto multiplicar = [&](int m, int n, int k) {
        cublasSgemm(cublas, CUBLAS_OP_N, CUBLAS_OP_N, n, m, k, &uno, B, n, A, k, &cero, C, n);
    };
    // endregion
    for (auto [m, n, k] : formas) multiplicar(m, n, k);
    cublasSetMathMode(cublas, CUBLAS_TF32_TENSOR_OP_MATH);
    multiplicar(4096, 4096, 4096);
    cudaDeviceSynchronize();
}
