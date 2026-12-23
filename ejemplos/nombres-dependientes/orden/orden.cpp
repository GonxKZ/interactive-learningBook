#include <print>

namespace geo {
struct Punto {};
}

void medir(int) { std::println("::medir(int)"); }

template <typename T>
void probar(T x) { medir(x); }

void medir(double) { std::println("::medir(double)"); }

namespace geo {
void medir(Punto) { std::println("geo::medir(Punto)"); }
}

int main() {
    probar(2.5);
    probar(geo::Punto{});
    medir(2.5);
}
