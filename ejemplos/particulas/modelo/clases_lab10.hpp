// Cabecera compartible para la extensión de clases del laboratorio 10 (`cinco-arquitecturas`).
//
// Se apoya sobre el modelo base «P» sin alterarlo: con todas las partículas en clase `chispa`
// y fuerzas activas, las operaciones son idénticas bit a bit a `modelo/particulas.c` y a
// `src/domain/particulas/modelo.ts`. Compilar siempre con `-ffp-contract=off`.
#pragma once

#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <vector>

namespace particulas_lab10 {

inline constexpr float DENSIDAD = 4.0f;
inline constexpr float RIGIDEZ = 64.0f;
inline constexpr float GRAVEDAD_BASE = 1.0f;
inline constexpr float DT = 1.0f / 128.0f;

enum class Clase : uint8_t {
    chispa = 0,
    humo = 1,
    metralla = 2,
    brasa = 3,
};

struct ReglaDeClase {
    float gravedad;
    float arrastre;
    float restitucion;
    float escala_fuerza;
};

// Constantes diádicas exactas en binario32, idénticas a `REGLAS_DE_CLASE` en `clases.ts`.
inline constexpr ReglaDeClase regla_de(Clase c) noexcept {
    switch (c) {
        case Clase::chispa:   return {1.0f,  1.0f,            1.0f,   1.0f};
        case Clase::humo:     return {-0.5f, 127.0f / 128.0f, 0.5f,   1.0f};
        case Clase::metralla: return {4.0f,  1.0f,            0.75f,  0.25f};
        case Clase::brasa:    return {0.25f, 255.0f / 256.0f, 0.875f, 0.5f};
    }
    return {1.0f, 1.0f, 1.0f, 1.0f};
}

// Campo frío que solo usa el dibujo o la inspección; el paso físico nunca lo lee.
struct DatosFrios {
    uint32_t color;
    uint32_t edad;
    uint32_t relleno[8];
};

inline uint32_t mulberry32(uint32_t& estado) noexcept {
    uint32_t z = (estado += 0x6D2B79F5u);
    z = (z ^ (z >> 15)) * (z | 1u);
    z ^= z + (z ^ (z >> 7)) * (z | 61u);
    return z ^ (z >> 14);
}

inline float uniforme(uint32_t& estado) noexcept {
    return static_cast<float>(mulberry32(estado) >> 8) / 16777216.0f;
}

inline float lado_de_caja(int cuantas) noexcept {
    return std::sqrt(static_cast<float>(cuantas) / DENSIDAD);
}

inline bool rebotar(float& x, float& v, float lado, float restitucion) noexcept {
    bool reboto = false;
    if (x < 0.0f) {
        x = -x;
        v = (restitucion == 1.0f) ? -v : (-v) * restitucion;
        reboto = true;
    }
    if (x > lado) {
        x = (lado + lado) - x;
        v = (restitucion == 1.0f) ? -v : (-v) * restitucion;
        reboto = true;
    }
    return reboto;
}

inline void integrar_con_clase(
    float& x,
    float& y,
    float& vx,
    float& vy,
    float& brillo,
    float fx,
    float fy,
    float lado,
    const ReglaDeClase& r
) noexcept {
    float fx_ef = (r.escala_fuerza == 1.0f) ? fx : fx * r.escala_fuerza;
    float fy_ef = (r.escala_fuerza == 1.0f) ? fy : fy * r.escala_fuerza;
    vx = vx + fx_ef * DT;
    vy = vy + (fy_ef - r.gravedad) * DT;
    if (r.arrastre != 1.0f) {
        vx = vx * r.arrastre;
        vy = vy * r.arrastre;
    }
    x = x + vx * DT;
    y = y + vy * DT;
    bool rx = rebotar(x, vx, lado, r.restitucion);
    bool ry = rebotar(y, vy, lado, r.restitucion);
    brillo = (rx || ry) ? 1.0f : brillo * (127.0f / 128.0f);
}

inline uint32_t bits_f32(float f) noexcept {
    uint32_t b = 0;
    std::memcpy(&b, &f, sizeof b);
    return b;
}

inline void volcar_linea(uint32_t id, float x, float y, float vx, float vy) {
    std::printf("%u %08x %08x %08x %08x\n", id, bits_f32(x), bits_f32(y), bits_f32(vx), bits_f32(vy));
}

}  // namespace particulas_lab10
