#include <cstdio>
#include <set>
#include <utility>
#include <vector>

struct Sitio { int bloque, hilo, sm; };

// region: arbol
__global__ void arbol(const float *x, float *parciales, int quien, Sitio *visto) {
    __shared__ float s[256];
    int t = threadIdx.x, i = blockIdx.x * 256 + t;
    s[t] = x[i];
    __syncthreads();
    for (int d = 128; d > 0; d /= 2) {
        if (t < d) s[t] += s[t + d];
        __syncthreads();
    }
    if (t == 0) parciales[blockIdx.x] = s[0];
    if (i == quien) {
        int sm;
        asm("mov.u32 %0, %%smid;" : "=r"(sm));
        *visto = {static_cast<int>(blockIdx.x), t, sm};
    }
}
// endregion

// region: segun-llegan
__global__ void segun_llegan(const float *parciales, float *total) {
    atomicAdd(total, parciales[blockIdx.x]);
}
// endregion

template <class T> T traer(const T *p) {
    T valor;
    cudaMemcpy(&valor, p, sizeof(T), cudaMemcpyDeviceToHost);
    return valor;
}

int main() {
    int n = 1 << 24, bloques = n / 256;
    std::vector<float> lista(n);
    unsigned z = 1;
    for (float &numero : lista) {
        z = z * 1664525 + 1013904223;
        numero = (z >> 8) * 0x1p-24f;
    }
    float *x, *a, *b, *total;
    Sitio *visto;
    cudaMalloc(&x, n * sizeof(float));
    cudaMalloc(&a, bloques * sizeof(float));
    cudaMalloc(&b, bloques * sizeof(float));
    cudaMalloc(&total, sizeof(float));
    cudaMalloc(&visto, sizeof(Sitio));
    cudaMemcpy(x, lista.data(), n * sizeof(float), cudaMemcpyHostToDevice);

    std::set<int> procesadores;
    std::set<float> con_arbol, segun_lleguen;
    for (int vez = 0; vez < 200; vez++) {
        arbol<<<bloques, 256>>>(x, a, 10'000'000, visto);
        Sitio sitio = traer(visto);
        if (vez == 0) printf("x[10000000] lo suma el hilo %d del bloque %d\n", sitio.hilo, sitio.bloque);
        procesadores.insert(sitio.sm);

        cudaMemset(total, 0, sizeof(float));
        segun_llegan<<<bloques, 1>>>(a, total);
        segun_lleguen.insert(traer(total));

        for (int m = bloques; m > 1; m /= 256) {
            arbol<<<m / 256, 256>>>(a, b, -1, nullptr);
            std::swap(a, b);
        }
        con_arbol.insert(traer(a));
    }
    printf("SM distintos en los que ha caído, en 200 veces: %zu\n", procesadores.size());
    printf("resultados distintos con el árbol entero: %zu, %.1f\n", con_arbol.size(), *con_arbol.begin());
    printf("resultados distintos según llegan los bloques: %zu, de %.1f a %.1f\n", segun_lleguen.size(),
           *segun_lleguen.begin(), *segun_lleguen.rbegin());
}
