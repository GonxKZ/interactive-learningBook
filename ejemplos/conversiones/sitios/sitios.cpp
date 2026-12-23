#include <print>

double mitad(double x) { return x / 2; }
int redondeado(double x) { return x + 0.5; }

int main() {
    double saldo = 7;
    saldo = 'A';
    std::println("{}", saldo);
    std::println("{}", mitad(9));
    std::println("{}", redondeado(4.6));
    std::println("{}", 1 + 0.5);
    if (int quedan = 3 - 1) std::println("quedan {}", quedan);
}
