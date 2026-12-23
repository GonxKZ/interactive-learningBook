#include <cstdlib>
#include <cstring>

__global__ void calcular(float *datos, int vueltas) {
    const int i = blockIdx.x * blockDim.x + threadIdx.x;
    float x = datos[i];
    for (int v = 0; v < vueltas; ++v) x = x * 1.0001f + 0.0001f;
    datos[i] = x;
}

int main(int, char **argumentos) {
    const int STREAMS = std::atoi(argumentos[1]), TROZOS = 4, CUANTOS = 16 << 20;
    const size_t BYTES = CUANTOS * sizeof(float);
    float *cpu, *gpu;
    cudaMallocHost(&cpu, TROZOS * BYTES);
    cudaMalloc(&gpu, TROZOS * BYTES);
    std::memset(cpu, 0, TROZOS * BYTES);
    cudaStream_t colas[4];
    for (auto &cola : colas) cudaStreamCreateWithFlags(&cola, cudaStreamNonBlocking);
    // Una vuelta para que la GPU suba de reloj, y la buena.
    for (int vez = 0; vez < 10; ++vez) {
        for (int t = 0; t < TROZOS; ++t) {
            cudaStream_t cola = colas[t % STREAMS];
            cudaMemcpyAsync(gpu + t * CUANTOS, cpu + t * CUANTOS, BYTES, cudaMemcpyHostToDevice, cola);
            calcular<<<CUANTOS / 256, 256, 0, cola>>>(gpu + t * CUANTOS, 3400);
            cudaMemcpyAsync(cpu + t * CUANTOS, gpu + t * CUANTOS, BYTES, cudaMemcpyDeviceToHost, cola);
        }
        cudaDeviceSynchronize();
    }
}
