#pragma once

// region: kernel
__global__ void ocho_por_hilo(int n, const float *A, const float *B, float *C) {
    constexpr int LADO = 64, HONDO = 8, FILAS = 8;  // 512 hilos, y cada uno hace 8 filas de una columna
    __shared__ float a[LADO][HONDO], b[HONDO][LADO];
    int t = threadIdx.x, columna = t % LADO, primera = t / LADO * FILAS;
    A += blockIdx.y * LADO * n;
    B += blockIdx.x * LADO;
    C += blockIdx.y * LADO * n + blockIdx.x * LADO;
    float suma[FILAS] = {};
    for (int k0 = 0; k0 < n; k0 += HONDO) {
        a[t / HONDO][t % HONDO] = A[t / HONDO * n + k0 + t % HONDO];
        b[t / LADO][t % LADO] = B[(k0 + t / LADO) * n + t % LADO];
        __syncthreads();
        // region: interior
        for (int k = 0; k < HONDO; k++) {
            float de_b = b[k][columna];
            for (int i = 0; i < FILAS; i++) suma[i] += a[primera + i][k] * de_b;
        }
        // endregion
        __syncthreads();
    }
    for (int i = 0; i < FILAS; i++) C[(primera + i) * n + columna] = suma[i];
}
// endregion
