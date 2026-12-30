#include <print>

struct Nota {
    int valor;
    explicit Nota(int v) : valor{v} {}
};

int main() {
    double media = 7.8;
    Nota redondeada{int(media)};
    std::println("{}", redondeada.valor);
}
