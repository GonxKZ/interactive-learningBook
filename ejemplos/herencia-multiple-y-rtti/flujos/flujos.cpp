#include <cstddef>
#include <cstdio>
#include <ios>
#include <sstream>

std::ptrdiff_t lejos(const void* de, const void* a) {
    return static_cast<const char*>(a) - static_cast<const char*>(de);
}

int main() {
    // region: mirar
    std::iostream flujo(nullptr);
    std::istream& entrada = flujo;
    std::ostream& salida = flujo;
    std::ios& estado = flujo;
    std::printf("entrada en el %td, salida en el %td, estado en el %td\n", lejos(&flujo, &entrada),
                lejos(&flujo, &salida), lejos(&flujo, &estado));

    flujo.clear();
    entrada.setstate(std::ios::eofbit);
    std::printf("¿ha llegado la salida al final? %s\n", salida.eof() ? "sí" : "no");
    // endregion
}
