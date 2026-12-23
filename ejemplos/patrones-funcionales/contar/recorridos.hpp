#pragma once
#include <string_view>

struct Cuentas {
    long letras = 0, lineas = 0, palabras = 0;
    bool operator==(const Cuentas&) const = default;
};
inline bool blanco(char c) { return c == ' ' || c == '\n' || c == '\t'; }

Cuentas a_mano(std::string_view texto);
Cuentas tres_vueltas(std::string_view texto);
Cuentas de_una_vez(std::string_view texto);
