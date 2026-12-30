#pragma once

// region: kernel
__global__ void por_warps(int n, const float *A, const float *B, float *C) {
    constexpr int LADO = 128, HONDO = 8;  // 256 hilos, y cada uno hace un cuadrado de 8 x 8
    __shared__ float4 a[HONDO][LADO / 4], b[HONDO][LADO / 4];  // a, traspuesta
    // region: colocar
    int t = threadIdx.x, warp = t / 32, carril = t % 32;
    int fila = (warp / 4 * 8 + carril / 4) * 8;     // cada warp son 8 filas de hilos
    int columna = (warp % 4 * 4 + carril % 4) * 8;  // por 4 columnas
    // endregion
    A += blockIdx.y * LADO * n;
    B += blockIdx.x * LADO;
    C += blockIdx.y * LADO * n + blockIdx.x * LADO;
    float suma[8][8] = {};
    for (int k0 = 0; k0 < n; k0 += HONDO) {
        auto cuatro = [](const float *p) { return *reinterpret_cast<const float4 *>(p); };
        float4 v = cuatro(&A[t / 2 * n + k0 + t % 2 * 4]);
        float *en_a = reinterpret_cast<float *>(a[t % 2 * 4]) + t / 2;
        en_a[0] = v.x, en_a[LADO] = v.y, en_a[2 * LADO] = v.z, en_a[3 * LADO] = v.w;
        b[t / 32][t % 32] = cuatro(&B[(k0 + t / 32) * n + t % 32 * 4]);
        __syncthreads();
        for (int k = 0; k < HONDO; k++) {
            float4 a0 = a[k][fila / 4], a1 = a[k][fila / 4 + 1];
            float4 b0 = b[k][columna / 4], b1 = b[k][columna / 4 + 1];
            float de_a[8] = {a0.x, a0.y, a0.z, a0.w, a1.x, a1.y, a1.z, a1.w};
            float de_b[8] = {b0.x, b0.y, b0.z, b0.w, b1.x, b1.y, b1.z, b1.w};
            for (int i = 0; i < 8; i++)
                for (int j = 0; j < 8; j++) suma[i][j] += de_a[i] * de_b[j];
        }
        __syncthreads();
    }
    for (int i = 0; i < 8; i++)
        for (int j = 0; j < 8; j += 4)
            *reinterpret_cast<float4 *>(&C[(fila + i) * n + columna + j]) =
                make_float4(suma[i][j], suma[i][j + 1], suma[i][j + 2], suma[i][j + 3]);
}
// endregion
