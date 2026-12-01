export function silhouetteRadius(a,t=0){
 return 1+.05*Math.sin(a*3+.5)+.034*Math.sin(a*5-1.2)+.016*Math.sin(a*8+.9)+.025*Math.cos(a+.6)+.006*Math.sin(a*2+t*.6);
}
export const SILHOUETTE_GLSL=`
float kemRadius(float a,float t){return 1.+.05*sin(a*3.+.5)+.034*sin(a*5.-1.2)+.016*sin(a*8.+.9)+.025*cos(a+.6)+.006*sin(a*2.+t*.6);}
vec3 shapeKem(vec3 p,float t){float a=atan(p.y,p.x);p.xy*=kemRadius(a,t)*vec2(1.02,.98);return p;}
`;
export function orbitPoint(a){return {x:1.28*Math.cos(a),y:.18*Math.sin(a)-.035,z:.7*Math.sin(a)};}
