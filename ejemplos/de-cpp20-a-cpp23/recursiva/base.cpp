#include <print>
#include <string>

// region: base
struct ConSaludo {
    void saluda(this const auto &yo) { std::println("Hola, soy {}", yo.nombre()); }
};

struct Perro : ConSaludo {
    std::string nombre() const { return "Rex"; }
};
struct Robot : ConSaludo {
    std::string nombre() const { return "R-7"; }
};

int main() {
    Perro{}.saluda();
    Robot{}.saluda();
}
// endregion
