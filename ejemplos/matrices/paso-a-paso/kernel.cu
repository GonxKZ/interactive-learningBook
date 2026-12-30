#pragma once

constexpr int LADO = 128, HONDO = 8, HILOS = 256;

struct Cambios {
    bool desplegado, de_16_bytes, traspuesta;
    int hilos_a_lo_ancho;  // cuántas columnas de hilos tiene un warp. Las filas son 32 entre ese número.
};

template <Cambios c>
__global__ void multiplicar(int n, const float *A, const float *B, float *C) {
    alignas(16) __shared__ float a[LADO * HONDO], b[HONDO * LADO];
    constexpr int ANCHO = c.hilos_a_lo_ancho, ALTO = 32 / ANCHO, WARPS_POR_FILA = 16 / ANCHO;
    int t = threadIdx.x, warp = t / 32, carril = t % 32;
    int fila = (warp / WARPS_POR_FILA * ALTO + carril / ANCHO) * 8;
    int columna = (warp % WARPS_POR_FILA * ANCHO + carril % ANCHO) * 8;
    A += blockIdx.y * LADO * n;
    B += blockIdx.x * LADO;
    C += blockIdx.y * LADO * n + blockIdx.x * LADO;
    auto en_a = [&](int f, int k) -> float & { return c.traspuesta ? a[k * LADO + f] : a[f * HONDO + k]; };
    float suma[8][8] = {};
    auto un_k = [&](int k) {
        float de_a[8], de_b[8];
        for (int i = 0; i < 8; i++) de_a[i] = en_a(fila + i, k);
        for (int j = 0; j < 8; j++) de_b[j] = b[k * LADO + columna + j];
        for (int i = 0; i < 8; i++)
            for (int j = 0; j < 8; j++) suma[i][j] += de_a[i] * de_b[j];
    };
    for (int k0 = 0; k0 < n; k0 += HONDO) {
        if constexpr (c.de_16_bytes) {
            float4 v = *reinterpret_cast<const float4 *>(&A[t / 2 * n + k0 + t % 2 * 4]);
            en_a(t / 2, t % 2 * 4) = v.x, en_a(t / 2, t % 2 * 4 + 1) = v.y;
            en_a(t / 2, t % 2 * 4 + 2) = v.z, en_a(t / 2, t % 2 * 4 + 3) = v.w;
            *reinterpret_cast<float4 *>(&b[t * 4]) =
                *reinterpret_cast<const float4 *>(&B[(k0 + t / 32) * n + t % 32 * 4]);
        } else {
#pragma unroll
            for (int vez = 0; vez < LADO * HONDO / HILOS; vez++) {
                int i = t + vez * HILOS;
                en_a(i / HONDO, i % HONDO) = A[i / HONDO * n + k0 + i % HONDO];
                b[i] = B[(k0 + i / LADO) * n + i % LADO];
            }
        }
        __syncthreads();
        if constexpr (c.desplegado) {
#pragma unroll
            for (int k = 0; k < HONDO; k++) un_k(k);
        } else {
#pragma unroll 1
            for (int k = 0; k < HONDO; k++) un_k(k);
        }
        __syncthreads();
    }
    for (int i = 0; i < 8; i++)
        for (int j = 0; j < 8; j++) C[(fila + i) * n + columna + j] = suma[i][j];
}

constexpr Cambios LA_5{false, false, false, 16}, DESPLEGADA{true, false, false, 16},
    CON_CUATROS{true, true, false, 16}, LA_6{true, true, true, 16}, DE_32_POR_64{true, true, true, 8},
    LA_7{true, true, true, 4}, DE_128_POR_16{true, true, true, 2};
