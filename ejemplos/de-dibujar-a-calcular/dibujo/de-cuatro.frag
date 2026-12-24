#version 300 es
precision highp float;
uniform highp sampler2D antes;
out float color;

void main() {
    ivec2 p = 2 * ivec2(gl_FragCoord.xy);
    color = texelFetch(antes, p, 0).r + texelFetch(antes, p + ivec2(1, 0), 0).r
          + texelFetch(antes, p + ivec2(0, 1), 0).r + texelFetch(antes, p + ivec2(1, 1), 0).r;
}
