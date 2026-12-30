#include <print>
#include <string>
#include <type_traits>
#include <utility>

template <typename T, typename = int>
struct TieneClear : std::false_type {};
template <typename T>
struct TieneClear<T, std::void_t<decltype(std::declval<T&>().clear())>> : std::true_type {};

int main() { std::println("{}", TieneClear<std::string>::value); }
