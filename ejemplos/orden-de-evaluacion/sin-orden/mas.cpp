#include <print>

int main() {
    int i = 1;
    int n = ++i + ++i;
    std::println("{}", n);
}
