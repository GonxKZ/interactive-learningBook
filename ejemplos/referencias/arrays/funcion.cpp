#include <print>

int doble(int n) { return 2 * n; }

int main() {
    int (&hacer)(int) = doble;
    std::println("{} {}", hacer(21), &hacer == &doble);
}
