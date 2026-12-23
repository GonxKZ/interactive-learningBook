#include <print>
#include <string>

struct Partida {
    std::string jugador = "nadie";
    int puntos = 0;
    int vidas = 3;
};

int main() {
    int a, b;
    a = b = 5;
    (a += 2) *= 10;
    std::println("{} {}", a, b);

    Partida partida{"Ada", 90, 1};
    partida = {};
    std::println("{} {} {}", partida.jugador, partida.puntos,
                 partida.vidas);
}
