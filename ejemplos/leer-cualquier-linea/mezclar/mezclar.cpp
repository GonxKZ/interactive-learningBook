#include <print>
#include <string>
#include <utility>

struct Disco {
    std::string titulo;
    Disco(std::string t) : titulo(std::move(t)) {}
    Disco(Disco const& d) : titulo(d.titulo) { std::print("copia "); }
    Disco(Disco&& d) : titulo(std::move(d.titulo)) { std::print("mueve "); }
};

void guardar(Disco&& d) { Disco mio = d; }

int main() {
    std::print("1. ");
    guardar(Disco{"Kind of Blue"});

    std::print("\n2. ");
    Disco const azul{"Blue Train"};
    Disco otro = std::move(azul);

    auto n = 10;
    n = 2.9;
    std::println("\n3. {}", n);

    int vidas = 3;
    int const& marcador = vidas;
    vidas = 2;
    std::println("4. {}", marcador);
}
