#pragma once
const int HILOS = 256, VUELTAS = 1024;

// region: kernel
template <int CASILLAS, bool COMPARTIDA>
__global__ void consultar(const unsigned *semillas, const float *tabla, float *y) {
    __shared__ float copia[COMPARTIDA ? CASILLAS : 1];
    int t = threadIdx.x, i = blockIdx.x * HILOS + t;
    if (COMPARTIDA) {
        for (int k = t; k < CASILLAS; k += HILOS) copia[k] = tabla[k];
        __syncthreads();
    }
    unsigned v = semillas[i];
    float suma = 0;
    for (int k = 0; k < VUELTAS; ++k) {
        suma += COMPARTIDA ? copia[v % CASILLAS] : tabla[v % CASILLAS];
        v = v * 1664525u + 1013904223u;  // la casilla siguiente no tiene nada que ver con esta
    }
    y[i] = suma;
}
// endregion
