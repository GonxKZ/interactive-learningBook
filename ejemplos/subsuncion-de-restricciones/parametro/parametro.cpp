#include <concepts>
#include <tuple>

template <typename T, template <typename> concept C>
constexpr bool cumplen = false;
template <typename... Ts, template <typename> concept C>
constexpr bool cumplen<std::tuple<Ts...>, C> = (C<Ts> && ...);

static_assert(cumplen<std::tuple<int, long>, std::integral>);
