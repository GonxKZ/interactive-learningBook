template <typename T>
struct Dime;

int const* (*crear(int))(double);

Dime<decltype(crear)> que_eres;
