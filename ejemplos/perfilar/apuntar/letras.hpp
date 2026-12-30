#pragma once
#include <cstdint>

char texto[100'000];

extern "C" {
// region: funciones
bool es_vocal(char c) {
    return c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u';
}

[[gnu::noinline]] long contar_vocales() {
    long vocales = 0;
    for (char c : texto) vocales += es_vocal(c);
    return vocales;
}

[[gnu::noinline]] std::uint32_t resumir() {
    std::uint32_t resumen = 1;
    for (char c : texto) resumen = resumen * 31 + c;
    return resumen;
}
// endregion
}
