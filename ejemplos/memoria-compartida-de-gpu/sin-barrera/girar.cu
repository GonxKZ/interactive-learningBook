#include <cstdio>
#include <vector>

const int N = 1 << 24;

// region: kernel
template <bool ESPERAR>
__global__ void girar(const int *x, int *y) {
    __shared__ int hoja[256];
    int t = threadIdx.x, primero = blockIdx.x * 256;
    hoja[t] = x[primero + t];
    if (ESPERAR) __syncthreads();
    y[primero + t] = hoja[255 - t];
}
// endregion

int main() {
    std::vector<int> datos(N), salida(N);
    for (int i = 0; i < N; ++i) datos[i] = i + 1;
    int *x, *y;
    cudaMalloc(&x, N * sizeof(int));
    cudaMalloc(&y, N * sizeof(int));
    cudaMemcpy(x, datos.data(), N * sizeof(int), cudaMemcpyHostToDevice);
    std::printf("               bien    de otro bloque    otra cosa\n");
    for (bool esperar : {false, true}) {
        (esperar ? girar<true> : girar<false>)<<<N / 256, 256>>>(x, y);
        cudaMemcpy(salida.data(), y, N * sizeof(int), cudaMemcpyDeviceToHost);
        int bien = 0, ajenos = 0;
        for (int i = 0; i < N; ++i) {
            int bloque = i / 256, sitio = 255 - i % 256, v = salida[i] - 1;
            if (v == bloque * 256 + sitio) ++bien;
            else if (v >= 0 && v < N && v % 256 == sitio) ++ajenos;
        }
        std::printf("%s %8.1f %% %14.1f %% %10.1f %%\n", esperar ? "esperando " : "sin espera",
                    100.0 * bien / N, 100.0 * ajenos / N, 100.0 * (N - bien - ajenos) / N);
    }
    cudaFree(x);
    cudaFree(y);
}
