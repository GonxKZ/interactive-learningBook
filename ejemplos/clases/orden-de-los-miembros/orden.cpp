#include <print>

struct Aviso {
    Aviso(const char* nombre) { std::println("nace {}", nombre); }
};

class Ventana {
public:
    Ventana() : alto_{"alto"}, ancho_{"ancho"} {}

private:
    Aviso ancho_;
    Aviso alto_;
};

int main() {
    Ventana v;
}
