// Con cualquier número de hilos tiene que salir la misma lista, en el mismo orden.
#include <cstdio>
#include "a-la-vez.hpp"
#include "en-serie.hpp"
#include "sin-una.hpp"

int main() {
    Camara camara;
    std::vector<Punto> noche[FOTOS];
    // region: noche
    en_equipo(FOTOS, [&](int f) {
        noche[f] = buscar(camara.foto(f), camara.oscura);
    });
    // endregion
    int bien = 0;
    for (int f = 0; f < FOTOS; ++f) bien += noche[f] == buscar(camara.foto(f), camara.oscura);
    std::printf("una foto cada hilo: %d de %d dan la misma lista\n\n", bien, FOTOS);
    for (int hilos : {1, 2, 3, 5, 8, 16}) {
        int iguales = 0, sin_una = 0;
        for (int f = 0; f < FOTOS; ++f) {
            Foto cruda = camara.foto(f);
            std::vector<Punto> bien = buscar(cruda, camara.oscura);
            iguales += buscar_a_la_vez(cruda, camara.oscura, hilos) == bien;
            sin_una += buscar_sin_una(cruda, camara.oscura, hilos) == bien;
        }
        std::printf("con %2d %-6s %d fotos de %d dan la misma lista\n", hilos, hilos == 1 ? "hilo," : "hilos,", iguales, FOTOS);
        if (sin_una != FOTOS) std::printf("y sin la tercera barrera, %d\n", sin_una);
    }
}
