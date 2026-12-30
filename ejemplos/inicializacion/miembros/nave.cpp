#include <print>

int siguiente = 1;

struct Nave {
    int numero = siguiente++;
    int escudo = 100;
    int vidas;

    Nave() : vidas{3} {}
    Nave(int numero, int v) : numero{numero} { vidas = v; }
};

void ver(Nave const& n) {
    std::println("{} {} {}", n.numero, n.escudo, n.vidas);
}

int main() {
    ver(Nave{});
    ver(Nave{70, 1});
    ver(Nave{});
}
