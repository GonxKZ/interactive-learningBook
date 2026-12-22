class Particula
  attr_reader :x

  def initialize(x, v)
    @x = x
    @v = v
  end

  def mover
    @x = @x + @v
  end
end

p = Particula.new(0, 3)
for paso in 1..3 do
  p.mover
  puts "paso #{paso}: x = #{p.x}"
end
