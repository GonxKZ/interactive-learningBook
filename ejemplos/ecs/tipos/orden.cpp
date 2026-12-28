// El número de un tipo depende de quién pregunte antes.
#include <print>

#include "contador.hpp"
#include "mundo.hpp"

int main(int argc, char**) {
    if (argc > 1) numero<Veneno>();  // hoy alguien ha preguntado antes por él
    const std::uint32_t vida = numero<Vida>(), veneno = numero<Veneno>();
    std::println("vida es el {} y veneno el {}", vida, veneno);
}
