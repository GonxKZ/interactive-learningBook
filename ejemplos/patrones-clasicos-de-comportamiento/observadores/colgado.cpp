#include <memory>
#include "lienzo.hpp"

struct Miniatura : Observador {
    void ha_cambiado(const Zona& z) override { pintados += z.ancho * z.alto; }
    int pintados = 0;
};

// region: colgado
int main() {
    Lienzo lienzo;
    auto miniatura = std::make_unique<Miniatura>();
    lienzo.apunta(*miniatura);
    lienzo.pinta({0, 0, 8, 8});

    miniatura.reset();  // se cierra, y nadie avisa al lienzo
    lienzo.pinta({8, 0, 8, 8});
}
// endregion
