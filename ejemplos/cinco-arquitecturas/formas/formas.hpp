// Las cinco maneras de guardar la pecera, reducidas a crear y mover. Las
// completas, con vecinas, son las de `cinco-arquitecturas/pecera`.
#pragma once
#include <algorithm>
#include <array>
#include <cstdint>
#include <memory>
#include <random>
#include <variant>
#include <vector>

#include "mueve.hpp"

// region: objetos
struct Particula : Datos {
    explicit Particula(const Datos& d) : Datos{d} {}
    virtual ~Particula() = default;
    virtual void actualizar(float lado) = 0;
};
struct Humo final : Particula {
    using Particula::Particula;
    std::array<float, 2> volumen{};  // lo que hace falta para pintarlo
    void actualizar(float lado) override { integrar(*this, lado, HUMO); }
};
// endregion
struct Chispa final : Particula {
    using Particula::Particula;
    std::array<float, 1> estela{};
    void actualizar(float lado) override { integrar(*this, lado, CHISPA); }
};
struct Metralla final : Particula {
    using Particula::Particula;
    std::array<float, 4> forma{};
    void actualizar(float lado) override { integrar(*this, lado, METRALLA); }
};
// region: objetos-mueve
struct Objetos {
    std::vector<std::unique_ptr<Particula>> todas;

    void fotograma(float lado) {
        for (auto& p : todas) p->actualizar(lado);
    }
};
// endregion
void pon(Objetos& p, const Datos& d, int clase) {
    switch (clase) {
    case 0: p.todas.push_back(std::make_unique<Chispa>(d)); break;
    case 1: p.todas.push_back(std::make_unique<Humo>(d)); break;
    default: p.todas.push_back(std::make_unique<Metralla>(d));
    }
}
void mira(const Objetos& p, auto ve) {
    for (const auto& u : p.todas) ve(u->id, u->x, u->y, u->vx, u->vy);
}
struct Barajados : Objetos {};  // sin moverlos, y los punteros en otro orden

// region: tabla
struct ConClase : Datos {
    std::uint8_t clase;  // 0, 1 o 2
    union {
        float estela, volumen[2], forma[4];
    };
};
template <Regla R>
void mover(ConClase& p, float lado) { integrar(p, lado, R); }

struct Tabla {
    static constexpr void (*COMO[])(ConClase&, float){
        mover<CHISPA>, mover<HUMO>, mover<METRALLA>};
    std::vector<ConClase> todas;

    void fotograma(float lado) {
        for (ConClase& p : todas) COMO[p.clase](p, lado);
    }
};
// endregion
void pon(Tabla& p, const Datos& d, int clase) {
    p.todas.push_back({d, std::uint8_t(clase), {}});
}
void mira(const Tabla& p, auto ve) {
    for (const auto& una : p.todas) ve(una.id, una.x, una.y, una.vx, una.vy);
}

// region: variantes
template <Regla R, int PROPIOS>
struct Una : Datos {
    std::array<float, PROPIOS> propio{};
    void actualizar(float lado) { integrar(*this, lado, R); }
};
struct Variantes {
    using Cualquiera =
        std::variant<Una<CHISPA, 1>, Una<HUMO, 2>, Una<METRALLA, 4>>;
    std::vector<Cualquiera> todas;

    void fotograma(float lado) {
        for (Cualquiera& p : todas)
            std::visit([=](auto& una) { una.actualizar(lado); }, p);
    }
};
// endregion
void pon(Variantes& p, const Datos& d, int clase) {
    switch (clase) {
    case 0: p.todas.push_back(Una<CHISPA, 1>{d}); break;
    case 1: p.todas.push_back(Una<HUMO, 2>{d}); break;
    default: p.todas.push_back(Una<METRALLA, 4>{d});
    }
}
void mira(const Variantes& p, auto ve) {
    for (const auto& una : p.todas)
        std::visit([&](const Datos& d) { ve(d.id, d.x, d.y, d.vx, d.vy); }, una);
}

// region: campos
struct Arrays {
    std::vector<std::uint32_t> id;
    std::vector<float> x, y, vx, vy, fx, fy, brillo;
};
template <Regla R>
void mueve_todas(Arrays& a, float lado) {
    for (std::size_t i = 0; i < a.x.size(); ++i)
        integrar(a.x[i], a.y[i], a.vx[i], a.vy[i], a.fx[i], a.fy[i],
                 a.brillo[i], lado, R);
}
struct Campos {
    Arrays chispas, humos, metrallas;

    void fotograma(float lado) {
        mueve_todas<CHISPA>(chispas, lado);
        mueve_todas<HUMO>(humos, lado);
        mueve_todas<METRALLA>(metrallas, lado);
    }
};
// endregion
void pon(Campos& p, const Datos& d, int clase) {
    Arrays& a = clase == 0 ? p.chispas : clase == 1 ? p.humos : p.metrallas;
    a.id.push_back(d.id);
    a.x.push_back(d.x), a.y.push_back(d.y);
    a.vx.push_back(d.vx), a.vy.push_back(d.vy);
    a.fx.push_back(d.fx), a.fy.push_back(d.fy);
    a.brillo.push_back(d.brillo);
}
void mira(const Campos& p, auto ve) {
    for (const Arrays* a : {&p.chispas, &p.humos, &p.metrallas})
        for (std::size_t i = 0; i < a->x.size(); ++i)
            ve(a->id[i], a->x[i], a->y[i], a->vx[i], a->vy[i]);
}

// region: componentes
struct Par { float x, y; };

struct Tablas {  // una por cada grupo de entidades que tienen lo mismo
    std::vector<std::uint32_t> entidad;
    std::vector<Par> posicion, velocidad, empuje;
    std::vector<float> brillo, peso, rebote;
    std::vector<float> freno;  // vacía si a estas no las frena el aire
};
// endregion

// region: sistemas
void caer(Tablas& t) {
    for (std::size_t i = 0; i < t.velocidad.size(); ++i) {
        t.velocidad[i].x += t.empuje[i].x * DT;
        t.velocidad[i].y += (t.empuje[i].y - t.peso[i]) * DT;
    }
}
void frenar(Tablas& t) {
    for (std::size_t i = 0; i < t.freno.size(); ++i) {
        t.velocidad[i].x *= t.freno[i];
        t.velocidad[i].y *= t.freno[i];
    }
}
// endregion
void avanzar(Tablas& t) {
    for (std::size_t i = 0; i < t.posicion.size(); ++i) {
        t.posicion[i].x += t.velocidad[i].x * DT;
        t.posicion[i].y += t.velocidad[i].y * DT;
    }
}
void rebotar(Tablas& t, float lado) {
    for (std::size_t i = 0; i < t.posicion.size(); ++i) {
        auto& [x, y] = t.posicion[i];
        const bool en_x = rebotar(x, t.velocidad[i].x, lado, t.rebote[i]);
        const bool en_y = rebotar(y, t.velocidad[i].y, lado, t.rebote[i]);
        t.brillo[i] = en_x || en_y ? 1.0F : t.brillo[i] * (127.0F / 128.0F);
    }
}
// region: ecs
struct Ecs {
    std::array<Tablas, 3> tablas;

    void fotograma(float lado) {
        for (Tablas& t : tablas) caer(t);
        for (Tablas& t : tablas) frenar(t);
        for (Tablas& t : tablas) avanzar(t);
        for (Tablas& t : tablas) rebotar(t, lado);
    }
};
// endregion
void pon(Ecs& p, const Datos& d, int clase) {
    constexpr std::array REGLAS{CHISPA, HUMO, METRALLA};
    const Regla r = REGLAS[std::size_t(clase)];
    Tablas& t = p.tablas[std::size_t(clase)];
    t.entidad.push_back(d.id);
    t.posicion.push_back({d.x, d.y}), t.velocidad.push_back({d.vx, d.vy});
    t.empuje.push_back({d.fx, d.fy}), t.brillo.push_back(d.brillo);
    t.peso.push_back(r.gravedad), t.rebote.push_back(r.restitucion);
    if (r.arrastre != 1) t.freno.push_back(r.arrastre);
}
void mira(const Ecs& p, auto ve) {
    for (const Tablas& t : p.tablas)
        for (std::size_t i = 0; i < t.posicion.size(); ++i)
            ve(t.entidad[i], t.posicion[i].x, t.posicion[i].y,
               t.velocidad[i].x, t.velocidad[i].y);
}

// Las mismas partículas para todas, a partir de la semilla. Las clases van por
// turnos o, como en una pecera de verdad, según vayan saliendo.
template <typename Programa>
Programa llena(std::uint32_t cuantas, float lado, bool por_turnos = false) {
    Programa p;
    std::mt19937 azar{2026}, dado{3};
    const auto numero = [&] { return float(azar() >> 8) / 16777216.0F; };
    for (std::uint32_t id = 0; id < cuantas; ++id) {
        Datos d{.id = id, .x = 0, .y = 0, .vx = 0, .vy = 0};
        d.x = numero() * lado, d.y = numero() * lado;
        d.vx = numero() - 0.5F, d.vy = numero() - 0.5F;
        pon(p, d, int((por_turnos ? id : dado()) % 3));
    }
    if constexpr (std::is_same_v<Programa, Barajados>)
        std::ranges::shuffle(p.todas, std::mt19937{2026});
    return p;
}
