#include <print>

bool hay_nota(int& nota) { return &nota != nullptr; }

int main() {
    int* ninguna = nullptr;
    std::println("{}", hay_nota(*ninguna));
}
