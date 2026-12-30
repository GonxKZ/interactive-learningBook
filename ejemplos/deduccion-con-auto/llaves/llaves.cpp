#include <initializer_list>
#include <type_traits>

auto a = {1, 2};
auto b = {1};
auto c{1};
int d = {1};

static_assert(std::is_same_v<decltype(a), std::initializer_list<int>>);
static_assert(std::is_same_v<decltype(b), std::initializer_list<int>>);
static_assert(std::is_same_v<decltype(c), int>);
static_assert(std::is_same_v<decltype(d), int>);

int main() {}
