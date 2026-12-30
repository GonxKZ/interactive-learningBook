#pragma once
#include <atomic>

inline std::atomic<long> vivas = 0;

// region: tarifas
struct Tarifas {
    long cafe, tostada, desayuno;

    explicit Tarifas(long subida)
        : cafe(130 + subida % 50), tostada(170 + subida % 30),
          desayuno(cafe + tostada) {
        vivas.fetch_add(1, std::memory_order::relaxed);
    }
    ~Tarifas() { vivas.fetch_sub(1, std::memory_order::relaxed); }
};
// endregion

using enum std::memory_order;
constexpr int max_hilos = 8;
