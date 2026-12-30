#pragma once
#include <cuda_fp16.h>

// region: kernel
// Un hilo por consulta. Las claves y los valores llegan a la memoria compartida de 64 en 64.
__global__ void sencilla(const half *Q, const half *K, const half *V, half *O, int n, float escala) {
    constexpr int D = 64, TESELA = 64;
    __shared__ float claves[TESELA][D], valores[TESELA][D];
    const std::size_t consulta = blockIdx.x * std::size_t(TESELA) + threadIdx.x;
    float q[D], o[D] = {}, mayor = -INFINITY, suma = 0;
    for (int c = 0; c < D; ++c) q[c] = __half2float(Q[consulta * D + c]) * escala;

    for (std::size_t j0 = 0; j0 < n; j0 += TESELA) {
        for (int i = threadIdx.x; i < TESELA * D; i += TESELA) {
            claves[i / D][i % D] = __half2float(K[j0 * D + i]);
            valores[i / D][i % D] = __half2float(V[j0 * D + i]);
        }
        __syncthreads();
        for (int j = 0; j < TESELA; ++j) {
            float punto = 0;
            for (int c = 0; c < D; ++c) punto += q[c] * claves[j][c];
            if (punto > mayor) {  // hay un máximo nuevo, y lo acumulado estaba en la escala del viejo
                const float corregir = __expf(mayor - punto);
                for (int c = 0; c < D; ++c) o[c] *= corregir;
                suma *= corregir;
                mayor = punto;
            }
            const float peso = __expf(punto - mayor);
            for (int c = 0; c < D; ++c) o[c] += peso * valores[j][c];
            suma += peso;
        }
        __syncthreads();
    }
    for (int c = 0; c < D; ++c) O[consulta * D + c] = __float2half(o[c] / suma);
}
// endregion
