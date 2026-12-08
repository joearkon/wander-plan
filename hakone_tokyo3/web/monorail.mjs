import {kit} from './city_life.mjs?v=043';
export const trackOffset=2.45;
export const railSections=[-trackOffset,trackOffset].flatMap(side=>[
  [side,1.06,1.42,-.76,0x929993],
  [side,1.15,.13,-.045,0xd0cbbf],
  [side,1.12,.19,-.62,0x596671]
]);
  // Local +Z is the cab end. Both operating and stabled cars use the same shell.
export function commuterCar(parent,length,orange,cab){
    const car=kit(),box=car.box,half=length/2;
    const shell=orange?0xc9cdca:0xd2cec3,accent=orange?0xe79a26:0xb93941;
    const glass=0x324956,trim=0x788385;
    box(0,1.79,0,2.62,1.96,length,shell);
    box(0,1.29,0,2.68,.49,length+.01,accent);
    box(0,2.75,0,2.54,.19,length-.04,orange?0xbac0bd:accent);
    for(const side of [-1,1]){
      box(side*1.02,.27,0,.48,1.28,length-.28,trim);
      box(side*1.30,2.32,0,.06,.79,length-.15,orange?shell:accent);
      for(let j=-3;j<=3;j++){
        const z=j*length/8,door=Math.abs(j)===2;
        if(door)box(side*1.344,1.73,z,.045,1.68,.98,trim);
        box(side*1.374,2.16,z,.04,.62,door?.78:1.03,glass);
        box(side*1.396,1.83,z,.035,.046,door?.81:1.08,trim);
        box(side*1.399,2.16,z,.032,.63,.045,trim);
      }
      for(const z of [-half*.65,half*.65]){
        box(side*.73,-.18,z,.27,.8,1.50,0x30393d);
        box(side*1.33,.59,z,.04,.32,1.27,0x556166);
      }
    }
    for(const z of [-length*.25,length*.22]){
      box(0,2.92,z,1.5,.22,1.6,0x999f9d);
      for(let n=-2;n<=2;n++)box(0,3.039,z+n*.23,1.10,.03,.085,0x616d70);
    }
    if(cab){
      box(0,2.11,half+.035,2.37,1.09,.11,glass);
      for(const side of [-1,1]){
        box(side*.82,1.98,half+.125,.035,.47,.038,0x23292b,0,0,-side*.53);
        box(side*.92,2.13,half+.145,.33,.035,.038,0x252a2c,0,0,side*.21);
        box(side*.49,2.11,half+.104,.065,1.07,.04,0x687278);
        box(side*.82,1.35,half+.062,.47,.20,.13,0x383f40);
        box(side*.82,1.35,half+.14,.29,.10,.04,0xf7e3ae);
      }
      box(0,1.85,half+.125,.72,.88,.055,trim);
      box(0,2.03,half+.159,.57,.50,.024,glass);
      for(const side of [-1,1]){
        box(side*.87,.94,half+.08,.32,.18,.09,0x313b40);
        box(side*.87,.94,half+.14,.15,.075,.035,0xdccdab);
        box(side*1.1,2.76,half-.42,.09,.12,.65,trim);
      }
      box(0,2.48,half+.118,.72,.21,.035,0x212a2d);
      box(0,2.48,half+.14,.40,.055,.02,0xe8bb6c);
      box(0,1.04,half+.06,2.57,.31,.13,accent);
    }
    box(0,1.65,-half-.14,2.05,1.87,.29,0x42494a);
    return car.mesh(parent);
  }
