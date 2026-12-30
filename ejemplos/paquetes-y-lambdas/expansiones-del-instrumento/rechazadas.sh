# Cada expresión, en una función con un paquete `n` de tres valores y uno suelto, `x`. Se mira si compila.
while read -r expresion; do
  "$1" -std=c++23 -w -fsyntax-only -DEXPRESION="$expresion" rechazadas.cpp 2>/dev/null && dice=compila || dice='no compila'
  echo "$expresion: $dice"
done <<'FIN'
f(n...)
(... + (n * n))
((n * n) + ...)
(x + ... + n)
f(n * (... * n)...)
n(x)
f(n())
f(n(x)...)
(n * ... * n())
f(g((n + ... + n)...))
(... - (n * ... * n))
(... + n * n)
(n * n + ...)
(1 + 2 + ... + n)
f(n + ...)
f(n)
FIN
