#include <print>

struct Nota {
    int valor;

    Nota(int v) : valor{v} { std::println("nace con un {}", v); }

    Nota(Nota const& otra) : valor{otra.valor} {
        std::println("nace como copia de un {}", valor);
    }

    Nota& operator=(Nota const& otra) {
        std::println("tenía un {} y recibe un {}", valor, otra.valor);
        valor = otra.valor;
        return *this;
    }
};

int main() {
    Nota a = 7;
    Nota b = a;
    b = 9;
}
