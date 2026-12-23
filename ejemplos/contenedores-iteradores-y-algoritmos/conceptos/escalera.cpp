#include <deque>
#include <forward_list>
#include <iterator>
#include <list>
#include <print>
#include <string_view>
#include <vector>

template <std::input_or_output_iterator I>
constexpr std::string_view categoria() {
    if constexpr (std::contiguous_iterator<I>) return "contiguo";
    else if constexpr (std::random_access_iterator<I>) return "aleatorio";
    else if constexpr (std::bidirectional_iterator<I>) return "bidireccional";
    else if constexpr (std::forward_iterator<I>) return "de avance";
    else if constexpr (std::input_iterator<I>) return "de entrada";
    else return "de salida";
}

using Relleno = std::back_insert_iterator<std::vector<int>>;

int main() {
    std::println("int*           {}", categoria<int*>());
    std::println("vector         {}", categoria<std::vector<int>::iterator>());
    std::println("deque          {}", categoria<std::deque<int>::iterator>());
    std::println("list           {}", categoria<std::list<int>::iterator>());
    std::println("forward_list   {}",
                 categoria<std::forward_list<int>::iterator>());
    std::println("istream        {}", categoria<std::istream_iterator<int>>());
    std::println("back_inserter  {}", categoria<Relleno>());
}
