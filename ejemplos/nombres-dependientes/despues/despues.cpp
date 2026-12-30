#include <print>

namespace geo {
struct Punto {};
}

template <typename T>
void probar(T x) { medir(x); }

int main() { probar(geo::Punto{}); }

namespace geo {
void medir(Punto) { std::println("geo::medir(Punto)"); }
}
