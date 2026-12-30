// region: kernel
__global__ void version_3(const int *datos, int *sumas, int cuantos) {
    __shared__ int s[128];
    unsigned t = threadIdx.x;
    unsigned i = blockIdx.x * blockDim.x + t;
    s[t] = i < cuantos ? datos[i] : 0;
    __syncthreads();
    // region: arbol
    for (unsigned d = blockDim.x / 2; d > 0; d /= 2) {
        if (t < d) s[t] += s[t + d];
        __syncthreads();
    }
    // endregion
    if (t == 0) sumas[blockIdx.x] = s[0];
}
// endregion
