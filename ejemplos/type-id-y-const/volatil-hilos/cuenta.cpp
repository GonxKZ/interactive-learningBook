#include <thread>

volatile int cuenta = 0;

void contar() {
    for (int i = 0; i < 1000; ++i) cuenta = cuenta + 1;
}

int main() {
    std::jthread uno(contar);
    std::jthread dos(contar);
}
