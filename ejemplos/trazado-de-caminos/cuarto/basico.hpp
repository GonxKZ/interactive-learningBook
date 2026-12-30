#pragma once
#include <algorithm>
#include <bit>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <functional>
#include <numbers>
#include <thread>
#include <vector>

struct Vec {
    float x = 0, y = 0, z = 0;
};
inline Vec operator+(Vec a, Vec b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
inline Vec operator-(Vec a, Vec b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
inline Vec operator*(Vec a, Vec b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
inline Vec operator*(Vec a, float k) { return {a.x * k, a.y * k, a.z * k}; }
inline Vec operator-(Vec a) { return {-a.x, -a.y, -a.z}; }
inline float punto(Vec a, Vec b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline Vec cruz(Vec a, Vec b) {
    return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x};
}
inline float largo(Vec a) { return std::sqrt(punto(a, a)); }
inline Vec unidad(Vec a) { return a * (1 / largo(a)); }
inline float brillo(Vec c) { return 0.2126F * c.x + 0.7152F * c.y + 0.0722F * c.z; }

struct Azar {
    std::uint64_t estado;
    explicit Azar(std::uint64_t semilla) : estado(semilla * 2 + 1) {
        (*this)();
        (*this)();
    }
    float operator()() {  // entre 0 y 1, sin llegar a 1
        const std::uint64_t x = estado;
        estado = x * 6364136223846793005U + 1442695040888963407U;
        const auto mezcla = static_cast<std::uint32_t>(((x >> 18) ^ x) >> 27);
        const auto giro = static_cast<int>(x >> 59);
        return static_cast<float>(std::rotr(mezcla, giro) >> 8) * 0x1p-24F;
    }
};

inline Vec en_la_esfera(Azar& azar) {
    const float z = 1 - 2 * azar();
    const float r = std::sqrt(std::max(0.0F, 1 - z * z));
    const float giro = 2 * std::numbers::pi_v<float> * azar();
    return {r * std::cos(giro), r * std::sin(giro), z};
}

struct Imagen {
    int ancho = 72;
    int alto = 24;
    std::vector<Vec> puntos = std::vector<Vec>(static_cast<std::size_t>(ancho * alto));
    Vec& en(int x, int y) { return puntos[static_cast<std::size_t>(y * ancho + x)]; }
    const Vec& en(int x, int y) const { return puntos[static_cast<std::size_t>(y * ancho + x)]; }
};

inline void por_filas(int filas, const std::function<void(int)>& hacer) {
    const int hilos = 8;
    std::vector<std::jthread> equipo;
    for (int h = 0; h < hilos; ++h)
        equipo.emplace_back([=, &hacer] {
            for (int fila = h; fila < filas; fila += hilos) hacer(fila);
        });
}

// Cada punto de la imagen es una letra. Cuanta más tinta, más luz.
inline void ensenar(const Imagen& imagen, float exposicion) {
    constexpr const char* letras = " .:-=+*#%@";
    for (int y = 0; y < imagen.alto; ++y) {
        for (int x = 0; x < imagen.ancho; ++x) {
            const float luz = std::sqrt(std::max(0.0F, brillo(imagen.en(x, y)) * exposicion));
            std::putchar(letras[std::min(9, static_cast<int>(luz * 10))]);
        }
        std::putchar('\n');
    }
}

inline double error_medio(const Imagen& a, const Imagen& buena) {
    double suma = 0, total = 0;
    for (std::size_t i = 0; i < a.puntos.size(); ++i) {
        const double d = brillo(a.puntos[i]) - brillo(buena.puntos[i]);
        suma += d * d;
        total += brillo(buena.puntos[i]);
    }
    const double n = static_cast<double>(a.puntos.size());
    return 100 * std::sqrt(suma / n) / (total / n);
}
inline double luz_media(const Imagen& a) {
    double total = 0;
    for (Vec c : a.puntos) total += brillo(c);
    return total / static_cast<double>(a.puntos.size());
}
