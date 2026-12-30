#pragma once
const int HILOS = 256;

// region: global
template <int VENTANA>
__global__ void cada_uno_lo_suyo(const float *x, float *y) {
    int i = blockIdx.x * HILOS + threadIdx.x;
    float suma = 0;
#pragma unroll
    for (int d = 0; d < VENTANA; ++d) suma += x[i + d];
    y[i] = suma;
}
// endregion

// region: compartida
template <int VENTANA>
__global__ void entre_todos(const float *x, float *y) {
    __shared__ float hoja[HILOS + VENTANA];
    int t = threadIdx.x, primero = blockIdx.x * HILOS;
    for (int k = t; k < HILOS + VENTANA; k += HILOS) hoja[k] = x[primero + k];
    __syncthreads();
    float suma = 0;
#pragma unroll
    for (int d = 0; d < VENTANA; ++d) suma += hoja[t + d];
    y[primero + t] = suma;
}
// endregion
