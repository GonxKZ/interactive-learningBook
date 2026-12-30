#include <algorithm>

#include "caja.hpp"

// Cuántas parejas prueba cada trozo de celdas, y cómo se las llevan ocho hilos.
int main() {
    constexpr int cuantas = 16384, pasos = 1000, hilos = 8;
    Caja caja{partida(cuantas, 2026), lado_para(cuantas), 64};
    Sistema s{hilos, hilos + 1};
    s.correr([&] {
        for (int k = 0; k < pasos; ++k) caja.paso(s);
    });

    const Rejilla& r = caja.rejilla();
    std::vector<long> pruebas(static_cast<std::size_t>(r.celdas()));
    for (int c = 0; c < r.celdas(); ++c)
        for (int i = r.inicio[c]; i < r.inicio[c + 1]; ++i)
            r.vecinas(c, [&](int) { ++pruebas[static_cast<std::size_t>(c)]; });
    const long todas = std::ranges::fold_left(pruebas, 0L, std::plus{});
    std::println("{} pruebas, {} de media por hilo", todas, todas / hilos);

    // region: robar
    std::println("trozos   el hilo que más hace");
    for (int trozos : {8, 16, 32, 64, 128, 512}) {
        std::vector<long> hecho(hilos, 0);
        for (int t = 0; t < trozos; ++t) {
            // El siguiente trozo se lo lleva el que antes acaba.
            long& quien = *std::ranges::min_element(hecho);
            const Tramo mio = tramo(r.celdas(), t, trozos);
            for (int c = mio.desde; c < mio.hasta; ++c)
                quien += pruebas[static_cast<std::size_t>(c)];
        }
        const long mas = std::ranges::max(hecho);
        std::println("{:5}{:14}   {:.2f} veces la media", trozos, mas,
                     static_cast<double>(mas * hilos) / static_cast<double>(todas));
    }
    // endregion
}
