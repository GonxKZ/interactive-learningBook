module;
#include <cmath>

export module fisica;

constexpr float GRAVEDAD = 9.8f;

export struct Particula {
    float x = 0, y = 0;
    float vx = 0, vy = 0;
};

export void avanza(Particula &p, float dt);

export float rapidez(const Particula &p) {
    return std::hypot(p.vx, p.vy);
}
