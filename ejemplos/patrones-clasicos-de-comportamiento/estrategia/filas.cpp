// En un archivo aparte, para que el compilador no sepa a quién se llama.
#include <algorithm>
#include "formas.hpp"

// region: fila
void fila_virtual(Fondo fondo, Tinta tinta, const Mezcla& mezcla) {
    for (std::size_t i = 0; i < fondo.size(); ++i)
        fondo[i] = mezcla.con(fondo[i], tinta[i]);
}
// endregion

void fila_puntero(Fondo fondo, Tinta tinta, Funcion mezcla) {
    for (std::size_t i = 0; i < fondo.size(); ++i)
        fondo[i] = mezcla(fondo[i], tinta[i]);
}

void fila_function(Fondo fondo, Tinta tinta,
                   const std::function<Canal(Canal, Canal)>& mezcla) {
    for (std::size_t i = 0; i < fondo.size(); ++i)
        fondo[i] = mezcla(fondo[i], tinta[i]);
}

// region: enum
void fila_enum(Fondo fondo, Tinta tinta, Modo modo) {
    for (std::size_t i = 0; i < fondo.size(); ++i) {
        const int f = fondo[i], t = tinta[i];
        switch (modo) {
            case Modo::multiplicar: fondo[i] = f * t / 255; break;
            case Modo::sumar: fondo[i] = std::min(f + t, 255); break;
            case Modo::restar: fondo[i] = std::max(f - t, 0); break;
        }
    }
}
// endregion
