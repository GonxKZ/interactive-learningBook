#include <print>

constexpr const char* donde() {
    if consteval { return "compilador"; }
    return "programa";
}

const char* de_fuera = donde();

int main() {
    const char* local = donde();
    constexpr const char* exigida = donde();
    static const char* estatica = donde();

    std::println("fuera de las funciones  {}", de_fuera);
    std::println("local                   {}", local);
    std::println("local constexpr         {}", exigida);
    std::println("local static            {}", estatica);
    std::println("argumento               {}", donde());
}
