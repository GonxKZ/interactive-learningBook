#pragma once

// region: kernel
__global__ void compartida(int n, const float *A, const float *B, float *C) {
    __shared__ float a[32][32], b[32][32];
    int x = threadIdx.x, y = threadIdx.y;
    int fila = blockIdx.y * 32 + y, columna = blockIdx.x * 32 + x;
    float suma = 0;
    for (int k0 = 0; k0 < n; k0 += 32) {
        a[y][x] = A[fila * n + k0 + x];
        b[y][x] = B[(k0 + y) * n + columna];
        __syncthreads();
        for (int k = 0; k < 32; k++) suma += a[y][k] * b[k][x];
        __syncthreads();
    }
    C[fila * n + columna] = suma;
}
// endregion
