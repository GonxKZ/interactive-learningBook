#include <cstdio>

const unsigned TODOS = 0xffffffff;

// region: votar
__global__ void hay_negativos(const int *x, unsigned *votos) {
    bool negativo = x[threadIdx.x] < 0;
    votos[0] = __ballot_sync(TODOS, negativo);
    votos[1] = __any_sync(TODOS, negativo);
    votos[2] = __all_sync(TODOS, negativo);
}
// endregion

int main() {
    int x[32], *en_gpu;
    unsigned v[3], *votos;
    for (int i = 0; i < 32; ++i) x[i] = i % 5 == 3 ? -i : i;
    cudaMalloc(&en_gpu, sizeof x);
    cudaMalloc(&votos, sizeof v);
    cudaMemcpy(en_gpu, x, sizeof x, cudaMemcpyHostToDevice);
    hay_negativos<<<1, 32>>>(en_gpu, votos);
    cudaMemcpy(v, votos, sizeof v, cudaMemcpyDeviceToHost);
    std::printf("negativos en los carriles");
    for (int i = 0; i < 32; ++i) if (x[i] < 0) std::printf(" %d", i);
    std::printf("\n\n__ballot_sync  ");
    for (int i = 31; i >= 0; --i) std::printf("%u", v[0] >> i & 1);
    std::printf("\n__any_sync     %u\n__all_sync     %u\n", v[1], v[2]);
}
