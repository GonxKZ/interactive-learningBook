#include "estadistica.hpp"
#include "lo-mismo.hpp"
#include <algorithm>
#include <cstdio>
#include <random>
#include <vector>

// region: ordenes
constexpr int MEDIDAS = 30, EXPERIMENTOS = 500;

// Treinta de A y treinta de B, que son lo mismo, en el orden que toque.
// Apunta si con las medias, o con las medianas, parece que alguna gana.
void experimento(const std::vector<char>& orden, int (&ganan)[2]) {
    std::vector<double> a, b;
    for (char cual : orden) (cual == 'A' ? a : b).push_back(medir());
    ganan[0] += separados(de_la_media(a), de_la_media(b));
    ganan[1] += separados(de_la_mediana(a), de_la_mediana(b));
}

int main() {
    fijar();
    std::vector<char> seguidas(2 * MEDIDAS, 'A');
    std::fill(seguidas.begin() + MEDIDAS, seguidas.end(), 'B');
    std::vector<char> barajadas = seguidas;
    std::mt19937 azar(1);

    int con_seguidas[2] = {}, con_barajadas[2] = {};
    for (int i = 0; i < EXPERIMENTOS; i++) {
        experimento(seguidas, con_seguidas);
        std::shuffle(barajadas.begin(), barajadas.end(), azar);
        experimento(barajadas, con_barajadas);
    }
    // endregion
    std::printf("de %d experimentos, alguna gana en\n", EXPERIMENTOS);
    std::puts("                      medias  medianas");
    std::printf("primero A, luego B %9d %9d\n", con_seguidas[0],
                con_seguidas[1]);
    std::printf("barajadas          %9d %9d\n", con_barajadas[0],
                con_barajadas[1]);
}
