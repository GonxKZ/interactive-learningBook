#include "comun.hpp"

int main() {
    Texto texto;
    std::vector<Giro> giros;
    leer(std::cin, texto);
    girar(texto, giros);
    preparar(texto, giros);
    escribir(texto, giros);
}
