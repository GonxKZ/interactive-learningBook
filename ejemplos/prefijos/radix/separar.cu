// region: kernels
__global__ void marcar_ceros(const unsigned *claves, int *es_cero, int cuantas, int bit) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i <= cuantas) es_cero[i] = i < cuantas && !(claves[i] >> bit & 1);
}

__global__ void separar(const unsigned *claves, const int *ceros_antes, unsigned *salida, int cuantas, int bit) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i >= cuantas) return;
    int ceros = ceros_antes[cuantas], unos_antes = i - ceros_antes[i];
    bool uno = claves[i] >> bit & 1;
    salida[uno ? ceros + unos_antes : ceros_antes[i]] = claves[i];
}
// endregion

// region: al-reves
__global__ void separar_al_reves(const unsigned *claves, const int *ceros_antes, unsigned *salida, int cuantas,
                                 int bit) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i >= cuantas) return;
    int ceros = ceros_antes[cuantas], unos_antes = i - ceros_antes[i];
    bool uno = claves[i] >> bit & 1;
    salida[uno ? cuantas - 1 - unos_antes : ceros - 1 - ceros_antes[i]] = claves[i];
}
// endregion
