#include <algorithm>
#include <deque>
#include <forward_list>
#include <list>
#include <print>
#include <set>

template <typename C>
concept Reverse = requires(C& c) { std::ranges::reverse(c); };
template <typename C>
concept Find = requires(C& c) { std::ranges::find(c, 7); };
template <typename C>
concept Sort = requires(C& c) { std::ranges::sort(c); };
template <typename C>
concept MaxElement = requires(C& c) { std::ranges::max_element(c); };
template <typename C>
concept NthElement =
    requires(C& c) { std::ranges::nth_element(c, c.begin()); };

int main() {
    std::println("1 {}", Reverse<std::forward_list<int>>);
    std::println("2 {}", Find<std::set<int>>);
    std::println("3 {}", Sort<std::deque<int>>);
    std::println("4 {}", MaxElement<std::forward_list<int>>);
    std::println("5 {}", NthElement<std::list<int>>);
    std::println("6 {}", Sort<std::set<int>>);
}
