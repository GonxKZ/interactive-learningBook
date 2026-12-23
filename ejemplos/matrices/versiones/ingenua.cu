#pragma once

// region: kernel
__global__ void ingenua(int n, const float *A, const float *B, float *C) {
    int fila = blockIdx.x * 32 + threadIdx.x, columna = blockIdx.y * 32 + threadIdx.y;
    float suma = 0;
    for (int k = 0; k < n; k++) suma += A[fila * n + k] * B[k * n + columna];
    C[fila * n + columna] = suma;
}
// endregion
