#include <cuda_pipeline.h>

// region: de-siempre
__global__ void de_siempre(const float4 *x, float4 *y) {
    __shared__ float4 hoja[256];
    int t = threadIdx.x;
    hoja[t] = x[t];
    __syncthreads();
    y[t] = hoja[255 - t];
}
// endregion

// region: asincrona
__global__ void asincrona(const float4 *x, float4 *y) {
    __shared__ float4 hoja[256];
    int t = threadIdx.x;
    __pipeline_memcpy_async(&hoja[t], &x[t], sizeof(float4));  // empieza la copia, y el hilo sigue
    __pipeline_commit();                                       // cierra el lote
    __pipeline_wait_prior(0);                                  // espera a que no quede ningun lote
    __syncthreads();
    y[t] = hoja[255 - t];
}
// endregion
