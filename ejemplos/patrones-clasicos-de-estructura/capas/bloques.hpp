// Las capas virtuales, con un bloque en cada llamada.
#pragma once
#include <algorithm>
#include <array>
#include <cstdint>
#include <memory>
#include <span>

using Bloque = std::span<const std::uint8_t>;

// region: bloques
struct SalidaDeBloques {
    virtual ~SalidaDeBloques() = default;
    virtual void pon(Bloque bloque) = 0;  // de 4096 como mucho
};

struct CapaDeBloques : SalidaDeBloques {
    explicit CapaDeBloques(std::unique_ptr<SalidaDeBloques> s)
        : siguiente{std::move(s)} {}
    std::unique_ptr<SalidaDeBloques> siguiente;
};

struct ClaveDeBloques : CapaDeBloques {
    using CapaDeBloques::CapaDeBloques;
    void pon(Bloque bloque) override {
        for (std::size_t i = 0; i < bloque.size(); ++i)
            copia[i] = bloque[i] ^ 0x5a;
        siguiente->pon({copia.data(), bloque.size()});
    }
    std::array<std::uint8_t, 4096> copia{};
};
// endregion

struct SumaDeBloques : CapaDeBloques {
    using CapaDeBloques::CapaDeBloques;
    void pon(Bloque bloque) override {
        for (const std::uint8_t byte : bloque) suma = suma * 31 + byte;
        siguiente->pon(bloque);
    }
    std::uint32_t suma = 0;
};

struct CuentaDeBloques : CapaDeBloques {
    using CapaDeBloques::CapaDeBloques;
    void pon(Bloque bloque) override {
        cuenta += static_cast<std::uint32_t>(bloque.size());
        siguiente->pon(bloque);
    }
    std::uint32_t cuenta = 0;
};

struct MemoriaDeBloques : SalidaDeBloques {
    explicit MemoriaDeBloques(std::uint8_t* d) : donde{d} {}
    void pon(Bloque bloque) override {
        donde = std::ranges::copy(bloque, donde).out;
    }
    std::uint8_t* donde;
};
