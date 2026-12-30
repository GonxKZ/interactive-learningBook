#include <chrono>
#include <cstdio>
#include <random>
#include <vector>

// region: arbol
struct Nodo {
    int clave;
    Nodo *menores = nullptr, *mayores = nullptr;
};

void meter(Nodo *&aqui, int clave) {
    if (aqui == nullptr) aqui = new Nodo{clave};
    else meter(clave < aqui->clave ? aqui->menores : aqui->mayores, clave);
}
// endregion

// region: buscar
__host__ __device__ bool esta(const Nodo *aqui, int clave) {
    while (aqui && aqui->clave != clave) aqui = clave < aqui->clave ? aqui->menores : aqui->mayores;
    return aqui != nullptr;
}

__global__ void buscar(const Nodo *raiz, const int *claves, int n, int *encontradas) {
    for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < n; i += gridDim.x * blockDim.x)
        if (esta(raiz, claves[i])) atomicAdd(encontradas, 1);
}
// endregion

int main() {
    std::mt19937 azar(1);
    Nodo *raiz = nullptr;
    for (int i = 0; i < 1 << 17; ++i) meter(raiz, azar() >> 1);
    // region: llamar
    std::vector<int> claves(1 << 20);
    for (int &una : claves) una = azar() >> 1;
    claves[7] = raiz->mayores->menores->clave;  // una que sí está
    int encontradas = 0;
    buscar<<<288, 256>>>(raiz, claves.data(), claves.size(), &encontradas);
    cudaDeviceSynchronize();
    std::printf("un millón de búsquedas, %d encontradas\n", encontradas);
    // endregion
    int otra_vez = 0;
    for (int una : claves) otra_vez += esta(raiz, una);
    std::printf("las mismas en la CPU,   %d encontradas\n", otra_vez);
}
