#pragma once
#include <print>

struct Maleta {
    Maleta() = default;
    Maleta(Maleta const&) { std::print("copiada "); }
    Maleta(Maleta&&) noexcept { std::print("movida "); }
};

inline void facturar(Maleta) { std::println("facturada"); }
