#include <print>
#include <vector>

struct Animal {
    virtual ~Animal() = default;
};
struct Perro : Animal {
    int huesos = 3;
};

int main(int argc, char**) {
    if (argc == 1) {
        Animal animal;
        Perro& perro = static_cast<Perro&>(animal);
        std::println("{}", perro.huesos);
    } else {
        std::vector<int> notas{7, 9, 4};
        int const& primera = notas.front();
        notas.push_back(10);
        std::println("{}", primera);
    }
}
