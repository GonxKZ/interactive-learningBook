#include <cstdio>
#include <vector>

constexpr int HILOS = 128;

// region: kernel
__global__ void sumar(const int *datos, int *sumas, int cuantos) {
    __shared__ int s[HILOS];
    unsigned t = threadIdx.x;
    unsigned i = blockIdx.x * blockDim.x + t;
    s[t] = i < cuantos ? datos[i] : 0;
    __syncthreads();
    for (unsigned d = 1; d < blockDim.x; d *= 2) {
        if (t % (2 * d) == 0) s[t] += s[t + d];
        __syncthreads();
    }
    if (t == 0) sumas[blockIdx.x] = s[0];
}
// endregion

int main() {
    int cuantos = 1 << 26;
    std::vector<int> v(cuantos);
    long long esperada = 0;
    for (int i = 0; i < cuantos; i++) esperada += v[i] = i % 10;

    int *datos, *a, *b;
    cudaMalloc(&datos, cuantos * sizeof(int));
    cudaMalloc(&a, cuantos / HILOS * sizeof(int));
    cudaMalloc(&b, cuantos / HILOS * sizeof(int));
    cudaMemcpy(datos, v.data(), cuantos * sizeof(int), cudaMemcpyHostToDevice);

    // region: niveles
    const int *origen = datos;
    int *destino = a;
    while (cuantos > 1) {
        int bloques = (cuantos + HILOS - 1) / HILOS;
        std::printf("%8d numeros, %6d bloques\n", cuantos, bloques);
        sumar<<<bloques, HILOS>>>(origen, destino, cuantos);
        origen = destino;
        destino = destino == a ? b : a;
        cuantos = bloques;
    }
    // endregion

    int suma = 0;
    cudaError_t error = cudaMemcpy(&suma, origen, sizeof(int), cudaMemcpyDeviceToHost);
    if (error != cudaSuccess) std::printf("%s\n", cudaGetErrorString(error));
    std::printf("suma %d, en la CPU %lld\n", suma, esperada);
}
