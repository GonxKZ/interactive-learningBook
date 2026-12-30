#pragma once

constexpr int LADO = 128, HONDO = 8, HILOS = 256;

struct Panel { float4 a[HONDO][LADO / 4], b[HONDO][LADO / 4]; };
struct Cuatros { float4 de_a, de_b; };

__device__ float4 cuatro(const float *p) { return *reinterpret_cast<const float4 *>(p); }

__device__ Cuatros pedir(int n, const float *A, const float *B, int k0) {
    int t = threadIdx.x;
    return {cuatro(&A[t / 2 * n + k0 + t % 2 * 4]), cuatro(&B[(k0 + t / 32) * n + t % 32 * 4])};
}

__device__ void dejar(Panel &panel, Cuatros v) {
    int t = threadIdx.x;
    float *a = reinterpret_cast<float *>(panel.a[t % 2 * 4]) + t / 2;
    a[0] = v.de_a.x, a[LADO] = v.de_a.y, a[2 * LADO] = v.de_a.z, a[3 * LADO] = v.de_a.w;
    panel.b[t / 32][t % 32] = v.de_b;
}

__device__ void multiplicar(const Panel &panel, float (&suma)[8][8]) {
    int fila = threadIdx.x / 16 * 8, columna = threadIdx.x % 16 * 8;
#pragma unroll
    for (int k = 0; k < HONDO; k++) {
        float4 a0 = panel.a[k][fila / 4], a1 = panel.a[k][fila / 4 + 1];
        float4 b0 = panel.b[k][columna / 4], b1 = panel.b[k][columna / 4 + 1];
        float de_a[8] = {a0.x, a0.y, a0.z, a0.w, a1.x, a1.y, a1.z, a1.w};
        float de_b[8] = {b0.x, b0.y, b0.z, b0.w, b1.x, b1.y, b1.z, b1.w};
        for (int i = 0; i < 8; i++)
            for (int j = 0; j < 8; j++) suma[i][j] += de_a[i] * de_b[j];
    }
}

__device__ void guardar(int n, float *C, const float (&suma)[8][8]) {
    int fila = threadIdx.x / 16 * 8, columna = threadIdx.x % 16 * 8;
    for (int i = 0; i < 8; i++)
        for (int j = 0; j < 8; j += 4)
            *reinterpret_cast<float4 *>(&C[(fila + i) * n + columna + j]) =
                make_float4(suma[i][j], suma[i][j + 1], suma[i][j + 2], suma[i][j + 3]);
}

// region: uno
__global__ void un_bufer(int n, const float *A, const float *B, float *C) {
    __shared__ Panel panel;
    A += blockIdx.y * LADO * n, B += blockIdx.x * LADO, C += blockIdx.y * LADO * n + blockIdx.x * LADO;
    float suma[8][8] = {};
    for (int k = 0; k < n; k += HONDO) {
        dejar(panel, pedir(n, A, B, k));
        __syncthreads();
        multiplicar(panel, suma);
        __syncthreads();
    }
    guardar(n, C, suma);
}
// endregion

// region: dos
__global__ void dos_buferes(int n, const float *A, const float *B, float *C) {
    __shared__ Panel paneles[2];
    A += blockIdx.y * LADO * n, B += blockIdx.x * LADO, C += blockIdx.y * LADO * n + blockIdx.x * LADO;
    float suma[8][8] = {};
    dejar(paneles[0], pedir(n, A, B, 0));
    __syncthreads();
    for (int k = HONDO, este = 0; k <= n; k += HONDO, este = 1 - este) {
        Cuatros siguientes;
        if (k < n) siguientes = pedir(n, A, B, k);  // sale la lectura y nadie la espera todavía
        multiplicar(paneles[este], suma);
        if (k < n) dejar(paneles[1 - este], siguientes);
        __syncthreads();
    }
    guardar(n, C, suma);
}
// endregion
