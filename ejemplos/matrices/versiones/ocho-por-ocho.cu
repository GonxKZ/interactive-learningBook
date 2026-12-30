#pragma once

// region: kernel
__global__ void ocho_por_ocho(int n, const float *A, const float *B, float *C) {
    constexpr int LADO = 128, HONDO = 8, HILOS = 256;  // cada hilo hace un cuadrado de 8 x 8
    __shared__ float a[LADO][HONDO], b[HONDO][LADO];
    int t = threadIdx.x, fila = t / 16 * 8, columna = t % 16 * 8;
    A += blockIdx.y * LADO * n;
    B += blockIdx.x * LADO;
    C += blockIdx.y * LADO * n + blockIdx.x * LADO;
    float suma[8][8] = {};
    for (int k0 = 0; k0 < n; k0 += HONDO) {
        for (int i = t; i < LADO * HONDO; i += HILOS) {
            a[i / HONDO][i % HONDO] = A[i / HONDO * n + k0 + i % HONDO];
            b[i / LADO][i % LADO] = B[(k0 + i / LADO) * n + i % LADO];
        }
        __syncthreads();
        // region: interior
        for (int k = 0; k < HONDO; k++) {
            float de_a[8], de_b[8];
            for (int i = 0; i < 8; i++) de_a[i] = a[fila + i][k];
            for (int j = 0; j < 8; j++) de_b[j] = b[k][columna + j];
            for (int i = 0; i < 8; i++)
                for (int j = 0; j < 8; j++) suma[i][j] += de_a[i] * de_b[j];
        }
        // endregion
        __syncthreads();
    }
    for (int i = 0; i < 8; i++)
        for (int j = 0; j < 8; j++) C[(fila + i) * n + columna + j] = suma[i][j];
}
// endregion
