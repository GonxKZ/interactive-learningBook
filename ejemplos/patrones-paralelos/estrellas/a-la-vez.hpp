#pragma once
#include <barrier>
#include "equipo.hpp"
#include "fases.hpp"

// region: buscar
std::vector<Punto> buscar_a_la_vez(const Foto& cruda,
                                  const Foto& oscura, int hilos) {
    Foto limpia, suave;
    std::vector<float> fila(ALTO);
    float umbral = 0;
    std::vector<int> donde(hilos + 1);
    std::vector<Punto> estrellas;
    std::barrier juntos{hilos};

    en_equipo(hilos, [&](int yo) {
        Tramo todo = tramo(ALTO, yo, hilos);
        Tramo dentro = {std::max(todo.desde, 1),
                        std::min(todo.hasta, ALTO - 1)};

        for (int y = todo.desde; y < todo.hasta; ++y)
            limpiar(cruda, oscura, limpia, y);
        juntos.arrive_and_wait();

        for (int y = dentro.desde; y < dentro.hasta; ++y)
            suavizar(limpia, suave, y);
        for (int y = todo.desde; y < todo.hasta; ++y)
            fila[y] = sumar(suave, y);
        juntos.arrive_and_wait();

        if (yo == 0) {
            float total = 0;
            for (float f : fila) total += f;
            umbral = 3 * total / (ANCHO * ALTO);
        }
        juntos.arrive_and_wait();

        std::vector<Punto> mias;
        for (int y = dentro.desde; y < dentro.hasta; ++y)
            for (int x = 1; x < ANCHO - 1; ++x)
                if (es_estrella(suave, umbral, x, y))
                    mias.push_back({x, y});
        donde[yo + 1] = mias.size();
        juntos.arrive_and_wait();

        if (yo == 0) {
            for (int h = 0; h < hilos; ++h)
                donde[h + 1] += donde[h];
            estrellas.resize(donde[hilos]);
        }
        juntos.arrive_and_wait();

        std::ranges::copy(mias, estrellas.begin() + donde[yo]);
    });
    return estrellas;
}
// endregion
