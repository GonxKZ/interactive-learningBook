#pragma once
#include <array>
#include <atomic>

// region: tarifas
struct Tarifas {
    std::array<long, 512> precios;  // La carta entera, 4 KiB.

    explicit Tarifas(long subida) {
        for (long& p : precios) p = 130 + subida % 50;
    }
};
// endregion

using enum std::memory_order;
constexpr int max_hilos = 8;
