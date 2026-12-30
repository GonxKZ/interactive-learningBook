#include <algorithm>
#include <cstddef>
#include <iterator>
#include <print>
#include <vector>

template <typename C>
class AlFinal {
public:
    using difference_type = std::ptrdiff_t;

    explicit AlFinal(C& c) : c_(&c) {}
    AlFinal& operator=(typename C::value_type const& x) {
        c_->push_back(x);
        return *this;
    }
    AlFinal& operator*() { return *this; }
    AlFinal& operator++() { return *this; }
    AlFinal operator++(int) { return *this; }

private:
    C* c_;
};
static_assert(std::output_iterator<AlFinal<std::vector<int>>, int>);

int main() {
    std::vector v{5, 3, 9, 1};
    std::vector<int> w;
    std::copy(v.begin(), v.end(), AlFinal(w));
    std::println("{}", w);
}
