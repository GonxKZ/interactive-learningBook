#include <cstdio>

struct Punto {
    int x, y;
    constexpr Punto(int a, int b) : x{a}, y{b} {}
};

struct Aviso {
    int veces = 0;
    ~Aviso() { std::puts("adiós"); }
};

constexpr Punto centro{3, 4};
constexpr Aviso aviso;
