#include <print>
#include <stdexcept>

// region: clase
class Fraccion {
public:
    Fraccion(int num, int den) : num_{num}, den_{den} {
        std::println("  {}/{}", num, den);
        if (den_ == 0) throw std::invalid_argument{"denominador 0"};
    }
    explicit Fraccion(int entero) : Fraccion{entero, 1} {
        std::println("  venía de un entero");
    }
    Fraccion() = default;

    int numerador() const { return num_; }
    int denominador() const { return den_; }

private:
    int num_ = 0;
    int den_ = 1;
};
// endregion

// region: uso
int main() {
    std::println("con dos números");
    Fraccion a{3, 4};
    std::println("con uno");
    Fraccion b{5};
    std::println("sin nada");
    Fraccion c;
    std::println("  {}/{}", c.numerador(), c.denominador());
    std::println("con un 0 abajo");
    try {
        Fraccion d{1, 0};
        std::println("  d existe");
    } catch (const std::invalid_argument& e) {
        std::println("  no hay d: {}", e.what());
    }
}
// endregion
