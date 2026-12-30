#pragma once
#include <cuda_fp16.h>

// Cada warp hace una mma. Todas las filas de A son iguales y todas las columnas de B también, así que
// los 128 resultados valen lo mismo: de_partida más la suma de los 16 productos.
__global__ void una_mma(const half *a, const half *b, const float *de_partida, float *salida) {
    const int warp = blockIdx.x, carril = threadIdx.x;
    alignas(4) half de_a[8], de_b[4];
    for (int i = 0; i < 8; i++) de_a[i] = a[warp * 16 + carril % 4 * 2 + i % 2 + i / 4 * 8];
    for (int i = 0; i < 4; i++) de_b[i] = b[warp * 16 + carril % 4 * 2 + i % 2 + i / 2 * 8];
    float c[4];
    for (float &x : c) x = de_partida[warp];
    const unsigned *a_2 = reinterpret_cast<const unsigned *>(de_a), *b_2 = reinterpret_cast<const unsigned *>(de_b);
    asm volatile("mma.sync.aligned.m16n8k16.row.col.f32.f16.f16.f32 "
                 "{%0,%1,%2,%3}, {%4,%5,%6,%7}, {%8,%9}, {%0,%1,%2,%3};"
                 : "+f"(c[0]), "+f"(c[1]), "+f"(c[2]), "+f"(c[3])
                 : "r"(a_2[0]), "r"(a_2[1]), "r"(a_2[2]), "r"(a_2[3]), "r"(b_2[0]), "r"(b_2[1]));
    if (carril == 0) salida[warp] = c[0];
}
