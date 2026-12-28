// El calor en una barra. Cada punto se acerca a la media de sus dos
// vecinos, y todos cambian a la vez, paso a paso.
#include <bit>
#include <cstdio>
#include <string_view>
#include <vector>

constexpr int N = 1 << 18, PASOS = 64;
int caso_base = 0; // hasta cuántos puntos se hacen paso a paso

// region: punto
// El punto x en el paso t + 1. Solo hacen falta dos barras.
inline void punto(double* u[2], int t, int x) {
    const double* antes = u[t % 2];
    u[(t + 1) % 2][x] =
        antes[x] + 0.25 * (antes[x - 1] - 2 * antes[x] + antes[x + 1]);
}
// endregion

void por_pasos(double* u[2]) {
    for (int t = 0; t < PASOS; t++)
        for (int x = 1; x < N; x++) punto(u, t, x);
}

// region: trapecio
// Los puntos entre x0 y x1 de los pasos t0 a t1. Los lados avanzan
// `lado0` y `lado1` puntos en cada paso, que son −1, 0 o 1.
void trapecio(double* u[2], int t0, int t1, int x0, int lado0, int x1,
              int lado1) {
    int alto = t1 - t0;
    if (alto == 1 || x1 - x0 <= caso_base) {
        for (int t = t0; t < t1; t++, x0 += lado0, x1 += lado1)
            for (int x = x0; x < x1; x++) punto(u, t, x);
    } else if (2 * (x1 - x0) + (lado1 - lado0) * alto >= 4 * alto) {
        // Es ancho. Se corta con una línea que se va hacia la izquierda.
        int medio = (2 * (x0 + x1) + (2 + lado0 + lado1) * alto) / 4;
        trapecio(u, t0, t1, x0, lado0, medio, -1);
        trapecio(u, t0, t1, medio, -1, x1, lado1);
    } else {
        // Es alto. Primero la mitad de abajo y después la de arriba.
        int mitad = alto / 2;
        trapecio(u, t0, t0 + mitad, x0, lado0, x1, lado1);
        trapecio(u, t0 + mitad, t1, x0 + lado0 * mitad, lado0,
                 x1 + lado1 * mitad, lado1);
    }
}
// endregion

__attribute__((noinline)) void trabajo(double* u[2],
                                       std::string_view como) {
    if (como == "base") caso_base = 128;
    if (como == "pasos") por_pasos(u);
    else trapecio(u, 0, PASOS, 1, 0, N, 0);
}

int main(int cuantos, char** palabras) {
    std::vector<double> una(N + 1), otra(N + 1);
    una[0] = otra[0] = 100; // un extremo caliente y el otro frío
    for (int x = 1; x < N; x++) una[x] = x * 37 % 100;
    double* u[2] = {una.data(), otra.data()};
    trabajo(u, cuantos > 1 ? palabras[1] : "trapecios");
    unsigned long firma = 0;
    for (double grados : una) {
        unsigned long bits = std::bit_cast<unsigned long>(grados);
        firma = (firma ^ bits) * 0x100000001b3;
    }
    std::printf("%016lx\n", firma);
}
