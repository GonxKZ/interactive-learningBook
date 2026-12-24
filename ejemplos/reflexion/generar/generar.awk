# Escribe la función que da el nombre de cada valor de un enum.
/^enum class/ { tipo = $3; print "constexpr std::string_view nombre(" tipo " valor) {"; dentro = 1; next }
/^}/ && dentro { print "    return \"?\";"; print "}"; dentro = 0 }
dentro { gsub(/[ ,]/, ""); print "    if (valor == " tipo "::" $0 ") return \"" $0 "\";" }
