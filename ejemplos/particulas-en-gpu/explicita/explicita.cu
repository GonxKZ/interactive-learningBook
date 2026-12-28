// La misma fuerza en la CPU y en la GPU, con las opciones de serie de los dos compiladores.
#include <bit>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <vector>

struct Par { float x, y; };

// region: empujar
__host__ __device__ Par empujar(Par lleva, float dx, float dy) {
    float r2 = fmaf(dx, dx, dy * dy);
    if (r2 >= 1.0f) return lleva;
    float w = 1.0f - r2;
    float f = 64.0f * w * w;
    return {fmaf(f, dx, lleva.x), fmaf(f, dy, lleva.y)};
}
// endregion

/** Como está en el capítulo: que cada compilador junte lo que quiera. */
__host__ __device__ Par sin_decirlo(Par lleva, float dx, float dy) {
    float r2 = dx * dx + dy * dy;
    if (r2 >= 1.0f) return lleva;
    float w = 1.0f - r2;
    float f = 64.0f * w * w;
    return {lleva.x + f * dx, lleva.y + f * dy};
}

/** Ocho empujones seguidos, de ocho vecinas sacadas de i. */
template <bool A_MANO>
__host__ __device__ Par ocho(std::uint32_t i) {
    Par lleva{0.0f, 0.0f};
    for (int k = 0; k < 8; ++k) {
        i = i * 1664525 + 1013904223;
        float dx = ((i >> 8) & 0xfff) * 0x1p-11f - 1.0f, dy = (i >> 20) * 0x1p-11f - 1.0f;
        dx *= 0.7f;
        dy *= 0.7f;
        lleva = A_MANO ? empujar(lleva, dx, dy) : sin_decirlo(lleva, dx, dy);
    }
    return lleva;
}

template <bool A_MANO>
__global__ void en_gpu(Par *salen) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    salen[i] = ocho<A_MANO>(i);
}

template <bool A_MANO>
static int distintas() {
    const int N = 1 << 20;
    Par *sitio;
    std::vector<Par> gpu(N);
    cudaMalloc(&sitio, N * sizeof(Par));
    en_gpu<A_MANO><<<N / 256, 256>>>(sitio);
    cudaMemcpy(gpu.data(), sitio, N * sizeof(Par), cudaMemcpyDeviceToHost);
    cudaFree(sitio);
    int cuantas = 0;
    for (int i = 0; i < N; ++i)
        cuantas += std::bit_cast<std::uint64_t>(ocho<A_MANO>(i)) != std::bit_cast<std::uint64_t>(gpu[i]);
    return cuantas;
}

int main() {
    std::printf("de 1048576 sumas de ocho empujones, no coinciden\n\n");
    std::printf("que cada compilador junte lo que quiera  %7d\n", distintas<false>());
    std::printf("con fmaf en las dos máquinas             %7d\n", distintas<true>());
}
