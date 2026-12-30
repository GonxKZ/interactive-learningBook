#pragma once
const int LADO = 32;

// region: directa
__global__ void directa(const float *a, float *b, int n) {
    int columna = blockIdx.x * LADO + threadIdx.x, fila = blockIdx.y * 8 + threadIdx.y;
    b[columna * n + fila] = a[fila * n + columna];
}
// endregion

enum Sitio { SEGUIDO, CON_RELLENO, CON_XOR };

// region: teselas
template <Sitio S>
__global__ void por_teselas(const float *a, float *b, int n) {
    __shared__ float hoja[LADO][LADO + (S == CON_RELLENO)];
    auto en_hoja = [&](int f, int c) -> float & { return hoja[f][S == CON_XOR ? c ^ f : c]; };
    int fila = blockIdx.y * LADO, columna = blockIdx.x * LADO, x = threadIdx.x;
    for (int y = threadIdx.y; y < LADO; y += 8)
        en_hoja(y, x) = a[(fila + y) * n + columna + x];
    __syncthreads();
    for (int y = threadIdx.y; y < LADO; y += 8)
        b[(columna + y) * n + fila + x] = en_hoja(x, y);
}
// endregion
