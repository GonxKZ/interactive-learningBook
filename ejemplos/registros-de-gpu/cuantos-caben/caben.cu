#include <cstdio>
#include <utility>

// region: kernel
template <int TOPE>
__global__ void __maxnreg__(TOPE) muchos(const float *x, float *y) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    float v[256];
#pragma unroll
    for (int k = 0; k < 256; ++k)
        v[k] = x[i + k * 4099];
    float suma = 0;
#pragma unroll
    for (int k = 0; k < 256; ++k)
        suma = suma * 0.999f + v[k] * v[255 - k];
    y[i] = suma;
}
// endregion

// region: tabla
template <int TOPE>
void una_linea() {
    cudaFuncAttributes a;
    cudaFuncGetAttributes(&a, muchos<TOPE>);
    std::printf("%4d %10d", TOPE, a.numRegs);
    for (int hilos : {128, 256}) {
        int bloques;
        cudaOccupancyMaxActiveBlocksPerMultiprocessor(
            &bloques, muchos<TOPE>, hilos, 0);
        std::printf("%9d (%2d)", bloques, bloques * hilos / 32);
    }
    std::printf("\n");
}
// endregion

template <int... TOPES>
void tabla(std::integer_sequence<int, TOPES...>) {
    (una_linea<TOPES>(), ...);
}

int main() {
    std::printf("tope  registros  bloques de 128  de 256\n");
    tabla(std::integer_sequence<int, 32, 40, 41, 48, 64, 65, 80,
                                96, 128, 129, 255>{});
}
