// region: ultimo-warp
__device__ void ultimo_warp(volatile int *s, unsigned t) {
    s[t] = s[t] + s[t + 32];
    s[t] = s[t] + s[t + 16];
    s[t] = s[t] + s[t + 8];
    s[t] = s[t] + s[t + 4];
    s[t] = s[t] + s[t + 2];
    s[t] = s[t] + s[t + 1];
}
// endregion

// region: kernel
__global__ void version_5(const int *datos, int *sumas, int cuantos) {
    __shared__ int s[128];
    unsigned t = threadIdx.x;
    unsigned i = blockIdx.x * 2 * blockDim.x + t;
    unsigned j = i + blockDim.x;
    s[t] = (i < cuantos ? datos[i] : 0) + (j < cuantos ? datos[j] : 0);
    __syncthreads();
    // region: arbol
    for (unsigned d = blockDim.x / 2; d > 32; d /= 2) {
        if (t < d) s[t] += s[t + d];
        __syncthreads();
    }
    if (t < 32) ultimo_warp(s, t);
    // endregion
    if (t == 0) sumas[blockIdx.x] = s[0];
}
// endregion
