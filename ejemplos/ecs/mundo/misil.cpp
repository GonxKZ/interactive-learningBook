// Un misil recuerda a quién persigue. Su blanco desaparece y llega otro.
#include <print>

#include "entidades.hpp"

void escribe(const char* que, Entidad e) {
    std::println("{:<22} índice {}, versión {}", que, +e.indice, +e.version);
}

int main() {
    Entidades mundo;
    for (int i = 0; i < 4; ++i) mundo.crea();
    // region: misil
    const Entidad pajaro = mundo.crea();
    const Entidad blanco = pajaro;  // lo que se guarda el misil
    mundo.destruye(pajaro);
    const Entidad globo = mundo.crea();
    // endregion
    escribe("el misil persigue a", blanco);
    escribe("ahí ahora está", globo);
    std::println("con el índice solo, {}",
                 blanco.indice == globo.indice ? "va a por él" : "nada");
    std::println("con la versión, {}",
                 mundo.vive(blanco) ? "va a por él" : "se queda sin blanco");

    // region: vuelta
    Entidad otra = globo;
    int veces = 1;
    while (!mundo.vive(blanco)) {
        mundo.destruye(otra);
        otra = mundo.crea();
        ++veces;
    }
    // endregion
    std::println("la vez número {} que se reutiliza la casilla,", veces);
    std::println("la versión vuelve a ser la {}", +otra.version);
}
