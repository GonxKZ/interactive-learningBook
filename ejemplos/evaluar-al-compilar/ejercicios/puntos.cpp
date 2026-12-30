#include <cstdlib>

int leer_puntos() {
    const char* texto = std::getenv("PUNTOS");
    return texto ? std::atoi(texto) : 10;
}

int& puntos() {
    static int valor = leer_puntos();
    return valor;
}
