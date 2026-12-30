#include <print>

int main() {
    int notas[]{10, 20, 30};
    int* p = notas;

    int a = *p++;
    std::println("{} {} {}", a, notas, p - notas);
    int b = (*p)++;
    std::println("{} {} {}", b, notas, p - notas);
    int c = ++*p;
    std::println("{} {} {}", c, notas, p - notas);
    int d = *++p;
    std::println("{} {} {}", d, notas, p - notas);
}
