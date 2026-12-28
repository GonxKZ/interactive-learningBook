#include <cstdio>

const unsigned TODOS = 0xffffffff;

// region: suma
/** El carril 0 se queda con la suma de los 32. */
__device__ int suma_del_warp(int x) {
    for (int lejos = 16; lejos > 0; lejos /= 2)
        x += __shfl_down_sync(TODOS, x, lejos);
    return x;
}
// endregion

// region: cruzada
/** Aquí se la quedan todos. */
__device__ int suma_para_todos(int x) {
    for (int lejos = 16; lejos > 0; lejos /= 2)
        x += __shfl_xor_sync(TODOS, x, lejos);
    return x;
}
// endregion

/** Las tres últimas rondas, que juntan los carriles de ocho en ocho, apuntando cada una. */
__global__ void apuntar(const int *x, int *hacia_abajo, int *cruzado) {
    int a = x[threadIdx.x], b = a;
    for (int lejos = 4, ronda = 0; lejos > 0; lejos /= 2, ++ronda) {
        a += __shfl_down_sync(TODOS, a, lejos, 8);
        b += __shfl_xor_sync(TODOS, b, lejos, 8);
        hacia_abajo[ronda * 32 + threadIdx.x] = a;
        cruzado[ronda * 32 + threadIdx.x] = b;
    }
}

__global__ void totales(const int *x, int *total) {
    int a = suma_del_warp(x[threadIdx.x]), b = suma_para_todos(x[threadIdx.x]);
    if (threadIdx.x == 0) total[0] = a;
    if (threadIdx.x == 21) total[1] = b;
}

// region: redux
__global__ void de_una_vez(int *x) {
    x[threadIdx.x] = __reduce_add_sync(TODOS, x[threadIdx.x]);
}
// endregion

void fila(const char *nombre, const int *v) {
    std::printf("%-12s", nombre);
    for (int i = 0; i < 8; ++i) std::printf("%4d", v[i]);
    std::printf("\n");
}

int main() {
    const int digitos[8] = {3, 1, 4, 1, 5, 9, 2, 6};
    int x[32], a[96], b[96], total[2], *en_gpu, *ga, *gb;
    for (int i = 0; i < 32; ++i) x[i] = digitos[i % 8];
    cudaMalloc(&en_gpu, sizeof x);
    cudaMalloc(&ga, sizeof a);
    cudaMalloc(&gb, sizeof b);
    cudaMemcpy(en_gpu, x, sizeof x, cudaMemcpyHostToDevice);
    apuntar<<<1, 32>>>(en_gpu, ga, gb);
    cudaMemcpy(a, ga, sizeof a, cudaMemcpyDeviceToHost);
    cudaMemcpy(b, gb, sizeof b, cudaMemcpyDeviceToHost);
    const char *rondas[3] = {"distancia 4", "distancia 2", "distancia 1"};
    fila("carril", (const int[8]){0, 1, 2, 3, 4, 5, 6, 7});
    std::printf("\n__shfl_down_sync\n");
    fila("al empezar", x);
    for (int r = 0; r < 3; ++r) fila(rondas[r], a + r * 32);
    std::printf("\n__shfl_xor_sync\n");
    fila("al empezar", x);
    for (int r = 0; r < 3; ++r) fila(rondas[r], b + r * 32);
    totales<<<1, 32>>>(en_gpu, ga);
    cudaMemcpy(total, ga, sizeof total, cudaMemcpyDeviceToHost);
    std::printf("\nlos 32: el carril 0 tiene %d y el 21, con xor, %d\n", total[0], total[1]);
}
