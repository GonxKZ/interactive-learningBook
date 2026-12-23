#include <print>
#include <string>

template <class T>
T segundo(T, T b) {
    return b;
}

struct Animal {
    virtual ~Animal() = default;
    virtual std::string voz() const = 0;
};
struct Perro : Animal {
    std::string voz() const override { return "guau"; }
};
std::string dos_veces(Animal const& a) {
    return a.voz() + " " + a.voz();
}

std::string nombre(int) {
    return "un entero";
}
std::string nombre(char const*) {
    return "un texto";
}

double mitad(double x) {
    return x / 2;
}

int main() {
    std::println("paramétrico: {} {}", segundo(1, 2), segundo('a', 'b'));
    std::println("inclusión:   {}", dos_veces(Perro{}));
    std::println("sobrecarga:  {}, {}", nombre(7), nombre("siete"));
    std::println("coerción:    {}", mitad(7));
}
