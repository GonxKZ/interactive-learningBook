#include <print>

struct Nota {
    explicit Nota(int) { std::println("recibe un entero"); }
    Nota(double) { std::println("recibe un decimal"); }
};

int main() {
    Nota a(3);
    Nota b = 3;
}
