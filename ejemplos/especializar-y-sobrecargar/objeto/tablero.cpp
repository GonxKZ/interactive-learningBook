#include <print>
#include <string>

struct Tablero {
    std::string casillas = "...";

    char& en(int i) {
        std::println("la que deja cambiar");
        return casillas[i];
    }
    char const& en(int i) const {
        std::println("la que solo deja mirar");
        return casillas[i];
    }
};

void mirar(Tablero const& t) { t.en(0); }

int main() {
    Tablero partida;
    partida.en(1) = 'x';
    mirar(partida);
    std::println("{}", partida.casillas);
}
