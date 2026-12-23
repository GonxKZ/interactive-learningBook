#include <cstdio>

#ifndef VOLATILE
#define VOLATILE
#endif

// region: reloj
__device__ int reloj() {
    int ciclos;
    asm VOLATILE("mov.u32 %0, %%clock;" : "=r"(ciclos));
    return ciclos;
}
// endregion

constexpr int tope = 10'000'000;

// region: espera
__global__ void espera(int *vueltas, int ciclos) {
    int desde = reloj();
    int n = 0;
    while (reloj() - desde < ciclos && n < tope) ++n;
    *vueltas = n;
}
// endregion

int main() {
    int *vueltas, n;
    cudaMalloc(&vueltas, sizeof(int));
    espera<<<1, 1>>>(vueltas, 10'000);
    cudaMemcpy(&n, vueltas, sizeof(int), cudaMemcpyDeviceToHost);
    std::printf("%s\n", n == tope ? "ha parado en el tope" : n > 0 ? "ha esperado y ha salido sola" : "no ha dado ni una vuelta");
}
