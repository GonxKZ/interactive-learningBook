#include <print>

int n = 7;
int *p = &n, a[3]{10, 20, 30}, f();

int main() {
    int suma = *p + a[1] + f();
    std::println("{}", suma);
}

int f() { return 100; }
