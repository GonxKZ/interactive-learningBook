#include <functional>
#include <memory>
#include <print>
#include <string_view>
#include <type_traits>
#include <vector>

struct Animal {
    virtual ~Animal() = default;
};
struct Perro : Animal {};

template <class De, class A>
void vale(std::string_view que) {
    std::println("{:<3} {}", std::is_convertible_v<De, A> ? "sí" : "no", que);
}

int main() {
    vale<Perro*, Animal*>("1. Perro* a Animal*");
    vale<std::vector<Perro*>, std::vector<Animal*>>("2. vector<Perro*> a vector<Animal*>");
    vale<std::unique_ptr<Perro>, std::unique_ptr<Animal>>("3. unique_ptr<Perro> a unique_ptr<Animal>");
    vale<Perro**, Animal**>("4. Perro** a Animal**");
    vale<std::function<void(Animal*)>, std::function<void(Perro*)>>("5. void(Animal*) a void(Perro*)");
    vale<std::function<void(Perro*)>, std::function<void(Animal*)>>("6. void(Perro*) a void(Animal*)");
    vale<int**, int const**>("7. int** a int const**");
    vale<void (*)() noexcept, void (*)()>("8. void() noexcept a void()");
}
