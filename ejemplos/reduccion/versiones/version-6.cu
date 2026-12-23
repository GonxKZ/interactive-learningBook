// region: arbol
template <unsigned HILOS>
__device__ void arbol(int *s, unsigned t) {
    for (unsigned d = HILOS / 2; d > 32; d /= 2) {
        if (t < d) s[t] += s[t + d];
        __syncthreads();
    }
    if (t < 32) ultimo_warp_con_espera(s, t);
}
// endregion

// region: kernel
template <unsigned HILOS>
__global__ void version_6(const int *datos, int *sumas, int cuantos) {
    __shared__ int s[HILOS];
    unsigned t = threadIdx.x;
    unsigned i = blockIdx.x * 2 * HILOS + t;
    unsigned j = i + HILOS;
    s[t] = (i < cuantos ? datos[i] : 0) + (j < cuantos ? datos[j] : 0);
    __syncthreads();
    arbol<HILOS>(s, t);
    if (t == 0) sumas[blockIdx.x] = s[0];
}
// endregion
