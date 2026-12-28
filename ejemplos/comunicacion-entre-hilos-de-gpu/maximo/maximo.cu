#include <cstdio>

// region: solucion
/** El mayor de los 32, para todos los carriles. */
__device__ int maximo_del_warp(int x) {
    for (int lejos = 16; lejos > 0; lejos /= 2)
        x = max(x, __shfl_xor_sync(0xffffffff, x, lejos));
    return x;
}
// endregion

// region: algunos
/** El mayor de los carriles que cumplen la condición. */
__device__ int maximo_de_algunos(bool cumple, int x) {
    unsigned quienes = __ballot_sync(0xffffffff, cumple);
    return cumple ? __reduce_max_sync(quienes, x) : 0;
}
// endregion

__global__ void probar(const int *x, int *todos, int *algunos) {
    int mio = x[threadIdx.x];
    todos[threadIdx.x] = maximo_del_warp(mio);
    algunos[threadIdx.x] = maximo_de_algunos(mio % 2 == 0, mio);
}

int main() {
    int x[32], a[32], b[32], *gx, *ga, *gb, bien = 0;
    for (int i = 0; i < 32; ++i) x[i] = i * 37 % 100;
    cudaMalloc(&gx, sizeof x);
    cudaMalloc(&ga, sizeof a);
    cudaMalloc(&gb, sizeof b);
    cudaMemcpy(gx, x, sizeof x, cudaMemcpyHostToDevice);
    probar<<<1, 32>>>(gx, ga, gb);
    cudaMemcpy(a, ga, sizeof a, cudaMemcpyDeviceToHost);
    cudaMemcpy(b, gb, sizeof b, cudaMemcpyDeviceToHost);
    for (int i = 0; i < 32; ++i) std::printf("%3d%s", x[i], i % 16 == 15 ? "\n" : " ");
    int mayor = 0, par = 0;
    for (int v : x) mayor = v > mayor ? v : mayor, par = v % 2 == 0 && v > par ? v : par;
    for (int i = 0; i < 32; ++i) bien += a[i] == mayor && b[i] == (x[i] % 2 ? 0 : par);
    std::printf("\nel mayor %d, el mayor de los pares %d, y %d carriles bien\n", a[0], b[0], bien);
}
