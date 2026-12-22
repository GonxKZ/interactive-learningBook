// Cómo se mueve cada clase de partícula: las reglas de ejemplos/particulas/con-clase/particulas.cpp, con
// los mismos números y las mismas cuentas. Aquí las partículas tienen además un brillo que solo sirve
// para dibujarlas: vale 1 al dar en una pared y se va apagando.
#pragma once

#include <cmath>
#include <cstdint>

enum class Clase : std::uint8_t { chispa, humo, metralla, brasa };

struct Regla {
    float gravedad;       // hacia abajo; con un valor negativo, sube
    float arrastre;       // por cuánto se multiplica la velocidad en cada paso
    float restitucion;    // qué parte de la velocidad conserva al dar en una pared
    float escala_fuerza;  // por cuánto se multiplica lo que la empujan sus vecinas
};

inline constexpr Regla REGLAS[] = {
    {1.0f, 1.0f, 1.0f, 1.0f},                // chispa: la partícula del modelo
    {-0.5f, 127.0f / 128.0f, 0.5f, 1.0f},    // humo
    {4.0f, 1.0f, 0.75f, 0.25f},              // metralla
    {0.25f, 255.0f / 256.0f, 0.875f, 0.5f},  // brasa
};

constexpr Regla regla_de(Clase clase) { return REGLAS[static_cast<int>(clase)]; }

inline constexpr float DT = 1.0f / 128.0f;
inline constexpr float APAGADO = 127.0f / 128.0f;

inline float lado_de_caja(int cuantas) { return std::sqrt(static_cast<float>(cuantas) / 4.0f); }

// region: rebotar
inline bool rebotar(float &x, float &v, float lado, float restitucion) {
    bool rebota = false;
    if (x < 0.0f) {
        x = -x;
        v = -v;
        rebota = true;
    }
    if (x > lado) {
        x = (lado + lado) - x;
        v = -v;
        rebota = true;
    }
    if (rebota) v = v * restitucion;
    return rebota;
}
// endregion

// region: integrar
inline void integrar(float &x, float &y, float &vx, float &vy, float fx, float fy, float &brillo,
                     float lado, const Regla &r) {
    vx = vx + (fx * r.escala_fuerza) * DT;
    vy = vy + (fy * r.escala_fuerza - r.gravedad) * DT;
    if (r.arrastre != 1.0f) {
        vx = vx * r.arrastre;
        vy = vy * r.arrastre;
    }
    x = x + vx * DT;
    y = y + vy * DT;
    const bool en_x = rebotar(x, vx, lado, r.restitucion);
    const bool en_y = rebotar(y, vy, lado, r.restitucion);
    brillo = en_x || en_y ? 1.0f : brillo * APAGADO;
}
// endregion
