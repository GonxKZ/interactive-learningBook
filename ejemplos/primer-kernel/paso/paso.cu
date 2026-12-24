#include <algorithm>
#include <cstdio>
#include <numeric>
#include <vector>

// region: kernel
__global__ void suma(const float* a, const float* b, float* c, int n) {
    int salto = gridDim.x * blockDim.x;
    for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < n; i += salto)
        c[i] = a[i] + b[i];
}
// endregion

float *ga, *gb, *gc;
cudaEvent_t antes, despues;

// Lo que tarda un lanzamiento, en microsegundos y según el reloj de la GPU, que avanza de uno en uno. Para tener
// décimas se lanza cuatrocientas veces y se da la media de las doscientas del centro.
float tarda(int bloques, int n) {
    std::vector<float> veces(400);
    for (float& ms : veces) {
        cudaEventRecord(antes);
        suma<<<bloques, 256>>>(ga, gb, gc, n);
        cudaEventRecord(despues);
        cudaEventSynchronize(despues);
        cudaEventElapsedTime(&ms, antes, despues);
    }
    std::sort(veces.begin(), veces.end());
    return std::accumulate(&veces[100], &veces[300], 0.0f) / 200 * 1000;
}

int main() {
    const int n = 2'000'000;
    std::vector<float> a(n), b(n), c(n);
    for (int i = 0; i < n; i++) a[i] = i % 1000, b[i] = i % 7;
    cudaMalloc(&ga, n * sizeof(float));
    cudaMalloc(&gb, n * sizeof(float));
    cudaMalloc(&gc, n * sizeof(float));
    cudaMemcpy(ga, a.data(), n * sizeof(float), cudaMemcpyHostToDevice);
    cudaMemcpy(gb, b.data(), n * sizeof(float), cudaMemcpyHostToDevice);
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    // Un segundo de trabajo, para que la GPU suba el reloj antes de medir.
    for (int vez = 0; vez < 1000; vez++) suma<<<1, 256>>>(ga, gb, gc, n);
    puts("bloques   ningún número   un millón   dos millones   mal");
    // region: lanza
    for (int bloques : {1, 36, 216, 3907}) {
        cudaMemset(gc, 0, n * sizeof(float));
        float nada = tarda(bloques, 0);
        float uno = tarda(bloques, 1'000'000);
        float dos = tarda(bloques, 2'000'000);
        // endregion
        cudaMemcpy(c.data(), gc, n * sizeof(float), cudaMemcpyDeviceToHost);
        int mal = 0;
        for (int i = 0; i < n; i++) mal += c[i] != a[i] + b[i];
        printf("%7d %12.1f µs %8.1f µs %11.1f µs %5d\n", bloques, nada, uno, dos, mal);
    }
}
