#include <algorithm>
#include <cstdio>
#include <set>

const int HILOS = 512, VECES = 1000, PALABRAS = 8192;  // 16 warps, todos con la misma peticion

__device__ float sumar(float q) { return q; }
__device__ float sumar(float2 q) { return q.x + q.y; }
__device__ float sumar(float4 q) { return q.x + q.y + q.z + q.w; }

// region: kernel
template <class V>
__global__ void leer(long long *ciclos, float *y, int paso) {
    constexpr int ANCHO = sizeof(V) / 4, CUANTOS = PALABRAS / ANCHO, SALTO = 2048 / ANCHO;
    __shared__ V hoja[CUANTOS];
    __shared__ long long empieza, acaba;
    for (int k = threadIdx.x; k < CUANTOS; k += HILOS) hoja[k] = {};
    if (threadIdx.x == 0) empieza = 1LL << 62, acaba = 0;
    __syncthreads();
    const int mio = threadIdx.x % 32 * paso;
    float suma = 0;
    long long antes = clock64();
#pragma unroll 1
    for (int k = 0; k < VECES; ++k)
#pragma unroll
        for (int u = 0; u < 4; ++u) suma += sumar(hoja[mio + (k + u) % 4 * SALTO]);  // siempre los mismos bancos
    y[threadIdx.x] = suma;
    atomicMin(&empieza, antes);
    atomicMax(&acaba, clock64());
    __syncthreads();
    if (threadIdx.x == 0) *ciclos = acaba - empieza;
}
// endregion

// region: pasadas
// Las palabras distintas que recibe el banco con mas trabajo, en grupos de `carriles`, y la suma de los grupos.
int pasadas(int paso, int ancho, int carriles) {
    int total = 0;
    for (int grupo = 0; grupo < 32; grupo += carriles) {
        std::set<int> piden[32];
        for (int c = grupo; c < grupo + carriles; ++c)
            for (int p = 0; p < ancho; ++p) piden[(c * paso * ancho + p) % 32].insert(c * paso * ancho + p);
        std::size_t peor = 0;
        for (const auto &banco : piden) peor = std::max(peor, banco.size());
        total += int(peor);
    }
    return total;
}
// endregion

template <class V>
double medir(int paso) {
    static long long *ciclos;
    static float *y;
    if (!ciclos) cudaMalloc(&ciclos, sizeof *ciclos), cudaMalloc(&y, HILOS * sizeof *y);
    long long suyos = 0;
    for (int vez = 0; vez < 2; ++vez) leer<V><<<1, HILOS>>>(ciclos, y, paso);
    cudaMemcpy(&suyos, ciclos, sizeof suyos, cudaMemcpyDeviceToHost);
    return double(suyos) / VECES / 4 / (HILOS / 32);
}

int main() {
    std::printf("        4 bytes por carril     8 bytes por carril     16 bytes por carril\n");
    std::printf("paso    pasadas    ciclos      pasadas    ciclos      pasadas    ciclos\n");
    for (int paso : {0, 1, 2, 3, 4, 5, 8, 16}) {
        std::printf("%4d %10d %9.1f", paso, pasadas(paso, 1, 32), medir<float>(paso));
        std::printf(" %12d %9.1f", pasadas(paso, 2, 16), medir<float2>(paso));
        std::printf(" %12d %9.1f\n", pasadas(paso, 4, 8), medir<float4>(paso));
    }
}
