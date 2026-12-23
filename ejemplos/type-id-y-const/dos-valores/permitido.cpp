#include <print>

void rellenar(int const* p) { *const_cast<int*>(p) = 99; }

int main() {
    int hueco = 0;
    rellenar(&hueco);
    std::println("{}", hueco);
}
