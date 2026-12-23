#include <cstdio>

constexpr int VUELTAS = 2000, HILOS = 256, CUARTETOS = 32;

// region: kernel
enum Pide { DE_A, DE_B, DE_B_RECOLOCADA };

__global__ void leer(int columnas, Pide pide, long long *ciclos, float *salida) {
    __shared__ float4 tesela[8][CUARTETOS];
    __shared__ long long empieza, acaba;
    tesela[threadIdx.x / CUARTETOS][threadIdx.x % CUARTETOS] = make_float4(1, 2, 3, 4);
    if (threadIdx.x == 0) empieza = 1LL << 62, acaba = 0;
    const int carril = threadIdx.x % 32;
    int cuarteto = 2 * (pide == DE_A ? carril / columnas : carril % columnas);  // ocho números son dos cuartetos
    if (pide == DE_B_RECOLOCADA) cuarteto = (cuarteto & 16) | (cuarteto >> 1 & 7);
    float suma = 0;
    __syncthreads();
    const long long antes = clock64();
#pragma unroll 1
    for (int v = 0; v < VUELTAS; v++)
#pragma unroll
        for (int i = 0; i < 4; i++) {
            const float4 x = tesela[(v + 2 * i) % 8][cuarteto];
            suma += x.x + x.y + x.z + x.w;
        }
    salida[threadIdx.x] = suma;
    const long long despues = clock64();
    atomicMin(&empieza, antes);
    atomicMax(&acaba, despues);
    __syncthreads();
    if (threadIdx.x == 0) *ciclos = acaba - empieza;
}
// endregion

int main() {
    long long *ciclos;
    float *salida;
    cudaMalloc(&ciclos, 8);
    cudaMalloc(&salida, HILOS * 4);
    auto por_carga = [&](int columnas, Pide pide) {
        long long leidos;
        for (int i = 0; i < 3; i++) leer<<<1, HILOS>>>(columnas, pide, ciclos, salida);
        cudaMemcpy(&leidos, ciclos, 8, cudaMemcpyDeviceToHost);
        return double(leidos) / VUELTAS / 4 / (HILOS / 32);
    };
    std::printf("ciclos por LDS.128\n%-10s %8s %8s %16s\n", "warp", "de A", "de B", "de B, recolocada");
    for (int columnas : {16, 8, 4, 2})
        std::printf("%3d x %-4d %8.1f %8.1f %16.1f\n", 256 / columnas, columnas * 8, por_carga(columnas, DE_A),
                    por_carga(columnas, DE_B), por_carga(columnas, DE_B_RECOLOCADA));
}
