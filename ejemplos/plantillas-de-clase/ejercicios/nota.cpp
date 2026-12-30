#include <print>
#include <variant>

struct Lanza {
    operator int() const { throw 42; }
};

int main() {
    std::variant<float, int> v = 12.0F;
    try {
        v.emplace<int>(Lanza{});
    } catch (int) {
        std::println("ha lanzado");
    }
    if (v.valueless_by_exception())
        std::println("se ha quedado sin nada");
    else if (float const* sigue = std::get_if<float>(&v))
        std::println("sigue teniendo {}", *sigue);
}
