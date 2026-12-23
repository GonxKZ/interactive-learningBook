#include <print>

#ifndef ESTELA
#define ESTELA "estela.hpp"
#endif
#include ESTELA

void escribir(const char* nombre, const Estela& e) {
    std::print("{:7}", nombre);
    for (std::size_t i = 0; i < e.cuantas(); ++i) std::print(" {:5}", e.altura(i));
    std::println("");
}

int main() {
    // region: probar
    Estela real{10.0, 9.5, 8.1};
    escribir("real", real);
    {
        Estela prueba = real;  // ¿y si la última altura fuera otra?
        prueba.corregir(2, 99);
        escribir("prueba", prueba);
        escribir("real", real);
    }
    std::println("la prueba ha terminado");
    // endregion
}
