#pragma once
// El kernel del final de «tensor-cores/escalera», sin tocar nada: teselas de 128 x 128, tramos de 16 y dos búferes.
#include <cuda_fp16.h>
#include <mma.h>
using namespace nvcuda;

__global__ void a_mano(int n, const half *A, const half *B, float *C) {
    constexpr int LADO = 128, HILOS = 128, HONDO = 16, ANCHO = 64, BUFERES = 2;
    constexpr int VECES = LADO * HONDO / 8 / HILOS;  // grupos de ocho números de A, y de B, que trae cada hilo
    alignas(32) __shared__ half tesela_a[BUFERES][LADO][HONDO], tesela_b[BUFERES][HONDO][LADO];
    const int t = threadIdx.x, warp = t / 32;
    const int fila = warp / (LADO / ANCHO) * 64, columna = warp % (LADO / ANCHO) * ANCHO;
    A += blockIdx.y * LADO * n;
    B += blockIdx.x * LADO;
    C += (blockIdx.y * LADO + fila) * n + blockIdx.x * LADO + columna;

    // region: traer
    int4 de_a[VECES], de_b[VECES];
    auto pedir = [&](int k0) {
#pragma unroll
        for (int v = 0; v < VECES; v++) {
            const int i = t + v * HILOS, por_fila = HONDO / 8;
            de_a[v] = *reinterpret_cast<const int4 *>(
                &A[i / por_fila * n + k0 + i % por_fila * 8]);
            de_b[v] = *reinterpret_cast<const int4 *>(
                &B[(k0 + i / 16) * n + i % 16 * 8]);
        }
    };
    auto dejar = [&](int bufer) {
#pragma unroll
        for (int v = 0; v < VECES; v++) {
            const int i = t + v * HILOS, por_fila = HONDO / 8;
            *reinterpret_cast<int4 *>(
                &tesela_a[bufer][i / por_fila][i % por_fila * 8]) = de_a[v];
            *reinterpret_cast<int4 *>(
                &tesela_b[bufer][i / 16][i % 16 * 8]) = de_b[v];
        }
    };
    // endregion
    constexpr int FILAS = 64 / 16, COLUMNAS = ANCHO / 16;
    wmma::fragment<wmma::accumulator, 16, 16, 16, float> suma[FILAS][COLUMNAS];
    for (auto &de_fila : suma)
        for (auto &fragmento : de_fila) wmma::fill_fragment(fragmento, 0.0f);
    auto multiplicar = [&](int bufer) {
        wmma::fragment<wmma::matrix_a, 16, 16, 16, half, wmma::row_major> a[FILAS];
        wmma::fragment<wmma::matrix_b, 16, 16, 16, half, wmma::row_major> b[COLUMNAS];
        for (int i = 0; i < FILAS; i++) wmma::load_matrix_sync(a[i], &tesela_a[bufer][fila + 16 * i][0], HONDO);
        for (int j = 0; j < COLUMNAS; j++) wmma::load_matrix_sync(b[j], &tesela_b[bufer][0][columna + 16 * j], LADO);
        for (int i = 0; i < FILAS; i++)
            for (int j = 0; j < COLUMNAS; j++) wmma::mma_sync(suma[i][j], a[i], b[j], suma[i][j]);
    };
    pedir(0);
    dejar(0);
    __syncthreads();
    for (int k0 = 0, bufer = 0; k0 < n; k0 += HONDO, bufer ^= 1) {
        if (k0 + HONDO < n) pedir(k0 + HONDO);
        multiplicar(bufer);
        if (k0 + HONDO < n) dejar(bufer ^ 1);
        __syncthreads();
    }
    for (int i = 0; i < FILAS; i++)
        for (int j = 0; j < COLUMNAS; j++)
            wmma::store_matrix_sync(&C[16 * i * n + 16 * j], suma[i][j], n, wmma::mem_row_major);
}
