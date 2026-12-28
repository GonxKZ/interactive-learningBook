// La misma suma, partida entre más o menos hilos.
#include <cstdio>
#include "equipo.hpp"
#include "fases.hpp"

// region: por-hilos
float por_hilos(const Foto& foto, int hilos) {
    std::vector<float> parte(hilos);
    en_equipo(hilos, [&](int yo) {
        Tramo mio = tramo(ANCHO * ALTO, yo, hilos);
        float suma = 0;
        for (int i = mio.desde; i < mio.hasta; ++i)
            suma += foto.luz[i];
        parte[yo] = suma;
    });
    float total = 0;
    for (float p : parte) total += p;
    return total;
}
// endregion

// region: por-filas
float por_filas(const Foto& foto, int hilos) {
    std::vector<float> fila(ALTO);
    en_equipo(hilos, [&](int yo) {
        Tramo mio = tramo(ALTO, yo, hilos);
        for (int y = mio.desde; y < mio.hasta; ++y)
            fila[y] = sumar(foto, y);
    });
    float total = 0;
    for (float f : fila) total += f;
    return total;
}
// endregion

int main() {
    Camara camara;
    Foto cruda = camara.foto(3), foto;
    for (int y = 0; y < ALTO; ++y) limpiar(cruda, camara.oscura, foto, y);

    std::printf("hilos   un trozo cada uno   por filas\n");
    for (int hilos : {1, 2, 3, 4, 8}) std::printf("%5d   %17.2f   %9.2f\n", hilos, por_hilos(foto, hilos), por_filas(foto, hilos));
    double exacta = 0;
    for (float p : foto.luz) exacta += p;
    std::printf("\ncon double, %.2f\n", exacta);
}
