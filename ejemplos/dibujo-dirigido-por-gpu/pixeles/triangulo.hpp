// Pintar un triángulo sin tarjeta gráfica, con enteros para que salga
// lo mismo en la CPU y en la GPU.
#pragma once
#include <cstdint>

#ifndef __CUDACC__
#pragma GCC diagnostic ignored "-Wunknown-pragmas"
#define __host__
#define __device__
#endif

constexpr int UNO = 256;  // un píxel, en las unidades de los vértices

struct Vertice {
    int x, y;      // en la pantalla, en 1/256 de píxel
    std::int64_t z;  // 30 bits, y más grande cuanto más cerca
};

// Positivo si p está a la izquierda de ir de a hasta b.
__host__ __device__ inline std::int64_t lado(const Vertice& a, const Vertice& b, int x, int y) {
    return static_cast<std::int64_t>(b.x - a.x) * (y - a.y) - static_cast<std::int64_t>(b.y - a.y) * (x - a.x);
}
__host__ __device__ inline int menor(int a, int b, int c) {
    const int m = a < b ? a : b;
    return m < c ? m : c;
}
__host__ __device__ inline int mayor(int a, int b, int c) { return -menor(-a, -b, -c); }

// region: recorre
// Mira los píxeles del rectángulo que lo rodea, uno a uno.
#pragma nv_exec_check_disable
template <typename Escribe>
__host__ __device__ void recorre(const Vertice& a, const Vertice& b,
                                 const Vertice& c, Escribe escribe) {
    const std::int64_t area = lado(a, b, c.x, c.y);
    if (area <= 0) return;  // da la espalda, o es una raya
    for (int y = menor(a.y, b.y, c.y) / UNO; y <= mayor(a.y, b.y, c.y) / UNO; ++y)
        for (int x = menor(a.x, b.x, c.x) / UNO; x <= mayor(a.x, b.x, c.x) / UNO; ++x) {
            const int px = x * UNO + UNO / 2, py = y * UNO + UNO / 2;
            const std::int64_t pa = lado(b, c, px, py);
            const std::int64_t pb = lado(c, a, px, py);
            const std::int64_t pc = lado(a, b, px, py);
            if (pa < 0 || pb < 0 || pc < 0) continue;  // el centro cae fuera
            escribe(x, y, (pa * a.z + pb * b.z + pc * c.z) / area);
        }
}
// endregion
