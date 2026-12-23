#pragma once

constexpr int LADO = 128, HONDO = 8, FILAS = LADO / 4;
enum { NADA = 0, GLOBAL = 1, COMPARTIDA = 2, BARRERAS = 4 };

struct Panel { float4 a[HONDO][FILAS], b[HONDO][FILAS]; };

__device__ float4 cuatro(const float *p) { return *reinterpret_cast<const float4 *>(p); }

__device__ void traer(Panel &panel, int n, const float *A, const float *B, int k0) {
    int t = threadIdx.x;
    float4 v = cuatro(&A[t / 2 * n + k0 + t % 2 * 4]);
    float *a = reinterpret_cast<float *>(panel.a[t % 2 * 4]) + t / 2;
    a[0] = v.x, a[LADO] = v.y, a[2 * LADO] = v.z, a[3 * LADO] = v.w;
    panel.b[t / 32][t % 32] = cuatro(&B[(k0 + t / 32) * n + t % 32 * 4]);
}

__device__ void repartir(float4 v, float4 w, float (&en)[8]) {
    en[0] = v.x, en[1] = v.y, en[2] = v.z, en[3] = v.w;
    en[4] = w.x, en[5] = w.y, en[6] = w.z, en[7] = w.w;
}

// region: kernel
// La séptima versión de multiplicar matrices, a la que se le pueden quitar partes.
template <int SIN>
__global__ void multiplicar(int n, const float *A, const float *B, float *C) {
    __shared__ Panel panel;
    int t = threadIdx.x, warp = t / 32, carril = t % 32;
    int fila = (warp / 4 * 8 + carril / 4) * 8;
    int columna = (warp % 4 * 4 + carril % 4) * 8;
    A += blockIdx.y * LADO * n, B += blockIdx.x * LADO;
    C += blockIdx.y * LADO * n + blockIdx.x * LADO;
    float suma[8][8] = {}, a[8], b[8];
    auto sacar = [&](int k) {
        repartir(panel.a[k][fila / 4], panel.a[k][fila / 4 + 1], a);
        repartir(panel.b[k][columna / 4], panel.b[k][columna / 4 + 1], b);
    };
    traer(panel, n, A, B, 0);
    __syncthreads();
    sacar(0);
    for (int k0 = 0; k0 < n; k0 += HONDO) {
        if constexpr (!(SIN & GLOBAL)) traer(panel, n, A, B, k0);
        if constexpr (!(SIN & BARRERAS)) __syncthreads();
#pragma unroll
        for (int k = 0; k < HONDO; k++) {
            if constexpr (!(SIN & COMPARTIDA)) sacar(k);
            for (int i = 0; i < 8; i++)
                for (int j = 0; j < 8; j++) suma[i][j] = fmaf(a[i], b[j], suma[i][j]);
        }
        if constexpr (!(SIN & BARRERAS)) __syncthreads();
    }
    for (int i = 0; i < 8; i++)
        for (int j = 0; j < 8; j += 4)
            *reinterpret_cast<float4 *>(&C[(fila + i) * n + columna + j]) =
                make_float4(suma[i][j], suma[i][j + 1], suma[i][j + 2], suma[i][j + 3]);
}
// endregion

// Las mismas 512 FFMA por vuelta y nada más. Uno de los tres números puede ser una
// constante, y entonces no hay que sacarlo de un registro distinto cada vez.
template <bool CONSTANTE>
__global__ void solo_ffma(int n, float w, float *C) {
    float suma[8][8] = {}, a[8], b[8];
    for (int i = 0; i < 8; i++) a[i] = threadIdx.x + i, b[i] = threadIdx.x * i + 1;
    for (int k0 = 0; k0 < n; k0 += HONDO)
#pragma unroll
        for (int k = 0; k < HONDO; k++)
            for (int i = 0; i < 8; i++)
                for (int j = 0; j < 8; j++)
                    suma[i][j] = fmaf(a[i], CONSTANTE ? w : b[j], suma[i][j]);
    float total = 0;
    for (auto &s : suma) for (float x : s) total += x;
    if (total == 1.5f) *C = total;
}
