// Cada foto sabe cuál es la siguiente de la noche. ¿Cuántas quedan detrás de cada una?
#include <cstdio>
#include <vector>

int main() {
    const char nombre[] = "ABCDEFGH-";
    constexpr int NADIE = 8;
    std::vector<int> sigue = {3, 4, 0, 6, 2, NADIE, 7, 5, NADIE};
    std::vector<int> quedan = {1, 1, 1, 1, 1, 0, 1, 1, 0};

    auto escribir = [&](const char* cuando) {
        std::printf("%-12s", cuando);
        for (int i = 0; i < 8; ++i) std::printf("  %c→%c %d", nombre[i], nombre[sigue[i]], quedan[i]);
        std::printf("\n");
    };
    escribir("al empezar");
    for (int paso = 1; paso <= 3; ++paso) {
        // region: salto
        std::vector<int> sigue2 = sigue, quedan2 = quedan;
        for (int i = 0; i < 8; ++i) {  // cada vuelta puede ir en un hilo
            quedan2[i] = quedan[i] + quedan[sigue[i]];
            sigue2[i] = sigue[sigue[i]];
        }
        sigue = sigue2;
        quedan = quedan2;
        // endregion
        char cuando[16];
        std::snprintf(cuando, sizeof cuando, "salto %d", paso);
        escribir(cuando);
    }
}
