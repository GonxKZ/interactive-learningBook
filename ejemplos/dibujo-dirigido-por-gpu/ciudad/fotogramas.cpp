#include <cstdio>
#include <print>

#include "dirigida.hpp"

int main() {
    Dirigida d{50, 640, 360};
    std::println("{} objetos, {} grupos", d.objetos(), d.grupos());
    std::println("{:<22}{:>8}{:>9}{:>8}{:>8}{:>8}{:>5}", "", "de ayer", "en duda", "nuevos", "asoman", "se ven", "mal");
    Camara c = en_la_calle();
    const auto fila = [&](const char* que) {
        const Fotograma f = d.mira(c);
        const std::vector<Visto> buena = d.todo(c);
        std::println("{:<22}{:>8}{:>9}{:>8}{:>8}{:>8}{:>5}", que, f.de_ayer, f.dudosos, f.nuevos, f.asoman, cuenta(buena).grupos,
                     distintos(f.imagen, buena));
        std::fflush(stdout);
    };
    fila("el primero"), fila("quieta");
    c.ojo.x += 1;
    fila("un metro adelante");
    c.ojo.z += 5;
    fila("cinco a la derecha");
    c.ojo.z -= 10;
    fila("diez a la izquierda");
    c.rumbo += 0.0872665F;
    fila("gira 5 grados");
    c.rumbo += 0.7853982F;
    fila("gira 45 grados");
    c = en_la_calle();
    c.ojo.x -= 1200;
    fila("en otra calle");
    fila("quieta");
}
