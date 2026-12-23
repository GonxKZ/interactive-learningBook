#pragma once
// El que mide las llama siempre de verdad, para que su bucle se pueda mirar.
[[gnu::noinline]] double suma(const double* v, int n);
[[gnu::noinline]] int suma(const int* v, int n);
[[gnu::noinline, gnu::ms_abi]] double suma_en_windows(const double* v, int n);
