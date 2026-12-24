#pragma once
#include "basico.hpp"

// La imagen buena se calcula una vez y la leen los demás programas.
inline void guarda(const Imagen& imagen, const char* nombre) {
    std::FILE* f = std::fopen(nombre, "wb");
    if (f == nullptr) std::abort();
    std::fwrite(imagen.puntos.data(), sizeof(Vec), imagen.puntos.size(), f);
    std::fclose(f);
}
inline Imagen lee(const char* nombre) {
    Imagen imagen;
    std::FILE* f = std::fopen(nombre, "rb");
    if (f == nullptr || std::fread(imagen.puntos.data(), sizeof(Vec), imagen.puntos.size(), f) !=
                            imagen.puntos.size())
        std::abort();
    std::fclose(f);
    return imagen;
}
