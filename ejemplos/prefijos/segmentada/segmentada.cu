#include <cub/cub.cuh>
#include <cstdio>

// region: operacion
struct Parte {
    int empieza;  // 1 si dentro empieza alguna lista
    int suma;     // lo que lleva sumado la última lista que hay dentro
};

struct Juntar {
    __device__ Parte operator()(Parte a, Parte b) const {
        return {a.empieza | b.empieza, b.empieza ? b.suma : a.suma + b.suma};
    }
};
// endregion

int main() {
    const int cuantos = 8;
    const Parte v[cuantos] = {{1, 5}, {0, 2}, {0, 0}, {1, 9}, {0, 4}, {1, 4}, {0, 1}, {0, 6}};
    Parte *datos, *salida, leida[cuantos];
    cudaMalloc(&datos, sizeof(v));
    cudaMalloc(&salida, sizeof(v));
    cudaMemcpy(datos, v, sizeof(v), cudaMemcpyHostToDevice);
    size_t bytes;
    void *hueco;
    cub::DeviceScan::InclusiveScan(nullptr, bytes, datos, salida, Juntar{}, cuantos);
    cudaMalloc(&hueco, bytes);
    // region: llamada
    cub::DeviceScan::InclusiveScan(hueco, bytes, datos, salida, Juntar{}, cuantos);
    // endregion
    cudaMemcpy(leida, salida, sizeof(v), cudaMemcpyDeviceToHost);
    std::printf("empieza ");
    for (Parte p : v) std::printf("%4d", p.empieza);
    std::printf("\ndatos   ");
    for (Parte p : v) std::printf("%4d", p.suma);
    std::printf("\nsumas   ");
    for (Parte p : leida) std::printf("%4d", p.suma);
    std::printf("\n");
}
