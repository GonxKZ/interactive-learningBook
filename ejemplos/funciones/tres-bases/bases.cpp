#include <array>
#include <bit>
#include <cstdint>
#include <print>

struct Pieza {
    virtual ~Pieza() = default;
    void girar() {}
};

struct Sonido {
    int volumen = 0;
    void sonar() {}
};

struct Luz {
    double brillo = 0;
    void lucir() {}
};

struct Enemigo : Pieza, Sonido, Luz {};

void mirar(const char* cual, void (Enemigo::*metodo)()) {
    auto palabras = std::bit_cast<std::array<std::int64_t, 2>>(metodo);
    std::println("{} {}", cual, palabras[1]);
}

int main() {
    mirar("girar", &Enemigo::girar);
    mirar("sonar", &Enemigo::sonar);
    mirar("lucir", &Enemigo::lucir);
}
