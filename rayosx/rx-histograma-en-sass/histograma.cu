__global__ void una_copia_por_bloque(const unsigned char *datos, unsigned *casillas, int cuantos) {
    __shared__ unsigned suyas[256];
    for (int c = threadIdx.x; c < 256; c += blockDim.x) suyas[c] = 0;
    __syncthreads();
    for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < cuantos; i += gridDim.x * blockDim.x)
        atomicAdd(&suyas[datos[i]], 1);
    __syncthreads();
    for (int c = threadIdx.x; c < 256; c += blockDim.x) atomicAdd(&casillas[c], suyas[c]);
}
