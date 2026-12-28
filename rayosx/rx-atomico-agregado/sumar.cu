// Cada hilo suma uno.
__global__ void contar(int *contador) {
    atomicAdd(contador, 1);
}

// Cada hilo se queda con un número distinto.
__global__ void coge_turno(int *siguiente, int *turno) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    turno[i] = atomicAdd(siguiente, 1);
}
