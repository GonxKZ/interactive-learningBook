#include <cstdio>

#include "olas.hpp"

// region: atomo
__global__ void con_atomo(const Vertice* v, const int* indices,
                          int triangulos, unsigned long long* imagen) {
    const int t = blockIdx.x * blockDim.x + threadIdx.x;  // uno por hilo
    if (t >= triangulos) return;
    const int* i = indices + 3 * t;
    recorre(v[i[0]], v[i[1]], v[i[2]], [&](int x, int y, std::int64_t z) {
        atomicMax(&imagen[y * ANCHO + x], junta(z, t));
    });
}
// endregion

__global__ void sin_atomo(const Vertice* v, const int* indices, int triangulos, unsigned long long* imagen) {
    const int t = blockIdx.x * blockDim.x + threadIdx.x;
    if (t >= triangulos) return;
    const int* i = indices + 3 * t;
    recorre(v[i[0]], v[i[1]], v[i[2]], [&](int x, int y, std::int64_t z) {
        volatile unsigned long long* p = &imagen[y * ANCHO + x];
        if (*p < junta(z, t)) *p = junta(z, t);
    });
}

template <typename T>
T* sube(const std::vector<T>& v) {
    T* p = nullptr;
    cudaMalloc(&p, v.size() * sizeof(T));
    cudaMemcpy(p, v.data(), v.size() * sizeof(T), cudaMemcpyHostToDevice);
    return p;
}

int main() {
    const Escena e;
    std::vector<unsigned long long> buena(ANCHO * ALTO, 0);
    long escrituras = 0, vacios = 0;
    for (int t = 0; t < e.triangulos(); ++t) {
        const int* i = &e.indices[3 * t];
        const long antes = escrituras;
        recorre(e.puntos[i[0]], e.puntos[i[1]], e.puntos[i[2]], [&](int x, int y, std::int64_t z) {
            unsigned long long& p = buena[y * ANCHO + x];
            if (p < junta(z, t)) p = junta(z, t);
            ++escrituras;
        });
        if (escrituras == antes) ++vacios;
    }
    printf("%d triángulos, %ld sin ningún píxel\n", e.triangulos(), vacios);
    printf("%ld escrituras\n", escrituras);

    const Vertice* v = sube(e.puntos);
    const int* indices = sube(e.indices);
    const int bloques = (e.triangulos() + 127) / 128;
    const auto mal = [&](auto kernel) {
        unsigned long long* imagen = sube(std::vector<unsigned long long>(ANCHO * ALTO, 0));
        kernel(imagen);
        std::vector<unsigned long long> vuelta(ANCHO * ALTO);
        cudaMemcpy(vuelta.data(), imagen, vuelta.size() * 8, cudaMemcpyDeviceToHost);
        long n = 0;
        for (std::size_t p = 0; p < vuelta.size(); ++p) n += vuelta[p] != buena[p];
        return n;
    };
    const long con = mal([&](unsigned long long* imagen) { con_atomo<<<bloques, 128>>>(v, indices, e.triangulos(), imagen); });
    printf("con atomicMax: %ld píxeles distintos de la CPU\n", con);
    bool alguno = false;
    for (int i = 0; i < 20 && !alguno; ++i) alguno = mal([&](unsigned long long* imagen) { sin_atomo<<<bloques, 128>>>(v, indices, e.triangulos(), imagen); }) > 0;
    printf("sin él: %s\n", alguno ? "hay píxeles mal" : "ninguno mal");
}
