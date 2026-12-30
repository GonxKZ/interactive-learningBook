#include <cub/cub.cuh>
#include <cstdio>
#include <vector>

// region: kernels
__global__ void marcar(const int *datos, int *se_queda, int cuantos, int minimo) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < cuantos) se_queda[i] = datos[i] > minimo;
}

__global__ void repartir(const int *datos, const int *se_queda, const int *sitio, int *salida, int cuantos) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < cuantos && se_queda[i]) salida[sitio[i]] = datos[i];
}
// endregion

void ensenar(const char *que, const int *en_la_gpu, int cuantos) {
    std::vector<int> v(cuantos);
    cudaMemcpy(v.data(), en_la_gpu, cuantos * sizeof(int), cudaMemcpyDeviceToHost);
    std::printf("%-10s", que);
    for (int x : v) std::printf("%4d", x);
    std::printf("\n");
}

int main() {
    const int cuantos = 8;
    const int v[cuantos] = {5, 2, 0, 9, 4, 4, 1, 6};
    int *datos, *se_queda, *sitio, *salida;
    for (int **p : {&datos, &se_queda, &sitio, &salida}) cudaMalloc(p, sizeof(v));
    cudaMemcpy(datos, v, sizeof(v), cudaMemcpyHostToDevice);
    size_t bytes;
    void *hueco;
    cub::DeviceScan::ExclusiveSum(nullptr, bytes, se_queda, sitio, cuantos);
    cudaMalloc(&hueco, bytes);

    // region: los-tres-pasos
    marcar<<<1, 256>>>(datos, se_queda, cuantos, 3);
    cub::DeviceScan::ExclusiveSum(hueco, bytes, se_queda, sitio, cuantos);
    repartir<<<1, 256>>>(datos, se_queda, sitio, salida, cuantos);
    // endregion

    int ultimo_sitio, ultimo_se_queda;
    cudaMemcpy(&ultimo_sitio, sitio + cuantos - 1, sizeof(int), cudaMemcpyDeviceToHost);
    cudaMemcpy(&ultimo_se_queda, se_queda + cuantos - 1, sizeof(int), cudaMemcpyDeviceToHost);
    ensenar("datos", datos, cuantos);
    ensenar("se queda", se_queda, cuantos);
    ensenar("sitio", sitio, cuantos);
    ensenar("salida", salida, ultimo_sitio + ultimo_se_queda);
}
