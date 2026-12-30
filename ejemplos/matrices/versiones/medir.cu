#include <cublas_v2.h>
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstring>
#include <functional>
#include <vector>
#include "ingenua.cu"
#include "agrupada.cu"
#include "compartida.cu"
#include "ocho-por-hilo.cu"
#include "ocho-por-ocho.cu"
#include "de-cuatro-en-cuatro.cu"
#include "por-warps.cu"
#include "techo.cu"

constexpr int N = 4096;

int main() {
    const size_t numeros = size_t(N) * N, bytes = numeros * sizeof(float);
    std::vector<float> a(numeros), b(numeros), buena(numeros), salida(numeros);
    unsigned azar = 1;
    auto entre_uno_y_menos_uno = [&] {
        azar = azar * 1664525u + 1013904223u;
        return (azar >> 9) / 4194304.0f - 1.0f;
    };
    for (float &x : a) x = entre_uno_y_menos_uno();
    for (float &x : b) x = entre_uno_y_menos_uno();
    float *A, *B, *C;
    for (float **p : {&A, &B, &C}) cudaMalloc(p, bytes);
    cudaMemcpy(A, a.data(), bytes, cudaMemcpyHostToDevice);
    cudaMemcpy(B, b.data(), bytes, cudaMemcpyHostToDevice);
    cublasHandle_t cublas;
    cublasCreate(&cublas);

    // region: cublas
    const float uno = 1, cero = 0;
    auto con_cublas = [&](cublasMath_t modo) {
        cublasSetMathMode(cublas, modo);
        cublasSgemm(cublas, CUBLAS_OP_N, CUBLAS_OP_N, N, N, N, &uno, B, N, A, N, &cero, C, N);
    };
    // endregion

    float *nada;
    cudaMalloc(&nada, sizeof(float));
    const int vueltas = 40000, bloques = 216;  // seis bloques de 256 hilos en cada uno de los 36 SM
    const double cuentas = 2.0 * N * N * N, solo_cuentas = 16.0 * vueltas * bloques * 256;

    auto por_bloques = [](int lado) { return dim3(N / lado, N / lado); };
    const dim3 cuadrado(32, 32);
    struct Version { const char *nombre; std::function<void()> lanzar; float ms = 1e9f; };
    Version versiones[] = {
        {"cuBLAS", [&] { con_cublas(CUBLAS_DEFAULT_MATH); }},
        {"1, un hilo por resultado", [&] { ingenua<<<por_bloques(32), cuadrado>>>(N, A, B, C); }},
        {"2, por columnas", [&] { agrupada<<<por_bloques(32), cuadrado>>>(N, A, B, C); }},
        {"3, memoria compartida", [&] { compartida<<<por_bloques(32), cuadrado>>>(N, A, B, C); }},
        {"4, ocho por hilo", [&] { ocho_por_hilo<<<por_bloques(64), 512>>>(N, A, B, C); }},
        {"5, ocho por ocho", [&] { ocho_por_ocho<<<por_bloques(128), 256>>>(N, A, B, C); }},
        {"6, de cuatro en cuatro", [&] { de_cuatro_en_cuatro<<<por_bloques(128), 256>>>(N, A, B, C); }},
        {"7, warps de 64 x 32", [&] { por_warps<<<por_bloques(128), 256>>>(N, A, B, C); }},
        {"solo FFMA", [&] { solo_ffma<<<bloques, 256>>>(nada, vueltas); }},
        {"cuBLAS con TF32", [&] { con_cublas(CUBLAS_TF32_TENSOR_OP_MATH); }},
    };

    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    auto milisegundos = [&](const std::function<void()> &lanzar) {
        cudaEventRecord(antes);
        lanzar();
        cudaEventRecord(despues);
        cudaEventSynchronize(despues);
        float ms;
        cudaEventElapsedTime(&ms, antes, despues);
        return ms;
    };

    for (int vez = 0; vez < 15; vez++)
        for (Version &version : versiones) version.ms = std::min(version.ms, milisegundos(version.lanzar));

    Version &techo = versiones[8];
    const double teraflops = solo_cuentas / techo.ms * 1e-9;
    std::printf("%-26s %8s %9s %8s %12s\n", "", "ms", "TFLOP/s", "% techo", "diferencia");
    for (const Version &version : versiones) {
        if (&version == &techo) continue;
        cudaMemset(C, 0xff, bytes);  // si un lanzamiento falla, que no quede el resultado del anterior
        version.lanzar();
        cudaMemcpy(salida.data(), C, bytes, cudaMemcpyDeviceToHost);
        if (&version == versiones) buena = salida;
        double mayor = 0;
        for (size_t i = 0; i < numeros; i++) mayor = std::max(mayor, std::abs(double(salida[i]) - buena[i]));
        const double suyos = cuentas / version.ms * 1e-9;
        std::printf("%-26s %8.1f %9.2f %8.0f ", version.nombre, version.ms, suyos, 100 * suyos / teraflops);
        if (std::memcmp(salida.data(), buena.data(), bytes) == 0) std::printf("%12s\n", "ni un bit");
        else std::printf("%12.1e\n", mayor);
    }
    std::printf("%-26s %8s %9.2f %8d\n", techo.nombre, "", teraflops, 100);
}
