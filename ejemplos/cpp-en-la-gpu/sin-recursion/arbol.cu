#include <cstdio>
#include <cuda/std/inplace_vector>
#include <vector>

struct Nodo {
    int valor, izquierda, derecha;
};

// region: suma
__device__ int suma(const Nodo *arbol, int raiz) {
    cuda::std::inplace_vector<int, 32> pendientes;
    pendientes.push_back(raiz);
    int total = 0;
    while (!pendientes.empty()) {
        Nodo nodo = arbol[pendientes.back()];
        pendientes.pop_back();
        total += nodo.valor;
        if (nodo.derecha >= 0) pendientes.push_back(nodo.derecha);
        if (nodo.izquierda >= 0) pendientes.push_back(nodo.izquierda);
    }
    return total;
}
// endregion

__global__ void recorre(const Nodo *arbol, int *total) { *total = suma(arbol, 0); }

void prueba(const char *cual, const std::vector<Nodo> &nodos) {
    Nodo *arbol;
    int *x, total = -1;
    cudaMalloc(&x, sizeof *x);
    cudaMalloc(&arbol, nodos.size() * sizeof(Nodo));
    cudaMemcpy(arbol, nodos.data(), nodos.size() * sizeof(Nodo), cudaMemcpyHostToDevice);
    recorre<<<1, 1>>>(arbol, x);
    cudaError_t error = cudaMemcpy(&total, x, sizeof total, cudaMemcpyDeviceToHost);
    std::printf("%s: suma %d, %s\n", cual, total, cudaGetErrorString(error));
}

int main() {
    std::vector<Nodo> rama, lleno;
    for (int i = 1; i <= 1000; ++i) rama.push_back({1, i < 1000 ? i : -1, -1});
    constexpr int cuantos = (1 << 20) - 1;
    for (int i = 0; i < cuantos; ++i) {
        bool con_hijos = 2 * i + 2 < cuantos;
        lleno.push_back({1, con_hijos ? 2 * i + 1 : -1, con_hijos ? 2 * i + 2 : -1});
    }
    prueba("una rama de 1000 niveles", rama);
    prueba("un árbol lleno de 20 niveles", lleno);
}
