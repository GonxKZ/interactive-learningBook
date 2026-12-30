#include <algorithm>
#include <chrono>
#include <cstdio>
#include <vector>

__global__ void copiar(const float *x, float *y) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    y[i] = x[i];
}

int main() {
    const int N = 1 << 24, HILOS = 256, VECES = 1000;
    float *x, *y;
    cudaEvent_t empieza, acaba;
    cudaMalloc(&x, N * sizeof(float));
    cudaMalloc(&y, N * sizeof(float));
    cudaMemset(x, 0, N * sizeof(float));
    cudaEventCreate(&empieza);
    cudaEventCreate(&acaba);
    std::vector<float> eventos(VECES), reloj(VECES);
    // region: dos-relojes
    for (int k = 0; k < VECES; ++k) {
        auto antes = std::chrono::steady_clock::now();
        cudaEventRecord(empieza);  // la GPU apunta la hora al llegar aquí
        copiar<<<N / HILOS, HILOS>>>(x, y);
        cudaEventRecord(acaba);
        cudaEventSynchronize(acaba);
        std::chrono::duration<float, std::milli> ms = std::chrono::steady_clock::now() - antes;
        reloj[k] = ms.count();
        cudaEventElapsedTime(&eventos[k], empieza, acaba);
    }
    // endregion
    std::sort(eventos.begin(), eventos.end());
    std::sort(reloj.begin(), reloj.end());
    std::printf("ms de %d copias iguales   con eventos   con el reloj de la CPU\n", VECES);
    auto fila = [&](const char *nombre, int k) { std::printf("%-26s %11.2f %24.2f\n", nombre, eventos[k], reloj[k]); };
    fila("la que menos", 0);
    fila("la del medio", VECES / 2);
    fila("una de cada cien pasa de", VECES * 99 / 100);
    fila("la que mas", VECES - 1);
    cudaFree(x);
    cudaFree(y);
}
