// Tres clases de partícula, cada una en su array, y punteros que dicen de qué clase es lo que señalan.
// Lo mismo se compila para la CPU y para la GPU.
#pragma once
#include <cstdint>

#ifdef __CUDACC__
#define AMBAS __host__ __device__
#else
#define AMBAS
#endif

struct Chispa {
    float x, y, vx, vy;
    AMBAS void mover(float dt) {
        vy = vy - 1.0F * dt;
        x = x + vx * dt, y = y + vy * dt;
    }
};
struct Humo {
    float x, y, vx, vy, volumen;
    AMBAS void mover(float dt) {
        vy = vy + 0.5F * dt;
        vx = vx * 0.9921875F, vy = vy * 0.9921875F;
        x = x + vx * dt, y = y + vy * dt;
        volumen = volumen * 1.0078125F;
    }
};
struct Metralla {
    float x, y, vx, vy, angulo, giro;
    AMBAS void mover(float dt) {
        vy = vy - 4.0F * dt;
        x = x + vx * dt, y = y + vy * dt;
        angulo = angulo + giro * dt;
    }
};

// region: puntero
class Particula {
public:
    Particula() = default;
    AMBAS explicit Particula(Chispa* p) : bits_{con(p, 1)} {}
    AMBAS explicit Particula(Humo* p) : bits_{con(p, 2)} {}
    AMBAS explicit Particula(Metralla* p) : bits_{con(p, 3)} {}

    AMBAS unsigned clase() const { return unsigned(bits_ >> 57); }

    template <class Hacer>
    AMBAS void como_es(Hacer hacer) const {
        switch (clase()) {
        case 1: return hacer(*sin_etiqueta<Chispa>());
        case 2: return hacer(*sin_etiqueta<Humo>());
        case 3: return hacer(*sin_etiqueta<Metralla>());
        }
    }

private:
    static constexpr std::uint64_t DIRECCION = (std::uint64_t{1} << 57) - 1;
    AMBAS static std::uint64_t con(void* p, std::uint64_t clase) {
        return reinterpret_cast<std::uint64_t>(p) | clase << 57;
    }
    template <class T>
    AMBAS T* sin_etiqueta() const {
        return reinterpret_cast<T*>(bits_ & DIRECCION);
    }
    std::uint64_t bits_ = 0;  // la dirección abajo, y la clase en los 7 de arriba
};
// endregion

struct Mueve {
    float dt;
    template <class T>
    AMBAS void operator()(T& p) const {
        p.mover(dt);
    }
};
