#include <cuda_fp16.h>

#include <cstdio>

// region: kernel
// Tres matrices de unos. Cada mma suma 16 a cada resultado.
__global__ void sumar_unos(int veces, half *en_16, float *en_32) {
    const half2 unos = __halves2half2(__float2half(1), __float2half(1));
    const unsigned x = reinterpret_cast<const unsigned &>(unos);
    unsigned c[2] = {};
    float d[4] = {};
    for (int v = 0; v < veces; v++) {
        asm volatile("mma.sync.aligned.m16n8k16.row.col.f16.f16.f16.f16 {%0,%1}, {%2,%2,%2,%2}, {%2,%2}, {%0,%1};"
                     : "+r"(c[0]), "+r"(c[1])
                     : "r"(x));
        asm volatile("mma.sync.aligned.m16n8k16.row.col.f32.f16.f16.f32 "
                     "{%0,%1,%2,%3}, {%4,%4,%4,%4}, {%4,%4}, {%0,%1,%2,%3};"
                     : "+f"(d[0]), "+f"(d[1]), "+f"(d[2]), "+f"(d[3])
                     : "r"(x));
    }
    if (threadIdx.x == 0) *en_16 = reinterpret_cast<const half2 &>(c[0]).x, *en_32 = d[0];
}
// endregion

int main() {
    half *en_16, h;
    float *en_32, f;
    cudaMalloc(&en_16, sizeof(half));
    cudaMalloc(&en_32, sizeof(float));
    std::printf("%10s %14s %14s\n", "unos", "en FP16", "en FP32");
    for (int unos = 8192; unos <= 262144; unos *= 2) {
        sumar_unos<<<1, 32>>>(unos / 16, en_16, en_32);
        cudaMemcpy(&h, en_16, sizeof(h), cudaMemcpyDeviceToHost);
        cudaMemcpy(&f, en_32, sizeof(f), cudaMemcpyDeviceToHost);
        std::printf("%10d %14.0f %14.0f\n", unos, __half2float(h), f);
    }
}
