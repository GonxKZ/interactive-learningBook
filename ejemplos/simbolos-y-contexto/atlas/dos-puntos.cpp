#include <print>

int turno = 100;

struct Pieza {
    int fila;
    explicit Pieza(int f) : fila{f} {}
};

struct Peon : Pieza {
    unsigned movido : 1 = 0;
    using Pieza::Pieza;
};

int main() {
    int turno = 1;
    std::println("{} {}", turno, ::turno);

    Peon peones[]{Peon{2}, Peon{5}};
    for (const Peon& peon : peones) {
        std::println("{}", peon.fila == 2 ? "en su casa" : "ha salido");
    }

    switch (turno) {
        case 1:
            std::println("blancas");
            break;
        default:
            std::println("negras");
    }
}
