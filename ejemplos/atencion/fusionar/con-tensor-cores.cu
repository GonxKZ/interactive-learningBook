#pragma once
#include <cuda_fp16.h>
#include <cuda_pipeline.h>

constexpr int D = 64, TESELA = 64, HILOS = 128;  // cuatro warps, y cada uno lleva 16 consultas

// C (16 x 8, en FP32) += A (16 x 16) · B (16 x 8), con A y B en FP16.
__device__ void mma(float *c, const unsigned *a, const unsigned *b) {
    asm volatile("mma.sync.aligned.m16n8k16.row.col.f32.f16.f16.f32 "
                 "{%0,%1,%2,%3}, {%4,%5,%6,%7}, {%8,%9}, {%0,%1,%2,%3};"
                 : "+f"(c[0]), "+f"(c[1]), "+f"(c[2]), "+f"(c[3])
                 : "r"(a[0]), "r"(a[1]), "r"(a[2]), "r"(a[3]), "r"(b[0]), "r"(b[1]));
}

// region: sitio
// Cada hoja tiene 64 filas de 64 half, que son ocho trozos de 16 bytes. Con el XOR, los ocho trozos de
// una columna caen en bancos distintos. Sin él, los ocho están en los mismos cuatro bancos.
enum Orden { SEGUIDO, CON_XOR };
template <Orden E>
__device__ int4 &trozo(int4 *hoja, int fila, int cual) {
    return hoja[fila * 8 + (E == CON_XOR ? cual ^ fila % 8 : cual)];
}
// endregion

// Carga una matriz de 16 x 16 de la memoria compartida, ya repartida entre los 32 carriles.
enum Papel { DE_A, DE_B, DE_B_TRASPUESTA };
template <Papel P, Orden E>
__device__ void cargar(unsigned *r, int4 *hoja, int fila, int columna) {
    const int carril = threadIdx.x % 32, parte = carril / 8;  // cada carril dice donde empiezan ocho numeros
    const int abajo = P == DE_B ? parte / 2 : parte % 2, derecha = P == DE_B ? parte % 2 : parte / 2;
    int4 &mio = trozo<E>(hoja, fila + carril % 8 + abajo * 8, columna / 8 + derecha);
    const unsigned donde = __cvta_generic_to_shared(&mio);
    if constexpr (P == DE_B_TRASPUESTA)
        asm volatile("ldmatrix.sync.aligned.m8n8.x4.trans.shared.b16 {%0,%1,%2,%3}, [%4];"
                     : "=r"(r[0]), "=r"(r[1]), "=r"(r[2]), "=r"(r[3]) : "r"(donde));
    else
        asm volatile("ldmatrix.sync.aligned.m8n8.x4.shared.b16 {%0,%1,%2,%3}, [%4];"
                     : "=r"(r[0]), "=r"(r[1]), "=r"(r[2]), "=r"(r[3]) : "r"(donde));
}

__device__ unsigned juntar(float x, float y) {
    const half2 dos = __floats2half2_rn(x, y);
    return *reinterpret_cast<const unsigned *>(&dos);
}

// Con `CON_SOFTMAX` en falso hace las dos multiplicaciones y nada más, para saber lo que cuesta la softmax.
template <Orden E, bool CON_SOFTMAX = true>
__global__ void con_tensor_cores(const half *Q, const half *K, const half *V, half *O, int n, float escala) {
    __shared__ int4 hoja_k[2][TESELA * D / 8], hoja_v[2][TESELA * D / 8];
    const int t = threadIdx.x, warp = t / 32, carril = t % 32;
    const std::size_t cabeza = std::size_t(blockIdx.y) * n * D, consulta = std::size_t(blockIdx.x) * TESELA;
    K += cabeza;
    V += cabeza;

    unsigned q[4][4];  // las 16 consultas del warp se quedan en registros hasta el final
#pragma unroll
    for (int i = t; i < TESELA * D / 8; i += HILOS)
        trozo<E>(hoja_k[0], i / 8, i % 8) = reinterpret_cast<const int4 *>(&Q[cabeza + consulta * D])[i];
    __syncthreads();
#pragma unroll
    for (int k = 0; k < 4; ++k) cargar<DE_A, E>(q[k], hoja_k[0], warp * 16, k * 16);
    __syncthreads();

    auto pedir = [&](int tesela) {
#pragma unroll
        for (int i = t; i < TESELA * D / 8; i += HILOS) {
            const std::size_t desde = std::size_t(tesela) * TESELA * D / 8 + i;
            int4 *en_k = &trozo<E>(hoja_k[tesela % 2], i / 8, i % 8);
            int4 *en_v = &trozo<E>(hoja_v[tesela % 2], i / 8, i % 8);
            __pipeline_memcpy_async(en_k, reinterpret_cast<const int4 *>(K) + desde, 16);
            __pipeline_memcpy_async(en_v, reinterpret_cast<const int4 *>(V) + desde, 16);
        }
        __pipeline_commit();
    };

    float o[8][4] = {}, mayor[2] = {-INFINITY, -INFINITY}, suma[2] = {};
    pedir(0);
    for (int j = 0; j < n / TESELA; ++j) {
        const bool hay_mas = j + 1 < n / TESELA;
        if (hay_mas) pedir(j + 1);
        if (hay_mas) __pipeline_wait_prior(1);
        else __pipeline_wait_prior(0);
        __syncthreads();

        // region: puntos
        float s[8][4] = {};  // 16 consultas por 64 claves
#pragma unroll
        for (int k = 0; k < 4; ++k)
#pragma unroll
            for (int c = 0; c < 4; ++c) {
                unsigned claves[4];
                cargar<DE_B, E>(claves, hoja_k[j % 2], c * 16, k * 16);
                mma(s[2 * c], q[k], claves);
                mma(s[2 * c + 1], q[k], claves + 2);
            }
        // endregion

        unsigned p[8][2];
        if constexpr (CON_SOFTMAX) {
            // region: softmax
            // Cada carril tiene números de dos consultas, y otros tres carriles tienen el resto de esas filas.
#pragma unroll
            for (int f = 0; f < 2; ++f) {
                float m = mayor[f];
#pragma unroll
                for (int c = 0; c < 8; ++c) m = fmaxf(m, fmaxf(s[c][2 * f], s[c][2 * f + 1]) * escala);
                m = fmaxf(m, __shfl_xor_sync(~0u, m, 1));
                m = fmaxf(m, __shfl_xor_sync(~0u, m, 2));
                const float corregir = __expf(mayor[f] - m);
                mayor[f] = m;
                suma[f] *= corregir;
#pragma unroll
                for (int c = 0; c < 8; ++c) {
                    const float x = __expf(s[c][2 * f] * escala - m), y = __expf(s[c][2 * f + 1] * escala - m);
                    suma[f] += x + y;
                    p[c][f] = juntar(x, y);
                    o[c][2 * f] *= corregir;
                    o[c][2 * f + 1] *= corregir;
                }
            }
            // endregion
        } else {
#pragma unroll
            for (int c = 0; c < 8; ++c)
#pragma unroll
                for (int f = 0; f < 2; ++f) p[c][f] = juntar(s[c][2 * f], s[c][2 * f + 1]);
        }

        // region: valores
#pragma unroll
        for (int k = 0; k < 4; ++k) {  // p ya está repartida como quiere la segunda multiplicación
            const unsigned a[4] = {p[2 * k][0], p[2 * k][1], p[2 * k + 1][0], p[2 * k + 1][1]};
#pragma unroll
            for (int c = 0; c < 4; ++c) {
                unsigned valores[4];
                cargar<DE_B_TRASPUESTA, E>(valores, hoja_v[j % 2], k * 16, c * 16);
                mma(o[2 * c], a, valores);
                mma(o[2 * c + 1], a, valores + 2);
            }
        }
        // endregion
        __syncthreads();
    }

    O += cabeza + (consulta + warp * 16 + carril / 4) * D + carril % 4 * 2;
#pragma unroll
    for (int f = 0; f < 2; ++f) {
        suma[f] += __shfl_xor_sync(~0u, suma[f], 1);
        suma[f] += __shfl_xor_sync(~0u, suma[f], 2);
#pragma unroll
        for (int c = 0; c < 8; ++c) {
            const unsigned dos = juntar(o[c][2 * f] / suma[f], o[c][2 * f + 1] / suma[f]);
            *reinterpret_cast<unsigned *>(&O[f * 8 * D + c * 8]) = dos;
        }
    }
}
