#include <cstddef>
#include <print>

typedef TIPO otro;

int f(int *a, otro *b) {
    *a = 1;
    *b = otro{};
    return *a;
}

int main() {
    int x = 5;
    std::println("{}", f(&x, reinterpret_cast<otro *>(&x)));
}
