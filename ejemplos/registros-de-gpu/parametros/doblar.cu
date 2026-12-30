// region: kernel
__global__ void doblar(const float *x, float *y, int cuantos) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < cuantos) y[i] = x[i] * 2;
}
// endregion
