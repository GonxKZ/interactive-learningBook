// region: kernel
__constant__ float pesos[4];
__device__ float total;

__global__ void de_todo(const float *x, int cual) {
    __shared__ float hoja[32];
    float mio[4];
    for (int k = 0; k < 4; ++k)
        mio[k] = x[k] * pesos[k];
    hoja[threadIdx.x] = mio[cual];
    __syncthreads();
    if (threadIdx.x == 0) total = hoja[31];
}
// endregion
