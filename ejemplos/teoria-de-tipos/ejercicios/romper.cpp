#include <print>
#include <vector>

template <class T>
std::vector<T> uno_de_cada_dos(std::vector<T> const& v) {
    std::vector<T> r;
    for (std::size_t i = 0; i < v.size(); i += 2) r.push_back(v[i]);
    return r;
}

template <>
std::vector<int> uno_de_cada_dos(std::vector<int> const&) {
    return {42};
}

int main() {
    std::println("{}", uno_de_cada_dos(std::vector{'a', 'b', 'c'}));
    std::println("{}", uno_de_cada_dos(std::vector{1, 2, 3}));
}
