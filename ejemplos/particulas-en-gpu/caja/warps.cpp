// A cuántas mira cada hilo y cuánto espera al más lento de su warp, al empezar la partida.
#include <numeric>
#include "modelo.h"

int main() {
    const int N = 1 << 20;
    std::vector<Movil> p = partida(N);
    int lado = static_cast<int>(lado_para(N));
    auto celda = [&](const Movil &q) { return std::min(lado - 1, int(q.y)) * lado + std::min(lado - 1, int(q.x)); };
    std::vector<int> hay(lado * lado);
    for (const Movil &q : p) ++hay[celda(q)];
    auto mira = [&](const Movil &q) {
        int c = celda(q), cuantas = 0;
        for (int y = std::max(0, c / lado - 1); y <= std::min(lado - 1, c / lado + 1); ++y)
            for (int x = std::max(0, c % lado - 1); x <= std::min(lado - 1, c % lado + 1); ++x)
                cuantas += hay[y * lado + x];
        return cuantas;
    };
    auto contar = [&](const char *como) {
        double suma = 0, del_mayor = 0;
        for (int w = 0; w < N; w += 32) {
            int mayor = 0;
            for (int i = w; i < w + 32; ++i) {
                int m = mira(p[i]);
                suma += m;
                mayor = std::max(mayor, m);
            }
            del_mayor += mayor;
        }
        std::printf("%s  %5.1f %8.1f %8.0f %%\n", como, suma / N, del_mayor / (N / 32), 100 * suma / (32 * del_mayor));
    };
    std::printf("                    media   el mayor   aprovechado\n");
    contar("como nacieron     ");
    std::ranges::stable_sort(p, {}, celda);
    contar("ordenadas por celda");
}
