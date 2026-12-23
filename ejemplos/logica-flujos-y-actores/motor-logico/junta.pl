junta([], Y, Y).
junta([X|R], Y, [X|S]) :- junta(R, Y, S).
