// La partida se guarda byte a byte a través de unas capas.
#pragma once
#include <cstdint>
#include <memory>

// region: salida
struct Salida {
    virtual ~Salida() = default;
    virtual void pon(std::uint8_t byte) = 0;
};

struct EnMemoria : Salida {
    explicit EnMemoria(std::uint8_t* d) : donde{d} {}
    void pon(std::uint8_t byte) override { *donde++ = byte; }
    std::uint8_t* donde;
};
// endregion

// region: capas
struct Capa : Salida {
    explicit Capa(std::unique_ptr<Salida> s) : siguiente{std::move(s)} {}
    std::unique_ptr<Salida> siguiente;
};

struct ConClave : Capa {
    using Capa::Capa;
    void pon(std::uint8_t byte) override { siguiente->pon(byte ^ 0x5a); }
};

struct ConSuma : Capa {
    using Capa::Capa;
    void pon(std::uint8_t byte) override {
        suma = suma * 31 + byte;
        siguiente->pon(byte);
    }
    std::uint32_t suma = 0;
};

struct ConCuenta : Capa {
    using Capa::Capa;
    void pon(std::uint8_t byte) override {
        ++cuenta;
        siguiente->pon(byte);
    }
    std::uint32_t cuenta = 0;
};
// endregion
