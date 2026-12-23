#include <cstdio>
#include <cstdlib>

__global__ void ocupar(long long ciclos) {
    for (long long antes = clock64(); clock64() - antes < ciclos;) {}
}

int main() {
    int *corriente = static_cast<int *>(std::malloc(sizeof(int))), *fijada, *gpu;
    cudaMallocHost(&fijada, sizeof(int));
    cudaMalloc(&gpu, sizeof(int));
    for (int *cpu : {corriente, fijada}) {
        // region: pisar
        *cpu = 1;
        ocupar<<<1, 1>>>(50'000'000);
        cudaMemcpyAsync(gpu, cpu, sizeof(int), cudaMemcpyHostToDevice, 0);
        *cpu = 2;  // la copia ya está pedida
        // endregion
        int llega = 0;
        cudaMemcpy(&llega, gpu, sizeof(int), cudaMemcpyDeviceToHost);
        std::printf("%-15s a la GPU le llega un %d\n", cpu == fijada ? "cudaMallocHost" : "malloc", llega);
    }
}
