#include <algorithm>
#include <chrono>
#include <cstdio>

__global__ void calcular(float *datos, int vueltas) {
    const int i = blockIdx.x * blockDim.x + threadIdx.x;
    float x = datos[i];
    for (int v = 0; v < vueltas; ++v) x = x * 1.0001f + 0.0001f;
    datos[i] = x;
}

const int NUMEROS = 64 << 20;  // 256 MiB
cudaStream_t colas[16];
float *cpu, *gpu;

double repartir(int trozos, int streams, int vueltas) {
    double menor = 1e9;
    for (int vez = 0; vez < 15; ++vez) {
        cudaDeviceSynchronize();
        auto antes = std::chrono::steady_clock::now();
        // region: repartir
        const int cuantos = NUMEROS / trozos;
        const size_t bytes = cuantos * sizeof(float);
        for (int t = 0; t < trozos; ++t) {
            cudaStream_t cola = colas[t % streams];
            float *en_cpu = cpu + t * cuantos, *en_gpu = gpu + t * cuantos;
            cudaMemcpyAsync(en_gpu, en_cpu, bytes, cudaMemcpyHostToDevice, cola);
            calcular<<<cuantos / 256, 256, 0, cola>>>(en_gpu, vueltas);
            cudaMemcpyAsync(en_cpu, en_gpu, bytes, cudaMemcpyDeviceToHost, cola);
        }
        // endregion
        cudaDeviceSynchronize();
        std::chrono::duration<double, std::milli> t = std::chrono::steady_clock::now() - antes;
        menor = std::min(menor, t.count());
    }
    return menor;
}

int main(int argumentos, char **) {
    cudaMallocHost(&cpu, NUMEROS * sizeof(float));
    cudaMalloc(&gpu, NUMEROS * sizeof(float));
    std::fill_n(cpu, NUMEROS, 1.0f);
    for (auto &cola : colas) cudaStreamCreateWithFlags(&cola, cudaStreamNonBlocking);
    const int CORTO = 120, LARGO = 3400;
    std::printf("%8s %8s %16s %16s\n", "trozos", "streams", "kernel corto", "kernel largo");
    if (argumentos == 1) {
        for (int streams : {1, 2, 3, 4, 8, 16})
            std::printf("%8d %8d %13.1f ms %13.1f ms\n", 16, streams, repartir(16, streams, CORTO), repartir(16, streams, LARGO));
    } else {
        for (int trozos : {1, 2, 4, 8, 16, 32, 256, 1024, 4096})
            std::printf("%8d %8d %13.1f ms %13.1f ms\n", trozos, 4, repartir(trozos, 4, CORTO), repartir(trozos, 4, LARGO));
    }
}
