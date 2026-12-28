#include <print>
#include <type_traits>

template <typename A, typename B>
std::common_type_t<A, B> mayor(A a, B b) { return a < b ? b : a; }

int main() { std::println("{}", mayor(-1, 1U)); }
