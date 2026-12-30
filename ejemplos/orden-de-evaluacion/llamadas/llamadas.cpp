#include <print>

int i = 1;

int sube() { return ++i; }

int main() {
    int n = sube() + sube();
    std::println("{}", n);
}
