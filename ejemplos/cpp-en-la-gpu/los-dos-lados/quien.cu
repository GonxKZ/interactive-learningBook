#ifndef __NVCC__
#define __global__ __attribute__((global))
#define __device__ __attribute__((device))
#define __host__ __attribute__((host))
#endif

// region: quien
__host__ int quien() { return 1; }
__device__ int quien() { return 2; }

__global__ void kernel(int *x) { *x = quien(); }
// endregion
