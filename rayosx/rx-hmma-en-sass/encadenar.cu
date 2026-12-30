constexpr int VUELTAS = 4096, CADENAS = 4;

__device__ void mma(float *d, const unsigned *a, const unsigned *b) {
    asm volatile("mma.sync.aligned.m16n8k16.row.col.f32.f16.f16.f32 "
                 "{%0,%1,%2,%3}, {%4,%5,%6,%7}, {%8,%9}, {%0,%1,%2,%3};"
                 : "+f"(d[0]), "+f"(d[1]), "+f"(d[2]), "+f"(d[3])
                 : "r"(a[0]), "r"(a[1]), "r"(a[2]), "r"(a[3]), "r"(b[0]), "r"(b[1]));
}

__global__ void encadenar(float *salida) {
    const unsigned a[4] = {threadIdx.x, 1, 2, 3}, b[2] = {4, 5};
    float d[CADENAS][4] = {};
    // region: bucle
#pragma unroll 1  // sin esto, el compilador escribe treinta y dos vueltas seguidas
    for (int v = 0; v < VUELTAS; v++)
#pragma unroll
        for (int c = 0; c < CADENAS; c++) mma(d[c], a, b);
    // endregion
    float total = 0;
    for (auto &cadena : d) total += cadena[0];
    if (total == 3) *salida = total;
}
