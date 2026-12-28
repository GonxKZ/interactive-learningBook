#include <print>

int main() {
    int n = 300;
    long largo = 16777217;
    double precio = 3.9;
    double poco = 0.4;
    int deuda = -2;

    char c = n;
    float f = largo;
    int entero = precio;
    bool hay = poco;
    unsigned u = deuda;

    std::println("{} {} {} {} {}", int{c}, f, entero, hay, u);
}
