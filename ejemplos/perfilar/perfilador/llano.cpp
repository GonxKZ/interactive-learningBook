#include "informe.hpp"
#include <cstdlib>

int main(int, char** argv) {
    preparar();
    long palabras = 0;
    int veces = std::atoi(argv[1]);
    for (int vez = 0; vez < veces; vez++) palabras += informe();
    return palabras == 0;
}
