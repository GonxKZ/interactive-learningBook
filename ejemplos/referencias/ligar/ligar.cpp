#include <print>

int main() {
    int casa = 10, visita = 20;
    int& marcador = casa;
    marcador = visita;
    visita = 99;
    std::println("{} {} {}", casa, visita, marcador);
    std::println("{} {}", &marcador == &casa, &marcador == &visita);
}
