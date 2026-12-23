#include <iterator>
#include <print>
#include <ranges>
#include <utility>
#include <vector>

template <std::ranges::view V>
class Cada : public std::ranges::view_interface<Cada<V>> {
public:
    Cada(V v, int paso) : v_(std::move(v)), paso_(paso) {}

    class iterator {
    public:
        using value_type = std::ranges::range_value_t<V>;
        using difference_type = std::ptrdiff_t;

        iterator() = default;
        iterator(std::ranges::iterator_t<V> i,
                 std::ranges::sentinel_t<V> fin, int paso)
            : i_(i), fin_(fin), paso_(paso) {}
        decltype(auto) operator*() const { return *i_; }
        iterator& operator++() {
            std::ranges::advance(i_, paso_, fin_);
            return *this;
        }
        iterator operator++(int) {
            iterator antes = *this;
            ++*this;
            return antes;
        }
        bool operator==(iterator const& i) const { return i_ == i.i_; }
        bool operator==(std::default_sentinel_t) const {
            return i_ == fin_;
        }

    private:
        std::ranges::iterator_t<V> i_{};
        std::ranges::sentinel_t<V> fin_{};
        int paso_ = 1;
    };

    auto begin() { return iterator(v_.begin(), v_.end(), paso_); }
    auto end() { return std::default_sentinel; }

private:
    V v_;
    int paso_;
};

int main() {
    std::vector v{0, 1, 2, 3, 4, 5, 6, 7};
    Cada cada3(std::views::all(v), 3);
    std::println("{}", cada3);
    auto menos = [](int n) { return -n; };
    std::println("{}", cada3 | std::views::transform(menos));
}
