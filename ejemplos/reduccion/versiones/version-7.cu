// region: kernel
template <unsigned HILOS>
__global__ void version_7(const int *datos, int *sumas, int cuantos) {
    __shared__ int s[HILOS];
    unsigned t = threadIdx.x;
    int mia = 0;
    for (unsigned i = blockIdx.x * HILOS + t; i < cuantos; i += gridDim.x * HILOS)
        mia += datos[i];
    s[t] = mia;
    __syncthreads();
    arbol<HILOS>(s, t);
    if (t == 0) sumas[blockIdx.x] = s[0];
}
// endregion
