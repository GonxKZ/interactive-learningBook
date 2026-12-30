#include <bit>
#include <print>
#include <stdexcept>

class Fraccion {
public:
    Fraccion(int num, int den) : num_{num}, den_{den} {
        if (den_ == 0) throw std::invalid_argument{"denominador 0"};
    }
    int numerador() const { return num_; }
    int denominador() const { return den_; }

private:
    int num_;
    int den_;
};

int main() {
    int enteros[2] = {3, 0};
    Fraccion f = std::bit_cast<Fraccion>(enteros);
    std::println("{}/{}", f.numerador(), f.denominador());
}
