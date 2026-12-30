#include <print>

int main() {
    int notas[5]{4, 6, 8, 9, 5};
    int *primera, *ultima;
    primera = &notas[0];
    ultima = &notas[4];
    std::println("{}", ultima - primera + 1);
}
