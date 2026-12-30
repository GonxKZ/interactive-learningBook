#include <cstdio>
#include <iostream>
#include <sstream>
#include "partida.hpp"

struct Terminal : Pantalla {
    void pinta(int x, int y) override { std::printf("  *(%d, %d)", x, y); }
};
struct Apuntes : Pantalla {
    int x = -1, y = -1, veces = 0;
    void pinta(int nx, int ny) override { x = nx, y = ny, ++veces; }
};

// region: adaptadores
void por_teclado(Partida& p, const std::string& teclas) {
    for (char t : teclas)
        p.mueve((t == 'd') - (t == 'a'), (t == 's') - (t == 'w'));
}
void por_lineas(Partida& p, std::istream& entra) {
    for (std::string orden; entra >> orden;)
        if (int dx, dy; orden == "mueve" && entra >> dx >> dy)
            p.mueve(dx, dy);
}
// endregion

int main() {
    Terminal terminal;
    {
        Partida partida{terminal};
        std::printf("una persona");
        por_teclado(partida, "dds");
    }
    {
        Partida partida{terminal};
        std::printf("\notro programa");
        std::istringstream entra("mueve 2 0\nmueve 0 1\n");
        por_lineas(partida, entra);
    }
    // region: prueba
    Apuntes apuntes;
    Partida partida{apuntes};
    partida.mueve(-1, 0);
    bool bien = apuntes.x == 0 && apuntes.y == 0 && apuntes.veces == 1;
    // endregion
    std::printf("\nuna prueba, sin pantalla: no se sale por la izquierda, %s\n", bien ? "bien" : "mal");
}
