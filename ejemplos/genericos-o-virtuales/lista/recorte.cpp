#include <memory>
#include <print>
#include <string_view>
#include <type_traits>
#include <vector>

struct Animal {
    virtual ~Animal() = default;
    virtual std::string_view ruido() const { return "..."; }
};
struct Perro : Animal {
    std::string_view ruido() const override { return "guau"; }
};

static_assert(std::is_convertible_v<Perro*, Animal*>);
static_assert(
    !std::is_convertible_v<std::vector<Perro>*, std::vector<Animal>*>);

int main() {
    std::vector<Animal> valores;
    valores.push_back(Perro{});
    std::vector<std::unique_ptr<Animal>> punteros;
    punteros.push_back(std::make_unique<Perro>());
    std::println("{} {}", valores[0].ruido(), punteros[0]->ruido());
}
