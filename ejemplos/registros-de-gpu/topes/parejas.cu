const int N = 36 * 6 * 256;

__global__ void __launch_bounds__(256, 6)
mezclar(const float *x, float *y) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    float v[64];
#pragma unroll
    for (int k = 0; k < 64; ++k)
        v[k] = x[(i + k * 4099) % N];

    float suma = 0;
    // region: bucle
#pragma unroll 1
    for (int vuelta = 0; vuelta < 1000; ++vuelta)
#pragma unroll
        for (int k = 0; k < 64; ++k)
            suma = suma * 0.999f + v[k] * v[63 - k];
    // endregion
    y[i] = suma;
}
