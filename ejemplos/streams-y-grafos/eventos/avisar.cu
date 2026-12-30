#include <algorithm>
#include <chrono>
#include <cstdio>

__global__ void ocupar(long long ciclos) {
    for (long long antes = clock64(); clock64() - antes < ciclos;) {}
}
__global__ void escribir(int *dato) { *dato = 7; }
__global__ void doblar(const int *dato, int *doble) { *doble = 2 * *dato; }

int main() {
    int *gpu;
    cudaMalloc(&gpu, 2 * sizeof(int));
    cudaStream_t uno, otro;
    cudaStreamCreateWithFlags(&uno, cudaStreamNonBlocking);
    cudaStreamCreateWithFlags(&otro, cudaStreamNonBlocking);
    cudaEvent_t escrito;
    cudaEventCreate(&escrito);
    for (int k = 0; k < 100; ++k) ocupar<<<1, 1>>>(20'000'000);  // que la GPU suba de reloj
    escribir<<<1, 1, 0, uno>>>(gpu), doblar<<<1, 1, 0, otro>>>(gpu, gpu + 1);
    for (bool con_evento : {false, true}) {
        int doble;
        cudaDeviceSynchronize();
        cudaMemset(gpu, 0, 2 * sizeof(int));
        cudaDeviceSynchronize();
        auto antes = std::chrono::steady_clock::now();
        // region: avisar
        ocupar<<<1, 1, 0, uno>>>(20'000'000);  // unos 8 ms
        escribir<<<1, 1, 0, uno>>>(gpu);
        cudaEventRecord(escrito, uno);
        if (con_evento) cudaStreamWaitEvent(otro, escrito);
        doblar<<<1, 1, 0, otro>>>(gpu, gpu + 1);
        // endregion
        std::chrono::duration<double, std::micro> pedir = std::chrono::steady_clock::now() - antes;
        cudaMemcpyAsync(&doble, gpu + 1, sizeof(int), cudaMemcpyDeviceToHost, otro);
        cudaStreamSynchronize(otro);
        std::chrono::duration<double, std::milli> todo = std::chrono::steady_clock::now() - antes;
        std::printf("%s doble = %2d, la CPU queda libre a los %3.0f us y el resultado llega a los %4.1f ms\n",
                    con_evento ? "con evento:" : "sin evento:", doble, pedir.count(), todo.count());
    }
}
