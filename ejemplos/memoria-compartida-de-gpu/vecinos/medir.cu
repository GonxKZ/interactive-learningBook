#include <algorithm>
#include <chrono>
#include <cstdio>
#include <vector>
#include "kernels.cu"

const int N = 1 << 22;

template <int VENTANA>
void comparar(const float *x, float *y) {
    double menor[2] = {1e9, 1e9};
    std::vector<float> salida[2];
    for (int vez = 0; vez < 40; ++vez)
        for (int c = 0; c < 2; ++c) {
            cudaDeviceSynchronize();
            auto antes = std::chrono::steady_clock::now();
            (c ? entre_todos<VENTANA> : cada_uno_lo_suyo<VENTANA>)<<<N / HILOS, HILOS>>>(x, y);
            cudaDeviceSynchronize();
            std::chrono::duration<double, std::milli> ms = std::chrono::steady_clock::now() - antes;
            menor[c] = std::min(menor[c], ms.count());
            if (vez > 0) continue;
            salida[c].resize(N);
            cudaMemcpy(salida[c].data(), y, N * sizeof(float), cudaMemcpyDeviceToHost);
        }
    std::printf("%7d %15.2f %15.2f   %s\n", VENTANA, menor[0], menor[1],
                salida[0] == salida[1] ? "iguales" : "DISTINTOS");
}

int main() {
    std::vector<float> datos(N + 256);
    for (int i = 0; i < N + 256; ++i) datos[i] = i % 7;
    float *x, *y;
    cudaMalloc(&x, datos.size() * sizeof(float));
    cudaMalloc(&y, N * sizeof(float));
    cudaMemcpy(x, datos.data(), datos.size() * sizeof(float), cudaMemcpyHostToDevice);
    std::printf("numeros      ms, cada      ms, con la    resultados\n");
    std::printf("por suma  uno los suyos     compartida\n");
    comparar<9>(x, y);
    comparar<33>(x, y);
    comparar<65>(x, y);
    comparar<129>(x, y);
    cudaFree(x);
    cudaFree(y);
}
