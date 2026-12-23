#include <print>

struct SinRegistro {};

struct Partida {
    int puntos;
    SinRegistro registro;
};

struct Ajustada {
    int puntos;
    [[no_unique_address]] SinRegistro registro;
};

int main() {
    std::println("{} {}", sizeof(Partida), sizeof(Ajustada));
}
