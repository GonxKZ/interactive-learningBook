#include <nvml.h>
#include <chrono>
#include <cstdio>
#include <thread>

// region: kernel
__global__ void solo_ffma(float *nada, int vueltas) {
    float x[8];
    for (int i = 0; i < 8; i++) x[i] = threadIdx.x + i;
#pragma unroll 32
    for (int v = 0; v < vueltas; v++)
        for (int i = 0; i < 8; i++) x[i] = x[i] * 0.9999f + 0.0001f;
    float suma = 0;
    for (float y : x) suma += y;
    if (suma == 12345.f) *nada = suma;  // para que el compilador no lo quite todo
}
// endregion

int main() {
    nvmlInit_v2();
    nvmlDevice_t gpu;
    nvmlDeviceGetHandleByIndex_v2(0, &gpu);
    float *nada;
    cudaMalloc(&nada, sizeof(float));
    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    const int vueltas = 40000, bloques = 216;  // seis bloques de 256 hilos en cada uno de los 36 SM
    cudaDeviceSynchronize();
    std::this_thread::sleep_for(std::chrono::seconds(12));  // que se enfríe y baje el reloj
    std::printf("%12s %10s %10s %8s\n", "lanzamiento", "ms", "TFLOP/s", "MHz");
    for (int vez = 1; vez <= 3000; vez++) {
        cudaEventRecord(antes);
        solo_ffma<<<bloques, 256>>>(nada, vueltas);
        cudaEventRecord(despues);
        cudaEventSynchronize(despues);
        float ms;
        cudaEventElapsedTime(&ms, antes, despues);
        unsigned mhz = 0;
        nvmlDeviceGetClockInfo(gpu, NVML_CLOCK_SM, &mhz);
        if (vez == 1 || vez == 10 || vez == 1000 || vez == 3000)
            std::printf("%12d %10.2f %10.1f %8u\n", vez, ms, 16.0 * vueltas * bloques * 256 / ms * 1e-9, mhz);
    }
}
