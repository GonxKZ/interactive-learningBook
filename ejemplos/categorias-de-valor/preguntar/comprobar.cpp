#include <type_traits>
#include <utility>

// region: comprobar
int&& r = 42;

static_assert(std::is_same_v<decltype(r), int&&>);               // el tipo con que se declaró
static_assert(std::is_same_v<decltype((r)), int&>);              // un lvalue de tipo int
static_assert(std::is_same_v<decltype((std::move(r))), int&&>);  // un xvalue de tipo int
static_assert(std::is_same_v<decltype((42)), int>);              // un prvalue de tipo int
// endregion
