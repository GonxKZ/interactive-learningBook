// Apagar chispas mientras se recorren. Una vuelta de dos maneras.
#include <print>

#include "chispas.hpp"

constexpr float DURA = 1;

// region: apagar
void apaga_salteando(Reserva& c) {
    for (std::size_t i = 0; i < c.activas; ++i)
        if (c.chispas[i].edad >= DURA) c.apaga(i);
}
void apaga_bien(Reserva& c) {
    for (std::size_t i = 0; i < c.activas;)
        if (c.chispas[i].edad >= DURA)
            c.apaga(i);  // aquí ha caído otra, y aún no se ha mirado
        else
            ++i;
}
// endregion

int main() {
    const auto prueba = [](const char* como, auto apaga) {
        Reserva c{std::vector<Justa>(1000)};
        // Seis de cada diez ya han durado bastante.
        for (int i = 0; i < 1000; ++i)
            c.enciende({0, 0, 0, 0, i % 10 < 6 ? 1.5F : 0.5F});
        apaga(c);
        const auto viejas = std::ranges::count_if(
            c.vivas(), [](const Justa& j) { return j.edad >= DURA; });
        std::println("{:<22}{:>9}{:>9}", como, c.activas, viejas);
    };
    std::println("{:<22}{:>9}{:>9}", "", "activas", "de más");
    prueba("avanzando siempre", apaga_salteando);
    prueba("mirando a la que cae", apaga_bien);
}
