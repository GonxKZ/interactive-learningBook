#include <cuda_runtime.h>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <ctime>

static const size_t BYTES = 512ul << 20;

static double reloj(clockid_t cual) {  // en milisegundos
    timespec t;
    clock_gettime(cual, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

template <class Tarea>
static void medir(const char *nombre, Tarea tarea) {
    double mejor = 1e18, trabajo = 0;
    for (int i = 0; i < 8; i++) {
        double pared = reloj(CLOCK_MONOTONIC), cpu = reloj(CLOCK_THREAD_CPUTIME_ID);
        tarea();
        pared = reloj(CLOCK_MONOTONIC) - pared;
        cpu = reloj(CLOCK_THREAD_CPUTIME_ID) - cpu;
        if (pared < mejor) mejor = pared, trabajo = cpu;
    }
    printf("%-34s %6.1f ms %5.1f GB/s, el procesador trabaja %6.2f ms\n", nombre, mejor, BYTES / mejor / 1e6,
           trabajo);
}

int main() {
    char *corriente = static_cast<char *>(malloc(BYTES)), *fijada, *otra, *gpu;
    cudaSetDeviceFlags(cudaDeviceScheduleBlockingSync);  // esperar durmiendo, sin gastar procesador
    if (cudaMallocHost(&fijada, BYTES) || cudaMallocHost(&otra, BYTES) || cudaMalloc(&gpu, BYTES)) return 1;
    memset(corriente, 7, BYTES);
    memset(fijada, 7, BYTES);
    memset(otra, 0, BYTES);

    // region: caminos
    medir("memcpy, de memoria a memoria", [&] { memcpy(otra, corriente, BYTES); });
    medir("a la GPU, memoria corriente", [&] { cudaMemcpy(gpu, corriente, BYTES, cudaMemcpyHostToDevice); });
    medir("a la GPU, memoria fijada", [&] { cudaMemcpy(gpu, fijada, BYTES, cudaMemcpyHostToDevice); });
    medir("desde la GPU, memoria fijada", [&] { cudaMemcpy(otra, gpu, BYTES, cudaMemcpyDeviceToHost); });
    // endregion
    return memcmp(otra, fijada, BYTES) != 0;
}
