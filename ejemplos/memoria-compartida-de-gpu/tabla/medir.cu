#include <algorithm>
#include <chrono>
#include <cstdio>
#include <vector>
#include "kernels.cu"

const int BLOQUES = 36 * 6 * 4, N = BLOQUES * HILOS;

template <int CASILLAS>
void comparar(const unsigned *semillas, const float *tabla, float *y) {
    double menor[2] = {1e9, 1e9};
    std::vector<float> salida[2];
    for (int vez = 0; vez < 40; ++vez)
        for (int c = 0; c < 2; ++c) {
            cudaDeviceSynchronize();
            auto antes = std::chrono::steady_clock::now();
            (c ? consultar<CASILLAS, true> : consultar<CASILLAS, false>)<<<BLOQUES, HILOS>>>(semillas, tabla, y);
            cudaDeviceSynchronize();
            std::chrono::duration<double, std::milli> ms = std::chrono::steady_clock::now() - antes;
            menor[c] = std::min(menor[c], ms.count());
            if (vez > 0) continue;
            salida[c].resize(N);
            cudaMemcpy(salida[c].data(), y, N * sizeof(float), cudaMemcpyDeviceToHost);
        }
    std::printf("%8d %6d %12.2f %14.2f   %s\n", CASILLAS, CASILLAS / 256, menor[0], menor[1],
                salida[0] == salida[1] ? "iguales" : "DISTINTOS");
}

int main() {
    std::vector<unsigned> azar(N);
    unsigned s = 1;
    for (unsigned &x : azar) s ^= s << 13, s ^= s >> 17, s ^= s << 5, x = s;
    std::vector<float> datos(8192);
    for (int i = 0; i < 8192; ++i) datos[i] = i % 1000;
    unsigned *semillas;
    float *tabla, *y;
    cudaMalloc(&semillas, N * sizeof(unsigned));
    cudaMalloc(&tabla, datos.size() * sizeof(float));
    cudaMalloc(&y, N * sizeof(float));
    cudaMemcpy(semillas, azar.data(), N * sizeof(unsigned), cudaMemcpyHostToDevice);
    cudaMemcpy(tabla, datos.data(), datos.size() * sizeof(float), cudaMemcpyHostToDevice);
    std::printf("casillas    KiB  ms, en la       ms, en la    resultados\n");
    std::printf("                     global     compartida\n");
    comparar<256>(semillas, tabla, y);
    comparar<1024>(semillas, tabla, y);
    comparar<2048>(semillas, tabla, y);
    comparar<4096>(semillas, tabla, y);
    comparar<8192>(semillas, tabla, y);
    cudaFree(semillas);
    cudaFree(tabla);
    cudaFree(y);
}
