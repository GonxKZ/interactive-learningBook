#include <cstdio>

// region: kernel
/** Cada casilla con tierra acaba con el número de la primera de su isla. */
__global__ void islas(const char *mapa, int *isla, int *vueltas) {
    __shared__ int numero[256];
    int yo = threadIdx.x;
    bool tierra = mapa[yo] == '#';
    bool sigue = tierra && yo > 0 && mapa[yo - 1] == '#';
    numero[yo] = yo;
    int dadas = 0, cambia;
    do {
        __syncthreads();
        int nuevo = sigue ? numero[yo - 1] : numero[yo];
        __syncthreads();
        cambia = nuevo != numero[yo];
        numero[yo] = nuevo;
        ++dadas;
    } while (__syncthreads_or(cambia));
    isla[yo] = tierra ? numero[yo] : -1;
    if (yo == 0) *vueltas = dadas;
}
// endregion

int main() {
    const char mapa[] = "..####...#..#######....##......";
    char casillas[256];
    int isla[256], vueltas, *gi, *gv;
    char *gm;
    for (int i = 0; i < 256; ++i) casillas[i] = i < 32 ? mapa[i] : '.';
    cudaMalloc(&gm, 256);
    cudaMalloc(&gi, sizeof isla);
    cudaMalloc(&gv, 4);
    cudaMemcpy(gm, casillas, 256, cudaMemcpyHostToDevice);
    islas<<<1, 256>>>(gm, gi, gv);
    cudaMemcpy(isla, gi, sizeof isla, cudaMemcpyDeviceToHost);
    cudaMemcpy(&vueltas, gv, 4, cudaMemcpyDeviceToHost);
    for (int i = 0; i < 31; ++i) std::printf("%3c", mapa[i]);
    std::printf("\n");
    for (int i = 0; i < 31; ++i) isla[i] < 0 ? std::printf("  .") : std::printf("%3d", isla[i]);
    std::printf("\n\n%d vueltas\n", vueltas);
}
