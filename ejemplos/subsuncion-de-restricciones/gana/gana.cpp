#include <concepts>
#include <print>

void di(std::integral auto) { std::println("entero"); }
void di(std::signed_integral auto) { std::println("entero con signo"); }

int main() {
    di(1);
    di(1u);
}
