// La matriz va en CSR: los números, sus columnas y dónde empieza cada fila.
__global__ void multiplicar(int filas, const int *empieza, const int *columna,
                            const float *numero, const float *x, float *y) {
    const int fila = blockIdx.x * blockDim.x + threadIdx.x;
    if (fila >= filas) return;
    // region: fila
    float suma = 0;
#pragma unroll 1  // sin esto, el compilador escribe varias vueltas seguidas
    for (int k = empieza[fila]; k < empieza[fila + 1]; k++)
        suma += numero[k] * x[columna[k]];
    y[fila] = suma;
    // endregion
}
