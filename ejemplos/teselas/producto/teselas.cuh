#pragma once
// Una biblioteca de teselas en pequeño, con las tres piezas que hacen falta para multiplicar matrices.
#include <cuda_fp16.h>
#include <mma.h>
using namespace nvcuda;

// region: tipos
/** Una tesela en la memoria compartida. La ven todos los hilos del bloque. */
template <int FILAS, int COLUMNAS>
struct Compartida {
    alignas(32) half dato[FILAS][COLUMNAS];
};

/** La misma tesela mientras viene de la memoria global, repartida entre hilos. */
template <int FILAS, int COLUMNAS, int HILOS>
struct EnCamino {
    static constexpr int POR_FILA = COLUMNAS / 8;
    static constexpr int VECES = FILAS * POR_FILA / HILOS;
    int4 trozo[VECES];

    __device__ void pedir(const half *esquina, int paso);
    __device__ void dejar(Compartida<FILAS, COLUMNAS> &tesela) const;
};

/** Una suma de FILAS x COLUMNAS en los registros de un warp. */
template <int FILAS, int COLUMNAS>
struct Suma {
    wmma::fragment<wmma::accumulator, 16, 16, 16, float>
        trozo[FILAS / 16][COLUMNAS / 16];

    __device__ void a_cero();
    template <int ALTO, int HONDO, int ANCHO>
    __device__ void mas_producto(const Compartida<ALTO, HONDO> &a,
                                 const Compartida<HONDO, ANCHO> &b,
                                 int fila, int columna);
    template <class Funcion>
    __device__ void cada_uno(Funcion f);
    __device__ void guardar(float *esquina, int paso) const;
};
// endregion

template <int FILAS, int COLUMNAS, int HILOS>
__device__ void EnCamino<FILAS, COLUMNAS, HILOS>::pedir(const half *esquina, int paso) {
#pragma unroll
    for (int v = 0; v < VECES; v++) {
        const int i = threadIdx.x + v * HILOS;
        trozo[v] = *reinterpret_cast<const int4 *>(&esquina[i / POR_FILA * paso + i % POR_FILA * 8]);
    }
}

template <int FILAS, int COLUMNAS, int HILOS>
__device__ void EnCamino<FILAS, COLUMNAS, HILOS>::dejar(Compartida<FILAS, COLUMNAS> &tesela) const {
#pragma unroll
    for (int v = 0; v < VECES; v++) {
        const int i = threadIdx.x + v * HILOS;
        *reinterpret_cast<int4 *>(&tesela.dato[i / POR_FILA][i % POR_FILA * 8]) = trozo[v];
    }
}

template <int FILAS, int COLUMNAS>
__device__ void Suma<FILAS, COLUMNAS>::a_cero() {
    for (auto &fila : trozo)
        for (auto &uno : fila) wmma::fill_fragment(uno, 0.0f);
}

template <int FILAS, int COLUMNAS>
template <int ALTO, int HONDO, int ANCHO>
__device__ void Suma<FILAS, COLUMNAS>::mas_producto(const Compartida<ALTO, HONDO> &a, const Compartida<HONDO, ANCHO> &b,
                                                    int fila, int columna) {
#pragma unroll
    for (int k = 0; k < HONDO; k += 16) {
        wmma::fragment<wmma::matrix_a, 16, 16, 16, half, wmma::row_major> de_a[FILAS / 16];
        wmma::fragment<wmma::matrix_b, 16, 16, 16, half, wmma::row_major> de_b[COLUMNAS / 16];
        for (int i = 0; i < FILAS / 16; i++) wmma::load_matrix_sync(de_a[i], &a.dato[fila + 16 * i][k], HONDO);
        for (int j = 0; j < COLUMNAS / 16; j++) wmma::load_matrix_sync(de_b[j], &b.dato[k][columna + 16 * j], ANCHO);
        for (int i = 0; i < FILAS / 16; i++)
            for (int j = 0; j < COLUMNAS / 16; j++) wmma::mma_sync(trozo[i][j], de_a[i], de_b[j], trozo[i][j]);
    }
}

template <int FILAS, int COLUMNAS>
template <class Funcion>
__device__ void Suma<FILAS, COLUMNAS>::cada_uno(Funcion f) {
    for (auto &fila : trozo)
        for (auto &uno : fila)
#pragma unroll
            for (int i = 0; i < uno.num_elements; i++) uno.x[i] = f(uno.x[i]);
}

template <int FILAS, int COLUMNAS>
__device__ void Suma<FILAS, COLUMNAS>::guardar(float *esquina, int paso) const {
    for (int i = 0; i < FILAS / 16; i++)
        for (int j = 0; j < COLUMNAS / 16; j++)
            wmma::store_matrix_sync(&esquina[16 * i * paso + 16 * j], trozo[i][j], paso, wmma::mem_row_major);
}

// region: plantilla
/** Reparte el trabajo en etapas: trae una tesela mientras calcula con otra. */
template <int ETAPAS, class Pedir, class Dejar, class Calcular>
__device__ void por_etapas(int cuantas, Pedir pedir, Dejar dejar,
                           Calcular calcular) {
    if constexpr (ETAPAS == 1) {
        for (int k = 0; k < cuantas; k++) {
            pedir(k);
            dejar(0);
            __syncthreads();
            calcular(0);
            __syncthreads();
        }
    } else {
        pedir(0);
        dejar(0);
        __syncthreads();
        for (int k = 0; k < cuantas; k++) {
            const bool queda = k + 1 < cuantas;
            if (queda) pedir(k + 1);
            calcular(k % 2);
            if (queda) dejar((k + 1) % 2);
            __syncthreads();
        }
    }
}
// endregion
