#include <print>
#include <string_view>

class Partida {
public:
    void saltar() { std::println("salta hasta {}", ++altura_); }
    void agachar() { std::println("baja hasta {}", --altura_); }

private:
    int altura_ = 0;
};

struct Boton {
    std::string_view nombre;
    void (Partida::*accion)();
};

constexpr Boton botones[] = {
    {"A", &Partida::saltar},
    {"B", &Partida::agachar},
};

void pulsar(Partida& partida, std::string_view cual) {
    for (const Boton& boton : botones)
        if (boton.nombre == cual) (partida.*boton.accion)();
}

int main() {
    Partida partida;
    pulsar(partida, "A");
    pulsar(partida, "A");
    pulsar(partida, "B");
}
