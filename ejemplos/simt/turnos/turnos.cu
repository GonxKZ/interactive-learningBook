#include <algorithm>
#include <cstdio>

const int VUELTAS = 20000;
const int SM = 36;

// region: kernel
__global__ void cuentas(float *v, long long *ciclos) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    float x = v[i];
    __syncthreads();
    long long antes = clock64();
    for (int k = 0; k < VUELTAS; ++k)
        x = x * 1.0001f + 0.5f;
    v[i] = x;
    if (threadIdx.x == 0)
        ciclos[blockIdx.x] = clock64() - antes;
}
// endregion

int main() {
    float *v;
    long long *ciclos, visto[SM * 3];
    cudaMalloc(&v, SM * 1536 * sizeof(float));
    cudaMemset(v, 0, SM * 1536 * sizeof(float));
    cudaMalloc(&ciclos, sizeof visto);
    std::printf("warps    ciclos por   cuentas de warp\n");
    std::printf("por SM   cuenta       por ciclo\n");
    double primero = 0;
    int caben = 0;
    for (int warps : {1, 2, 4, 8, 16, 32, 48}) {
        int porBloque = std::min(warps, 16);
        int bloques = SM * warps / porBloque;
        cuentas<<<bloques, 32 * porBloque>>>(v, ciclos);
        cudaMemcpy(visto, ciclos, bloques * sizeof(long long),
                   cudaMemcpyDeviceToHost);
        double ultimo = *std::max_element(visto, visto + bloques);
        std::printf("%6d %9.1f %13.1f\n", warps, ultimo / VUELTAS,
                    warps * VUELTAS / ultimo);
        if (warps == 1) primero = ultimo;
        if (ultimo < 1.1 * primero) caben = warps;
    }
    std::printf("nadie se retrasa hasta los %d warps por SM\n", caben);
    cudaFree(v);
    cudaFree(ciclos);
}
