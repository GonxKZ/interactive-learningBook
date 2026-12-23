#pragma once
#include <array>
#include <cstddef>
#include <cstdint>
#include <memory>

// region: chispa
struct Viva {
    float x, y, vx, vy;
    std::uint32_t color;
};
struct Chispa {
    int queda = 0;  // fotogramas de vida; con 0 está muerta
    union {
        Viva viva;
        std::uint32_t siguiente;  // si está muerta, cuál es la próxima muerta
    };
    Chispa() : siguiente{0} {}
};
// endregion

// region: reserva
template <std::uint32_t CUANTAS>
class Reserva {
public:
    Reserva() {
        for (std::uint32_t i = 0; i < CUANTAS; ++i) chispas_[i].siguiente = i + 1;
    }
    Chispa* enciende(const Viva& como, int queda) {
        if (libre_ == CUANTAS) return nullptr;  // no queda ninguna muerta
        Chispa& nueva = chispas_[libre_];
        libre_ = nueva.siguiente;
        std::construct_at(&nueva.viva, como);
        nueva.queda = queda;
        return &nueva;
    }
    void apaga(Chispa& c) {
        c.queda = 0;
        std::construct_at(&c.siguiente, libre_);
        libre_ = std::uint32_t(&c - chispas_.data());
    }
    std::array<Chispa, CUANTAS>& todas() { return chispas_; }

private:
    std::array<Chispa, CUANTAS> chispas_;
    std::uint32_t libre_ = 0;  // la primera de la lista
};
// endregion

// region: avanza
template <std::uint32_t N>
void avanza(Reserva<N>& r) {
    for (Chispa& c : r.todas()) {
        if (c.queda == 0) continue;
        c.viva.x += c.viva.vx;
        c.viva.y += c.viva.vy;
        if (c.queda > 1)
            --c.queda;
        else
            r.apaga(c);
    }
}
// endregion

// region: buscando
template <std::size_t CUANTAS>
struct Buscando {  // sin lista: se mira una por una hasta dar con una muerta
    std::array<Chispa, CUANTAS> chispas;
    long miradas = 0;

    Chispa* enciende(const Viva& como, int queda) {
        for (Chispa& c : chispas) {
            ++miradas;
            if (c.queda > 0) continue;
            std::construct_at(&c.viva, como);
            c.queda = queda;
            return &c;
        }
        return nullptr;
    }
};
// endregion

// region: con-puntero
struct ConPuntero {  // la misma, con una dirección en lugar de un número
    int queda = 0;
    union {
        Viva viva;
        ConPuntero* siguiente;
    };
};
// endregion
