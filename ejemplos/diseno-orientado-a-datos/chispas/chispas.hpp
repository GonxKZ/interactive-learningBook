// Las chispas de una batalla, guardadas de varias maneras. Todas hacen las
// mismas cuentas con los mismos números.
#pragma once
#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <memory>
#include <random>
#include <span>
#include <string>
#include <utility>
#include <vector>

constexpr float DT = 1.0F / 64, GRAVEDAD = -10;

struct Textura;
struct Sonido;

// Con qué nace una chispa.
struct Nace {
    float x, y, vx, vy;
    bool activa;
};

// region: objeto
class Chispa {
public:
    explicit Chispa(const Nace& n)
        : activa_{n.activa}, x_{n.x}, y_{n.y}, vx_{n.vx}, vy_{n.vy} {}
    virtual ~Chispa() = default;
    virtual void avanza(float dt) {
        if (!activa_) return;
        x_ += vx_ * dt;
        y_ += vy_ * dt;
        vy_ += GRAVEDAD * dt;
        edad_ += dt;
    }

private:
    std::string nombre_ = "chispa";
    bool activa_;
    float x_, y_;
    const Textura* textura_ = nullptr;
    float color_[4]{1, 0.5F, 0.1F, 1};
    float vx_, vy_;
    const Sonido* al_chocar_ = nullptr;
    float tamano_ = 1, giro_ = 0, edad_ = 0, dura_ = 2;

    friend struct PorDentro;  // para los programas que la miden
};
// endregion

// Para comparar con las demás maneras, y para saber en qué byte cae todo.
struct PorDentro {
    static std::array<float, 5> ahora(const Chispa& c) {
        return {c.x_, c.y_, c.vx_, c.vy_, c.edad_};
    }
    static void donde_estan(const Chispa& c, auto&& dilo) {
        const auto uno = [&](const char* que, const auto& campo, int cuantos) {
            const auto byte = reinterpret_cast<const char*>(&campo) -
                              reinterpret_cast<const char*>(&c);
            dilo(que, byte, cuantos * sizeof campo);
        };
        uno("nombre", c.nombre_, 1);
        uno("activa", c.activa_, 1);
        uno("x, y", c.x_, 2);
        uno("textura", c.textura_, 1);
        uno("color", c.color_, 1);
        uno("vx, vy", c.vx_, 2);
        uno("al chocar", c.al_chocar_, 1);
        uno("tamaño, giro", c.tamano_, 2);
        uno("edad", c.edad_, 1);
        uno("dura", c.dura_, 1);
    }
};

// region: justa
struct Justa {
    float x, y, vx, vy, edad;
};

void avanza(std::span<Justa> chispas, float dt) {
    for (Justa& c : chispas) {
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vy += GRAVEDAD * dt;
        c.edad += dt;
    }
}
// endregion

// Cinco columnas, con la misma cuenta.
struct Columnas {
    std::vector<float> x, y, vx, vy, edad;
};

void avanza(Columnas& c, float dt) {
    for (std::size_t i = 0; i < c.x.size(); ++i) {
        c.x[i] += c.vx[i] * dt;
        c.y[i] += c.vy[i] * dt;
        c.vy[i] += GRAVEDAD * dt;
        c.edad[i] += dt;
    }
}

// region: delante
// Las activas van delante. Lo que hay detrás de `activas` está libre.
struct Reserva {
    std::vector<Justa> chispas;
    std::size_t activas = 0;

    void enciende(const Justa& nueva) { chispas[activas++] = nueva; }
    void apaga(std::size_t i) { chispas[i] = chispas[--activas]; }
    std::span<Justa> vivas() { return std::span{chispas}.first(activas); }
};
// endregion

std::vector<Nace> nacen(std::size_t cuantas, int una_de_cada) {
    std::mt19937 azar{2014};
    const auto de = [&](float a, float b) {
        return a + (b - a) * float(azar() % 4096) / 4096;
    };
    std::vector<Nace> r;
    r.reserve(cuantas);
    for (std::size_t i = 0; i < cuantas; ++i) {
        const float x = de(0, 1000), y = de(0, 100);
        const float vx = de(-20, 20), vy = de(0, 30);
        r.push_back({x, y, vx, vy, azar() % unsigned(una_de_cada) == 0});
    }
    return r;
}
