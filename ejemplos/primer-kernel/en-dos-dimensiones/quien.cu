#include <cstdio>
#include <vector>

// region: kernel
__global__ void firma(char* m, int ancho, int alto) {
    int x = blockIdx.x * blockDim.x + threadIdx.x;
    int y = blockIdx.y * blockDim.y + threadIdx.y;
    if (x < ancho && y < alto)
        m[y * ancho + x] = 'A' + blockIdx.y * gridDim.x + blockIdx.x;
}
// endregion

int main() {
    // region: lanza
    const int ancho = 10, alto = 6;
    char* m;
    cudaMalloc(&m, ancho * alto);
    dim3 bloque(4, 4);
    dim3 rejilla((ancho + 3) / 4, (alto + 3) / 4);
    firma<<<rejilla, bloque>>>(m, ancho, alto);
    // endregion
    std::vector<char> aqui(ancho * alto);
    cudaMemcpy(aqui.data(), m, ancho * alto, cudaMemcpyDeviceToHost);
    for (int y = 0; y < alto; y++) {
        for (int x = 0; x < ancho; x++) printf("%c ", aqui[y * ancho + x]);
        printf("\n");
    }
    int hilos = rejilla.x * rejilla.y * bloque.x * bloque.y;
    printf("%d hilos para %d casillas\n", hilos, ancho * alto);
}
