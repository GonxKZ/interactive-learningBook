#include <print>

class Fraccion {
public:
    Fraccion(int num, int den) : num_{num}, den_{den} {}
    bool operator==(const Fraccion&) const = default;

private:
    int num_;
    int den_;
};

int main() {
    Fraccion media{1, 2};
    Fraccion otra{1, 2};
    Fraccion dos_cuartos{2, 4};
    std::println("media == otra         {}", media == otra);
    std::println("&media == &otra       {}", &media == &otra);
    std::println("media == dos_cuartos  {}", media == dos_cuartos);
}
