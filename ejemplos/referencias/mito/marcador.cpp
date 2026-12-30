#include <print>

int main() {
    int casa = 10, visita = 20;
    int& marcador = casa;
    int* flecha = &casa;

    marcador = visita;
    flecha = &visita;
    *flecha = 99;

    std::println("{} {} {}", casa, visita, marcador);
}
