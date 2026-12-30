#include <cuda_fp16.h>

#include <algorithm>
#include <cstdio>
#include <numeric>
#include <random>
#include <vector>

constexpr int D = 64, TOPE = 2048, PETICIONES = 256, POR_BLOQUE = 16, BLOQUES_DE_UNA = TOPE / POR_BLOQUE;

// region: buscar
// Dónde está la posición j de una petición. Sin tabla, cada una tiene 2048 sitios seguidos.
template <bool CON_TABLA>
__device__ int sitio(const int *tabla, int peticion, int j) {
    if constexpr (CON_TABLA) return tabla[peticion * BLOQUES_DE_UNA + j / POR_BLOQUE] * POR_BLOQUE + j % POR_BLOQUE;
    return peticion * TOPE + j;
}
// endregion

// La atención de una posición nueva sobre todas las anteriores de su petición. Un bloque de 64 hilos por petición.
template <bool CON_TABLA>
__global__ void una_mas(const half *q, const half *K, const half *V, const int *tabla, const int *largo, float *o) {
    __shared__ float pesos[TOPE], del_warp[2];
    const int peticion = blockIdx.x, t = threadIdx.x, n = largo[peticion];
    float mayor = -INFINITY, suma = 0;
    for (int j = t; j < n; j += D) {
        const half *k = &K[std::size_t(sitio<CON_TABLA>(tabla, peticion, j)) * D];
        float punto = 0;
        for (int c = 0; c < D; ++c) punto += __half2float(q[peticion * D + c]) * __half2float(k[c]);
        pesos[j] = punto * 0.125f;
        mayor = fmaxf(mayor, pesos[j]);
    }
    for (int salto = 16; salto > 0; salto /= 2) mayor = fmaxf(mayor, __shfl_xor_sync(~0u, mayor, salto));
    if (t % 32 == 0) del_warp[t / 32] = mayor;
    __syncthreads();
    mayor = fmaxf(del_warp[0], del_warp[1]);
    float mezcla = 0;
    for (int j = 0; j < n; ++j) {
        const float peso = __expf(pesos[j] - mayor);
        suma += peso;
        mezcla += peso * __half2float(V[std::size_t(sitio<CON_TABLA>(tabla, peticion, j)) * D + t]);
    }
    o[peticion * D + t] = mezcla / suma;
}

template <typename T>
T *llevar(const std::vector<T> &v) {
    T *p;
    cudaMalloc(&p, v.size() * sizeof(T));
    cudaMemcpy(p, v.data(), v.size() * sizeof(T), cudaMemcpyHostToDevice);
    return p;
}

int main() {
    std::mt19937 azar(5);
    std::normal_distribution<float> campana;
    std::vector<int> largo(PETICIONES), tabla(PETICIONES * BLOQUES_DE_UNA, -1);
    int posiciones = 0, bloques = 0;
    for (int &n : largo) n = 50 + azar() % 951, posiciones += n, bloques += (n + POR_BLOQUE - 1) / POR_BLOQUE;

    // region: repartir
    // Los bloques libres están en cualquier orden, como después de un rato atendiendo peticiones.
    std::vector<int> libres(bloques);
    std::iota(libres.begin(), libres.end(), 0);
    std::shuffle(libres.begin(), libres.end(), azar);
    for (int p = 0; p < PETICIONES; ++p)
        for (int j = 0; j < largo[p]; j += POR_BLOQUE) {
            tabla[p * BLOQUES_DE_UNA + j / POR_BLOQUE] = libres.back();
            libres.pop_back();
        }
    // endregion

    std::vector<half> q(PETICIONES * D), K(std::size_t(PETICIONES) * TOPE * D), V(K.size());
    std::vector<half> K2(std::size_t(bloques) * POR_BLOQUE * D), V2(K2.size());
    for (half &x : q) x = __float2half(campana(azar));
    for (int p = 0; p < PETICIONES; ++p)
        for (int j = 0; j < largo[p]; ++j)
            for (int c = 0; c < D; ++c) {
                const std::size_t bloque = tabla[p * BLOQUES_DE_UNA + j / POR_BLOQUE];
                const std::size_t seguido = (std::size_t(p) * TOPE + j) * D + c;
                const std::size_t en_bloque = (bloque * POR_BLOQUE + j % POR_BLOQUE) * D + c;
                K[seguido] = K2[en_bloque] = __float2half(campana(azar));
                V[seguido] = V2[en_bloque] = __float2half(campana(azar));
            }
    const half *dq = llevar(q), *dK = llevar(K), *dV = llevar(V), *dK2 = llevar(K2), *dV2 = llevar(V2);
    const int *dt = llevar(tabla), *dl = llevar(largo);
    float *o;
    cudaMalloc(&o, PETICIONES * D * sizeof(float));
    std::vector<float> a(PETICIONES * D), b(a.size());
    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    float menor[2] = {1e9f, 1e9f}, este;
    for (int vez = 0; vez < 4000; ++vez) {
        const bool con_tabla = vez % 2;
        cudaEventRecord(antes);
        if (con_tabla) una_mas<true><<<PETICIONES, D>>>(dq, dK2, dV2, dt, dl, o);
        else una_mas<false><<<PETICIONES, D>>>(dq, dK, dV, dt, dl, o);
        cudaEventRecord(despues);
        cudaEventSynchronize(despues);
        cudaEventElapsedTime(&este, antes, despues);
        menor[con_tabla] = std::min(menor[con_tabla], este);
        if (vez < 2) cudaMemcpy((con_tabla ? b : a).data(), o, a.size() * sizeof(float), cudaMemcpyDeviceToHost);
    }
    if (cudaGetLastError() != cudaSuccess) return 1;
    const auto mib = [](double sitios) { return sitios * D * 2 * sizeof(half) / (1 << 20); };
    const double con_tope = double(PETICIONES) * TOPE, en_bloques = double(bloques) * POR_BLOQUE;
    std::printf("256 peticiones de entre 50 y 1000 posiciones, con un tope de 2048\n\n");
    std::printf("%-28s %8s %12s %8s\n", "", "MiB", "con datos", "ms");
    auto fila = [&](const char *nombre, double sitios, float ms) {
        std::printf("%-28s %8.1f %11.1f%% %8.3f\n", nombre, mib(sitios), 100 * posiciones / sitios, ms);
    };
    fila("el tope, para cada una", con_tope, menor[0]);
    fila("bloques de 16, con tabla", en_bloques, menor[1]);
    std::printf("\nlos resultados son %s\n", a == b ? "iguales, bit a bit" : "distintos");
}
