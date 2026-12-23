#include <cstdio>
#include <string>

#include "ciudad.hpp"

/** Marca el camino yendo hacia atrás, por esquinas cuyas distancias encajan. */
void dibujar(const Ciudad& ciudad, const Viaje& viaje, Esquina origen, Esquina destino) {
    std::string plano(ciudad.esquinas(), '.');
    for (Esquina v = 0; v < plano.size(); ++v)
        if (viaje.cerrada[v]) plano[v] = 'o';
    for (Esquina v = destino; v != origen;) {
        plano[v] = '#';
        Esquina antes = v;
        ciudad.calles(v, [&](Esquina w, std::uint32_t segundos) {
            if (viaje.cerrada[w] && viaje.lejos[w] + segundos == viaje.lejos[v]) antes = w;
        });
        v = antes;
    }
    plano[origen] = 'A', plano[destino] = 'B';
    for (std::size_t fila = 0; fila < ciudad.filas; ++fila)
        std::printf("%s\n", plano.substr(fila * ciudad.columnas, ciudad.columnas).c_str());
}

int main() {
    const Ciudad ciudad(21, 64, 10, 20, 5);
    const Esquina origen = 10 * 64 + 20, destino = 10 * 64 + 43;
    const auto mostrar = [&](const char* nombre, const Viaje& viaje) {
        std::printf("%s: %u segundos, %zu esquinas\n", nombre, viaje.segundos, viaje.cerradas);
        dibujar(ciudad, viaje, origen, destino);
    };
    mostrar("el primero", buscar(ciudad, origen, destino, [](Esquina) { return 0u; }));
    std::puts("");
    mostrar("el segundo", buscar(ciudad, origen, destino,
                                 [&](Esquina v) { return ciudad.minimo * ciudad.manzanas(v, destino); }));
}
