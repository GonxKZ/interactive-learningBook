#include <array>
#include <cstddef>
#include <format>
#include <print>
#include <string>
#include <vector>

template <typename T>
struct Partes {
    static std::string dice() { return "nada que separar"; }
};

template <typename T, std::size_t N>
struct Partes<T[N]> {
    static std::string dice() {
        return std::format("{} sitios de {} bytes", N, sizeof(T));
    }
};

template <typename R, typename... Args>
struct Partes<R(Args...)> {
    static std::string dice() {
        return std::format("función de {} parámetros", sizeof...(Args));
    }
};

template <template <typename...> class C, typename T, typename... Mas>
struct Partes<C<T, Mas...>> {
    static std::string dice() {
        return std::format("lleva dentro algo de {} bytes", sizeof(T));
    }
};

int main() {
    std::println("int               {}", Partes<int>::dice());
    std::println("int[3]            {}", Partes<int[3]>::dice());
    std::println("double(int, char) {}", Partes<double(int, char)>::dice());
    std::println("vector<short>     {}", Partes<std::vector<short>>::dice());
    std::println("array<int, 4>     {}", Partes<std::array<int, 4>>::dice());
}
