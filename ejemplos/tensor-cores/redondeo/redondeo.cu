#include <cuda_fp16.h>

#include <cmath>
#include <cstdio>

// Una mma con un solo producto distinto de cero, x · 1, sobre una suma que ya vale `de_partida`.
__global__ void una_mma(half x, float de_partida, float *salida) {
    const int carril = threadIdx.x;
    alignas(4) half a[8] = {}, b[4];
    if (carril % 4 == 0) a[0] = x;
    for (half &uno : b) uno = __float2half(1);
    float c[4] = {de_partida, de_partida, de_partida, de_partida};
    const unsigned *a_2 = reinterpret_cast<const unsigned *>(a), *b_2 = reinterpret_cast<const unsigned *>(b);
    asm volatile("mma.sync.aligned.m16n8k16.row.col.f32.f16.f16.f32 "
                 "{%0,%1,%2,%3}, {%4,%5,%6,%7}, {%8,%9}, {%0,%1,%2,%3};"
                 : "+f"(c[0]), "+f"(c[1]), "+f"(c[2]), "+f"(c[3])
                 : "r"(a_2[0]), "r"(a_2[1]), "r"(a_2[2]), "r"(a_2[3]), "r"(b_2[0]), "r"(b_2[1]));
    if (carril == 0) *salida = c[0];
}

int main() {
    float *salida, leido;
    cudaMalloc(&salida, sizeof(float));
    std::printf("%8s %20s %20s\n", "x", "8388608 + x, FMA", "Tensor Core");
    for (const float x : {0.25f, 0.75f, 0.99f, 1.0f, 1.75f, 2.0f, 2.99f}) {
        const half corto = __float2half(x);
        una_mma<<<1, 32>>>(corto, 8388608, salida);
        cudaMemcpy(&leido, salida, sizeof(leido), cudaMemcpyDeviceToHost);
        std::printf("%8.2f %20.0f %20.0f\n", x, std::fma(__half2float(corto), 1.0f, 8388608.0f), leido);
    }
}
