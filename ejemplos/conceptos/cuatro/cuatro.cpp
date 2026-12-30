#include <array>
#include <concepts>
#include <cstddef>
#include <list>
#include <memory>
#include <print>
#include <vector>

template <typename L>
concept Lista = requires(L const& l, std::size_t i) {
    l[i];
    typename L::value_type;
    { l.size() } noexcept -> std::convertible_to<std::size_t>;
    requires std::copyable<typename L::value_type>;
};

int main() {
    std::println("vector<int>              {}", Lista<std::vector<int>>);
    std::println("array<int, 3>            {}", Lista<std::array<int, 3>>);
    std::println("list<int>                {}", Lista<std::list<int>>);
    std::println("int[3]                   {}", Lista<int[3]>);
    std::println("vector<unique_ptr<int>>  {}",
                 Lista<std::vector<std::unique_ptr<int>>>);
}
