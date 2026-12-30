const int N = 36 * 6 * 256;

// region: kernel
template <int CABEN>
__global__ void __launch_bounds__(256, CABEN)
mezclar(const float *x, float *y) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    float v[64];
#pragma unroll
    for (int k = 0; k < 64; ++k)
        v[k] = x[(i + k * 4099) % N];

    float suma = 0;
#pragma unroll 1
    for (int vuelta = 0; vuelta < 1000; ++vuelta)
#pragma unroll
        for (int k = 0; k < 64; ++k)
            suma = suma * 0.999f + v[k] * v[(k * 7 + 1) % 64];
    y[i] = suma;
}
// endregion

#ifdef SOLO_UNO
template __global__ void mezclar<SOLO_UNO>(const float *, float *);
#endif
