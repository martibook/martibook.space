// The Beginning: a run over a cliff and a leap into the sea, a slow fall into a black hole, sudden darkness, and then a new world.
// What the stage expects from a moment is described in stage/stage.js.
import {restart,clock} from '../../stage/stage.js';
import {soundTime,soundOn,soundFrom} from '../../stage/sound.js';
import {CUT,OPEN} from './timing.js';
import {createStreet} from './street.js';
import {createHole} from './hole.js';
import {createLeap} from './leap.js';
import {createLeapSound} from './leap-sound.js';
import {createSound} from './sound.js';
import {createRoom} from './room.js';

export default function theBeginning(parts){
  const street=createStreet(parts), hole=createHole(parts), leap=createLeap(parts,hole), sound=createSound(), air=createLeapSound(sound.rise), room=createRoom(parts,street,sound);
  return{
    sound:{
      setup(){sound.setup();air.setup()},
      sound(at){if(leap.over)sound.sound(at);else{sound.rest();air.sound(leap.s)}},
    },
    begin(){street.begin();room.reset();leap.begin()},
    step(was,T){
      if(!leap.over){ // the piece stays at second 0 until the leap is over; then the sound of the fall starts together with its picture
        leap.advance(T-was);air.tick(leap.s,clock);
        if(leap.over&&soundOn())soundFrom(0);
        return 0;
      }
      if(was<OPEN)T=Math.max(T,soundTime()); // after a stutter, catch up with the sound: both must stop in the same instant
      if(was<OPEN&&T>=OPEN&&!street.visible)T=was<CUT?CUT:was; // stay in the dark until there is a street to see
      if(T>=OPEN&&soundOn())sound.play();
      return T;
    },
    // the street is built while there is little else to do, so not during the run and the leap
    prepare(T,still){street.make(still?1e9:leap.running?0:T>=CUT&&T<OPEN?3:1,still||street.PASSES,!!still)},
    draw(T,dt){
      if(T<0)return leap.warm();
      if(!leap.over&&T<CUT)return leap.draw();
      if(T<CUT)return{expo:hole.draw(Math.max(0,T),dt),day:0};
      if(T>=OPEN){const scene=room.scene(T-OPEN,dt);if(scene!='hidden')return{expo:street.draw(T-OPEN,dt,scene),day:1}}
    },
    move(T){if(T>OPEN)street.touched()},
    // no buttons and no words: the first click starts the run. Later a click or tap starts the piece again once the street has settled, but on the open door it leads inside
    ready:(T,first,key)=>!leap.over?T>=0&&leap.waiting:!room.away&&(room.over&&!key||!first&&T-OPEN>30),
    tap(){if(!leap.over)leap.go();else if(room.over)room.enter();else restart()},
    end(){leap.end();room.end()},
    // t: seconds after the click that starts the run
    still(t,tick){
      street.begin();const T=leap.still(t,tick);if(T<0)return 0;
      hole.still(T);return T<OPEN?T:street.still(OPEN,T,tick);
    },
  };
}
