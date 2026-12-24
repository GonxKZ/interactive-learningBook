// La biblioteca que hay. No se puede tocar.
#pragma once
#include <print>

// region: altavoz
class Altavoz {
public:
    void toca(const char* archivo, int porcentaje) {
        std::println("  altavoz: {} al {} %", archivo, porcentaje);
        ultimo = porcentaje;
    }

private:
    int ultimo = 0;
    int canales = 2;
    const char* cola[2] = {};
};
// endregion
