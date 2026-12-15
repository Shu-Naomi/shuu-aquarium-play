// Time-based additive controls in Shu's local space. The pose keys already
// carry the large changes of posture and the vertical bounce of each step.
const {sin, cos, PI, min, max} = Math;
const tau = 2 * PI;
const clamp = (n,lo,hi) => max(lo,min(n,hi));
function ease(t) {
  const u = clamp(t,0,1);
  return u*u*(3-2*u);
}
function cue(t,at,rise,hold,fall) {
  const s = t-at;
  return ease(s/rise) * (1-ease((s-rise-hold)/fall));
}

function eyelids(t) {
  // Brief closure, then a softer opening. One occasional double blink.
  const s = t % 20.8;
  return cue(s,2.64,.072,.041,.125)
       + cue(s,6.11,.089,.050,.162)
       + cue(s,9.06,.069,.034,.112)
       + cue(s,9.40,.065,.030,.115)
       + cue(s,14.82,.090,.072,.169)
       + cue(s,18.51,.079,.052,.126);
}

export function motion(t,view,weights,pet=0,tickle=0) {
  const [stand,sit,look,sniff,walk,wag] = weights;
  const idle = stand+sit;
  const happy = max(pet,tickle*.7);
  const attention = (idle+.35*look)*(1-happy);
  const side = sin(view.a);
  // Facing away, relax the neck instead of tracking the player backwards.
  const follow = side*ease((cos(view.a)+.85)/1.07);
  const breath = sin(t*2.68+.38*sin(.85*t));
  const step = tau*1.45*t;
  const alert = t%16.9;
  // A fish passes overhead, a little sound from the other side, then
  // attention returns to the player. Eyes lead the nose by a few frames.
  const fish = cue(alert,3.64,.51,.64,.64);
  const sound = cue(alert,10.53,.38,.82,.47);
  const seek = cue(alert,3.51,.13,1.03,.28)-cue(alert,10.41,.12,.94,.29);
  const tilt = cue(alert,.59,.47,.91,.48)-cue(alert,7.18,.4,.75,.54)
             + cue(alert,13.87,.48,.52,.49);
  const trail = 4.38*t+.49*sin(2.04*t);
  const noses = sniff*(1-.87*pet);
  const sweep = noses*sin(trail);
  const snuffle = noses*sin(t*24+.58*sin(5.19*t))*(.52+.48*cos(trail*2));
  const rub = pet*sin(4.47*t+.42*sin(t*2.1));

  const roll = idle*(.027+.016*sin(t*1.43))+.018*sit
             + attention*(.096*tilt-.105*sound-.045*fish)
             + .045*sweep+.060*wag*sin(4.12*t)+.096*rub+.056*tickle;
  const pitch = -.034-.011*breath-.26*(view.pitch-.15)*(idle+.42*wag)
              + attention*(-.100*fish+.034*sound+.016*tilt)
              - .034*look*sin(t*2.12)-.04*wag
              + .092*noses+.044*noses*cos(trail*2)+.015*snuffle
              - pet*(.199+.24*sniff+.036*cos(t*4.47))-.03*tickle;
  const yaw = follow*(.69*idle+.09*walk+.22*look+.34*wag+.10*pet)
            + attention*(.115*fish-.172*sound+.017*sin(.98*t))
            + .20*sweep+.031*walk*sin(step-.39)+.062*rub
            + .125*tickle*side;
  const dx = .003*breath+.040*sniff+.006*snuffle-.007*pet;
  const dy = .025*sweep+.009*walk*sin(step-.85)+.012*rub+.008*attention*(fish-sound);
  const dz = .0055*breath-.023*noses+.004*snuffle+.009*pet+.005*attention*fish;

  // The nearer ear reacts first. The ear on the other side only half follows.
  const listen = t%12.25;
  const l = cue(listen,1.89,.09,.04,.23)+cue(listen,8.03,.11,.09,.24);
  const r = cue(listen,4.35,.10,.04,.20)+cue(listen,4.71,.08,.03,.19);
  const comfort=ease((pet-.05)/.88);
  const droop=.015+comfort*(.975+.094*rub)+.24*tickle+.088*wag+.047*noses;
  const spring = .037*walk*cos(2*step-.52)+.014*breath;
  const leftEar = clamp(droop+spring+.171*l+.043*r-.068*sound+.041*rub,0,1.16);
  const rightEar = clamp(droop+spring+.036*l+.164*r+.083*sound-.041*rub+.012,0,1.16);

  // Eyelids relax with the cheeks. A natural blink can still close them.
  const blink=max(eyelids(t),comfort,.29*wag,.55*tickle);
  const gazeX = .0038*follow+.0019*attention*seek+.0011*sweep;
  const gazeY = .001+.003*look+.0018*attention*seek-.0024*sniff+.003*(view.pitch-.18);

  const greeting = idle*(1-ease((t-2.06)/.48));
  const excited = max(wag,.70*tickle);
  const panting = .5+.5*sin(12.4*t+.83*sin(1.67*t));
  const quiet = idle*(.013+.009*breath+.007*fish+.012*sound)
              + .046*look + walk*(.26+.047*panting);
  const smile=.91+.036*breath+.046*rub;
  const pant=(quiet*(1-excited)+excited*(.69+.098*panting))*(1-pet)+smile*pet;
  const tongue=ease((pant-.30)/.29);

  // Short bouts of wagging with pauses. The walk follows the alternating
  // hips. During pets the tail speeds up and the collar trails the motion.
  const rush = cue(alert,.42,.45,1.13,.71)+cue(alert,5.29,.33,.58,.68)
             + cue(alert,11.91,.46,1.48,.80);
  const pace = 12.7*t+.78*sin(2.34*t)+.23*sin(5.72*t);
  const resting = .062*sin(3.46*t)+.049*breath
                + .33*idle*rush*sin(9.62*t)+.338*walk*sin(step-.68);
  const swing = (.87+.09*sin(3.16*t))*sin(pace);
  const wagPower = max(wag,pet,tickle,.75*greeting);
  const sw = resting*(1-wagPower)+swing*wagPower;
  const tag = .015*breath+.035*attention*(tilt-sound)+.183*walk*sin(step-1.2)
            + .089*noses*sin(trail-.66)+.075*wagPower*sin(pace-.67)+.055*rub;
  return {roll,pitch,yaw,dx,dy,dz,leftEar,rightEar,blink,pant,tongue,sw,tag,gazeX,gazeY};
}
