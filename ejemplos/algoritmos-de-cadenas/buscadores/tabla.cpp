#include <cstdio>
#include <string>

#include "buscar.hpp"

int main(int argc, char** argv) {
    const std::string patron = argc > 1 ? argv[1] : "abacabab";
    const std::vector<int> fallo = funcion_de_fallo(patron);
    std::puts(" j  casan ya    empieza y acaba por  fallo");
    for (int j = 0; j <= std::ssize(patron); ++j) {
        const std::string borde = fallo[j] > 0 ? patron.substr(0, fallo[j]) : "";
        std::printf("%2d  %-12s%-21s%5d\n", j, patron.substr(0, j).c_str(), borde.c_str(), fallo[j]);
    }

    std::puts("\ncon una letra se pasa a");
    std::puts("casan ya   a   b   c");
    for (int casan = 0; casan < std::ssize(patron); ++casan) {
        std::printf("%8d", casan);
        for (const char letra : {'a', 'b', 'c'}) {
            int j = casan;
            while (j >= 0 && patron[j] != letra) j = fallo[j];
            std::printf("%4d", j + 1);
        }
        std::puts("");
    }
}
