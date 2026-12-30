#include <numeric>
#include <print>
#include <stdexcept>

// region: clase
class Fraccion {
public:
    Fraccion(int num, int den) {
        if (den == 0) throw std::invalid_argument{"denominador 0"};
        int comun = std::gcd(num, den);
        if (den < 0) comun = -comun;
        num_ = num / comun;
        den_ = den / comun;
    }
    int numerador() const { return num_; }
    int denominador() const { return den_; }
    bool operator==(const Fraccion&) const = default;

private:
    int num_;
    int den_;  // mayor que 0 y sin divisores comunes con num_
};
// endregion

int main() {
    Fraccion media{1, 2};
    Fraccion dos_cuartos{2, 4};
    Fraccion al_reves{-3, -6};
    std::println("{}/{}", al_reves.numerador(), al_reves.denominador());
    std::println("{} {}", media == dos_cuartos, media == al_reves);
}
