// Las fotos de una noche. Son inventadas: un fondo, un ruido y unas cuantas estrellas, siempre las mismas.
#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <vector>

struct Azar {
    std::uint32_t estado;
    std::uint32_t operator()() {
        estado += 0x6D2B79F5u;
        std::uint32_t t = (estado ^ (estado >> 15)) * (estado | 1u);
        t ^= t + (t ^ (t >> 7)) * (t | 61u);
        return t ^ (t >> 14);
    }
};

// region: foto
constexpr int ANCHO = 640;
constexpr int ALTO = 480;

struct Foto {
    std::vector<float> luz = std::vector<float>(ANCHO * ALTO);
    float& en(int x, int y) { return luz[y * ANCHO + x]; }
    float en(int x, int y) const { return luz[y * ANCHO + x]; }
};
// endregion

// La cuarta mira a la Vía Láctea.
constexpr int FOTOS = 8;
constexpr int ESTRELLAS[FOTOS] = {40, 55, 30, 900, 70, 45, 25, 60};

// Lo que da la cámara: lo que mide cada punto a oscuras, más el ruido, más las estrellas.
struct Camara {
    Foto oscura;

    Camara() {
        Azar azar{7};
        for (float& p : oscura.luz) p = 90.0f + azar() % 21;
    }

    Foto foto(int cual) const {
        Azar azar{1000u + cual};
        Foto f = oscura;
        for (float& p : f.luz) p += (azar() % 64) * 0.25f;
        for (int e = 0; e < ESTRELLAS[cual]; ++e) {
            int cx = 4 + azar() % (ANCHO - 8), cy = 4 + azar() % (ALTO - 8);
            float brillo = 60.0f + azar() % 400;
            for (int y = -3; y <= 3; ++y)
                for (int x = -3; x <= 3; ++x) f.en(cx + x, cy + y) += brillo / (1.0f + x * x + y * y);
        }
        return f;
    }
};

struct Punto {
    int x, y;
    bool operator==(const Punto&) const = default;
};
