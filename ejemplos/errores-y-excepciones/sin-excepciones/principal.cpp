#include <cstdio>
#include <stdexcept>

#include "lector.hpp"

Aviso::~Aviso() { std::printf("se suelta %s\n", nombre); }
int leer_puerto() { throw std::runtime_error("no se abre"); }

int main() {
    try {
        leer_con_registro();
    } catch (const std::exception& e) {
        std::printf("atrapada: %s\n", e.what());
    }
}
