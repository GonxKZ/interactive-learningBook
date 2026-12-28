#include "nombres.h"

// region: matrices
typedef float Mil __attribute__((ext_vector_type(32)));

/** Cada hilo trae un dato de A, uno de B y sus 32 de D. */
__global__ void multiplicar(const float *a, const float *b, Mil *d) {
    unsigned yo = threadIdx.x;
    d[yo] = __builtin_amdgcn_mfma_f32_32x32x1f32(
        a[yo], b[yo], d[yo], 0, 0, 0);
}
// endregion
