#include <print>
#include <string>

struct ConSaludo {
    void saluda(this const auto &yo) { std::println("Hola, soy {}", yo.nombre()); }
};

struct Perro : ConSaludo {
    std::string nombre() const { return "Rex"; }
};

// region: olvidada
void presenta(const ConSaludo &alguien) { alguien.saluda(); }
// endregion

int main() { presenta(Perro{}); }
