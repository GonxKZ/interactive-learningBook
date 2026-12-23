#include <cstdio>
#include <cstdlib>
#include <utility>

int main() {
    int *corriente = static_cast<int *>(std::malloc(sizeof(int))), *fijada, *gpu;
    int *fijada_luego = static_cast<int *>(std::malloc(sizeof(int)));
    cudaMallocHost(&fijada, sizeof(int));
    cudaHostRegister(fijada_luego, sizeof(int), 0);
    cudaMalloc(&gpu, sizeof(int));

    const std::pair<const char *, int *> punteros[] = {
        {"malloc", corriente}, {"cudaHostRegister", fijada_luego}, {"cudaMallocHost", fijada}, {"cudaMalloc", gpu}};
    const char *tipos[] = {"no es de CUDA", "CPU, fijada", "GPU", "unificada"};
    for (auto [nombre, puntero] : punteros) {
        // region: preguntar
        cudaPointerAttributes que;
        cudaPointerGetAttributes(&que, puntero);
        // endregion
        std::printf("%-17s %14p   %s\n", nombre, static_cast<void *>(puntero), tipos[que.type]);
    }

    // region: sin-decir-de-donde
    *corriente = 5;
    cudaMemcpy(gpu, corriente, sizeof(int), cudaMemcpyDefault);
    cudaMemcpy(fijada, gpu, sizeof(int), cudaMemcpyDefault);
    // endregion
    std::printf("\nde malloc a la GPU y de la GPU a la fijada: %d\n", *fijada);
}
