#include <print>
#include <string>

struct Parte {
    std::string nombre;
    Parte(std::string nombre) : nombre{nombre} { std::println("nace {}", nombre); }
    ~Parte() { std::println("muere {}", nombre); }
};

// region: caja
struct Caja {
    Parte pared{"la pared"};
    Parte particula{"la partícula"};
    Caja() { std::println("nace la caja"); }
    ~Caja() { std::println("muere la caja"); }
};
// endregion

int main() {
    Caja caja;
}
