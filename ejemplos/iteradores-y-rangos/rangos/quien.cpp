#include <forward_list>
#include <iterator>
#include <print>
#include <ranges>
#include <sstream>
#include <string>
#include <vector>

struct Cifras {
    int numero;
    char const* begin() const { return texto.data(); }
    char const* end() const { return texto.data() + texto.size(); }
    std::string texto = std::to_string(numero);
};

template <typename R>
void medir(char const* que) {
    std::println("{:14}{:6}{:6}{:6}", que, std::ranges::range<R>,
                 std::ranges::sized_range<R>,
                 std::ranges::random_access_range<R>);
}

int main() {
    medir<int[4]>("int[4]");
    medir<std::vector<int>>("vector");
    medir<std::forward_list<int>>("forward_list");
    medir<Cifras>("Cifras");
    medir<int>("int");
    for (char c : Cifras{1997}) std::print("{} ", c);
    std::println("");
}
