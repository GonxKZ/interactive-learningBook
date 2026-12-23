#include <cuda_runtime.h>

__global__ void dobla(float *x) { x[threadIdx.x] *= 2; }
