#include <print>

struct Faro {
    char const* nombre;
    explicit Faro(char const* n) : nombre{n} { std::println("se enciende {}", nombre); }
    ~Faro() { std::println("se apaga {}", nombre); }
};

Faro encender(char const* nombre) { return Faro{nombre}; }

int main() {
    encender("uno");
    std::println("-- la línea siguiente --");
    Faro const& dos = encender("dos");
    std::println("-- otra más, y {} sigue --", dos.nombre);
}
