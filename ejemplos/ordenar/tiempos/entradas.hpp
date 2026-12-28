#pragma once
#include <algorithm>
#include <cstdint>
#include <string>
#include <vector>

#ifndef TAMANO
#define TAMANO (1 << 20)
#endif
constexpr std::uint32_t N = TAMANO;

/** El mismo generador que usa el programa de Rust, para que los dos ordenen lo mismo. */
struct Azar {
    std::uint64_t estado = 88172645463325252;
    std::uint32_t operator()() {
        estado ^= estado << 13;
        estado ^= estado >> 7;
        estado ^= estado << 17;
        return static_cast<std::uint32_t>(estado >> 32);
    }
};

template <class Cada>
std::vector<std::uint32_t> llenar(Cada cada) {
    std::vector<std::uint32_t> v(N);
    Azar azar;
    for (std::uint32_t i = 0; i < N; ++i) v[i] = cada(i, azar);
    return v;
}

// region: entradas
struct Entrada {
    const char* nombre;
    std::vector<std::uint32_t> (*hacer)();
};

const Entrada ENTRADAS[] = {
    {"al azar", [] { return llenar([](std::uint32_t, Azar& azar) { return azar(); }); }},
    {"en orden", [] { return llenar([](std::uint32_t i, Azar&) { return i; }); }},
    {"al revés", [] { return llenar([](std::uint32_t i, Azar&) { return N - i; }); }},
    {"al revés, por parejas", [] { return llenar([](std::uint32_t i, Azar&) { return (N - i) / 2; }); }},
    {"dieciséis valores", [] { return llenar([](std::uint32_t, Azar& azar) { return azar() % 16; }); }},
    {"en orden, y mil sueltos",
     [] { return llenar([](std::uint32_t i, Azar& azar) { return azar() % 1024 == 0 ? azar() % N : i; }); }},
    {"dos mitades en orden", [] { return llenar([](std::uint32_t i, Azar&) { return i % (N / 2); }); }},
};
// endregion

/** El nombre con espacios detrás hasta 24 letras. Una vocal con tilde ocupa dos bytes y una sola columna. */
inline std::string en_columna(std::string nombre) {
    const auto letras = std::count_if(nombre.begin(), nombre.end(), [](char c) { return (c & 0xC0) != 0x80; });
    return nombre + std::string(static_cast<std::size_t>(24 - letras), ' ');
}
