#include <concepts>
#include <print>
#include <string>
#include <vector>

template <typename T>
concept A = requires(T t) { t.size(); };
template <typename T>
concept B = requires(T t) { t.size() > 100; };
template <typename T>
concept C = requires(T t) { { t.size() } -> std::same_as<int>; };
template <typename T>
concept D = requires(T t) { requires std::integral<decltype(t.size())>; };
template <typename T>
concept E = requires { typename T::value_type; } && !std::integral<T>;

template <typename T>
void contestar(char const* que) {
    std::println("{:<12} {:d} {:d} {:d} {:d} {:d}", que, A<T>, B<T>, C<T>,
                 D<T>, E<T>);
}

int main() {
    std::println("{:<12} A B C D E", "");
    contestar<std::string>("string");
    contestar<std::vector<int>>("vector<int>");
    contestar<int>("int");
}
