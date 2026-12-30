#include <print>

int van = 0;
int coger() { return ++van; }

struct Mano { int ada, blas; };

void repartir(int ada, int blas) {
    std::print("Ada {} Blas {} | ", ada, blas);
}

int main() {
    repartir(coger(), coger());
    Mano mano{coger(), coger()};
    std::println("Ada {} Blas {}", mano.ada, mano.blas);
}
