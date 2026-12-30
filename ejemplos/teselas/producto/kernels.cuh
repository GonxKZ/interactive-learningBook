#pragma once
#include "teselas.cuh"

// region: orden
/** Qué tesela de C le toca al bloque número «bloque». */
struct Sitio {
    int fila, columna;
};

__host__ __device__ inline Sitio sitio(int bloque, int filas, int columnas,
                                       int grupo) {
    const int por_grupo = grupo * columnas;  // bloques de un grupo de filas
    const int primera = bloque / por_grupo * grupo;
    const int altura = min(grupo, filas - primera);  // el último, más corto
    const int resto = bloque % por_grupo;
    return {primera + resto % altura, resto / altura};
}
// endregion

struct Identidad {
    __device__ float operator()(float x) const { return x; }
};
struct Rectificar {
    __device__ float operator()(float x) const { return fmaxf(x, 0.0f); }
};

/** Lo que en Triton se escribe en una configuración. */
struct Forma {
    int alto, ancho, hondo, etapas;
};

// region: kernel
template <Forma F, class Final = Identidad>
__global__ void producto(int n, int grupo, const half *A, const half *B,
                         float *C) {
    constexpr int WARPS = F.alto / 64 * (F.ancho / 64), HILOS = WARPS * 32;
    const auto [m, p] = sitio(blockIdx.x, n / F.alto, n / F.ancho, grupo);
    const int warp = threadIdx.x / 32, por_fila = F.ancho / 64;
    const int fila = warp / por_fila * 64, columna = warp % por_fila * 64;

    __shared__ Compartida<F.alto, F.hondo> a[F.etapas];
    __shared__ Compartida<F.hondo, F.ancho> b[F.etapas];
    EnCamino<F.alto, F.hondo, HILOS> viene_a;
    EnCamino<F.hondo, F.ancho, HILOS> viene_b;
    Suma<64, 64> suma;
    suma.a_cero();
    por_etapas<F.etapas>(
        n / F.hondo,
        [&](int k) {
            viene_a.pedir(&A[m * F.alto * n + k * F.hondo], n);
            viene_b.pedir(&B[k * F.hondo * n + p * F.ancho], n);
        },
        [&](int etapa) { viene_a.dejar(a[etapa]), viene_b.dejar(b[etapa]); },
        [&](int etapa) {
            suma.mas_producto(a[etapa], b[etapa], fila, columna);
        });
    suma.cada_uno(Final{});
    suma.guardar(&C[(m * F.alto + fila) * n + p * F.ancho + columna], n);
}
// endregion

template <Forma F>
constexpr int HILOS_DE = F.alto / 64 * (F.ancho / 64) * 32;

template <Forma F, class Final = Identidad>
void lanzar(int n, int grupo, const half *A, const half *B, float *C) {
    const int bloques = n / F.alto * (n / F.ancho), hilos = HILOS_DE<F>;
    producto<F, Final><<<bloques, hilos>>>(n, grupo, A, B, C);
}
