#include <chrono>
#include <cmath>
#include <print>

#include "formas.hpp"

// El mejor de sesenta intentos, en nanosegundos por partícula.
template <typename Programa>
double tarda(std::uint32_t cuantas, bool por_turnos = false) {
    const float lado = std::sqrt(float(cuantas) / 4);
    Programa p = llena<Programa>(cuantas, lado, por_turnos);
    using Reloj = std::chrono::steady_clock;
    double mejor = 1e30;
    const std::uint32_t seguidos = std::max(1U, 200'000 / cuantas);
    for (int vez = 0; vez < 60; ++vez) {
        const auto empieza = Reloj::now();
        for (std::uint32_t k = 0; k < seguidos; ++k) p.fotograma(lado);
        const std::chrono::duration<double, std::nano> pasa =
            Reloj::now() - empieza;
        mejor = std::min(mejor, pasa.count() / seguidos / cuantas);
    }
    return mejor;
}

template <typename Programa>
void fila(const char* nombre, bool turnos) {
    std::print("{:<20}", nombre);
    if (turnos)
        for (const bool por_turnos : {true, false})
            std::print("{:>12.1f}", tarda<Programa>(10'000, por_turnos));
    else
        for (const std::uint32_t cuantas : {1'000, 10'000, 100'000, 1'000'000})
            std::print("{:>10.1f}", tarda<Programa>(cuantas));
    std::println("");
}

int main(int argc, char**) {
    const bool turnos = argc > 1;
    if (turnos)
        std::println("{:<20}{:>12}{:>12}", "clases", "por turnos", "al azar");
    else
        std::println("{:<20}{:>10}{:>10}{:>10}{:>10}", "partículas", 1'000,
                     10'000, 100'000, 1'000'000);
    fila<Objetos>("objetos", turnos);
    if (!turnos) fila<Barajados>("objetos barajados", turnos);
    fila<Tabla>("tabla de funciones", turnos);
    fila<Variantes>("variant", turnos);
    fila<Campos>("un array por campo", turnos);
    fila<Ecs>("ECS", turnos);
}
