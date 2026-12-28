#include <algorithm>
#include <chrono>
#include <cstdio>

__global__ void sumar_uno(float *datos) { datos[blockIdx.x * blockDim.x + threadIdx.x] += 1; }

double micros(std::chrono::steady_clock::time_point antes) {
    std::chrono::duration<double, std::micro> t = std::chrono::steady_clock::now() - antes;
    return t.count();
}

int main() {
    float *gpu;
    cudaMalloc(&gpu, (64 << 20) * sizeof(float));
    cudaStream_t cola;
    cudaStreamCreateWithFlags(&cola, cudaStreamNonBlocking);
    std::printf("%12s %14s %14s %14s\n", "numeros", "sin esperar", "esperando", "con eventos");
    for (int numeros : {1 << 20, 64 << 20}) {
        double sin_esperar = 1e9, esperando = 1e9, con_eventos = 1e9;
        // region: eventos
        cudaEvent_t principio, fin;
        cudaEventCreate(&principio);
        cudaEventCreate(&fin);
        for (int vez = 0; vez < 500; ++vez) {
            cudaStreamSynchronize(cola);
            auto antes = std::chrono::steady_clock::now();
            cudaEventRecord(principio, cola);
            sumar_uno<<<numeros / 256, 256, 0, cola>>>(gpu);
            cudaEventRecord(fin, cola);
            sin_esperar = std::min(sin_esperar, micros(antes));
            cudaEventSynchronize(fin);
            esperando = std::min(esperando, micros(antes));
            float milis;
            cudaEventElapsedTime(&milis, principio, fin);
            con_eventos = std::min(con_eventos, 1000.0 * milis);
        }
        // endregion
        std::printf("%12d %11.1f us %11.1f us %11.1f us\n", numeros, sin_esperar, esperando, con_eventos);
    }
}
