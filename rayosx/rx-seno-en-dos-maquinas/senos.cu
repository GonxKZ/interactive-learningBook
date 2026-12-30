// region: senos
__global__ void senos(const float* x, float* y, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i >= n) return;
    float suma = x[i], cuadrado = x[i] * x[i];
    float termino = suma;
    for (int j = 1; j <= 3; j++) {
        termino *= -cuadrado / ((2 * j) * (2 * j + 1));
        suma += termino;
    }
    y[i] = suma;
}
// endregion
