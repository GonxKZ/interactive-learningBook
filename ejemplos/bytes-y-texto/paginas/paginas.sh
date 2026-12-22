for juego in ISO-8859-1 CP437 ISO-8859-7 CP1251 ISO-8859-8; do
    printf '%-11s %s\n' $juego "$(printf '\xe9' | iconv -f $juego -t UTF-8)"
done
