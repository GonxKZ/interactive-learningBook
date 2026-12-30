#include <array>
#include <bit>
#include <cstdint>
#include <print>

struct Pieza {
    virtual ~Pieza() = default;
    virtual void pintar() {}
    virtual void mover() {}
    void girar() {}
};

struct Sonido {
    int volumen = 0;
    void sonar() {}
};

struct Enemigo : Pieza, Sonido {};

void mirar(const char* cual, void (Enemigo::*metodo)()) {
    auto [ptr, adj] = std::bit_cast<std::array<std::int64_t, 2>>(metodo);
    if (ptr > 4096)
        std::println("{:<8} ptr = dirección  adj = {}", cual, adj);
    else
        std::println("{:<8} ptr = {:<9}  adj = {}", cual, ptr, adj);
}

int main() {
    mirar("girar", &Enemigo::girar);
    mirar("pintar", &Enemigo::pintar);
    mirar("mover", &Enemigo::mover);
    mirar("sonar", &Enemigo::sonar);
}
