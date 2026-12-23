// region: kernel
__global__ void version_2_con_resto(const int *datos, int *sumas, int cuantos) {
    __shared__ int s[128];
    unsigned t = threadIdx.x;
    unsigned i = blockIdx.x * blockDim.x + t;
    s[t] = i < cuantos ? datos[i] : 0;
    __syncthreads();
    // region: arbol
    for (unsigned d = 1; d < blockDim.x; d *= 2) {
        unsigned k = 2 * d * t;
        // Lo segundo es verdad siempre, pero el compilador no lo sabe y calcula el resto.
        if (k < blockDim.x & t % (2 * d) != cuantos + 128) s[k] += s[k + d];
        __syncthreads();
    }
    // endregion
    if (t == 0) sumas[blockIdx.x] = s[0];
}
// endregion
