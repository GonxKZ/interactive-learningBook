#include <cuda_fp16.h>

#include <cstdio>

// Una sola mma, con todas las filas de A iguales y B llena de unos.
__global__ void una_mma(const half *fila_de_a, float de_partida, float *salida) {
    const int carril = threadIdx.x;
    alignas(4) half a[8], b[4], c[4];
    for (int i = 0; i < 8; i++) a[i] = fila_de_a[carril % 4 * 2 + i % 2 + i / 4 * 8];
    for (half &x : b) x = __float2half(1);
    for (half &x : c) x = __float2half(de_partida);
    const unsigned *a_2 = reinterpret_cast<const unsigned *>(a), *b_2 = reinterpret_cast<const unsigned *>(b);
    unsigned *c_2 = reinterpret_cast<unsigned *>(c);
    asm volatile("mma.sync.aligned.m16n8k16.row.col.f16.f16.f16.f16 {%0,%1}, {%2,%3,%4,%5}, {%6,%7}, {%0,%1};"
                 : "+r"(c_2[0]), "+r"(c_2[1])
                 : "r"(a_2[0]), "r"(a_2[1]), "r"(a_2[2]), "r"(a_2[3]), "r"(b_2[0]), "r"(b_2[1]));
    if (carril == 0) *salida = __half2float(c[0]);
}

int main() {
    half *fila;
    float *salida, leido;
    cudaMalloc(&fila, 16 * sizeof(half));
    cudaMalloc(&salida, sizeof(float));
    auto probar = [&](const char *nombre, float de_partida, auto producto) {
        half h[16];
        float suman = 0;
        std::printf("%-22s", nombre);
        for (int k = 0; k < 16; k++) h[k] = __float2half(producto(k)), suman += producto(k), std::printf("%2.0f", producto(k));
        cudaMemcpy(fila, h, sizeof(h), cudaMemcpyHostToDevice);
        una_mma<<<1, 32>>>(fila, de_partida, salida);
        cudaMemcpy(&leido, salida, sizeof(leido), cudaMemcpyDeviceToHost);
        std::printf("   %.0f + %2.0f = %.0f\n", de_partida, suman, leido);
    };
    // region: pruebas
    probar("dieciseis unos", 16384, [](int) { return 1.0f; });
    probar("doses alternos", 16384, [](int k) { return k % 2 == 0 ? 2.0f : 0.0f; });
    probar("doses al principio", 16384, [](int k) { return k < 8 ? 2.0f : 0.0f; });
    probar("doses al final", 16384, [](int k) { return k >= 8 ? 2.0f : 0.0f; });
    probar("ocho unos", 16384, [](int k) { return k < 8 ? 1.0f : 0.0f; });
    probar("ocho unos", 16400, [](int k) { return k < 8 ? 1.0f : 0.0f; });
    // endregion
}
