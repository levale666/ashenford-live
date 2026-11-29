// Original, procedural Dorian lute/flute loop. No audio downloads or third-party recordings.
export class Soundscape{
 constructor(){this.enabled=false;this.note=0;}
 async toggle(){this.enabled=!this.enabled;if(this.enabled){this.ctx??=new AudioContext();await this.ctx.resume();this.timer=setInterval(()=>this.music(),350);this.music();}else{clearInterval(this.timer);await this.ctx?.suspend();}return this.enabled;}
 tone(freq,duration,gain=.025,type='triangle',slide=1){if(!this.enabled||!this.ctx)return;const c=this.ctx,o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(25,freq*slide),t+duration);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g).connect(c.destination);o.start();o.stop(t+duration+.02);}
 music(){const notes=[0,7,12,10,7,5,3,5,0,7,12,14,12,10,7,5,3,7,10,12,10,7,5,3,0,3,5,7,5,3,2,0],n=this.note++%notes.length;this.tone(146.83*2**(notes[n]/12),.75,.018);if(n%4===0)this.tone(73.42*2**([0,0,3,5][Math.floor(n/8)]/12),1.3,.012,'sine');}
 effect(kind){if(kind==='lute'){this.tone(392,.22,.018,'triangle',.92);this.tone(587.33,.15,.009,'sine',.95);return;}const f={melee:170,greatsword:100,arrow:520,bolt:290,dagger:230,magic:660,holy:820,rune:246,hit:90,death:130,level:880}[kind]||260;this.tone(f,kind==='death'?.8:.2,.025,kind==='hit'?'sawtooth':'triangle',kind==='level'?1.5:.4);}
}
