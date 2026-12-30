#include <concepts>
#include <memory>
#include <print>

struct SinCrear {
    explicit SinCrear(int x) : x{x} {}
    int x;
};
struct SinIgual { int x; };

void ver(std::movable auto const&) { std::println("se mueve"); }
void ver(std::copyable auto const&) { std::println("y se copia"); }
void ver(std::semiregular auto const&) { std::println("y se crea sin decir nada"); }
void ver(std::regular auto const&) { std::println("y se compara"); }

int main() {
    ver(std::unique_ptr<int>{});
    ver(SinCrear{1});
    ver(SinIgual{1});
    ver(1);
}
