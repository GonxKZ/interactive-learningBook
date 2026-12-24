#pragma once
#include <cuda_fp16.h>
#include <mma.h>
using namespace nvcuda;

// region: ingenua
// Cada warp hace una tesela de 16 x 16 y lee A y B de la memoria global.
__global__ void ingenua(int n, const half *A, const half *B, float *C) {
    wmma::fragment<wmma::matrix_a, 16, 16, 16, half, wmma::row_major> a;
    wmma::fragment<wmma::matrix_b, 16, 16, 16, half, wmma::row_major> b;
    wmma::fragment<wmma::accumulator, 16, 16, 16, float> c;
    const int warp = (blockIdx.x * blockDim.x + threadIdx.x) / 32, por_fila = n / 16;
    const int fila = warp / por_fila * 16, columna = warp % por_fila * 16;
    wmma::fill_fragment(c, 0.0f);
    for (int k = 0; k < n; k += 16) {
        wmma::load_matrix_sync(a, &A[fila * n + k], n);
        wmma::load_matrix_sync(b, &B[k * n + columna], n);
        wmma::mma_sync(c, a, b, c);
    }
    wmma::store_matrix_sync(&C[fila * n + columna], c, n, wmma::mem_row_major);
}
// endregion

constexpr int LADO = 128;  // la tesela de bloque

struct Cambios {
    int ancho_del_warp, hondo;  // cada warp calcula 64 filas por 32 o 64 columnas
    bool dos_buferes;
};
template <Cambios c>
constexpr int HILOS_DE = LADO / 64 * (LADO / c.ancho_del_warp) * 32;

template <Cambios c>
__global__ void con_teselas(int n, const half *A, const half *B, float *C) {
    constexpr int HILOS = HILOS_DE<c>, HONDO = c.hondo, ANCHO = c.ancho_del_warp, BUFERES = c.dos_buferes ? 2 : 1;
    constexpr int VECES = LADO * HONDO / 8 / HILOS;  // grupos de ocho números de A, y de B, que trae cada hilo
    alignas(32) __shared__ half tesela_a[BUFERES][LADO][HONDO], tesela_b[BUFERES][HONDO][LADO];
    const int t = threadIdx.x, warp = t / 32;
    const int fila = warp / (LADO / ANCHO) * 64, columna = warp % (LADO / ANCHO) * ANCHO;
    A += blockIdx.y * LADO * n;
    B += blockIdx.x * LADO;
    C += (blockIdx.y * LADO + fila) * n + blockIdx.x * LADO + columna;

    int4 de_a[VECES], de_b[VECES];
    auto pedir = [&](int k0) {
#pragma unroll
        for (int v = 0; v < VECES; v++) {
            const int i = t + v * HILOS, por_fila = HONDO / 8;
            de_a[v] = *reinterpret_cast<const int4 *>(&A[i / por_fila * n + k0 + i % por_fila * 8]);
            de_b[v] = *reinterpret_cast<const int4 *>(&B[(k0 + i / 16) * n + i % 16 * 8]);
        }
    };
    auto dejar = [&](int bufer) {
#pragma unroll
        for (int v = 0; v < VECES; v++) {
            const int i = t + v * HILOS, por_fila = HONDO / 8;
            *reinterpret_cast<int4 *>(&tesela_a[bufer][i / por_fila][i % por_fila * 8]) = de_a[v];
            *reinterpret_cast<int4 *>(&tesela_b[bufer][i / 16][i % 16 * 8]) = de_b[v];
        }
    };
    // region: multiplicar
    constexpr int FILAS = 64 / 16, COLUMNAS = ANCHO / 16;
    wmma::fragment<wmma::accumulator, 16, 16, 16, float> suma[FILAS][COLUMNAS];
    for (auto &de_fila : suma)
        for (auto &fragmento : de_fila) wmma::fill_fragment(fragmento, 0.0f);
    auto multiplicar = [&](int bufer) {
#pragma unroll
        for (int k = 0; k < HONDO; k += 16) {
            wmma::fragment<wmma::matrix_a, 16, 16, 16, half, wmma::row_major> a[FILAS];
            wmma::fragment<wmma::matrix_b, 16, 16, 16, half, wmma::row_major> b[COLUMNAS];
            for (int i = 0; i < FILAS; i++) wmma::load_matrix_sync(a[i], &tesela_a[bufer][fila + 16 * i][k], HONDO);
            for (int j = 0; j < COLUMNAS; j++)
                wmma::load_matrix_sync(b[j], &tesela_b[bufer][k][columna + 16 * j], LADO);
            for (int i = 0; i < FILAS; i++)
                for (int j = 0; j < COLUMNAS; j++) wmma::mma_sync(suma[i][j], a[i], b[j], suma[i][j]);
        }
    };
    // endregion
    if constexpr (c.dos_buferes) {
        pedir(0);
        dejar(0);
        __syncthreads();
        for (int k0 = 0, bufer = 0; k0 < n; k0 += HONDO, bufer ^= 1) {
            if (k0 + HONDO < n) pedir(k0 + HONDO);
            multiplicar(bufer);
            if (k0 + HONDO < n) dejar(bufer ^ 1);
            __syncthreads();
        }
    } else {
        for (int k0 = 0; k0 < n; k0 += HONDO) {
            pedir(k0);
            dejar(0);
            __syncthreads();
            multiplicar(0);
            __syncthreads();
        }
    }
    for (int i = 0; i < FILAS; i++)
        for (int j = 0; j < COLUMNAS; j++)
            wmma::store_matrix_sync(&C[16 * i * n + 16 * j], suma[i][j], n, wmma::mem_row_major);
}
