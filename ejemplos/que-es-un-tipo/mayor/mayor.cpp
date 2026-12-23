#include <print>

int mayor(int a, int b) {
    if (a > b) {
        return b;
    }
    return a;
}

int main() {
    std::println("{}", mayor(3, 7));
}
