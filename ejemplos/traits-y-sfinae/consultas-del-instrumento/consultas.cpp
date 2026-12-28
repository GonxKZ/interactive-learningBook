// Ocho preguntas a siete tipos, cada uno escrito de ocho maneras.
#include <memory>
#include <print>
#include <string>
#include <type_traits>
#include <vector>

template <class T>
void contesta(char const* escrito) {
    auto si = [](bool uno) { return uno ? '1' : '0'; };
    std::println("{}: {}{}{}{}{}{}{}{}", escrito, si(std::is_const_v<T>), si(std::is_pointer_v<T>),
        si(std::is_reference_v<T>), si(std::is_class_v<T>), si(std::is_integral_v<T>), si(std::is_arithmetic_v<T>),
        si(std::is_same_v<T, int>), si(std::is_copy_constructible_v<T>));
}

using std::string;
template <class T> using unique_ptr = std::unique_ptr<T>;
template <class T> using vector = std::vector<T>;

#define ESCRITO(...) contesta<__VA_ARGS__>(#__VA_ARGS__)
#define DE_OCHO(...) ESCRITO(__VA_ARGS__); ESCRITO(__VA_ARGS__ const); ESCRITO(__VA_ARGS__*); \
    ESCRITO(__VA_ARGS__ const*); ESCRITO(__VA_ARGS__* const); ESCRITO(__VA_ARGS__&); \
    ESCRITO(__VA_ARGS__ const&); ESCRITO(__VA_ARGS__&&)

int main() {
    DE_OCHO(int);
    DE_OCHO(bool);
    DE_OCHO(char);
    DE_OCHO(double);
    DE_OCHO(string);
    DE_OCHO(unique_ptr<int>);
    DE_OCHO(vector<unique_ptr<int>>);
}
