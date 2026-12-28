#include <iterator>
#include <list>
#include <print>
#include <string>
#include <type_traits>
#include <vector>

template <typename It>
struct Tramo {
    It desde, hasta;
};

template <typename T>
class Total {
public:
    template <typename It>
    Total(It desde, It hasta) {
        for (; desde != hasta; ++desde) suma_ = suma_ + *desde;
    }
    T const& ver() const { return suma_; }

private:
    T suma_{};
};

template <typename It>
Total(It, It) -> Total<typename std::iterator_traits<It>::value_type>;

int main() {
    std::vector<std::string> silabas{"es", "tra", "tos"};
    Tramo tramo{silabas.begin(), silabas.end()};
    Total total(tramo.desde, tramo.hasta);
    std::println("{}", total.ver());
}
