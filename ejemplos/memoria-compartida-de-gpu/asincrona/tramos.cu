#include <cuda_pipeline.h>
#include <algorithm>
#include <chrono>
#include <cstdio>
#include <vector>

const int HILOS = 256, POR_HILO = 4, TRAMO = HILOS * POR_HILO, TRAMOS = 128, SM = 36, CUANTOS = 48;
enum Manera { ESPERANDO, EN_REGISTROS, ASINCRONA };

__device__ void calcular(const float4 *hoja, float &suma) {
#pragma unroll
    for (int k = 0; k < CUANTOS; ++k) {
        float4 v = hoja[(threadIdx.x * 5 + k * 129) % TRAMO];
#pragma unroll
        for (int j = 0; j < 4; ++j) suma = ((suma * v.x + v.y) * 0.5f + v.z) * 0.25f + v.w;
    }
}

template <Manera M>
__global__ void por_tramos(const float4 *x, float *y) {
    __shared__ float4 hojas[M == ESPERANDO ? 1 : 2][TRAMO];
    const int t = threadIdx.x;
    float suma = 0;
    if constexpr (M == ESPERANDO) {
        for (int k = 0; k < TRAMOS; ++k) {
#pragma unroll
            for (int j = 0; j < POR_HILO; ++j) hojas[0][j * HILOS + t] = x[k * TRAMO + j * HILOS + t];
            __syncthreads();
            calcular(hojas[0], suma);
            __syncthreads();
        }
    } else if constexpr (M == EN_REGISTROS) {
        float4 traidos[POR_HILO];
#pragma unroll
        for (int j = 0; j < POR_HILO; ++j) hojas[0][j * HILOS + t] = x[j * HILOS + t];
        __syncthreads();
        for (int k = 0; k < TRAMOS; ++k) {
            const bool hay_mas = k + 1 < TRAMOS;
#pragma unroll
            for (int j = 0; j < POR_HILO; ++j)
                if (hay_mas) traidos[j] = x[(k + 1) * TRAMO + j * HILOS + t];
            calcular(hojas[k % 2], suma);
#pragma unroll
            for (int j = 0; j < POR_HILO; ++j)
                if (hay_mas) hojas[(k + 1) % 2][j * HILOS + t] = traidos[j];
            __syncthreads();
        }
    } else {
        // region: dos-hojas
        auto pedir = [&](int k) {
#pragma unroll
            for (int j = 0; j < POR_HILO; ++j)
                __pipeline_memcpy_async(&hojas[k % 2][j * HILOS + t], &x[k * TRAMO + j * HILOS + t], sizeof(float4));
            __pipeline_commit();
        };
        pedir(0);
        for (int k = 0; k < TRAMOS; ++k) {
            const bool hay_mas = k + 1 < TRAMOS;
            if (hay_mas) pedir(k + 1);            // el tramo siguiente, a la otra hoja
            if (hay_mas) __pipeline_wait_prior(1);  // que haya llegado todo menos lo ultimo
            else __pipeline_wait_prior(0);
            __syncthreads();
            calcular(hojas[k % 2], suma);
            __syncthreads();
        }
        // endregion
    }
    y[blockIdx.x * HILOS + t] = suma;
}

int main() {
    const int BLOQUES = SM * 3;
    const std::size_t numeros = std::size_t(TRAMOS) * TRAMO * 4;  // 2 MiB, los mismos para todos los bloques
    std::vector<float> datos(numeros), salida[3];
    for (std::size_t i = 0; i < numeros; ++i) datos[i] = i % 997 / 997.0f;
    float4 *x;
    float *y;
    cudaMalloc(&x, numeros * sizeof(float));
    cudaMalloc(&y, BLOQUES * HILOS * sizeof(float));
    cudaMemcpy(x, datos.data(), numeros * sizeof(float), cudaMemcpyHostToDevice);
    void (*const kernels[])(const float4 *, float *) = {por_tramos<ESPERANDO>, por_tramos<EN_REGISTROS>,
                                                        por_tramos<ASINCRONA>};
    const char *nombres[] = {"esperando", "dos hojas y registros", "dos hojas y asincrona"};
    double menor[2][3] = {{1e9, 1e9, 1e9}, {1e9, 1e9, 1e9}};
    for (int vez = 0; vez < 40; ++vez)
        for (int i = 0; i < 6; ++i) {
            const int c = i % 3, bloques = i < 3 ? SM : BLOQUES;  // uno en cada SM, o tres
            cudaDeviceSynchronize();
            auto antes = std::chrono::steady_clock::now();
            kernels[c]<<<bloques, HILOS>>>(x, y);
            cudaDeviceSynchronize();
            std::chrono::duration<double, std::milli> ms = std::chrono::steady_clock::now() - antes;
            menor[i / 3][c] = std::min(menor[i / 3][c], ms.count());
            if (vez > 0 || i < 3) continue;
            salida[c].resize(BLOQUES * HILOS);
            cudaMemcpy(salida[c].data(), y, salida[c].size() * sizeof(float), cudaMemcpyDeviceToHost);
            if (salida[c] != salida[0]) return std::printf("%s: distinto\n", nombres[c]), 1;
        }
    std::printf("%-24s %9s %12s %18s %18s\n", "", "registros", "compartida", "ms, uno por SM", "ms, tres por SM");
    for (int c = 0; c < 3; ++c) {
        cudaFuncAttributes a;
        cudaFuncGetAttributes(&a, kernels[c]);
        std::printf("%-24s %9d %8zu KiB %18.2f %18.2f\n", nombres[c], a.numRegs, a.sharedSizeBytes / 1024, menor[0][c],
                    menor[1][c]);
    }
    cudaFree(x);
    cudaFree(y);
}
