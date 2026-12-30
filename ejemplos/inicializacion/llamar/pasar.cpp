#include <print>

struct Nota {
    int valor;
    Nota(int v) : valor{v} { std::println("nace con un {}", v); }
    Nota(Nota const& otra) : valor{otra.valor} {
        std::println("nace como copia de un {}", valor);
    }
};

int leer(Nota n) { return n.valor; }
Nota crear() { return 5; }

int main() {
    leer(7);
    std::println("--");
    Nota nota = crear();
    std::println("--");
    leer(nota);
}
