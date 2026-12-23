#include <print>

struct Caja {
    int monedas;
    operator bool() const { return monedas > 0; }
};

int main() {
    Caja roja{5}, azul{200};
    std::println("{}", roja == azul);
    std::println("{}", roja + azul);
    std::println("{}", roja < 1);
}
