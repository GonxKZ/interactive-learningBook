#include <cublas_v2.h>

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <functional>
#include <random>
#include <vector>

#include "kernels.cu"

constexpr int N = 4096, VECES = 25;

int main() {
    const size_t numeros = size_t(N) * N;
    std::mt19937 azar(1);
    std::uniform_real_distribution<float> entre(-1, 1);
    std::vector<half> a(numeros), b(numeros);
    for (auto *v : {&a, &b})
        for (half &x : *v) x = __float2half(entre(azar));
    half *A, *B;
    float *C;
    cudaMalloc(&A, 2 * numeros);
    cudaMalloc(&B, 2 * numeros);
    cudaMalloc(&C, 4 * numeros);
    cudaMemcpy(A, a.data(), 2 * numeros, cudaMemcpyHostToDevice);
    cudaMemcpy(B, b.data(), 2 * numeros, cudaMemcpyHostToDevice);
    cublasHandle_t cublas;
    cublasCreate(&cublas);
    const float uno = 1, cero = 0;

    // Mil resultados en double, para saber que están bien.
    std::vector<int> donde(1000);
    std::vector<double> bueno;
    double tipico = 0;
    for (int &d : donde) {
        d = azar() % numeros;
        double suma = 0;
        for (int k = 0; k < N; k++) suma += double(__half2float(a[d / N * N + k])) * __half2float(b[k * N + d % N]);
        bueno.push_back(suma);
        tipico += suma * suma / donde.size();
    }

    struct Version {
        const char *nombre;
        std::function<void()> lanzar;
        float ms = 1e9f;
        double error = 0;
    };
    auto teselas = [&]<Cambios c>() {
        const int hilos = HILOS_DE<c>;
        con_teselas<c><<<dim3(N / LADO, N / LADO), hilos>>>(N, A, B, C);
    };
    Version versiones[] = {
        {"desde la memoria global", [&] { ingenua<<<N / 16 * (N / 16) / 4, 128>>>(N, A, B, C); }},
        {"con teselas en la compartida", [&] { teselas.operator()<Cambios{32, 32, false}>(); }},
        {"  y warps de 64 x 64", [&] { teselas.operator()<Cambios{64, 32, false}>(); }},
        {"  y dos buferes", [&] { teselas.operator()<Cambios{64, 32, true}>(); }},
        {"  y tramos de 16", [&] { teselas.operator()<Cambios{64, 16, true}>(); }},
        {"  tramos de 16 y un bufer", [&] { teselas.operator()<Cambios{64, 16, false}>(); }},
        {"cuBLAS", [&] {
             cublasGemmEx(cublas, CUBLAS_OP_N, CUBLAS_OP_N, N, N, N, &uno, B, CUDA_R_16F, N, A, CUDA_R_16F, N, &cero, C,
                          CUDA_R_32F, N, CUBLAS_COMPUTE_32F, CUBLAS_GEMM_DEFAULT);
         }}};
    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    std::vector<float> c(numeros);
    for (int vez = 0; vez <= VECES; vez++)
        for (Version &v : versiones) {
            if (vez == 0) cudaMemset(C, 0xff, 4 * numeros);
            cudaEventRecord(antes);
            v.lanzar();
            cudaEventRecord(despues);
            cudaEventSynchronize(despues);
            float ms;
            cudaEventElapsedTime(&ms, antes, despues);
            if (vez > 0) v.ms = std::min(v.ms, ms);
            if (vez > 0) continue;
            cudaMemcpy(c.data(), C, 4 * numeros, cudaMemcpyDeviceToHost);
            for (size_t i = 0; i < donde.size(); i++) v.error = std::max(v.error, std::abs(c[donde[i]] - bueno[i]));
        }
    std::printf("%-30s %6s %10s %10s\n", "", "ms", "TFLOP/s", "error");
    for (const Version &v : versiones)
        std::printf("%-30s %6.1f %10.1f %10.1e\n", v.nombre, v.ms, 2e-9 * N * N * N / v.ms, v.error / std::sqrt(tipico));
    std::printf("%s\n", cudaGetErrorString(cudaGetLastError()));
}
