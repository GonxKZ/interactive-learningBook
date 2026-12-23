#include <cstdio>
#include <string>
#include <utility>

struct Aviso {
    std::string nombre;
    explicit Aviso(std::string n) : nombre(std::move(n)) {}
    Aviso(Aviso&& otro) : nombre(std::move(otro.nombre)) {}
    ~Aviso() { std::printf("se destruye «%s»\n", nombre.c_str()); }
};

int main() {
    Aviso a("uno");
    Aviso b = std::move(a);
    std::printf("fin\n");
}
