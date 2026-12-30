// region: ultimo-warp
__device__ void ultimo_warp_con_espera(int *s, unsigned t) {
    int suma = s[t];
    for (int d = 32; d > 0; d /= 2) {
        suma += s[t + d];
        __syncwarp();
        s[t] = suma;
        __syncwarp();
    }
}
// endregion

// region: kernel
__global__ void version_5_con_espera(const int *datos, int *sumas, int cuantos) {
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
    if (t < 32) ultimo_warp_con_espera(s, t);
    // endregion
    if (t == 0) sumas[blockIdx.x] = s[0];
}
// endregion
