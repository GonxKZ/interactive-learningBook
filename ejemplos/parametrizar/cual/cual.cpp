#include <print>
#include <string>

struct Partida {
    std::string de;
    int puntos;
    bool operator<(Partida const& otra) const { return puntos < otra.puntos; }
};

template <typename T>
T maximo(T a, T b) {
    return a < b ? b : a;
}

int main() {
    Partida ana{"Ana", 120}, zoe{"Zoe", 120};
    Partida mejor = maximo(ana, zoe);
    std::println("gana {}", mejor.de);
    std::println("es el mismo objeto: {}", &mejor == &ana || &mejor == &zoe);
}
