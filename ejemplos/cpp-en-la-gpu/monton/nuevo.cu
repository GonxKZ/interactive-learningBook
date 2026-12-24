#include <cstdio>

// region: nuevo
__global__ void pide(bool *es_nulo) {
    char *mio = new char[64 << 20];
    *es_nulo = mio == nullptr;
    delete[] mio;
}
// endregion

int main() {
    bool es_nulo, *x;
    cudaMalloc(&x, sizeof *x);
    pide<<<1, 1>>>(x);
    cudaError_t error = cudaMemcpy(&es_nulo, x, sizeof es_nulo, cudaMemcpyDeviceToHost);
    std::printf("%s, %s\n", es_nulo ? "un puntero nulo" : "64 MiB", cudaGetErrorString(error));
}
