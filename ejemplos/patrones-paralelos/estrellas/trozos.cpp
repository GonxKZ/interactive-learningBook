// Dos maneras de estropear el resultado al partir la foto.
#include <cstdio>
#include "equipo.hpp"
#include "fases.hpp"

std::vector<Punto> mirar(const Foto& suave, float umbral) {
    std::vector<Punto> estrellas;
    for (int y = 1; y < ALTO - 1; ++y)
        for (int x = 1; x < ANCHO - 1; ++x)
            if (es_estrella(suave, umbral, x, y)) estrellas.push_back({x, y});
    return estrellas;
}

int main() {
    Camara camara;
    Foto cruda = camara.foto(3), limpia;
    for (int y = 0; y < ALTO; ++y) limpiar(cruda, camara.oscura, limpia, y);

    Foto bien;
    for (int y = 1; y < ALTO - 1; ++y) suavizar(limpia, bien, y);
    float total = 0;
    for (int y = 0; y < ALTO; ++y) total += sumar(bien, y);
    float umbral = 3 * total / (ANCHO * ALTO);
    std::vector<Punto> todas = mirar(bien, umbral);
    std::printf("de una vez                    %zu estrellas\n", todas.size());

    Foto encima = limpia;
    // region: encima
    for (int y = 1; y < ALTO - 1; ++y)
        suavizar(encima, encima, y);
    // endregion
    std::vector<Punto> movidas = mirar(encima, umbral);
    int iguales = 0;
    for (Punto p : movidas) iguales += std::ranges::count(todas, p);
    std::printf("suavizando en la misma foto   %zu, y solo %d donde estaban\n", movidas.size(), iguales);

    Foto partida;
    // region: sin-vecinas
    en_equipo(8, [&](int yo) {
        Tramo mio = tramo(ALTO, yo, 8);
        for (int y = mio.desde + 1; y < mio.hasta - 1; ++y)
            suavizar(limpia, partida, y);
    });
    // endregion
    std::vector<Punto> quedan = mirar(partida, umbral);
    std::vector<Punto> faltan, sobran;
    for (Punto p : todas)
        if (!std::ranges::count(quedan, p)) faltan.push_back(p);
    for (Punto p : quedan)
        if (!std::ranges::count(todas, p)) sobran.push_back(p);
    std::printf("en ocho trozos sueltos        %zu, porque faltan %zu y sobran %zu\n\n", quedan.size(), faltan.size(), sobran.size());
    int lejos = 0;
    for (const auto& lista : {faltan, sobran})
        for (Punto p : lista) lejos = std::max(lejos, std::min(p.y % 60, 59 - p.y % 60));
    std::printf("Todas están en la fila de al lado de un corte o en la siguiente: %s\n", lejos <= 1 ? "sí" : "no");
}
