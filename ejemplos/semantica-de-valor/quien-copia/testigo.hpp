#pragma once
#include <print>

// region: testigo
// Escribe qué función especial se está ejecutando.
struct Testigo {
    Testigo() { std::println("    constructor por defecto"); }
    ~Testigo() { std::println("    destructor"); }
    Testigo(const Testigo&) { std::println("    constructor de copia"); }
    Testigo(Testigo&&) noexcept { std::println("    constructor de movimiento"); }
    Testigo& operator=(const Testigo&) {
        std::println("    asignación de copia");
        return *this;
    }
    Testigo& operator=(Testigo&&) noexcept {
        std::println("    asignación de movimiento");
        return *this;
    }
};
// endregion
