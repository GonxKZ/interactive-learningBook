#include <print>

struct Celsius {
    double grados;
    Celsius(double g) : grados{g} {}
    operator double() const { return grados; }
};

float doble(float x) { return 2 * x; }

int main() {
    Celsius fuera = 21;
    std::println("{}", fuera.grados);
    std::println("{}", doble(fuera));
}
