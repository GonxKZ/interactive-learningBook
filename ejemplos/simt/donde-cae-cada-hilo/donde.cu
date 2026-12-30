#include <cstdio>

struct Sitio { int sm, warp, carril; };

// region: kernel
__global__ void donde(Sitio *sitio) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    asm("mov.u32 %0, %%smid;" : "=r"(sitio[i].sm));
    asm("mov.u32 %0, %%warpid;" : "=r"(sitio[i].warp));
    asm("mov.u32 %0, %%laneid;" : "=r"(sitio[i].carril));
}
// endregion

int main() {
    const int bloques = 3, hilos = 40;
    Sitio sitio[bloques * hilos], *en_la_gpu;
    cudaMalloc(&en_la_gpu, sizeof sitio);
    donde<<<bloques, hilos>>>(en_la_gpu);
    cudaMemcpy(sitio, en_la_gpu, sizeof sitio, cudaMemcpyDeviceToHost);
    for (int b = 0; b < bloques; ++b)
        for (int t : {0, 1, 31, 32, 39}) {
            Sitio s = sitio[b * hilos + t];
            std::printf("bloque %d, hilo %2d: SM %2d, warp %d, carril %2d\n",
                        b, t, s.sm, s.warp, s.carril);
        }
    cudaFree(en_la_gpu);
}
