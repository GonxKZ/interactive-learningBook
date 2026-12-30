// region: cerrojo
__device__ void coger(int *cerrojo) {
    while (atomicCAS(cerrojo, 0, 1) != 0) {}
}
__device__ void soltar(int *cerrojo) { atomicExch(cerrojo, 0); }
// endregion

const int BLOQUES = 32, VECES = 3125;

// region: kernel
/** Un hilo por bloque. Entre todos suman cien mil al mismo total, siempre con el cerrojo cogido. */
__global__ void suma(int *cerrojo, int *total, int *ultimo) {
    int nuevo = 0;
    for (int i = 0; i < VECES; ++i) {
        coger(cerrojo);
        nuevo = *total + 1;
        *total = nuevo;
        soltar(cerrojo);
    }
    ultimo[blockIdx.x] = nuevo;  // lo último que ha escrito este bloque
}
// endregion
