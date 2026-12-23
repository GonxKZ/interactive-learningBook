#include <type_traits>
#include <utility>

std::pair<int, double> par{1, 2.5};
auto& [a, b] = par;

static_assert(std::is_same_v<decltype(a), int>);
static_assert(std::is_same_v<decltype((a)), int&>);

int main() {}
