// region: global
__global__ void en_la_global(const unsigned char *datos, unsigned *casillas, int cuantos) {
    for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < cuantos; i += gridDim.x * blockDim.x)
        atomicAdd(&casillas[datos[i]], 1);
}
// endregion

// region: privado
__global__ void una_copia_por_bloque(const unsigned char *datos, unsigned *casillas, int cuantos) {
    __shared__ unsigned suyas[256];
    for (int c = threadIdx.x; c < 256; c += blockDim.x) suyas[c] = 0;
    __syncthreads();
    for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < cuantos; i += gridDim.x * blockDim.x)
        atomicAdd(&suyas[datos[i]], 1);
    __syncthreads();
    for (int c = threadIdx.x; c < 256; c += blockDim.x) atomicAdd(&casillas[c], suyas[c]);
}
// endregion

// region: de-dos-en-dos
__global__ void de_dos_en_dos(const unsigned char *datos, unsigned *casillas, int cuantos) {
    __shared__ unsigned suyas[256];
    for (int c = threadIdx.x; c < 256; c += blockDim.x) suyas[c] = 0;
    __syncthreads();
    for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < cuantos; i += gridDim.x * blockDim.x)
        atomicAdd(&suyas[datos[i]], 2);
    __syncthreads();
    for (int c = threadIdx.x; c < 256; c += blockDim.x) atomicAdd(&casillas[c], suyas[c] / 2);
}
// endregion
