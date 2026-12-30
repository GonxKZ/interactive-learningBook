// Cómo se mueve cada clase de partícula, con las cuentas de la pecera y sin
// buscar a las vecinas: lo que empujan llega ya calculado.
#pragma once
#include <cstdint>

// region: reglas
struct Regla {
    float gravedad, arrastre, restitucion;
};
inline constexpr Regla CHISPA{1.0F, 1.0F, 1.0F};
inline constexpr Regla HUMO{-0.5F, 127.0F / 128.0F, 0.5F};
inline constexpr Regla METRALLA{4.0F, 1.0F, 0.75F};

struct Datos {
    std::uint32_t id;
    float x, y, vx, vy;
    float fx = 0, fy = 0;  // lo que la empujan sus vecinas
    float brillo = 1;
    std::uint32_t color = 0, edad = 0;
};
// endregion

inline constexpr float DT = 1.0F / 128.0F;

inline bool rebotar(float& x, float& v, float lado, float restitucion) {
    bool rebota = false;
    if (x < 0) x = -x, v = -v, rebota = true;
    if (x > lado) x = (lado + lado) - x, v = -v, rebota = true;
    if (rebota) v *= restitucion;
    return rebota;
}

// region: integrar
inline void integrar(float& x, float& y, float& vx, float& vy, float fx,
                     float fy, float& brillo, float lado, Regla r) {
    vx = vx + fx * DT;
    vy = vy + (fy - r.gravedad) * DT;
    if (r.arrastre != 1) vx *= r.arrastre, vy *= r.arrastre;
    x += vx * DT;
    y += vy * DT;
    const bool en_x = rebotar(x, vx, lado, r.restitucion);
    const bool en_y = rebotar(y, vy, lado, r.restitucion);
    brillo = en_x || en_y ? 1.0F : brillo * (127.0F / 128.0F);
}
// endregion
inline void integrar(Datos& d, float lado, Regla r) {
    integrar(d.x, d.y, d.vx, d.vy, d.fx, d.fy, d.brillo, lado, r);
}
