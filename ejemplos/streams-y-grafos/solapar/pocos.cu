#include <algorithm>
#include <chrono>
#include <cstdio>

__global__ void sumar_uno(float *datos) { datos[blockIdx.x * blockDim.x + threadIdx.x] += 1; }

int main() {
    const int NUMEROS = 64 << 20, TROZOS = 16, STREAMS = 3, CUANTOS = NUMEROS / TROZOS;
    const size_t BYTES = CUANTOS * sizeof(float);
    float *cpu, *gpu;
    cudaMallocHost(&cpu, TROZOS * BYTES);
    cudaMalloc(&gpu, STREAMS * BYTES);
    std::fill_n(cpu, NUMEROS, 0.0f);
    cudaStream_t colas[STREAMS];
    for (auto &cola : colas) cudaStreamCreateWithFlags(&cola, cudaStreamNonBlocking);
    double menor = 1e9;
    const int VUELTAS = 30;
    for (int vez = 0; vez < VUELTAS; ++vez) {
        auto antes = std::chrono::steady_clock::now();
        // region: pocos
        for (int t = 0; t < TROZOS; ++t) {
            const int s = t % STREAMS;
            float *en_cpu = cpu + t * CUANTOS, *en_gpu = gpu + s * CUANTOS;
            cudaMemcpyAsync(en_gpu, en_cpu, BYTES, cudaMemcpyHostToDevice, colas[s]);
            sumar_uno<<<CUANTOS / 256, 256, 0, colas[s]>>>(en_gpu);
            cudaMemcpyAsync(en_cpu, en_gpu, BYTES, cudaMemcpyDeviceToHost, colas[s]);
        }
        // endregion
        cudaDeviceSynchronize();
        std::chrono::duration<double, std::milli> t = std::chrono::steady_clock::now() - antes;
        menor = std::min(menor, t.count());
    }
    const auto mal = NUMEROS - std::count(cpu, cpu + NUMEROS, float(VUELTAS));
    std::printf("en la CPU: %zu MiB\nen la GPU: %zu MiB\ntiempo: %.1f ms\nnumeros mal: %td\n", TROZOS * BYTES >> 20,
                STREAMS * BYTES >> 20, menor, mal);
}
