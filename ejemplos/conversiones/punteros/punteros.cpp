#include <cstdint>
#include <print>

struct Casco { int blindaje = 100; };
struct Motor { int combustible = 40; };
struct Nave : Casco, Motor {};

std::uintptr_t numero(void const* p) {
    return reinterpret_cast<std::uintptr_t>(p);
}

void sin_fallos() noexcept {}

int main() {
    Nave nave;
    Motor* motor = &nave;
    std::println("se ha movido {} bytes", numero(motor) - numero(&nave));
    std::println("son iguales: {}", motor == &nave);

    Nave* ninguna = nullptr;
    Motor* su_motor = ninguna;
    std::println("sigue siendo nulo: {}", su_motor == nullptr);

    void (*tarea)() = sin_fallos;
    if (tarea) tarea();
}
