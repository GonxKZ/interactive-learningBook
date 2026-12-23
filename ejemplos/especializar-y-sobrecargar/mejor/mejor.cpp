#include <print>

void pagar(int euros, double interes) { std::println("int {}, double {}", euros, interes); }
void pagar(double euros, int meses) { std::println("double {}, int {}", euros, meses); }

int main() {
    pagar(20, 1.5);
    pagar(19.9, 12);
#ifdef DOS
    pagar(20, 12);
#endif
}
