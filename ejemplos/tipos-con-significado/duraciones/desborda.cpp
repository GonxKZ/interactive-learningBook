#include <chrono>
#include <print>

int main() {
    std::chrono::duration<int> tres{3};
    std::chrono::duration<int, std::nano> n = tres;
    std::println("{}", n);
}
