#include <print>

int main() {
    int casa = 10;
    int& marcador = casa;
    int copia = marcador;
    auto otra = marcador;
    casa = 30;
    std::println("{} {} {}", marcador, copia, otra);
}
