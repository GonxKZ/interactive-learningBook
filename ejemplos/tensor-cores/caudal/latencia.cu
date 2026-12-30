#include <cstdio>

#include "mma.cuh"

constexpr int VUELTAS = 1024;

// region: kernel
template <Formato F, int CADENAS, typename Suma>
__global__ void cronometrar(long long *ciclos, float *salida) {
    const unsigned a[4] = {threadIdx.x, 1, 2, 3}, b[2] = {4, 5};
    Suma d[CADENAS][4] = {};
    __syncthreads();
    const long long antes = clock64();
    for (int v = 0; v < VUELTAS; v++)
#pragma unroll
        for (int c = 0; c < CADENAS; c++) mma<F>(d[c], a, b);
    float total = 0;
    for (auto &cadena : d) total += cadena[0];
    if (total == 3) *salida = total;  // aquí espera a que acabe la última
    __syncthreads();
    const long long despues = clock64();
    if (threadIdx.x == 0) *ciclos = despues - antes;
}
// endregion

template <Formato F, int CADENAS, typename Suma>
void probar(int warps) {
    long long *ciclos, leidos;
    float *nada;
    cudaMalloc(&ciclos, 8);
    cudaMalloc(&nada, 4);
    for (int i = 0; i < 3; i++) cronometrar<F, CADENAS, Suma><<<1, 32 * warps>>>(ciclos, nada);
    cudaMemcpy(&leidos, ciclos, 8, cudaMemcpyDeviceToHost);
    const double vuelta = double(leidos) / VUELTAS;
    std::printf("%6d %8d %14.1f %22.0f\n", warps, CADENAS, vuelta, warps * CADENAS * productos(F) / vuelta);
}

template <Formato F, typename Suma>
void tabla(const char *nombre) {
    std::printf("%s\n%6s %8s %14s %22s\n", nombre, "warps", "cadenas", "ciclos/vuelta", "productos/ciclo y SM");
    probar<F, 1, Suma>(1);
    probar<F, 2, Suma>(1);
    probar<F, 3, Suma>(1);
    probar<F, 4, Suma>(1);
    probar<F, 1, Suma>(4);
    probar<F, 2, Suma>(4);
    probar<F, 4, Suma>(4);
    probar<F, 1, Suma>(8);
    probar<F, 2, Suma>(8);
}

int main() {
    tabla<Formato::FP16, float>("FP16, suma en FP32");
    tabla<Formato::FP16_16, unsigned>("FP16, suma en FP16");
}
