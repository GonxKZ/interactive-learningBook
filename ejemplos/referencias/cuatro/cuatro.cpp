#include <cstdint>
#include <print>

std::uintptr_t numero(int* p) { return reinterpret_cast<std::uintptr_t>(p); }

int main() {
    int notas[2]{7, 20};

    int& referencia = notas[0];
    int* puntero = &notas[0];
    std::uintptr_t direccion = numero(puntero);

    referencia = referencia + 1;
    puntero = puntero + 1;
    direccion = direccion + 1;

    std::println("{} {}", notas[0], notas[1]);
    std::println("el puntero avanza {}", numero(puntero) - numero(notas));
    std::println("la dirección, {}", direccion - numero(notas));
}
