// region: kernel
__global__ void version_2(const int *datos, int *sumas, int cuantos) {
    __shared__ int s[128];
    unsigned t = threadIdx.x;
    unsigned i = blockIdx.x * blockDim.x + t;
    s[t] = i < cuantos ? datos[i] : 0;
    __syncthreads();
    // region: arbol
    for (unsigned d = 1; d < blockDim.x; d *= 2) {
        unsigned k = 2 * d * t;
        if (k < blockDim.x) s[k] += s[k + d];
        __syncthreads();
    }
    // endregion
    if (t == 0) sumas[blockIdx.x] = s[0];
}
// endregion
