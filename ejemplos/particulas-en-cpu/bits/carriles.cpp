// Cuántos carriles trabajan en P6, que llena los registros celda a celda, y en P7, que lleva bloques de dieciséis.
#include "rejilla.hpp"

int main() {
    const int cuantas = 16384;
    const std::vector<Movil> v = partida(cuantas, 2026);
    Rejilla rejilla(v.size(), lado_para(cuantas));
    rejilla.repartir([&](int i) { return rejilla.celda_de(v[i].x, v[i].y); });
    std::vector<Movil> p(v.size());
    for (int i = 0; i < cuantas; ++i) p[rejilla.sitio[i]] = v[i];

    long celda = 0, bloque = 0, de_su_celda = 0, cerca = 0;
    int mas_llena = 0;
    for (int c = 0; c < rejilla.celdas(); ++c) {
        const int desde = rejilla.inicio[c], hasta = rejilla.inicio[c + 1];
        mas_llena = std::max(mas_llena, hasta - desde);
        rejilla.vecinas(c, [&](int j) {
            celda += (hasta - desde + 15) / 16;
            bloque += (hasta + 15) / 16 - desde / 16;  // también en las vacías, si caen a mitad de un bloque
            de_su_celda += hasta - desde;
            for (int i = desde; i < hasta; ++i) {
                const float dx = p[i].x - p[j].x, dy = p[i].y - p[j].y;
                cerca += i != j && dx * dx + dy * dy < 1.0f;
            }
        });
    }
    std::printf("%d partículas en %d celdas, y %d en la más llena\n", cuantas, rejilla.celdas(), mas_llena);
    std::printf("vueltas del bucle: P6 %ld, P7 %ld\n", celda, bloque);
    std::printf("carriles de 16 con una partícula de la celda: P6 %.1f, P7 %.1f\n", double(de_su_celda) / celda,
                double(de_su_celda) / bloque);
    std::printf("y además cerca de la vecina: P6 %.1f, P7 %.1f\n", double(cerca) / celda, double(cerca) / bloque);
}
