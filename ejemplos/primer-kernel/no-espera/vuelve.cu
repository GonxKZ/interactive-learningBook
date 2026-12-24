#include <cstdio>

// region: kernel
__global__ void da_vueltas(long long ciclos, int* sale) {
    long long antes = clock64();
    while (clock64() - antes < ciclos) {}
    *sale = 7;
}
// endregion

const char* como_va(cudaEvent_t marca) {
    return cudaEventQuery(marca) == cudaErrorNotReady ? "sin acabar" : "acabado";
}

int main() {
    int *alli, aqui;
    cudaMalloc(&alli, sizeof(int));
    cudaMemset(alli, 0, sizeof(int));
    // region: lanza
    cudaEvent_t marca;
    cudaEventCreate(&marca);
    da_vueltas<<<1, 1>>>(200'000'000, alli);
    cudaEventRecord(marca);  // se cumple cuando la GPU llega aquí
    printf("la llamada ha vuelto, y el kernel está %s\n", como_va(marca));
    cudaDeviceSynchronize();
    printf("después de esperar, %s\n", como_va(marca));
    // endregion

    // region: copia
    cudaMemset(alli, 0, sizeof(int));
    da_vueltas<<<1, 1>>>(200'000'000, alli);
    cudaMemcpy(&aqui, alli, sizeof(int), cudaMemcpyDeviceToHost);
    printf("la copia trae un %d\n", aqui);
    // endregion
}
