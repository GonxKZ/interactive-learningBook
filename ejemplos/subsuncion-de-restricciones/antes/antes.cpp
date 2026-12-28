#include <concepts>
#include <print>

void ver(std::signed_integral auto) { std::println("con signo"); }
void ver(long) { std::println("long"); }

template <std::copyable T>
void ir(T) { std::println("se copia"); }
template <typename T>
void ir(T*) { std::println("puntero"); }

int main() {
    ver(1);
    ver(1L);
    int n = 7;
    ir(n);
    ir(&n);
}
