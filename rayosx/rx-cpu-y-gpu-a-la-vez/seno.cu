// region: seno
__host__ __device__ inline float seno(float x) {
    float termino = x, suma = x;
#pragma unroll
    for (int k = 1; k < 4; k++) {
        termino *= -x * x / float(2 * k * (2 * k + 1));
        suma += termino;
    }
    return suma;
}

__global__ void senos(const float *x, float *y, int n) {
    const int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) y[i] = seno(x[i]);
}
// endregion
