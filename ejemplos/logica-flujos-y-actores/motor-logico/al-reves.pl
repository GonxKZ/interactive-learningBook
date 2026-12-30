ordena(X, Y) :- ordenada(Y), permuta(X, Y).

permuta([], []).
permuta(X, [E|R]) :- quita(E, X, S), permuta(S, R).

quita(E, [E|R], R).
quita(E, [A|R], [A|S]) :- quita(E, R, S).

ordenada([]).
ordenada([X]).
ordenada([X, Y|R]) :- menor(X, Y), ordenada([Y|R]).

menor(1, 2). menor(1, 3). menor(1, 4). menor(1, 5). menor(1, 6). menor(1, 7).
menor(2, 3). menor(2, 4). menor(2, 5). menor(2, 6). menor(2, 7).
menor(3, 4). menor(3, 5). menor(3, 6). menor(3, 7).
menor(4, 5). menor(4, 6). menor(4, 7).
menor(5, 6). menor(5, 7).
menor(6, 7).
