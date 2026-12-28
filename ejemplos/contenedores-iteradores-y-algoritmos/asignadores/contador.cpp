#include <cstddef>
#include <list>
#include <new>
#include <print>
#include <type_traits>
#include <vector>

template <typename T>
struct Avisa {
    using value_type = T;
    Avisa() = default;
    template <typename U>
    Avisa(Avisa<U> const&) {}

    T* allocate(std::size_t n) {
        std::println("pide {} de {} bytes", n, sizeof(T));
        return static_cast<T*>(::operator new(n * sizeof(T)));
    }
    void deallocate(T* p, std::size_t) { ::operator delete(p); }
    bool operator==(Avisa const&) const = default;
};

int main() {
    std::vector<int, Avisa<int>> v{1, 2, 3};
    v.push_back(4);
    std::list<int, Avisa<int>> l{1, 2};
    std::println("{}", std::is_same_v<decltype(v), std::vector<int>>);
}
