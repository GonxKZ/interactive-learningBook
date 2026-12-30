#include <print>

void ver(int x, int y) { std::println("{} {}", x, y); }

int main() {
    int i = 1;
    ver(++i, ++i);
}
