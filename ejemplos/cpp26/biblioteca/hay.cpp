#include <cstdio>
#include <list>
#include <ranges>
#include <text_encoding>
#include <vector>

int main() {
    // region: hay
    std::vector<int> ayer{7, 9};
    std::list<int> hoy{4, 8, 6};
    for (const int nota : std::views::concat(ayer, hoy)) std::printf("%d ", nota);
    std::puts("");

    constexpr auto escrito = std::text_encoding::literal();
    std::printf("los textos del programa están en %s\n", escrito.name());
    std::printf("quien lo ejecuta usa %s\n", std::text_encoding::environment().name());
    // endregion
}
