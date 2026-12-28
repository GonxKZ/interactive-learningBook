// La ciudad de «Dibujar menos», con 40 000 objetos y diez millones de triángulos justos.
#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <vector>

struct Punto {
    float x, y, z;
};

struct Malla {
    std::vector<Punto> puntos;
    std::vector<unsigned> indices;
    int triangulos() const { return static_cast<int>(indices.size() / 3); }
};

inline std::uint32_t azar(std::uint32_t n) {
    n = (n ^ (n >> 16)) * 0x45d9f3bU;
    n = (n ^ (n >> 16)) * 0x45d9f3bU;
    return n ^ (n >> 16);
}

// Una rejilla de cuadros, cada uno partido en dos triángulos.
template <typename Sitio>
void rejilla(Malla& m, int ancho, int alto, Sitio sitio) {
    const auto base = static_cast<unsigned>(m.puntos.size());
    for (int j = 0; j <= alto; ++j)
        for (int i = 0; i <= ancho; ++i) m.puntos.push_back(sitio(i, j));
    const auto fila = static_cast<unsigned>(ancho + 1);
    for (int j = 0; j < alto; ++j)
        for (int i = 0; i < ancho; ++i) {
            const unsigned a = base + static_cast<unsigned>(j) * fila + static_cast<unsigned>(i);
            for (unsigned v : {a, a + 1, a + fila, a + 1, a + fila + 1, a + fila}) m.indices.push_back(v);
        }
}

// Un edificio de un metro por un metro por un metro: cuatro fachadas con relieve y el tejado.
inline Malla edificio(int ancho, int alto, int techoX, int techoZ, float relieve) {
    Malla m;
    for (int cara = 0; cara < 4; ++cara)
        rejilla(m, ancho, alto, [&](int i, int j) {
            const bool borde = i == 0 || j == 0 || i == ancho || j == alto;
            const auto n = static_cast<std::uint32_t>(i * 37 + j * 101 + cara);
            const float hueco = borde ? 0 : relieve * static_cast<float>(azar(n) % 100) / 100;
            const float u = static_cast<float>(i) / static_cast<float>(ancho) - 0.5F;
            const float v = static_cast<float>(j) / static_cast<float>(alto);
            const float f = 0.5F - hueco;
            const std::array<Punto, 4> lados{{{u, v, f}, {f, v, -u}, {-u, v, -f}, {-f, v, u}}};
            return lados[cara];
        });
    rejilla(m, techoX, techoZ, [&](int i, int j) {
        return Punto{static_cast<float>(i) / static_cast<float>(techoX) - 0.5F, 1,
                     static_cast<float>(j) / static_cast<float>(techoZ) - 0.5F};
    });
    return m;
}

// Un árbol, una farola o una papelera: un perfil que da la vuelta.
inline Malla mueble(int lados, int pisos) {
    Malla m;
    rejilla(m, lados, pisos, [&](int i, int j) {
        const float a = 6.2831853F * static_cast<float>(i % lados) / static_cast<float>(lados);
        const float v = static_cast<float>(j) / static_cast<float>(pisos);
        const float r = v < 0.3F ? 0.12F : 0.5F * std::sin(3.1415927F * (v - 0.1F) / 0.9F);
        return Punto{r * std::cos(a), v, r * std::sin(a)};
    });
    return m;
}

struct Objeto {
    Punto pie;    // el centro de la base
    Punto talla;  // ancho, alto y fondo, en metros
    int clase;    // 0 edificio, 1 mueble
};

constexpr float PASO = 60;  // de una manzana a la siguiente
constexpr float CALLE = 16;

// Con cincuenta manzanas de lado sale la de siempre.
inline std::vector<Objeto> levanta(int manzanas) {
    std::vector<Objeto> todo;
    for (int k = 0; k < manzanas * manzanas; ++k) {
        const float x = static_cast<float>(k % manzanas) * PASO, z = static_cast<float>(k / manzanas) * PASO;
        for (int e = 0; e < 4; ++e) {
            const float alto = 12.0F + static_cast<float>(azar(static_cast<std::uint32_t>(k * 16 + e)) % 40);
            const float a = 11 + 22 * static_cast<float>(e % 2), b = 11 + 22 * static_cast<float>(e / 2);
            todo.push_back({{x + a, 0, z + b}, {21, alto, 21}, 0});
        }
        for (int e = 0; e < 12; ++e) {  // tres en cada acera
            const float a = 8 + 14 * static_cast<float>(e % 3), b = PASO - CALLE + 2;
            const float grueso = 1 + static_cast<float>(azar(static_cast<std::uint32_t>(k * 16 + e + 4)) % 3);
            const std::array<Punto, 4> aceras{{{a, 0, -2}, {a, 0, b}, {-2, 0, a}, {b, 0, a}}};
            const Punto p = aceras[e / 3];
            todo.push_back({{x + p.x, 0, z + p.z}, {grueso, 2.5F + grueso, grueso}, 1});
        }
    }
    return todo;
}

struct Camara {
    Punto ojo;
    float rumbo, cabeceo;      // en radianes
    float campo = 0.8726646F;  // 50° en vertical
    int ancho = 640, alto = 360;
    float cerca = 0.25F, lejos = 5000;

    // La derecha, el arriba y el adelante de la cámara.
    std::array<Punto, 3> ejes() const {
        const float s = std::sin(rumbo), c = std::cos(rumbo), h = std::sin(cabeceo), k = std::cos(cabeceo);
        return {{{-s, 0, c}, {-h * c, k, -h * s}, {k * c, h, k * s}}};
    }
    float foco() const { return 1 / std::tan(campo / 2); }

    std::array<float, 16> matriz() const {  // por columnas, como la pide OpenGL
        const auto [d, u, f] = ejes();
        const float fy = foco(), fx = fy * static_cast<float>(alto) / static_cast<float>(ancho);
        const float p = (lejos + cerca) / (lejos - cerca), q = -2 * lejos * cerca / (lejos - cerca);
        const auto en = [this](Punto e) { return -(e.x * ojo.x + e.y * ojo.y + e.z * ojo.z); };
        return {fx * d.x, fy * u.x, p * f.x, f.x, fx * d.y,   fy * u.y,   p * f.y,       f.y,
                fx * d.z, fy * u.z, p * f.z, f.z, fx * en(d), fy * en(u), p * en(f) + q, en(f)};
    }
};

inline Camara en_la_calle() { return {.ojo = {1490, 1.7F, 1492}, .rumbo = 0.05F, .cabeceo = 0.05F}; }
