#include "nombres.h"

// region: kernel
__global__ void suma(const float *a, const float *b,
                     float *c, unsigned n) {
    unsigned i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) c[i] = a[i] + b[i];
}
// endregion
