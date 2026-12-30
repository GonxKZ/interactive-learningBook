#include <algorithm>
#include <cstdio>
#include <cstring>
#include <vector>
#include "kernels.cu"

constexpr int N = 4096, VECES = 15;
constexpr size_t DE_SOBRA = 42 * 1024;  // memoria compartida que nadie usa, para que quepa un bloque menos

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

    using Kernel = void (*)(int, const float *, const float *, float *);
    struct Version { const char *nombre; Kernel kernel; size_t de_sobra; float ms = 1e9f; };
    Version versiones[] = {{"un bufer", un_bufer, 0},
                           {"dos buferes", dos_buferes, 0},
                           {"un bufer", un_bufer, DE_SOBRA},
                           {"dos buferes", dos_buferes, DE_SOBRA}};
    for (Kernel k : {un_bufer, dos_buferes})
        cudaFuncSetAttribute(k, cudaFuncAttributeMaxDynamicSharedMemorySize, DE_SOBRA);

    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    for (int vez = 0; vez <= VECES; vez++)
        for (Version &v : versiones) {
            if (vez == 0) cudaMemset(C, 0xff, bytes);
            cudaEventRecord(antes);
            v.kernel<<<dim3(N / LADO, N / LADO), HILOS, v.de_sobra>>>(N, A, B, C);
            cudaEventRecord(despues);
            cudaEventSynchronize(despues);
            float ms;
            cudaEventElapsedTime(&ms, antes, despues);
            if (vez > 0) v.ms = std::min(v.ms, ms);
            if (vez > 0) continue;
            cudaMemcpy(salida.data(), C, bytes, cudaMemcpyDeviceToHost);
            if (&v == versiones) buena = salida;
            if (std::memcmp(salida.data(), buena.data(), bytes)) return std::printf("%s: distinto\n", v.nombre), 1;
        }
    std::printf("%-14s %12s %12s %16s %8s\n", "", "registros", "compartida", "bloques por SM", "ms");
    for (const Version &v : versiones) {
        cudaFuncAttributes gasta;
        cudaFuncGetAttributes(&gasta, v.kernel);
        int caben;
        cudaOccupancyMaxActiveBlocksPerMultiprocessor(&caben, v.kernel, HILOS, v.de_sobra);
        std::printf("%-14s %12d %8zu KiB %16d %8.1f\n", v.nombre, gasta.numRegs,
                    (gasta.sharedSizeBytes + v.de_sobra) / 1024, caben, v.ms);
    }
}
