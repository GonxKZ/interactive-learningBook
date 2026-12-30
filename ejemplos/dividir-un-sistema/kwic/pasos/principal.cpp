#include "comun.hpp"

int main() {
    Texto texto;
    std::vector<Giro> giros;
    leer(std::cin, texto);
    girar(texto, giros);
    ordenar(texto, giros);
    escribir(texto, giros);
}
