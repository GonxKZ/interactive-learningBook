#include <print>

struct Faro {
    char const* nombre;
    explicit Faro(char const* n) : nombre{n} { std::println("se enciende {}", nombre); }
    ~Faro() { std::println("se apaga {}", nombre); }
};

Faro const& el_mismo(Faro const& faro) { return faro; }

int main() {
    [[maybe_unused]] Faro const& faro = el_mismo(Faro{"uno"});
    std::println("-- la línea siguiente --");
}
