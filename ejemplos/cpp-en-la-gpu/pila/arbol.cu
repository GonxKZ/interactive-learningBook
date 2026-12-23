#include <cstdio>
#include <cstdlib>
#include <vector>

// region: suma
struct Nodo {
    int valor, izquierda, derecha;
};

__device__ int suma(const Nodo *arbol, int cual) {
    if (cual < 0) return 0;
    Nodo nodo = arbol[cual];
    return nodo.valor + suma(arbol, nodo.izquierda) + suma(arbol, nodo.derecha);
}

__global__ void recorre(const Nodo *arbol, int *total) { *total = suma(arbol, 0); }
// endregion

int main(int cuantos, char **valores) {
    if (cuantos > 1) cudaDeviceSetLimit(cudaLimitStackSize, std::atoi(valores[1]));
    std::size_t pila;
    cudaDeviceGetLimit(&pila, cudaLimitStackSize);
    std::printf("pila de %zu bytes por hilo\n", pila);
    for (int hondo : {10, 31, 32, 1000}) {
        // Un árbol que es una sola rama: cada nodo solo tiene hijo izquierdo.
        std::vector<Nodo> nodos;
        for (int i = 1; i <= hondo; ++i) nodos.push_back({1, i < hondo ? i : -1, -1});
        Nodo *arbol;
        int *x, total = -1;
        cudaMalloc(&x, sizeof *x);
        cudaMalloc(&arbol, hondo * sizeof(Nodo));
        cudaMemcpy(arbol, nodos.data(), hondo * sizeof(Nodo), cudaMemcpyHostToDevice);
        recorre<<<1, 1>>>(arbol, x);
        cudaError_t error = cudaMemcpy(&total, x, sizeof total, cudaMemcpyDeviceToHost);
        std::printf("  %4d niveles: suma %d, %s\n", hondo, total, cudaGetErrorString(error));
        if (error) return 0;
    }
}
