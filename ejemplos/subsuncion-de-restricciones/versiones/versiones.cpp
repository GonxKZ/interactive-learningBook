#include <concepts>
#include <print>
#include <string>

template <typename T>
struct Clase { static constexpr auto dice = "otra cosa"; };

template <std::integral T>
struct Clase<T> { static constexpr auto dice = "un entero"; };

template <std::signed_integral T>
struct Clase<T> { static constexpr auto dice = "un entero con signo"; };

int main() {
    std::println("int       {}", Clase<int>::dice);
    std::println("unsigned  {}", Clase<unsigned>::dice);
    std::println("string    {}", Clase<std::string>::dice);
}
