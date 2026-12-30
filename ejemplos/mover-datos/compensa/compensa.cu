#include <cuda_runtime.h>
#include <cstdio>
#include <cstdlib>
#include <ctime>

static const int CUANTOS = 32 << 20;  // 128 MiB de números de 4 bytes

static double ahora() {  // en milisegundos
    timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

// region: cuenta
static void en_un_nucleo(float *datos, int vueltas) {
    const int BLOQUE = 1024;  // 4 KiB, para que las vueltas se den dentro de la primera caché
    for (int b = 0; b < CUANTOS; b += BLOQUE)
        for (int v = 0; v < vueltas; v++)
            for (int i = b; i < b + BLOQUE; i++) datos[i] = datos[i] * 0.999f + 0.5f;  // dos operaciones
}

__global__ void en_la_gpu(float *datos, int vueltas) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    float x = datos[i];
    for (int v = 0; v < vueltas; v++) x = x * 0.999f + 0.5f;  // las mismas dos
    datos[i] = x;
}
// endregion

int main() {
    float *aqui, *alli;
    if (cudaMallocHost(&aqui, CUANTOS * sizeof(float)) || cudaMalloc(&alli, CUANTOS * sizeof(float))) return 1;
    for (int i = 0; i < CUANTOS; i++) aqui[i] = i;
    printf("operaciones por byte   un núcleo   llevar, calcular y traer\n");
    for (int vueltas : {1, 4, 16, 64, 256}) {
        double cpu = 1e18, gpu = 1e18;
        for (int intento = 0; intento < 5; intento++) {
            double t = ahora();
            en_un_nucleo(aqui, vueltas);
            t = ahora() - t;
            if (t < cpu) cpu = t;

            // region: viaje
            t = ahora();
            cudaMemcpy(alli, aqui, CUANTOS * sizeof(float), cudaMemcpyHostToDevice);
            en_la_gpu<<<CUANTOS / 256, 256>>>(alli, vueltas);
            cudaMemcpy(aqui, alli, CUANTOS * sizeof(float), cudaMemcpyDeviceToHost);
            t = ahora() - t;
            // endregion
            if (t < gpu) gpu = t;
        }
        printf("%20.1f %8.0f ms %23.0f ms\n", 2.0 * vueltas / sizeof(float), cpu, gpu);
    }
    return cudaGetLastError() != cudaSuccess;
}
