#include <algorithm>
#include <chrono>
#include <cstdio>

const int N = 1 << 24, HILOS = 256;  // dieciséis millones de partículas

// region: juntas
struct Particula {
    float x, y, z, masa, vx, vy, vz, carga;  // 32 bytes
};
// endregion

// region: aparte
struct Particulas {
    float *x, *y, *z, *masa, *vx, *vy, *vz, *carga;  // ocho vectores
};
// endregion

template <int CAMPOS>
__global__ void leer_juntas(const Particula *p, float *sale) {
    int i = blockIdx.x * HILOS + threadIdx.x;
    if constexpr (CAMPOS == 1) sale[i] = p[i].x;
    if constexpr (CAMPOS == 3) sale[i] = p[i].x + p[i].y + p[i].z;
    if constexpr (CAMPOS == 8)
        sale[i] = p[i].x + p[i].y + p[i].z + p[i].masa + p[i].vx + p[i].vy + p[i].vz + p[i].carga;
}

template <int CAMPOS>
__global__ void leer_aparte(Particulas p, float *sale) {
    int i = blockIdx.x * HILOS + threadIdx.x;
    if constexpr (CAMPOS == 1) sale[i] = p.x[i];
    if constexpr (CAMPOS == 3) sale[i] = p.x[i] + p.y[i] + p.z[i];
    if constexpr (CAMPOS == 8)
        sale[i] = p.x[i] + p.y[i] + p.z[i] + p.masa[i] + p.vx[i] + p.vy[i] + p.vz[i] + p.carga[i];
}

template <class Lanzar>
double cronometrar(Lanzar lanzar) {
    cudaDeviceSynchronize();
    auto antes = std::chrono::steady_clock::now();
    lanzar();
    cudaDeviceSynchronize();
    return std::chrono::duration<double, std::milli>(std::chrono::steady_clock::now() - antes).count();
}

int main() {
    float *datos, *sale;
    cudaMalloc(&datos, 8ull * N * sizeof(float));
    cudaMalloc(&sale, N * sizeof(float));
    cudaMemset(datos, 0, 8ull * N * sizeof(float));
    auto *juntas = reinterpret_cast<const Particula *>(datos);
    auto campo = [&](int k) { return datos + std::size_t(k) * N; };
    const Particulas aparte{campo(0), campo(1), campo(2), campo(3), campo(4), campo(5), campo(6), campo(7)};
    double menor[3][2] = {{1e9, 1e9}, {1e9, 1e9}, {1e9, 1e9}};
    auto anotar = [](double &m, double ms) { m = std::min(m, ms); };
    for (int vez = 0; vez < 40; ++vez) {
        anotar(menor[0][0], cronometrar([&] { leer_juntas<1><<<N / HILOS, HILOS>>>(juntas, sale); }));
        anotar(menor[0][1], cronometrar([&] { leer_aparte<1><<<N / HILOS, HILOS>>>(aparte, sale); }));
        anotar(menor[1][0], cronometrar([&] { leer_juntas<3><<<N / HILOS, HILOS>>>(juntas, sale); }));
        anotar(menor[1][1], cronometrar([&] { leer_aparte<3><<<N / HILOS, HILOS>>>(aparte, sale); }));
        anotar(menor[2][0], cronometrar([&] { leer_juntas<8><<<N / HILOS, HILOS>>>(juntas, sale); }));
        anotar(menor[2][1], cronometrar([&] { leer_aparte<8><<<N / HILOS, HILOS>>>(aparte, sale); }));
    }
    const int campos[] = {1, 3, 8};
    std::printf("campos   ms, en una   ms, cada uno   veces\nleidos       struct      en su sitio\n");
    for (int i = 0; i < 3; ++i)
        std::printf("%6d %12.2f %14.2f %7.1f\n", campos[i], menor[i][0], menor[i][1], menor[i][0] / menor[i][1]);
    cudaFree(datos);
    cudaFree(sale);
}
