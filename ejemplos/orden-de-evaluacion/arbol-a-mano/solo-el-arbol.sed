/ReturnStmt/,$ {
    # Una conversión envuelve a lo que convierte. Se quita, y lo de dentro ocupa su sitio.
    /ImplicitCastExpr/ { N; s/ImplicitCastExpr.*-(DeclRefExpr)/\1/ }
    s/ 0x[0-9a-f]+//g
    s/ <[^>]*>//
    s/^    //
    p
}
