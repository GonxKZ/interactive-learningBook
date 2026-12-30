#include <cstdio>

extern "C" void sumar_dos_veces(int& total, const int& paso);

int main() {
    int n = 1;
    sumar_dos_veces(n, n);
    std::printf("%d\n", n);
}
