// The Beginning: a leap, a slow fall into a black hole, sudden darkness, and then a new world.
// What the stage expects from a moment is described in stage/stage.js.
import {restart} from '../../stage/stage.js';
import {soundTime,soundOn} from '../../stage/sound.js';
import {CUT,OPEN} from './timing.js';
import {createStreet} from './street.js';
import {createHole} from './hole.js';
import {createSound} from './sound.js';
import {createRoom} from './room.js';

export default function theBeginning(parts){
  const street=createStreet(parts), hole=createHole(parts), sound=createSound(), room=createRoom(parts,street,sound);
  return{
    sound,
    begin(){street.begin();room.reset()},
    step(was,T){
      if(was<OPEN)T=Math.max(T,soundTime()); // after a stutter, catch up with the sound: both must stop in the same instant
      if(was<OPEN&&T>=OPEN&&!street.visible)T=was<CUT?CUT:was; // stay in the dark until there is a street to see
      if(T>=OPEN&&soundOn())sound.play();
      return T;
    },
    prepare(T,still){street.make(still?1e9:T>=CUT&&T<OPEN?3:1,still||street.PASSES,!!still)},
    draw(T,dt){
      if(T<CUT)return{expo:hole.draw(Math.max(0,T),dt),day:0};
      if(T>=OPEN){const scene=room.scene(T-OPEN,dt);if(scene!='hidden')return{expo:street.draw(T-OPEN,dt,scene),day:1}}
    },
    move(T){if(T>OPEN)street.touched()},
    // no buttons and no words: a click or tap starts the piece again once the street has settled, but on the open door it leads inside
    ready:(T,first,key)=>!room.away&&(room.over&&!key||!first&&T-OPEN>30),
    tap(){if(room.over)room.enter();else restart()},
    end:room.end,
    still(t,tick){street.begin();hole.still(t);return t<OPEN?t:street.still(OPEN,t,tick)},
  };
}
