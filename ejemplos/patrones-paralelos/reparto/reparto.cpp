// 801 estrellas, y cada una se compara con las que van detrás. ¿Cuántas comparaciones le tocan a cada hilo?
#include <algorithm>
#include <cstdio>
#include <vector>

constexpr int ESTRELLAS = 801;
constexpr int HILOS = 8;

// region: cuesta
int comparaciones(int desde, int hasta) {
    int n = 0;
    for (int i = desde; i < hasta; ++i) n += ESTRELLAS - 1 - i;
    return n;
}
// endregion

void pintar(const char* titulo, const std::vector<int>& hace) {
    int mas = std::ranges::max(hace), todas = comparaciones(0, ESTRELLAS);
    std::printf("%s\n", titulo);
    for (int h = 0; h < HILOS; ++h) {
        std::printf("  hilo %d  %6d  ", h, hace[h]);
        for (int i = 0; i < hace[h] / 2000; ++i) std::putchar('#');
        std::putchar('\n');
    }
    std::printf("  acaba %.1f veces antes que uno solo\n\n", double(todas) / mas);
}

int main() {
    std::vector<int> fijo(HILOS), pidiendo(HILOS);
    for (int h = 0; h < HILOS; ++h) fijo[h] = comparaciones(ESTRELLAS * h / HILOS, ESTRELLAS * (h + 1) / HILOS);
    // Pide el siguiente trozo el que antes acaba, que es el que lleva menos hecho.
    for (int i = 0; i < ESTRELLAS; i += 10)
        *std::ranges::min_element(pidiendo) += comparaciones(i, std::min(i + 10, ESTRELLAS));
    pintar("cien estrellas cada uno", fijo);
    pintar("diez, y al acabar se piden otras diez", pidiendo);
}
