#include <cstdio>
#include <cstdlib>

#include "buscar.hpp"
#include "textos.hpp"

// Un texto que cuenta cuántas veces se le pide una letra.
struct Contado {
    std::string_view texto;
    mutable long pedidas = 0;

    char operator[](std::size_t i) const { return ++pedidas, texto[i]; }
    std::size_t size() const { return texto.size(); }
};

int main(int argc, char**) {
    const int cuantas = argc > 1 ? 2 : 3;
    std::printf("%-25s%10s%10s%10s\n", "", "ingenua", "KMP", cuantas == 3 ? "Horspool" : "");
    for (const auto& [nombre, texto, patron] : casos()) {
        if (texto.contains(patron)) return EXIT_FAILURE;
        std::printf("%-25s", nombre.c_str());
        for (int cual = 0; cual < cuantas; ++cual) {
            const Contado contado{texto};
            cual == 0 ? ingenua(contado, patron) : cual == 1 ? kmp(contado, patron) : horspool(contado, patron);
            std::printf("%10.2f", static_cast<double>(contado.pedidas) / static_cast<double>(texto.size()));
        }
        std::puts("");
    }
}
