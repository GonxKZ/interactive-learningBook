#include <ranges>
#include <type_traits>
#include <vector>

int main() {
    std::vector v{1, 2, 3, 4};
    bool (*par)(int) = [](int n) { return n % 2 == 0; };
    int (*cuadrado)(int) = [](int n) { return n * n; };

    using namespace std::ranges;
    auto con_barras = v | views::filter(par) | views::transform(cuadrado);
    auto con_parentesis =
        views::transform(views::filter(v, par), cuadrado);
    static_assert(std::is_same_v<decltype(con_barras),
                                 decltype(con_parentesis)>);

    using Pares = filter_view<ref_view<std::vector<int>>, bool (*)(int)>;
    using Todo = transform_view<Pares, int (*)(int)>;
    static_assert(std::is_same_v<decltype(con_barras), Todo>);
}
