#include <initializer_list>
#include <print>

struct Bolsa {
    Bolsa() { std::println("nada"); }
    Bolsa(int, int) { std::println("dos enteros"); }
    Bolsa(std::initializer_list<double> l) {
        std::println("una lista de {}", l.size());
    }
};

int main() {
    Bolsa a(1, 2);
    Bolsa b{1, 2};
    Bolsa c{};
    Bolsa d{{}};
}
