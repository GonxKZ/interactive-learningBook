#include <array>
#include <cstddef>
#include <print>

// region: columnas
struct Particulas {
    std::array<float, 1000> x;
    std::array<float, 1000> y;
    std::array<int, 1000> vecinas;
    std::array<double, 1000> masa;
};
// endregion

int main() {
    Particulas todas{};
    todas.masa[7] = 0.5;
    std::println("{} {} {} {}, {} bytes", offsetof(Particulas, x), offsetof(Particulas, y), offsetof(Particulas, vecinas),
                 offsetof(Particulas, masa), sizeof(Particulas));
}
