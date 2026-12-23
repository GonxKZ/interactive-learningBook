#include <cmath>
#include <cstdio>

#include "una-mma.cuh"

int main() {
    half *a, *b;
    float *partida, *salida;
    cudaMalloc(&a, 16 * sizeof(half));
    cudaMalloc(&b, 16 * sizeof(half));
    cudaMalloc(&partida, sizeof(float));
    cudaMalloc(&salida, sizeof(float));
    std::printf("%-22s %12s %12s %12s\n", "a 8388608 se le suman", "exacto", "con FMA", "Tensor Core");
    auto probar = [&](const char *nombre, int cuantos, float x) {
        const float grande = 8388608;
        half productos[16] = {}, unos[16];
        double exacto = 0;
        float con_fma = grande, leido;
        for (half &uno : unos) uno = __float2half(1);
        for (int k = 0; k < cuantos; k++) {
            productos[k] = __float2half(x);
            exacto += __half2float(productos[k]);
            con_fma = std::fma(__half2float(productos[k]), 1.0f, con_fma);
        }
        cudaMemcpy(a, productos, sizeof(productos), cudaMemcpyHostToDevice);
        cudaMemcpy(b, unos, sizeof(unos), cudaMemcpyHostToDevice);
        cudaMemcpy(partida, &grande, sizeof(float), cudaMemcpyHostToDevice);
        una_mma<<<1, 32>>>(a, b, partida, salida);
        cudaMemcpy(&leido, salida, sizeof(leido), cudaMemcpyDeviceToHost);
        std::printf("%-22s %12.2f %12.0f %12.0f\n", nombre, exacto, con_fma - grande, leido - grande);
    };
    probar("un producto de 0,99", 1, 0.99f);
    probar("dos de 0,5", 2, 0.5f);
    probar("cuatro de 0,25", 4, 0.25f);
    probar("dieciseis de 0,5", 16, 0.5f);
    probar("dieciseis de 0,96", 16, 0.96f);
}
