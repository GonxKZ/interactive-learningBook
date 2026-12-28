#include <print>
#include <vector>

int main() {
    std::vector v{10, 20, 30, 40};
    auto primero = v.begin();
    v.push_back(50);
    std::println("{}", *primero);
}
