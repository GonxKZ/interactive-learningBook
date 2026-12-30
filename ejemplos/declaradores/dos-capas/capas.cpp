#include <print>

int main() {
    int uno = 1, dos = 2, tres = 3;
    int fila[3]{10, 20, 30};

    int* a[3]{&uno, &dos, &tres};
    int (*b)[3] = &fila;

    std::println("{} {}", *a[2], (*b)[2]);
    std::println("{} {}", sizeof a, sizeof b);
}
