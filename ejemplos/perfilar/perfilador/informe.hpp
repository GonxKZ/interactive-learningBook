#pragma once
#include <string>

// region: informe
std::string cartas, noticias, avisos;

extern "C" {
[[gnu::noipa]] long contar_palabras(const std::string& texto) {
    long palabras = 0;
    bool dentro = false;
    for (char c : texto) {
        palabras += c != ' ' && !dentro;
        dentro = c != ' ';
    }
    return palabras;
}

[[gnu::noipa]] long leer_cartas() { return contar_palabras(cartas); }
[[gnu::noipa]] long leer_noticias() { return contar_palabras(noticias); }
[[gnu::noipa]] long leer_avisos() { return contar_palabras(avisos); }
}

long informe() {
    return leer_cartas() + leer_noticias() + leer_avisos();
}
// endregion

inline void preparar() {
    auto llenar = [](std::string& texto, int palabras) {
        for (int i = 0; i < palabras; i++) texto += "hola que tal ";
    };
    llenar(cartas, 60'000);
    llenar(noticias, 30'000);
    llenar(avisos, 10'000);
}
