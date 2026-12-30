#include <cstdio>
#include <vector>

// region: arbol
__global__ void arbol(const float *datos, float *sumas, int cuantos) {
    __shared__ float s[256];
    unsigned t = threadIdx.x;
    unsigned i = blockIdx.x * blockDim.x + t;
    s[t] = i < cuantos ? datos[i] : 0;
    __syncthreads();
    for (unsigned d = blockDim.x / 2; d > 0; d /= 2) {
        if (t < d) s[t] += s[t + d];
        __syncthreads();
    }
    if (t == 0) sumas[blockIdx.x] = s[0];
}
// endregion

// region: un-atomico-por-bloque
__global__ void sumar_a_un_total(const float *sumas, float *total) {
    atomicAdd(total, sumas[blockIdx.x]);
}
// endregion

int main() {
    int cuantos = 1 << 24;
    std::vector<float> v(cuantos);
    unsigned x = 1;
    double exacta = 0;
    float en_orden = 0;
    // region: datos
    for (float &numero : v) {
        x = x * 1664525 + 1013904223;
        numero = (x >> 8) * 0x1p-24f;  // entre 0 y 1
        exacta += numero;
        en_orden += numero;
    }
    // endregion
    std::printf("casi exacta, en double   %.3f\n", exacta);
    std::printf("CPU, en orden            %.1f\n", en_orden);

    float *datos, *a, *b;
    cudaMalloc(&datos, cuantos * sizeof(float));
    cudaMalloc(&a, cuantos / 64 * sizeof(float));
    cudaMalloc(&b, cuantos / 64 * sizeof(float));
    cudaMemcpy(datos, v.data(), cuantos * sizeof(float), cudaMemcpyHostToDevice);
    auto leer = [](const float *p) {
        float valor;
        cudaMemcpy(&valor, p, sizeof(float), cudaMemcpyDeviceToHost);
        return valor;
    };

    for (int hilos : {64, 128, 256}) {
        const float *origen = datos;
        float *destino = a;
        for (int n = cuantos; n > 1; n = (n + hilos - 1) / hilos) {
            arbol<<<(n + hilos - 1) / hilos, hilos>>>(origen, destino, n);
            origen = destino;
            destino = destino == a ? b : a;
        }
        std::printf("arbol, %3d por bloque    %.1f\n", hilos, leer(origen));
    }

    arbol<<<cuantos / 128, 128>>>(datos, a, cuantos);
    for (int vez = 1; vez <= 4; vez++) {
        cudaMemset(b, 0, sizeof(float));
        sumar_a_un_total<<<cuantos / 128, 1>>>(a, b);
        std::printf("con atomicos, vez %d      %.1f\n", vez, leer(b));
    }
}
