#include <concepts>
#include <print>
#include <string>

struct Animal {
    std::string nombre;
};
struct Perro : Animal {};

template <typename T>
struct Ficha {
    static std::string de(T const&) { return "algo"; }
};
template <std::derived_from<Animal> T>
struct Ficha<T> {
    static std::string de(T const& a) { return a.nombre; }
};

int main() {
    Perro luna{{"Luna"}};
    std::println("{} {}", Ficha<int>::de(7), Ficha<Perro>::de(luna));
}
