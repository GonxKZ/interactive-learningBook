// region: sin-promesa
__global__ void escalar(const float *x, const float *por, float *y) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    for (int k = 0; k < 4; ++k)
        y[4 * i + k] = x[4 * i + k] * *por;
}
// endregion

// region: con-promesa
__global__ void escalar_restrict(const float *__restrict__ x,
                                 const float *__restrict__ por,
                                 float *__restrict__ y) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    for (int k = 0; k < 4; ++k)
        y[4 * i + k] = x[4 * i + k] * *por;
}
// endregion
