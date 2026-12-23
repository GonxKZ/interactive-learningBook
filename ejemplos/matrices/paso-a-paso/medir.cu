#include <algorithm>
#include <cstdio>
#include <cstring>
#include <vector>
#include "kernel.cu"

constexpr int N = 4096, VECES = 25;

int main() {
    const size_t numeros = size_t(N) * N, bytes = numeros * sizeof(float);
    std::vector<float> a(numeros), b(numeros), buena(numeros), salida(numeros);
    unsigned azar = 1;
    for (auto *v : {&a, &b})
        for (float &x : *v) azar = azar * 1664525u + 1013904223u, x = (azar >> 9) / 4194304.0f - 1.0f;
    float *A, *B, *C;
    for (float **p : {&A, &B, &C}) cudaMalloc(p, bytes);
    cudaMemcpy(A, a.data(), bytes, cudaMemcpyHostToDevice);
    cudaMemcpy(B, b.data(), bytes, cudaMemcpyHostToDevice);

    struct Version {
        const char *nombre;
        void (*kernel)(int, const float *, const float *, float *);
        float ms = 1e9f;
    };
    Version versiones[] = {{"la version 5", multiplicar<LA_5>},
                           {"  y el bucle desplegado", multiplicar<DESPLEGADA>},
                           {"  y cargas globales de 16 bytes", multiplicar<CON_CUATROS>},
                           {"  y A traspuesta, la 6", multiplicar<LA_6>},
                           {"  y warps de 32 x 64", multiplicar<DE_32_POR_64>},
                           {"  y warps de 64 x 32, la 7", multiplicar<LA_7>},
                           {"  y warps de 128 x 16", multiplicar<DE_128_POR_16>}};
    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    for (int vez = 0; vez <= VECES; vez++)
        for (Version &v : versiones) {
            if (vez == 0) cudaMemset(C, 0xff, bytes);
            cudaEventRecord(antes);
            v.kernel<<<dim3(N / LADO, N / LADO), HILOS>>>(N, A, B, C);
            cudaEventRecord(despues);
            cudaEventSynchronize(despues);
            float ms;
            cudaEventElapsedTime(&ms, antes, despues);
            if (vez > 0) {
                v.ms = std::min(v.ms, ms);
                continue;
            }
            cudaMemcpy(salida.data(), C, bytes, cudaMemcpyDeviceToHost);
            if (&v == versiones) buena = salida;
            if (std::memcmp(salida.data(), buena.data(), bytes)) return std::printf("%s: distinto\n", v.nombre), 1;
        }
    std::printf("%-34s %6s\n", "", "ms");
    for (const Version &v : versiones) std::printf("%-34s %6.1f\n", v.nombre, v.ms);
}
