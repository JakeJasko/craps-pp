var rc={lounge:"Lounge Jazz",tension:"Point Tension",disaster:"Disaster Warp",arcade:"Acid Arcade"},ar=[48,53,58,51,55],Qh={maj7:[0,4,7,11],maj9:[0,4,7,11,14],min7:[0,3,7,10],min9:[0,3,7,10,14],dom7:[0,4,7,10],dom13:[0,4,7,10,14,21],alt7:[0,4,6,10,13],dim7:[0,3,6,9]},ac=[[[2,"min7","min9"],[7,"dom7","dom13"],[0,"maj7","maj9"],[9,"dom7","alt7"]],[[0,"maj7","maj9"],[9,"min7","min9"],[2,"min7","min9"],[7,"dom7","dom13"]],[[5,"maj7","maj9"],[5,"min7","min9"],[4,"min7","min9"],[9,"dom7","alt7"]],[[2,"min7","min9"],[7,"dom7","dom13"],[4,"min7","min9"],[9,"dom7","alt7"]]],eu=[0,2,4,7,9,12,14,16],tu={brawl:{root:45,bpm:146,scale:[0,3,5,6,7,10],cutoff:2600,q:7.5},bowling:{root:48,bpm:138,scale:[0,2,4,7,9,12],cutoff:2200,q:5.5},mitosis:{root:43,bpm:144,scale:[0,1,3,7,8,10],cutoff:3e3,q:8.5},launch:{root:50,bpm:148,scale:[0,2,4,7,9,11],cutoff:2500,q:6.5},hotpotato:{root:46,bpm:152,scale:[0,3,5,7,10,12],cutoff:3200,q:9},default:{root:45,bpm:142,scale:[0,3,5,7,10,12],cutoff:2600,q:7}},nu=[0,0,-2,-2,-4,-4,-5,-1];function xi(i){return Math.max(20,440*Math.pow(2,(i-69)/12))}function on(i){return Number.isFinite(i)?Math.max(20,Math.min(18e3,i)):440}function Ht(i){return Number.isFinite(i)?Math.max(1e-4,Math.min(1.5,i)):1e-4}var ma=class{constructor(e,t,n,{onModeChange:s}={}){this.ctx=e,this.outputNode=t,this.noiseBuffer=n,this.onModeChange=s,this.mode="lounge",this.minigameType=null,this.running=!1,this.timer=null,this.sectionGain=this.ctx.createGain(),this.sectionGain.gain.value=1e-4,this.sectionGain.connect(this.outputNode),this.nextStepTime=0,this.stepIndex=0,this.barIndex=0,this.progIndex=0,this.progCycles=0,this.keyIndex=0,this.activeVoices=new Set,this.lastMelStep=-10}getModeLabel(){return rc[this.mode]||rc.lounge}setMode(e,t=null){let n=rc[e]?e:"lounge",s=t||null;if(!(n!==this.mode||s!==this.minigameType))return;let a=this.mode;if(this.mode=n,this.minigameType=s,this.running&&a!==n){let o=this.ctx.currentTime,l=this.sectionGain.gain;typeof l.cancelScheduledValues=="function"&&l.cancelScheduledValues(o),l.setValueAtTime(Ht(l.value||1e-4),o),l.linearRampToValueAtTime(.28,o+.08),l.linearRampToValueAtTime(this._targetSectionGain(),o+.35),this.stepIndex=0,this.nextStepTime=o+.06}this.onModeChange?.(this.mode,this.getModeLabel())}_targetSectionGain(){return this.mode==="arcade"?.72:this.mode==="disaster"?.76:this.mode==="tension"?.92:.88}start(){if(this.running)return;this.running=!0;let e=this.ctx.currentTime;this.nextStepTime=e+.05,this.stepIndex=0;let t=this.sectionGain.gain;typeof t.cancelScheduledValues=="function"&&t.cancelScheduledValues(e),t.setValueAtTime(1e-4,e),t.linearRampToValueAtTime(this._targetSectionGain(),e+.55),this.timer=setInterval(()=>this._schedulerTick(),25)}stop(){if(!this.running&&!this.timer)return;this.running=!1,this.timer&&(clearInterval(this.timer),this.timer=null);let e=this.ctx.currentTime,t=this.sectionGain.gain;try{typeof t.cancelScheduledValues=="function"&&t.cancelScheduledValues(e),t.setTargetAtTime(1e-4,e,.08)}catch{}for(let n of this.activeVoices)try{n.stop(e+.12)}catch{}this.activeVoices.clear()}_trackVoice(e,t){this.activeVoices.add(e),e.onended=()=>{this.activeVoices.delete(e)},typeof t=="number"&&Number.isFinite(t)&&e.stop(Math.max(this.ctx.currentTime+.01,t))}_schedulerTick(){if(!this.running)return;let e=this.ctx.currentTime,t=.14;this.nextStepTime<e-.2&&(this.nextStepTime=e+.04);let n=0;for(;this.nextStepTime<e+t&&n<16;){let s=this.scheduleStep(this.nextStepTime,this.stepIndex);this.nextStepTime+=s,this.stepIndex++,n++}}scheduleStep(e,t){return this.mode==="arcade"?this._scheduleArcadeStep(e,t):this.mode==="disaster"?this._scheduleDisasterStep(e,t):this._scheduleJazzStep(e,t,this.mode==="tension")}_currentJazzChord(e){let t=ar[this.keyIndex%ar.length],n=ac[this.progIndex%ac.length],s=this.barIndex%n.length,r=(s+1)%n.length,[a,o,l]=n[s],[c]=n[r],d=Qh[e?l:o]||Qh.maj7;return{key:t,root:t+a,nextRoot:t+c,notes:d.map(u=>t+12+a+u),barInProg:s}}_advanceJazzBar(){this.barIndex++,this.barIndex%4===0&&(this.progCycles++,this.progIndex=(this.progIndex+1)%ac.length,this.progCycles%3===0&&(this.keyIndex=(this.keyIndex+1)%ar.length))}_scheduleJazzStep(e,t,n){let r=60/(n?104:96),a=t%8,o=n?.56:.58,l=a%2===0,c=l?r*o:r*(1-o),h=this._currentJazzChord(n),d=Math.floor(a/2);if(l){let g=h.root-12,m=g+([0,4,7,5][d]??0);if(d===3){let p=h.nextRoot-12;m=p+(p>g?-1:1)}else n&&d===2&&this.barIndex%2===1&&(m=g+3);this._playUprightBass(e,m,r*(n?.88:.82),n?.28:.25)}else n&&a===7&&Math.random()<.45&&this._playUprightBass(e,h.nextRoot-12-1,r*.32,.1);if((n?this.barIndex%2===0?[0,3,6]:[0,2,5,7]:this.barIndex%2===0?[0,3]:[0,5]).includes(a)){let g=a===0?.12:.095,_=a===0?r*1.45:r*.85,m=n?2100:1450,p=h.notes.slice(0,n?4:3);h.notes.length>4&&p.push(h.notes[4]),this._playRhodesChord(e,p,_,g,m)}l?(this._playBrushRide(e,r*.45,d===1||d===3?.08:.06),(d===0||d===2)&&this._playSoftKick(e,n?.22:.18)):((a===3||a===7)&&this._playBrushRide(e,r*.28,n?.065:.05),(a===3||n&&a===6)&&this._playRimClick(e,n?.085:.065),n&&a===5&&this._playBrushSnare(e,r*.35,.042));let f=n?.52:.36;if(t-this.lastMelStep>=2&&(a===1||a===4||a===6)&&Math.random()<f){let g=eu[(this.barIndex*3+a)%eu.length],_=h.key+24+g;n&&this.barIndex%2===1?this._playMutedHorn(e,_,r*.9,.085):this._playVibe(e,_,r*1.15,.105),this.lastMelStep=t}return a===7&&this._advanceJazzBar(),c}_scheduleDisasterStep(e,t){let s=.2542372881355932,r=t%8,a=ar[this.keyIndex%ar.length],o=[0,0,1,0,6,5,3,1],l=a-12+o[r];if(this._playWobbleBass(e,l,s*.92,.24),r===0||r===3||r===6){let c=[a+12,a+13,a+18,a+22];this._playRhodesChord(e,c,s*1.3,.06,2400)}return r%2===0&&this._playSoftKick(e,.22),(r===0||r===4)&&this._playDisasterSweep(e,s*3.5,.075),(r===2||r===6)&&this._playBrushSnare(e,s*.7,.09),r===7&&this.barIndex++,s}_scheduleArcadeStep(e,t){let n=tu[this.minigameType]||tu.default,s=60/n.bpm/4,r=t%16,a=this.barIndex%nu.length,o=n.root+nu[a],l=n.scale;if([1,0,1,1,0,1,1,0,1,0,1,0,1,1,0,1][r]){let u=l[(r+a)%l.length],f=r%4===2?12:0,g=r===0||r===6||r===12;this._playAcidBass(e,o+u+f-12,s*(g?1.05:.78),g?.2:.14,n.cutoff*(g?1.3:.9),n.q)}if(r%2===0){let u=l[(r/2+a*2)%l.length];this._playArcadeArp(e,o+12+u,s*1.4,.048)}let d=[0,-1,2,-1,4,3,2,-1,5,-1,4,2,0,-1,3,-1][r];if(d>=0&&a%2===0){let u=o+24+l[d%l.length];this._playArcadeLead(e,u,s*1.6,.06)}else if(a%2===1&&(r===0||r===3||r===8||r===11)){let u=o+24+l[(r+a)%l.length];this._playArcadeLead(e,u,s*2.1,.056)}return r%4===0&&this._playArcadeKick(e,.26),(r===4||r===12)&&this._playArcadeSnare(e,.15),r%2===0&&this._playArcadeHat(e,r%4===2?.055:.032,r%4===2?.07:.035),r===15&&this.barIndex++,s}_playUprightBass(e,t,n,s){let r=this.ctx.createOscillator(),a=this.ctx.createBiquadFilter(),o=this.ctx.createGain();r.type="triangle",r.frequency.setValueAtTime(on(xi(t)),e),a.type="lowpass",a.frequency.setValueAtTime(420,e),a.frequency.exponentialRampToValueAtTime(160,e+n),o.gain.setValueAtTime(1e-4,e),o.gain.linearRampToValueAtTime(Ht(s),e+.018),o.gain.exponentialRampToValueAtTime(1e-4,e+n),r.connect(a),a.connect(o),o.connect(this.sectionGain),r.start(e),this._trackVoice(r,e+n+.03)}_playWobbleBass(e,t,n,s){let r=this.ctx.createOscillator(),a=this.ctx.createBiquadFilter(),o=this.ctx.createGain(),l=on(xi(t));r.type="sawtooth",r.frequency.setValueAtTime(l,e),r.frequency.exponentialRampToValueAtTime(on(l*.91),e+n*.5),r.frequency.exponentialRampToValueAtTime(on(l*1.05),e+n),a.type="lowpass",a.frequency.setValueAtTime(620,e),a.Q.value=5.5,o.gain.setValueAtTime(1e-4,e),o.gain.linearRampToValueAtTime(Ht(s),e+.012),o.gain.exponentialRampToValueAtTime(1e-4,e+n),r.connect(a),a.connect(o),o.connect(this.sectionGain),r.start(e),this._trackVoice(r,e+n+.03)}_playRhodesChord(e,t,n,s,r=1450){let a=this.ctx.createBiquadFilter(),o=this.ctx.createGain();a.type="lowpass",a.frequency.setValueAtTime(on(r),e),a.frequency.exponentialRampToValueAtTime(on(r*.55),e+n),o.gain.setValueAtTime(1e-4,e),o.gain.linearRampToValueAtTime(Ht(s),e+.02),o.gain.exponentialRampToValueAtTime(1e-4,e+n),a.connect(o),o.connect(this.sectionGain);for(let l of t){let c=on(xi(l)),h=this.ctx.createOscillator();h.type="sine",h.frequency.setValueAtTime(c,e),h.connect(a),h.start(e),this._trackVoice(h,e+n+.03);let d=this.ctx.createOscillator(),u=this.ctx.createGain();d.type="triangle",d.frequency.setValueAtTime(on(c*2),e),u.gain.setValueAtTime(.16,e),u.gain.exponentialRampToValueAtTime(1e-4,e+Math.min(.22,n*.5)),d.connect(u),u.connect(a),d.start(e),this._trackVoice(d,e+Math.min(.25,n+.03))}}_playVibe(e,t,n,s){let r=on(xi(t)),a=this.ctx.createOscillator(),o=this.ctx.createGain();a.type="sine",a.frequency.setValueAtTime(r,e),o.gain.setValueAtTime(1e-4,e),o.gain.linearRampToValueAtTime(Ht(s),e+.015),o.gain.exponentialRampToValueAtTime(1e-4,e+n),a.connect(o),o.connect(this.sectionGain),a.start(e),this._trackVoice(a,e+n+.03)}_playMutedHorn(e,t,n,s){let r=on(xi(t)),a=this.ctx.createOscillator(),o=this.ctx.createBiquadFilter(),l=this.ctx.createGain();a.type="sawtooth",a.frequency.setValueAtTime(r,e),o.type="bandpass",o.frequency.setValueAtTime(1150,e),o.Q.value=2.6,l.gain.setValueAtTime(1e-4,e),l.gain.linearRampToValueAtTime(Ht(s),e+.055),l.gain.exponentialRampToValueAtTime(1e-4,e+n),a.connect(o),o.connect(l),l.connect(this.sectionGain),a.start(e),this._trackVoice(a,e+n+.03)}_playBrushRide(e,t,n){if(!this.noiseBuffer)return;let s=this.ctx.createBufferSource();s.buffer=this.noiseBuffer;let r=this.ctx.createBiquadFilter();r.type="highpass",r.frequency.setValueAtTime(6200,e);let a=this.ctx.createGain();a.gain.setValueAtTime(1e-4,e),a.gain.linearRampToValueAtTime(Ht(n),e+.008),a.gain.exponentialRampToValueAtTime(1e-4,e+t),s.connect(r),r.connect(a),a.connect(this.sectionGain),s.start(e),this._trackVoice(s,e+t+.02)}_playBrushSnare(e,t,n){if(!this.noiseBuffer)return;let s=this.ctx.createBufferSource();s.buffer=this.noiseBuffer;let r=this.ctx.createBiquadFilter();r.type="bandpass",r.frequency.setValueAtTime(2200,e),r.Q.value=.9;let a=this.ctx.createGain();a.gain.setValueAtTime(1e-4,e),a.gain.linearRampToValueAtTime(Ht(n),e+.025),a.gain.exponentialRampToValueAtTime(1e-4,e+t),s.connect(r),r.connect(a),a.connect(this.sectionGain),s.start(e),this._trackVoice(s,e+t+.02)}_playRimClick(e,t){let n=this.ctx.createOscillator(),s=this.ctx.createGain();n.type="triangle",n.frequency.setValueAtTime(1450,e),n.frequency.exponentialRampToValueAtTime(420,e+.032),s.gain.setValueAtTime(Ht(t),e),s.gain.exponentialRampToValueAtTime(1e-4,e+.04),n.connect(s),s.connect(this.sectionGain),n.start(e),this._trackVoice(n,e+.05)}_playSoftKick(e,t){let n=this.ctx.createOscillator(),s=this.ctx.createGain();n.type="sine",n.frequency.setValueAtTime(98,e),n.frequency.exponentialRampToValueAtTime(44,e+.14),s.gain.setValueAtTime(Ht(t),e),s.gain.exponentialRampToValueAtTime(1e-4,e+.19),n.connect(s),s.connect(this.sectionGain),n.start(e),this._trackVoice(n,e+.21)}_playDisasterSweep(e,t,n){if(!this.noiseBuffer)return;let s=this.ctx.createBufferSource();s.buffer=this.noiseBuffer;let r=this.ctx.createBiquadFilter();r.type="bandpass",r.frequency.setValueAtTime(320,e),r.frequency.exponentialRampToValueAtTime(2400,e+t*.5),r.frequency.exponentialRampToValueAtTime(420,e+t),r.Q.value=3.2;let a=this.ctx.createGain();a.gain.setValueAtTime(1e-4,e),a.gain.linearRampToValueAtTime(Ht(n),e+t*.45),a.gain.exponentialRampToValueAtTime(1e-4,e+t),s.connect(r),r.connect(a),a.connect(this.sectionGain),s.start(e),this._trackVoice(s,e+t+.03)}_playAcidBass(e,t,n,s,r,a){let o=this.ctx.createOscillator(),l=this.ctx.createBiquadFilter(),c=this.ctx.createGain();o.type="sawtooth",o.frequency.setValueAtTime(on(xi(t)),e),l.type="lowpass",l.Q.value=a,l.frequency.setValueAtTime(on(r),e),l.frequency.exponentialRampToValueAtTime(on(Math.max(180,r*.16)),e+n),c.gain.setValueAtTime(1e-4,e),c.gain.linearRampToValueAtTime(Ht(s),e+.008),c.gain.exponentialRampToValueAtTime(1e-4,e+n),o.connect(l),l.connect(c),c.connect(this.sectionGain),o.start(e),this._trackVoice(o,e+n+.02)}_playArcadeArp(e,t,n,s){let r=this.ctx.createOscillator(),a=this.ctx.createGain();r.type="triangle",r.frequency.setValueAtTime(on(xi(t)),e),a.gain.setValueAtTime(1e-4,e),a.gain.linearRampToValueAtTime(Ht(s),e+.008),a.gain.exponentialRampToValueAtTime(1e-4,e+n),r.connect(a),a.connect(this.sectionGain),r.start(e),this._trackVoice(r,e+n+.02)}_playArcadeLead(e,t,n,s){let r=this.ctx.createOscillator(),a=this.ctx.createBiquadFilter(),o=this.ctx.createGain();r.type="square",r.frequency.setValueAtTime(on(xi(t)),e),a.type="lowpass",a.frequency.setValueAtTime(2400,e),o.gain.setValueAtTime(1e-4,e),o.gain.linearRampToValueAtTime(Ht(s),e+.01),o.gain.exponentialRampToValueAtTime(1e-4,e+n),r.connect(a),a.connect(o),o.connect(this.sectionGain),r.start(e),this._trackVoice(r,e+n+.02)}_playArcadeKick(e,t){let n=this.ctx.createOscillator(),s=this.ctx.createGain();n.type="sine",n.frequency.setValueAtTime(140,e),n.frequency.exponentialRampToValueAtTime(42,e+.12),s.gain.setValueAtTime(Ht(t),e),s.gain.exponentialRampToValueAtTime(1e-4,e+.16),n.connect(s),s.connect(this.sectionGain),n.start(e),this._trackVoice(n,e+.18)}_playArcadeSnare(e,t){if(this.noiseBuffer){let r=this.ctx.createBufferSource();r.buffer=this.noiseBuffer;let a=this.ctx.createBiquadFilter();a.type="bandpass",a.frequency.setValueAtTime(1900,e),a.Q.value=1.1;let o=this.ctx.createGain();o.gain.setValueAtTime(Ht(t),e),o.gain.exponentialRampToValueAtTime(1e-4,e+.11),r.connect(a),a.connect(o),o.connect(this.sectionGain),r.start(e),this._trackVoice(r,e+.13)}let n=this.ctx.createOscillator(),s=this.ctx.createGain();n.type="triangle",n.frequency.setValueAtTime(210,e),n.frequency.exponentialRampToValueAtTime(95,e+.07),s.gain.setValueAtTime(Ht(t*.7),e),s.gain.exponentialRampToValueAtTime(1e-4,e+.085),n.connect(s),s.connect(this.sectionGain),n.start(e),this._trackVoice(n,e+.1)}_playArcadeHat(e,t,n){if(!this.noiseBuffer)return;let s=this.ctx.createBufferSource();s.buffer=this.noiseBuffer;let r=this.ctx.createBiquadFilter();r.type="highpass",r.frequency.setValueAtTime(7500,e);let a=this.ctx.createGain();a.gain.setValueAtTime(Ht(t),e),a.gain.exponentialRampToValueAtTime(1e-4,e+n),s.connect(r),r.connect(a),a.connect(this.sectionGain),s.start(e),this._trackVoice(s,e+n+.02)}};function yi(i){return Number.isFinite(i)?Math.max(20,Math.min(18e3,i)):440}function or(i){return Number.isFinite(i)?Math.max(1e-4,Math.min(1.5,i)):1e-4}function gt(i,e){return i+Math.random()*(e-i)}var ga=class{constructor(e,t,n,{onDuck:s}={}){this.ctx=e,this.outputNode=t,this.noiseBuffer=n,this.onDuck=s,this.running=!1,this.inMinigame=!1,this.bedGain=this.ctx.createGain(),this.bedGain.gain.value=1e-4,this.bedGain.connect(this.outputNode),this.pinkBuffer=this._createPinkNoiseBuffer(3),this.timers=new Set,this.slotTimer=null,this.detailTimer=null,this.paTimer=null}_createPinkNoiseBuffer(e){let t=Math.max(1024,Math.floor(this.ctx.sampleRate*e)),n=this.ctx.createBuffer(1,t,this.ctx.sampleRate),s=n.getChannelData(0),r=0,a=0,o=0,l=0,c=0,h=0,d=0;for(let u=0;u<t;u++){let f=Math.random()*2-1;r=.99886*r+f*.0555179,a=.99332*a+f*.0750759,o=.969*o+f*.153852,l=.8665*l+f*.3104856,c=.55*c+f*.5329522,h=-.7616*h-f*.016898,s[u]=(r+a+o+l+c+h+d+f*.5362)*.16,d=f*.115926}return n}_createPanner(e=0){if(typeof this.ctx.createStereoPanner=="function"){let t=this.ctx.createStereoPanner();return t.pan.value=Math.max(-1,Math.min(1,e)),t}return this.ctx.createGain()}_scheduleTimeout(e,t){let n=setTimeout(()=>{this.timers.delete(n),this.running&&e()},t);return this.timers.add(n),n}_clearAllTimers(){for(let e of this.timers)clearTimeout(e);this.timers.clear(),this.slotTimer=null,this.detailTimer=null,this.paTimer=null}setInMinigame(e){let t=!!e;if(t!==this.inMinigame&&(this.inMinigame=t,this.running)){let n=this.ctx.currentTime;try{this.bedGain.gain.setTargetAtTime(this.inMinigame?.25:1,n,.2)}catch{}}}start(){if(this.running)return;this.running=!0;let e=this.ctx.currentTime;try{typeof this.bedGain.gain.cancelScheduledValues=="function"&&this.bedGain.gain.cancelScheduledValues(e),this.bedGain.gain.setValueAtTime(1e-4,e),this.bedGain.gain.linearRampToValueAtTime(this.inMinigame?.25:1,e+.6)}catch{}this._scheduleNextSlot(gt(1200,3200)),this._scheduleNextDetail(gt(3500,7500)),this._scheduleNextPA(gt(18e3,38e3))}stop(){if(!this.running&&this.timers.size===0)return;this.running=!1,this._clearAllTimers();let e=this.ctx.currentTime;try{typeof this.bedGain.gain.cancelScheduledValues=="function"&&this.bedGain.gain.cancelScheduledValues(e),this.bedGain.gain.setTargetAtTime(1e-4,e,.09)}catch{}}_scheduleNextSlot(e=null){let t=e??gt(2500,7e3);this.slotTimer=this._scheduleTimeout(()=>{if(!this.inMinigame){let n=Math.random(),s=gt(-.85,.85);n<.18?this.playSlotJackpot(s):n<.56?this.playSlotWinChime(s):this.playSlotSpin(s)}this._scheduleNextSlot()},t)}_createDistantBus(e,t=4400){let n=this.ctx.createBiquadFilter();n.type="lowpass",n.frequency.setValueAtTime(yi(t),this.ctx.currentTime);let s=this._createPanner(e);return n.connect(s),s.connect(this.outputNode),n}playSlotSpin(e=.4){let t=this._createDistantBus(e,gt(3600,4800)),n=this.ctx.currentTime,s=0,r=9+Math.floor(Math.random()*5);for(let a=0;a<r;a++){let o=n+s,l=this.ctx.createOscillator(),c=this.ctx.createGain();l.type="triangle",l.frequency.setValueAtTime(gt(700,1050),o),c.gain.setValueAtTime(.055,o),c.gain.exponentialRampToValueAtTime(1e-4,o+.025),l.connect(c),c.connect(t),l.start(o),l.stop(o+.035),s+=.045+a*.007}for(let a=0;a<3;a++){let o=n+s+a*gt(.18,.28),l=this.ctx.createOscillator(),c=this.ctx.createGain();l.type="square",l.frequency.setValueAtTime(280+a*40,o),l.frequency.exponentialRampToValueAtTime(110,o+.05),c.gain.setValueAtTime(.085,o),c.gain.exponentialRampToValueAtTime(1e-4,o+.06),l.connect(c),c.connect(t),l.start(o),l.stop(o+.07)}}playSlotWinChime(e=-.5){let t=this._createDistantBus(e,gt(4200,5200)),n=this.ctx.currentTime,s=[1046.5,1174.66,1318.5,1567.98,1760,2093],r=Math.floor(Math.random()*2),a=4+Math.floor(Math.random()*3);for(let o=0;o<a;o++){let l=s[(r+o)%s.length];this._playBellTone(t,l,n+o*.085,.28,.085)}}playSlotJackpot(e=.6){let t=this._createDistantBus(e,5e3),n=this.ctx.currentTime;[1318.5,1567.98,2093,1567.98,2093,2637].forEach((a,o)=>{this._playBellTone(t,a,n+o*.095,.36,.09)});let r=12+Math.floor(Math.random()*7);for(let a=0;a<r;a++){let o=n+.22+a*gt(.045,.095),l=gt(2800,6500);this._playCoinPing(o,l,Math.max(-1,Math.min(1,e+gt(-.22,.22))))}}_playBellTone(e,t,n,s,r){let a=yi(t),o=this.ctx.createOscillator(),l=this.ctx.createOscillator(),c=this.ctx.createGain();o.type="sine",l.type="sine",o.frequency.setValueAtTime(a,n),l.frequency.setValueAtTime(yi(a*2.76),n);let h=this.ctx.createGain();h.gain.value=.28,c.gain.setValueAtTime(1e-4,n),c.gain.linearRampToValueAtTime(or(r),n+.006),c.gain.exponentialRampToValueAtTime(1e-4,n+s),o.connect(c),l.connect(h),h.connect(c),c.connect(e),o.start(n),l.start(n),o.stop(n+s+.02),l.stop(n+s+.02)}_playCoinPing(e,t,n){if(!this.noiseBuffer)return;let s=this.ctx.createBufferSource();s.buffer=this.noiseBuffer;let r=this.ctx.createBiquadFilter();r.type="bandpass",r.frequency.setValueAtTime(yi(t),e),r.Q.value=18;let a=this.ctx.createGain();a.gain.setValueAtTime(.11,e),a.gain.exponentialRampToValueAtTime(1e-4,e+.085);let o=this._createPanner(n);s.connect(r),r.connect(a),a.connect(o),o.connect(this.outputNode),s.start(e),s.stop(e+.095)}_scheduleNextDetail(e=null){let t=e??gt(5e3,12e3);this.detailTimer=this._scheduleTimeout(()=>{if(!this.inMinigame){let n=gt(-.8,.8);Math.random()<.5?this.playGlassClink(n):this.playChipRiffle(n)}this._scheduleNextDetail()},t)}playGlassClink(e=-.35){let t=this._createPanner(e);t.connect(this.outputNode);let n=this.ctx.currentTime,s=[[gt(2520,2780),.075,.11],[gt(3810,4050),.052,.095]];for(let[r,a,o]of s){let l=this.ctx.createOscillator(),c=this.ctx.createGain();l.type="sine",l.frequency.setValueAtTime(yi(r),n),c.gain.setValueAtTime(1e-4,n),c.gain.linearRampToValueAtTime(a,n+.003),c.gain.exponentialRampToValueAtTime(1e-4,n+o),l.connect(c),c.connect(t),l.start(n),l.stop(n+o+.02)}}playChipRiffle(e=.55){if(!this.noiseBuffer)return;let t=this._createPanner(e);t.connect(this.outputNode);let n=this.ctx.currentTime,s=4+Math.floor(Math.random()*3);for(let r=0;r<s;r++){let a=n+r*gt(.032,.048),o=this.ctx.createBufferSource();o.buffer=this.noiseBuffer;let l=this.ctx.createBiquadFilter();l.type="highpass",l.frequency.setValueAtTime(gt(2800,4100),a);let c=this.ctx.createGain();c.gain.setValueAtTime(.065,a),c.gain.exponentialRampToValueAtTime(1e-4,a+.025),o.connect(l),l.connect(c),c.connect(t),o.start(a),o.stop(a+.035)}}_scheduleNextPA(e=null){let t=e??gt(45e3,85e3);this.paTimer=this._scheduleTimeout(()=>{this.inMinigame||this.playPAAnnouncement(),this._scheduleNextPA()},t)}playPAAnnouncement(){this.onDuck?.(.55,2,.7);let e=this.ctx.currentTime,t=this.ctx.createBiquadFilter();t.type="bandpass",t.frequency.setValueAtTime(1400,e),t.Q.value=1.2;let n=this.ctx.createGain();if(n.gain.value=.65,t.connect(n),n.connect(this.outputNode),typeof this.ctx.createDelay=="function"){let f=this.ctx.createDelay(.5);f.delayTime.value=.11;let g=this.ctx.createGain();g.gain.value=.28,n.connect(f),f.connect(g),g.connect(f),f.connect(this.outputNode)}(Math.random()<.5?[659.25,523.25,392]:[783.99,659.25,523.25]).forEach((f,g)=>{let _=e+g*.22,m=this.ctx.createOscillator(),p=this.ctx.createGain();m.type="sine",m.frequency.setValueAtTime(f,_),p.gain.setValueAtTime(1e-4,_),p.gain.linearRampToValueAtTime(.16,_+.015),p.gain.exponentialRampToValueAtTime(1e-4,_+.42),m.connect(p),p.connect(t),m.start(_),m.stop(_+.45)});let r=e+.95,a=8+Math.floor(Math.random()*7),o=gt(1.6,2.3),l=o/a,c=this.ctx.createOscillator();c.type="sawtooth";let h=gt(130,175);c.frequency.setValueAtTime(h,r);let d=this.ctx.createBiquadFilter();d.type="bandpass",d.Q.value=3.2,d.frequency.setValueAtTime(680,r);let u=this.ctx.createGain();u.gain.setValueAtTime(1e-4,r);for(let f=0;f<a;f++){let g=r+f*l;if(f===Math.floor(a/2)){u.gain.linearRampToValueAtTime(1e-4,g+l*.6);continue}c.frequency.linearRampToValueAtTime(yi(gt(130,185)),g+l*.35),d.frequency.linearRampToValueAtTime(yi(gt(560,1320)),g+l*.35),u.gain.linearRampToValueAtTime(gt(.055,.095),g+l*.25),u.gain.exponentialRampToValueAtTime(.008,g+l*.92)}u.gain.exponentialRampToValueAtTime(1e-4,r+o+.08),c.connect(d),d.connect(u),u.connect(t),c.start(r),c.stop(r+o+.12)}crowdCheer(e=1){let t=Math.max(.4,Math.min(1.5,Number(e)||1)),n=this.ctx.currentTime,s=1.05+t*.35,r=this.ctx.createBufferSource();r.buffer=this.pinkBuffer,r.loop=!0;let a=this.ctx.createBiquadFilter();a.type="bandpass",a.Q.value=2.4,a.frequency.setValueAtTime(500,n),a.frequency.exponentialRampToValueAtTime(yi(1100*Math.min(1.15,t)),n+s*.42),a.frequency.exponentialRampToValueAtTime(640,n+s);let o=this.ctx.createGain();if(o.gain.setValueAtTime(1e-4,n),o.gain.linearRampToValueAtTime(or(.32*t),n+.12),o.gain.exponentialRampToValueAtTime(1e-4,n+s),r.connect(a),a.connect(o),o.connect(this.outputNode),r.start(n),r.stop(n+s+.05),this.noiseBuffer){let l=Math.round(8+6*t);for(let c=0;c<l;c++){let h=n+gt(.06,s*.85),d=this.ctx.createBufferSource();d.buffer=this.noiseBuffer;let u=this.ctx.createBiquadFilter();u.type="bandpass",u.frequency.setValueAtTime(gt(1100,2400),h),u.Q.value=1.8;let f=this.ctx.createGain();f.gain.setValueAtTime(or(gt(.05,.11)*t),h),f.gain.exponentialRampToValueAtTime(1e-4,h+.055);let g=this._createPanner(gt(-.7,.7));d.connect(u),u.connect(f),f.connect(g),g.connect(this.outputNode),d.start(h),d.stop(h+.07)}}}crowdGroan(e=1){let t=Math.max(.4,Math.min(1.5,Number(e)||1)),n=this.ctx.currentTime,s=.9+t*.25,r=this.ctx.createBufferSource();r.buffer=this.pinkBuffer,r.loop=!0;let a=this.ctx.createBiquadFilter();a.type="bandpass",a.Q.value=3.2,a.frequency.setValueAtTime(850,n),a.frequency.exponentialRampToValueAtTime(340,n+s);let o=this.ctx.createGain();o.gain.setValueAtTime(1e-4,n),o.gain.linearRampToValueAtTime(or(.3*t),n+.11),o.gain.exponentialRampToValueAtTime(1e-4,n+s),r.connect(a),a.connect(o),o.connect(this.outputNode),r.start(n),r.stop(n+s+.05);let l=this.ctx.createOscillator(),c=this.ctx.createBiquadFilter(),h=this.ctx.createGain();l.type="triangle",l.frequency.setValueAtTime(165,n),l.frequency.exponentialRampToValueAtTime(102,n+s*.85),c.type="lowpass",c.frequency.setValueAtTime(420,n),h.gain.setValueAtTime(1e-4,n),h.gain.linearRampToValueAtTime(or(.08*t),n+.14),h.gain.exponentialRampToValueAtTime(1e-4,n+s*.92),l.connect(c),c.connect(h),h.connect(this.outputNode),l.start(n),l.stop(n+s)}};var lr={music:.2,ambience:.55,sfx:.85},iu=.78,ru="crapsAudioMix",su="crapsMuted";function xa(i,e=.5){let t=Number(i);return Number.isFinite(t)?Math.max(0,Math.min(1,t)):e}function ya(){try{return typeof localStorage<"u"?localStorage:null}catch{return null}}function Lp(){let i=ya();if(!i)return{...lr};try{let e=JSON.parse(i.getItem(ru)||"null");if(e&&typeof e=="object")return{music:xa(e.music,lr.music),ambience:xa(e.ambience,lr.ambience),sfx:xa(e.sfx,lr.sfx)}}catch{}return{...lr}}var _a=class{constructor(){this.ctx=null,this.master=null,this.limiter=null,this.sfxBus=null,this.musicBus=null,this.ambienceBus=null,this.musicDuck=null,this.ambienceDuck=null,this.noiseBuffer=null,this.musicEngine=null,this.ambienceEngine=null;let e=ya();this.muted=e?e.getItem(su)==="1":!1,this.mix=Lp(),this.tableActive=!1,this.tabHidden=!1,this.gameState={phase:"comeout",minigame:null,acid:!1,disaster:!1},this.musicMode="lounge",this.duckUntil=0,this.duckRestoreTimer=null,this.onStateChange=null,this.lastSpeechAt=0,this.cachedVoices=[],this.initVoices()}initVoices(){if(typeof window>"u"||!("speechSynthesis"in window))return;let e=window.speechSynthesis,t=()=>{try{this.cachedVoices=e.getVoices()||[]}catch{this.cachedVoices=[]}};t();try{e.addEventListener?.("voiceschanged",t)}catch{}}stopSpeech(){if(!(typeof window>"u"||!("speechSynthesis"in window)))try{window.speechSynthesis.cancel()}catch{}}speakLine(e,{pitch:t=1,rate:n=1.12,priority:s=!1}={}){if(this.muted||!e||typeof window>"u"||!("speechSynthesis"in window))return;let r=typeof performance<"u"?performance.now():Date.now(),a=s?550:1350;if(!(r-this.lastSpeechAt<a)){this.lastSpeechAt=r;try{let o=window.speechSynthesis;o.cancel();let l=new SpeechSynthesisUtterance(String(e));this.cachedVoices.length||(this.cachedVoices=o.getVoices()||[]);let c=this.cachedVoices.find(h=>/^en(-US|-GB)?/i.test(h.lang)&&!/compact/i.test(h.name||""))||this.cachedVoices.find(h=>/^en/i.test(h.lang));c&&(l.voice=c),l.pitch=Math.max(.5,Math.min(2,Number(t)||1)),l.rate=Math.max(.7,Math.min(1.8,Number(n)||1.12)),l.volume=.85,o.speak(l)}catch{}}}unlock(){if(this.ctx){this.ctx.state==="suspended"&&!this.tabHidden&&this.ctx.resume?.().catch?.(()=>{}),this.tableActive&&this._syncEnginesRunning();return}let e=typeof window<"u"?window:globalThis,t=e.AudioContext||e.webkitAudioContext;if(!t)return;this.ctx=new t,this.ctx.state==="suspended"&&!this.tabHidden&&this.ctx.resume?.().catch?.(()=>{}),this.master=this.ctx.createGain(),this.master.gain.value=this.muted?0:iu,this.master.connect(this.ctx.destination),typeof this.ctx.createDynamicsCompressor=="function"?(this.limiter=this.ctx.createDynamicsCompressor(),this.limiter.threshold.value=-10,this.limiter.knee.value=12,this.limiter.ratio.value=6,this.limiter.attack.value=.005,this.limiter.release.value=.15,this.limiter.connect(this.master)):this.limiter=this.master,this.sfxBus=this.ctx.createGain(),this.sfxBus.gain.value=this.mix.sfx,this.sfxBus.connect(this.limiter),this.musicDuck=this.ctx.createGain(),this.musicDuck.gain.value=1,this.musicDuck.connect(this.limiter),this.musicBus=this.ctx.createGain(),this.musicBus.gain.value=this.mix.music,this.musicBus.connect(this.musicDuck),this.ambienceDuck=this.ctx.createGain(),this.ambienceDuck.gain.value=1,this.ambienceDuck.connect(this.limiter),this.ambienceBus=this.ctx.createGain(),this.ambienceBus.gain.value=this.mix.ambience,this.ambienceBus.connect(this.ambienceDuck);let n=this.ctx.sampleRate*1.5;this.noiseBuffer=this.ctx.createBuffer(1,n,this.ctx.sampleRate);let s=this.noiseBuffer.getChannelData(0);for(let r=0;r<n;r++)s[r]=Math.random()*2-1;this.musicEngine=new ma(this.ctx,this.musicBus,this.noiseBuffer,{onModeChange:r=>{this.musicMode=r,this._emitStateChange()}}),this.ambienceEngine=new ga(this.ctx,this.ambienceBus,this.noiseBuffer,{onDuck:(r,a,o)=>this.duck(r,a,o)}),this._applyGameStateToEngines(),this.tableActive&&this._syncEnginesRunning(),this._emitStateChange()}_emitStateChange(){this.onStateChange?.(this.getSettings())}_persistMix(){let e=ya();if(e)try{e.setItem(ru,JSON.stringify(this.mix))}catch{}}getSettings(){return{muted:this.muted,music:this.mix.music,ambience:this.mix.ambience,sfx:this.mix.sfx,mode:this.musicEngine?this.musicEngine.mode:this.musicMode,modeLabel:this.musicEngine?this.musicEngine.getModeLabel():this._labelForMode(this.musicMode),tableActive:this.tableActive}}_labelForMode(e){return e==="arcade"?"Acid Arcade":e==="disaster"?"Disaster Warp":e==="tension"?"Point Tension":"Lounge Jazz"}setChannelVolume(e,t){if(!(e in this.mix))return;let n=xa(t,this.mix[e]);if(this.mix[e]=n,this._persistMix(),this.ctx){let s=e==="music"?this.musicBus:e==="ambience"?this.ambienceBus:this.sfxBus;s&&s.gain.setTargetAtTime(n,this.ctx.currentTime,.025)}this._emitStateChange()}setMuted(e){this.muted=!!e;let t=ya();t&&t.setItem(su,this.muted?"1":"0"),this.muted&&this.stopSpeech(),this.master&&this.ctx&&this.master.gain.setTargetAtTime(this.muted?0:iu,this.ctx.currentTime,.02),this._emitStateChange()}toggleMute(){return this.setMuted(!this.muted),this.muted}setTableActive(e){let t=!!e;t!==this.tableActive&&(this.tableActive=t,this._syncEnginesRunning(),this._emitStateChange())}_syncEnginesRunning(){!this.ctx||!this.musicEngine||!this.ambienceEngine||(this.tableActive?(this.musicEngine.start(),this.ambienceEngine.start()):(this.duckRestoreTimer&&(clearTimeout(this.duckRestoreTimer),this.duckRestoreTimer=null),this.duckUntil=0,this.musicEngine.stop(),this.ambienceEngine.stop()))}setTabHidden(e){this.tabHidden=!!e,this.ctx&&(this.tabHidden?this.ctx.suspend?.().catch?.(()=>{}):this.muted||this.ctx.resume?.().catch?.(()=>{}))}setGameState({phase:e,minigame:t,acid:n,disaster:s}={}){e!==void 0&&(this.gameState.phase=e),t!==void 0&&(this.gameState.minigame=t),n!==void 0&&(this.gameState.acid=!!n),s!==void 0&&(this.gameState.disaster=!!s),this._applyGameStateToEngines(),this._emitStateChange()}_computeMode(){let e=this.gameState.minigame,t=e&&typeof e=="object"?e.phase:null;return!!(e&&(e===!0||t==="intro"||t==="countdown"||t==="playing"||t==="morph"))||this.gameState.acid?{mode:"arcade",mgType:e&&typeof e=="object"&&e.type||null,inMg:!!e}:this.gameState.disaster?{mode:"disaster",mgType:null,inMg:!!e}:this.gameState.phase==="point"?{mode:"tension",mgType:null,inMg:!!e}:{mode:"lounge",mgType:null,inMg:!!e}}_applyGameStateToEngines(){let{mode:e,mgType:t,inMg:n}=this._computeMode();this.musicMode=e,this.musicEngine&&this.musicEngine.setMode(e,t),this.ambienceEngine&&this.ambienceEngine.setInMinigame(n)}duck(e=.35,t=.6,n=.45){if(!this.ctx||!this.musicDuck||!this.ambienceDuck)return;let s=this.ctx.currentTime,r=Math.max(.05,Math.min(1,Number(e)||.35)),a=Math.min(1,r+.25),o=Math.max(.05,Number(t)||.6),l=Math.max(.1,Number(n)||.45),c=s+o;this.duckUntil=Math.max(this.duckUntil,c);let h=this.musicDuck.gain,d=this.ambienceDuck.gain;try{typeof h.cancelScheduledValues=="function"&&h.cancelScheduledValues(s),typeof d.cancelScheduledValues=="function"&&d.cancelScheduledValues(s),h.setValueAtTime(Math.max(.05,h.value||1),s),h.linearRampToValueAtTime(r,s+.04),d.setValueAtTime(Math.max(.05,d.value||1),s),d.linearRampToValueAtTime(a,s+.04)}catch{}this.duckRestoreTimer&&clearTimeout(this.duckRestoreTimer);let u=Math.max(40,Math.round((this.duckUntil-s)*1e3));this.duckRestoreTimer=setTimeout(()=>{if(this.duckRestoreTimer=null,!this.ctx||!this.musicDuck||!this.ambienceDuck)return;let f=this.ctx.currentTime;try{this.musicDuck.gain.setTargetAtTime(1,f,l*.35),this.ambienceDuck.gain.setTargetAtTime(1,f,l*.35)}catch{}},u)}crowdCheer(e=1){!this.ready()||!this.ambienceEngine||this.ambienceEngine.crowdCheer(e)}crowdGroan(e=1){!this.ready()||!this.ambienceEngine||this.ambienceEngine.crowdGroan(e)}ready(){return this.muted?!1:(this.unlock(),!!(this.ctx&&this.sfxBus))}tone(e,t,n="triangle",s=.25,r=null,a=0){if(!this.ready())return;let o=this.ctx.currentTime+a,l=this.ctx.createOscillator(),c=this.ctx.createGain();l.type=n,l.frequency.setValueAtTime(Math.max(20,e),o),r!==null&&l.frequency.exponentialRampToValueAtTime(Math.max(20,r),o+t),c.gain.setValueAtTime(1e-4,o),c.gain.linearRampToValueAtTime(s,o+.01),c.gain.exponentialRampToValueAtTime(1e-4,o+t),l.connect(c),c.connect(this.sfxBus),l.start(o),l.stop(o+t+.02)}noise(e,t=1200,n="bandpass",s=.25,r=1,a=0){if(!this.ready()||!this.noiseBuffer)return;let o=this.ctx.currentTime+a,l=this.ctx.createBufferSource();l.buffer=this.noiseBuffer;let c=this.ctx.createBiquadFilter();c.type=n,c.frequency.setValueAtTime(t,o),c.Q.value=r;let h=this.ctx.createGain();h.gain.setValueAtTime(s,o),h.gain.exponentialRampToValueAtTime(1e-4,o+e),l.connect(c),c.connect(h),h.connect(this.sfxBus),l.start(o),l.stop(o+e+.02)}chipPlace(e=5){let t=700+Math.min(700,Math.log2(Math.max(5,e))*90);this.tone(t,.06,"sine",.2,t*1.35),this.noise(.04,3200,"highpass",.12,2)}chipRemove(){this.tone(520,.08,"triangle",.18,280)}diceRoll(){if(this.ready()){this.duck(.6,.7,.4);for(let e=0;e<6;e++){let t=e*.075+Math.random()*.02;this.tone(240+Math.random()*340,.04,"square",.08,120,t),this.noise(.035,1800+Math.random()*1400,"bandpass",.12,2,t)}}}diceLand(){this.tone(180,.09,"triangle",.22,65),this.noise(.06,1200,"lowpass",.18,1)}diceRumble(){if(!this.ready())return;let e=this.ctx.currentTime,t=this.ctx.createOscillator(),n=this.ctx.createOscillator(),s=this.ctx.createGain(),r=this.ctx.createGain();t.type="sawtooth",t.frequency.setValueAtTime(52,e),t.frequency.exponentialRampToValueAtTime(118,e+1.2),n.frequency.setValueAtTime(16,e),n.frequency.linearRampToValueAtTime(34,e+1.2),s.gain.value=14,n.connect(s),s.connect(t.frequency);let a=this.ctx.createBiquadFilter();a.type="lowpass",a.frequency.setValueAtTime(220,e),a.frequency.exponentialRampToValueAtTime(680,e+1.2),r.gain.setValueAtTime(.001,e),r.gain.linearRampToValueAtTime(.24,e+.15),r.gain.exponentialRampToValueAtTime(1e-4,e+1.28),t.connect(a),a.connect(r),r.connect(this.sfxBus),t.start(e),n.start(e),t.stop(e+1.32),n.stop(e+1.32),this.tone(180,1.15,"sine",.07,660,.08),this.noise(1.1,340,"lowpass",.16,1.4,.05)}mitosisPop(e=0){let t=220*Math.pow(1.18,Math.min(10,e));this.tone(t,.11,"sine",.32,t*2.8),this.tone(t*.5,.08,"triangle",.2,t*1.2,.01),this.noise(.05,1400+e*250,"bandpass",.16,4)}bowlingFanfare(){this.duck(.3,1.1,.5);let e=[[261.6,.12,0],[329.6,.12,.11],[392,.12,.22],[523.3,.28,.33],[392,.1,.56],[523.3,.48,.67]];for(let[t,n,s]of e)this.tone(t,n,"sawtooth",.13,t*1.01,s),this.tone(t*1.005,n,"square",.07,null,s);this.noise(.25,2800,"highpass",.08,1,.67)}countdownBeep(e){this.duck(.45,.3,.25);let t=e===1?880:e===2?660:520;this.tone(t,.14,"square",.18,t*.96),this.tone(t*.5,.14,"triangle",.16)}goHorn(){this.duck(.35,.6,.4),this.tone(523,.35,"sawtooth",.22,1046),this.tone(659,.35,"sawtooth",.18,1318,.03),this.tone(784,.42,"square",.15,1568,.06),this.noise(.2,2200,"bandpass",.14,1)}scream(e=1){if(!this.ready())return;let t=this.ctx.currentTime,n=this.ctx.createOscillator(),s=this.ctx.createOscillator(),r=this.ctx.createGain(),a=this.ctx.createGain();n.type="sawtooth",n.frequency.setValueAtTime(520*e,t),n.frequency.exponentialRampToValueAtTime(980*e,t+.12),n.frequency.exponentialRampToValueAtTime(280*e,t+.46),s.frequency.value=34,r.gain.value=48,s.connect(r),r.connect(n.frequency),a.gain.setValueAtTime(.001,t),a.gain.linearRampToValueAtTime(.16,t+.03),a.gain.exponentialRampToValueAtTime(1e-4,t+.48),n.connect(a),a.connect(this.sfxBus),n.start(t),s.start(t),n.stop(t+.5),s.stop(t+.5)}splat(){this.noise(.18,520,"bandpass",.34,3),this.tone(240,.14,"sawtooth",.2,65),this.tone(95,.18,"sine",.28,38,.02)}hit(e=1){let t=180+e*55;this.tone(t,.1,"square",.22,60),this.noise(.09,1400+e*200,"bandpass",.26,2)}chainsawRev(){if(!this.ready())return;let e=this.ctx.currentTime,t=this.ctx.createOscillator(),n=this.ctx.createOscillator(),s=this.ctx.createGain(),r=this.ctx.createGain();t.type="sawtooth",t.frequency.setValueAtTime(75,e),t.frequency.linearRampToValueAtTime(160,e+.12),t.frequency.linearRampToValueAtTime(95,e+.26),n.frequency.value=28,s.gain.value=35,n.connect(s),s.connect(t.frequency),r.gain.setValueAtTime(.16,e),r.gain.exponentialRampToValueAtTime(1e-4,e+.28),t.connect(r),r.connect(this.sfxBus),t.start(e),n.start(e),t.stop(e+.3),n.stop(e+.3)}explosion(){this.noise(.65,380,"lowpass",.48,.7),this.tone(110,.55,"sine",.42,24),this.tone(60,.65,"sawtooth",.2,18)}bowlingStrike(){this.explosion();for(let e=0;e<7;e++)this.tone(420+Math.random()*580,.14,"triangle",.14,180+Math.random()*140,e*.035),this.noise(.1,2200,"bandpass",.14,3,e*.04);this.scream(1.25)}collect(){this.tone(660,.08,"sine",.2,990),this.tone(990,.12,"triangle",.18,1320,.05)}disasterSfx(e){if(this.duck(.35,1.4,.6),e==="flood")this.noise(1.1,600,"lowpass",.34,1),this.tone(180,.7,"sine",.18,70),this.tone(360,.4,"triangle",.1,120,.25);else if(e==="lightning")this.noise(.35,3200,"highpass",.45,.8),this.noise(.9,280,"lowpass",.4,.7,.08),this.tone(1400,.12,"sawtooth",.25,90),this.scream(1.4);else if(e==="tornado")this.noise(1.2,420,"bandpass",.36,4),this.tone(120,.9,"sawtooth",.16,480),this.scream(.95);else if(e==="earthquake")this.noise(1.1,140,"lowpass",.48,.5),this.tone(55,1,"sawtooth",.28,32);else if(e==="acid_rain")for(let t=0;t<8;t++)this.noise(.14,3400+t*220,"bandpass",.16,5,t*.11),this.tone(720-t*40,.09,"sine",.12,240,t*.11);else e==="meteor"?(this.tone(900,.45,"sawtooth",.2,85),setTimeout(()=>this.explosion(),420),setTimeout(()=>this.scream(1.15),480)):this.explosion()}bailoutTrombone(){this.duck(.35,1.4,.5);let e=[[293.66,.22,0,285],[277.18,.22,.26,268],[261.63,.22,.52,252],[246.94,.72,.78,224]];for(let[t,n,s,r]of e)this.tone(t,n,"sawtooth",.16,r,s)}victoryJingle(){this.duck(.3,1.4,.6);let e=[[523.25,.12,0],[659.25,.12,.12],[783.99,.12,.24],[1046.5,.35,.36],[783.99,.12,.68],[1046.5,.5,.82]];for(let[t,n,s]of e)this.tone(t,n,"triangle",.22,null,s),this.tone(t,n,"sawtooth",.08,null,s)}playEmoteSfx(e){switch(e){case"hype":return this.emoteHype();case"pray":return this.emotePray();case"rage":return this.emoteRage();case"laugh":return this.emoteLaugh();case"sweat":return this.emoteSweat();case"cry":return this.emoteCry();default:return}}emoteHype(){this.duck(.5,.7,.35),[0,.13,.26].forEach((t,n)=>{let s=n===2?.32:.095;this.tone(440,s,"sawtooth",.16,444,t),this.tone(554.37,s,"sawtooth",.13,558,t),this.tone(659.25,s,"square",.09,663,t)})}emotePray(){this.duck(.65,.7,.35),[523.25,659.25,783.99,1046.5,1318.5].forEach((t,n)=>{this.tone(t,.38,"sine",.15,null,n*.075),this.tone(t*2,.28,"triangle",.06,null,n*.075+.02)})}emoteRage(){this.duck(.45,.7,.35),this.noise(.18,220,"lowpass",.44,.9),this.tone(110,.2,"sine",.38,34),this.tone(135,.32,"sawtooth",.22,118,.08),this.tone(143,.32,"square",.14,122,.08)}emoteLaugh(){this.duck(.6,.65,.35),[560,490,540,440,390].forEach((t,n)=>{let s=n*.088;this.tone(t,.068,"sawtooth",.16,t*.68,s),this.noise(.055,t*2.1,"bandpass",.1,3.5,s)})}emoteSweat(){this.duck(.7,.6,.3);for(let e of[0,.28])this.tone(78,.09,"sine",.32,42,e),this.tone(66,.1,"sine",.26,38,e+.11);this.tone(860,.16,"sine",.11,1420,.14)}emoteCry(){this.duck(.55,1,.4),this.tone(680,.26,"triangle",.18,410,0),this.tone(420,.28,"triangle",.17,290,.24),this.tone(310,.52,"sawtooth",.14,155,.48)}winCheer(e=!1){this.duck(.45,e?1:.65,.45),(e?[523.25,659.25,783.99,1046.5,1318.5]:[523.25,659.25,783.99]).forEach((n,s)=>{this.tone(n,e?.26:.18,"triangle",.18,null,s*.07),e&&this.tone(n*1.5,.18,"sine",.08,null,s*.07+.02)}),e&&(this.tone(784,.32,"sawtooth",.1,1046,.34),this.noise(.22,3e3,"highpass",.08,1.2,.34))}loseGroan(e=!1){this.duck(.5,e?1:.65,.45),e?(this.tone(240,.32,"sawtooth",.2,165,0),this.tone(175,.58,"sawtooth",.22,82,.24),this.noise(.28,360,"lowpass",.2,1.2,.24)):(this.tone(320,.22,"triangle",.16,175,0),this.tone(190,.28,"sawtooth",.1,120,.14))}diceThrow(){this.noise(.14,1600,"bandpass",.16,1.6),this.tone(360,.09,"sine",.1,690)}gremlinPoof(){this.noise(.12,950,"bandpass",.18,2.2),this.tone(340,.09,"sine",.16,110)}waitressBell(){this.tone(1318.5,.28,"sine",.22,null,0),this.tone(1975.5,.22,"triangle",.12,null,.02),this.tone(1567.98,.34,"sine",.2,null,.14),this.tone(2093,.4,"sine",.14,null,.26),this.noise(.08,4200,"highpass",.09,2,0)}drinkPour(e=!1){if(e){for(let t=0;t<4;t++)this.tone(380+t*70,.08,"sine",.16,520+t*80,t*.07);this.noise(.28,1800,"bandpass",.14,1.8)}else{for(let t=0;t<5;t++){let n=220+t*55+Math.random()*40;this.tone(n,.09,"sine",.18,n*1.45,t*.065)}this.noise(.32,3200,"highpass",.12,2.4,.04)}}cheersClink(){this.tone(2240,.22,"sine",.22,2180,0),this.tone(3360,.18,"triangle",.1,null,.01),this.tone(2510,.26,"sine",.18,2460,.12)}hiccup(){this.tone(260,.065,"square",.16,590,0),this.tone(680,.07,"sine",.18,210,.055)}blackoutThud(){this.tone(280,.65,"sawtooth",.2,52,0),this.tone(180,.72,"sine",.26,36,.06),this.noise(.45,320,"lowpass",.3,1,.08)}splashSpill(){this.noise(.28,1100,"bandpass",.32,1.4,0),this.noise(.22,2600,"highpass",.2,1.8,.06),this.tone(280,.14,"triangle",.14,90,.02)}};var ku=0,kc=1,Hu=2;var Gr=1,Po=2,Ls=3,Pi=0,un=1,$t=2,Ki=0,Ds=1,Vr=2,Hc=3,zc=4,zu=5;var Ji=100,Gu=101,Vu=102,Wu=103,$u=104,Xu=200,qu=201,Yu=202,Zu=203,Gc=204,Vc=205,Ku=206,Ju=207,ju=208,Qu=209,ed=210,td=211,nd=212,id=213,sd=214,Ka=0,Ja=1,ja=2,vs=3,Qa=4,eo=5,to=6,no=7,Io=0,rd=1,ad=2,Yn=0,Wc=1,$c=2,Xc=3,Wr=4,qc=5,Yc=6,Zc=7;var Kc=300,ji=301,Ns=302,Lo=303,Do=304,ri=1e3,Vn=1001,io=1002,Gt=1003,od=1004;var $r=1005;var cn=1006,No=1007;var ui=1008;var fn=1009,Jc=1010,jc=1011,Bs=1012,Bo=1013,Bn=1014,Un=1015,On=1016,Uo=1017,Oo=1018,Qi=1020,Qc=35902,eh=35899,th=1021,nh=1022,Fn=1023,ai=1026,di=1027,ih=1028,Fo=1029,Ii=1030,ko=1031;var Ho=1033,Xr=33776,qr=33777,Yr=33778,Zr=33779,zo=35840,Go=35841,Vo=35842,Wo=35843,$o=36196,Xo=37492,qo=37496,Yo=37488,Zo=37489,Kr=37490,Ko=37491,Jo=37808,jo=37809,Qo=37810,el=37811,tl=37812,nl=37813,il=37814,sl=37815,rl=37816,al=37817,ol=37818,ll=37819,cl=37820,hl=37821,ul=36492,dl=36494,fl=36495,pl=36283,ml=36284,Jr=36285,gl=36286;var _r=2300,so=2301,Ya=2302,Pc=2303,Ic=2400,Lc=2401,Dc=2402;var ld=3200;var xl=0,cd=1,fi="",vt="srgb",Mr="srgb-linear",vr="linear",ft="srgb";var Za=7680;var hd=519,ud=512,dd=513,fd=514,sh=515,pd=516,md=517,rh=518,ah=519,oh=35044;var lh="300 es",Tn=2e3,bs=2001;function Dp(i){for(let e=i.length-1;e>=0;--e)if(i[e]>=65535)return!0;return!1}function Np(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}function br(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function gd(){let i=br("canvas");return i.style.display="block",i}var au={},Ss=null;function Sr(...i){let e="THREE."+i.shift();Ss?Ss("log",e,...i):console.log(e,...i)}function xd(i){let e=i[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=i[1];t&&t.isStackTrace?i[0]+=" "+t.getLocation():i[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return i}function Oe(...i){i=xd(i);let e="THREE."+i.shift();if(Ss)Ss("warn",e,...i);else{let t=i[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...i)}}function ze(...i){i=xd(i);let e="THREE."+i.shift();if(Ss)Ss("error",e,...i);else{let t=i[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...i)}}function xr(...i){let e=i.join(" ");e in au||(au[e]=!0,Oe(...i))}function yd(i,e,t){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(e,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:n()}}setTimeout(r,t)})}var _d={[Ka]:Ka,[ja]:to,[Qa]:Qa,[vs]:eo,[Ja]:Ja,[to]:ja,[no]:no,[eo]:vs},Wn=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let s=n[e];if(s!==void 0){let r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let s=n.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,e);e.target=null}}},Qt=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],ou=1234567,_s=Math.PI/180,Xi=180/Math.PI;function Li(){let i=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Qt[i&255]+Qt[i>>8&255]+Qt[i>>16&255]+Qt[i>>24&255]+"-"+Qt[e&255]+Qt[e>>8&255]+"-"+Qt[e>>16&15|64]+Qt[e>>24&255]+"-"+Qt[t&63|128]+Qt[t>>8&255]+"-"+Qt[t>>16&255]+Qt[t>>24&255]+Qt[n&255]+Qt[n>>8&255]+Qt[n>>16&255]+Qt[n>>24&255]).toLowerCase()}function at(i,e,t){return Math.max(e,Math.min(t,i))}function ch(i,e){return(i%e+e)%e}function Bp(i,e,t,n,s){return n+(i-e)*(s-n)/(t-e)}function Up(i,e,t){return i!==e?(t-i)/(e-i):0}function yr(i,e,t){return(1-t)*i+t*e}function Op(i,e,t,n){return yr(i,e,1-Math.exp(-t*n))}function Fp(i,e=1){return e-Math.abs(ch(i,e*2)-e)}function kp(i,e,t){return i<=e?0:i>=t?1:(i=(i-e)/(t-e),i*i*(3-2*i))}function Hp(i,e,t){return i<=e?0:i>=t?1:(i=(i-e)/(t-e),i*i*i*(i*(i*6-15)+10))}function zp(i,e){return i+Math.floor(Math.random()*(e-i+1))}function Gp(i,e){return i+Math.random()*(e-i)}function Vp(i){return i*(.5-Math.random())}function Wp(i){i!==void 0&&(ou=i);let e=ou+=1831565813;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function $p(i){return i*_s}function Xp(i){return i*Xi}function qp(i){return i>0&&Number.isInteger(i)&&2**Math.round(Math.log2(i))===i}function Yp(i){return Math.pow(2,Math.ceil(Math.log(i)/Math.LN2))}function hh(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function Zp(i,e,t,n,s){let r=Math.cos,a=Math.sin,o=r(t/2),l=a(t/2),c=r((e+n)/2),h=a((e+n)/2),d=r((e-n)/2),u=a((e-n)/2),f=r((n-e)/2),g=a((n-e)/2);switch(s){case"XYX":i.set(o*h,l*d,l*u,o*c);break;case"YZY":i.set(l*u,o*h,l*d,o*c);break;case"ZXZ":i.set(l*d,l*u,o*h,o*c);break;case"XZX":i.set(o*h,l*g,l*f,o*c);break;case"YXY":i.set(l*f,o*h,l*g,o*c);break;case"ZYZ":i.set(l*g,l*f,o*h,o*c);break;default:Oe("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function yl(i){switch(i.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function uh(i,e){if(e.constructor===Float32Array)return i;let t=yl(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(i/t,-1)}function dh(i,e){if(e.constructor===Float32Array)return i;let t=yl(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(i*t)}var es={DEG2RAD:_s,RAD2DEG:Xi,generateUUID:Li,clamp:at,euclideanModulo:ch,mapLinear:Bp,inverseLerp:Up,lerp:yr,damp:Op,pingpong:Fp,smoothstep:kp,smootherstep:Hp,randInt:zp,randFloat:Gp,randFloatSpread:Vp,seededRandom:Wp,degToRad:$p,radToDeg:Xp,isPowerOfTwo:qp,ceilPowerOfTwo:Yp,floorPowerOfTwo:hh,setQuaternionFromProperEuler:Zp,normalize:dh,denormalize:uh},He=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6],this.y=s[1]*t+s[4]*n+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=at(this.x,e.x,t.x),this.y=at(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=at(this.x,e,t),this.y=at(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(at(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(at(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),s=Math.sin(t),r=this.x-e.x,a=this.y-e.y;return this.x=r*n-a*s+e.x,this.y=r*s+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},$n=class{constructor(e=0,t=0,n=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=s}static slerpFlat(e,t,n,s,r,a,o){let l=n[s+0],c=n[s+1],h=n[s+2],d=n[s+3],u=r[a+0],f=r[a+1],g=r[a+2],_=r[a+3];if(d!==_||l!==u||c!==f||h!==g){let m=l*u+c*f+h*g+d*_;m<0&&(u=-u,f=-f,g=-g,_=-_,m=-m);let p=1-o;if(m<.9995){let y=Math.acos(m),E=Math.sin(y);p=Math.sin(p*y)/E,o=Math.sin(o*y)/E,l=l*p+u*o,c=c*p+f*o,h=h*p+g*o,d=d*p+_*o}else{l=l*p+u*o,c=c*p+f*o,h=h*p+g*o,d=d*p+_*o;let y=1/Math.sqrt(l*l+c*c+h*h+d*d);l*=y,c*=y,h*=y,d*=y}}e[t]=l,e[t+1]=c,e[t+2]=h,e[t+3]=d}static multiplyQuaternionsFlat(e,t,n,s,r,a){let o=n[s],l=n[s+1],c=n[s+2],h=n[s+3],d=r[a],u=r[a+1],f=r[a+2],g=r[a+3];return e[t]=o*g+h*d+l*f-c*u,e[t+1]=l*g+h*u+c*d-o*f,e[t+2]=c*g+h*f+o*u-l*d,e[t+3]=h*g-o*d-l*u-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,s){return this._x=e,this._y=t,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,s=e._y,r=e._z,a=e._order,o=Math.cos,l=Math.sin,c=o(n/2),h=o(s/2),d=o(r/2),u=l(n/2),f=l(s/2),g=l(r/2);switch(a){case"XYZ":this._x=u*h*d+c*f*g,this._y=c*f*d-u*h*g,this._z=c*h*g+u*f*d,this._w=c*h*d-u*f*g;break;case"YXZ":this._x=u*h*d+c*f*g,this._y=c*f*d-u*h*g,this._z=c*h*g-u*f*d,this._w=c*h*d+u*f*g;break;case"ZXY":this._x=u*h*d-c*f*g,this._y=c*f*d+u*h*g,this._z=c*h*g+u*f*d,this._w=c*h*d-u*f*g;break;case"ZYX":this._x=u*h*d-c*f*g,this._y=c*f*d+u*h*g,this._z=c*h*g-u*f*d,this._w=c*h*d+u*f*g;break;case"YZX":this._x=u*h*d+c*f*g,this._y=c*f*d+u*h*g,this._z=c*h*g-u*f*d,this._w=c*h*d-u*f*g;break;case"XZY":this._x=u*h*d-c*f*g,this._y=c*f*d-u*h*g,this._z=c*h*g+u*f*d,this._w=c*h*d+u*f*g;break;default:Oe("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,s=Math.sin(n);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],s=t[4],r=t[8],a=t[1],o=t[5],l=t[9],c=t[2],h=t[6],d=t[10],u=n+o+d;if(u>0){let f=.5/Math.sqrt(u+1);this._w=.25/f,this._x=(h-l)*f,this._y=(r-c)*f,this._z=(a-s)*f}else if(n>o&&n>d){let f=2*Math.sqrt(1+n-o-d);this._w=(h-l)/f,this._x=.25*f,this._y=(s+a)/f,this._z=(r+c)/f}else if(o>d){let f=2*Math.sqrt(1+o-n-d);this._w=(r-c)/f,this._x=(s+a)/f,this._y=.25*f,this._z=(l+h)/f}else{let f=2*Math.sqrt(1+d-n-o);this._w=(a-s)/f,this._x=(r+c)/f,this._y=(l+h)/f,this._z=.25*f}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(at(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let s=Math.min(1,t/n);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,s=e._y,r=e._z,a=e._w,o=t._x,l=t._y,c=t._z,h=t._w;return this._x=n*h+a*o+s*c-r*l,this._y=s*h+a*l+r*o-n*c,this._z=r*h+a*c+n*l-s*o,this._w=a*h-n*o-s*l-r*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,s=e._y,r=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,s=-s,r=-r,a=-a,o=-o);let l=1-t;if(o<.9995){let c=Math.acos(o),h=Math.sin(c);l=Math.sin(l*c)/h,t=Math.sin(t*c)/h,this._x=this._x*l+n*t,this._y=this._y*l+s*t,this._z=this._z*l+r*t,this._w=this._w*l+a*t,this._onChangeCallback()}else this._x=this._x*l+n*t,this._y=this._y*l+s*t,this._z=this._z*l+r*t,this._w=this._w*l+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(e),s*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},L=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(lu.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(lu.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*s,this.y=r[1]*t+r[4]*n+r[7]*s,this.z=r[2]*t+r[5]*n+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=e.elements,a=1/(r[3]*t+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*s+r[12])*a,this.y=(r[1]*t+r[5]*n+r[9]*s+r[13])*a,this.z=(r[2]*t+r[6]*n+r[10]*s+r[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,s=this.z,r=e.x,a=e.y,o=e.z,l=e.w,c=2*(a*s-o*n),h=2*(o*t-r*s),d=2*(r*n-a*t);return this.x=t+l*c+a*d-o*h,this.y=n+l*h+o*c-r*d,this.z=s+l*d+r*h-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*s,this.y=r[1]*t+r[5]*n+r[9]*s,this.z=r[2]*t+r[6]*n+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=at(this.x,e.x,t.x),this.y=at(this.y,e.y,t.y),this.z=at(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=at(this.x,e,t),this.y=at(this.y,e,t),this.z=at(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(at(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,s=e.y,r=e.z,a=t.x,o=t.y,l=t.z;return this.x=s*l-r*o,this.y=r*a-n*l,this.z=n*o-s*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return oc.copy(this).projectOnVector(e),this.sub(oc)}reflect(e){return this.sub(oc.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(at(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,s=this.z-e.z;return t*t+n*n+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let s=Math.sin(t)*e;return this.x=s*Math.sin(n),this.y=Math.cos(t)*e,this.z=s*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},oc=new L,lu=new $n,$e=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,s,r,a,o,l,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,a,o,l,c)}set(e,t,n,s,r,a,o,l,c){let h=this.elements;return h[0]=e,h[1]=s,h[2]=o,h[3]=t,h[4]=r,h[5]=l,h[6]=n,h[7]=a,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,a=n[0],o=n[3],l=n[6],c=n[1],h=n[4],d=n[7],u=n[2],f=n[5],g=n[8],_=s[0],m=s[3],p=s[6],y=s[1],E=s[4],b=s[7],w=s[2],T=s[5],x=s[8];return r[0]=a*_+o*y+l*w,r[3]=a*m+o*E+l*T,r[6]=a*p+o*b+l*x,r[1]=c*_+h*y+d*w,r[4]=c*m+h*E+d*T,r[7]=c*p+h*b+d*x,r[2]=u*_+f*y+g*w,r[5]=u*m+f*E+g*T,r[8]=u*p+f*b+g*x,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],l=e[6],c=e[7],h=e[8];return t*a*h-t*o*c-n*r*h+n*o*l+s*r*c-s*a*l}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],l=e[6],c=e[7],h=e[8],d=h*a-o*c,u=o*l-h*r,f=c*r-a*l,g=t*d+n*u+s*f;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let _=1/g;return e[0]=d*_,e[1]=(s*c-h*n)*_,e[2]=(o*n-s*a)*_,e[3]=u*_,e[4]=(h*t-s*l)*_,e[5]=(s*r-o*t)*_,e[6]=f*_,e[7]=(n*l-c*t)*_,e[8]=(a*t-n*r)*_,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,s,r,a,o){let l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*a+c*o)+a+e,-s*c,s*l,-s*(-c*a+l*o)+o+t,0,0,1),this}scale(e,t){return xr("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(lc.makeScale(e,t)),this}rotate(e){return xr("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(lc.makeRotation(-e)),this}translate(e,t){return xr("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(lc.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<9;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},lc=new $e,cu=new $e().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),hu=new $e().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Kp(){let i={enabled:!0,workingColorSpace:Mr,spaces:{},convert:function(s,r,a){return this.enabled===!1||r===a||!r||!a||(this.spaces[r].transfer===ft&&(s.r=si(s.r),s.g=si(s.g),s.b=si(s.b)),this.spaces[r].primaries!==this.spaces[a].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===ft&&(s.r=Ms(s.r),s.g=Ms(s.g),s.b=Ms(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===fi?vr:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,a){return s.copy(this.spaces[a].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[Mr]:{primaries:e,whitePoint:n,transfer:vr,toXYZ:cu,fromXYZ:hu,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:vt},outputColorSpaceConfig:{drawingBufferColorSpace:vt}},[vt]:{primaries:e,whitePoint:n,transfer:ft,toXYZ:cu,fromXYZ:hu,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:vt}}}),i}var rt=Kp();function si(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function Ms(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var ns,ro=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{ns===void 0&&(ns=br("canvas")),ns.width=e.width,ns.height=e.height;let s=ns.getContext("2d");e instanceof ImageData?s.putImageData(e,0,0):s.drawImage(e,0,0,e.width,e.height),n=ns}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=br("canvas");t.width=e.width,t.height=e.height;let n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);let s=n.getImageData(0,0,e.width,e.height),r=s.data;for(let a=0;a<r.length;a++)r[a]=si(r[a]/255)*255;return n.putImageData(s,0,0),t}else if(e.data){let t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(si(t[n]/255)*255):t[n]=si(t[n]);return{data:t,width:e.width,height:e.height}}else return Oe("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},Jp=0,Es=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:Jp++}),this.uuid=Li(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let a=0,o=s.length;a<o;a++)s[a].isDataTexture?r.push(cc(s[a].image)):r.push(cc(s[a]))}else r=cc(s);n.url=r}return t||(e.images[this.uuid]=n),n}};function cc(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?ro.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(Oe("Texture: Unable to serialize Texture."),{})}var jp=0,hc=new L,hn=class i extends Wn{constructor(e=i.DEFAULT_IMAGE,t=i.DEFAULT_MAPPING,n=Vn,s=Vn,r=cn,a=ui,o=Fn,l=fn,c=i.DEFAULT_ANISOTROPY,h=fi){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:jp++}),this.uuid=Li(),this.name="",this.source=new Es(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=a,this.anisotropy=c,this.format=o,this.internalFormat=null,this.type=l,this.offset=new He(0,0),this.repeat=new He(1,1),this.center=new He(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new $e,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(hc).x}get height(){return this.source.getSize(hc).y}get depth(){return this.source.getSize(hc).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){Oe(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){Oe(`Texture.setValues(): property '${t}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==Kc)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case ri:e.x=e.x-Math.floor(e.x);break;case Vn:e.x=e.x<0?0:1;break;case io:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case ri:e.y=e.y-Math.floor(e.y);break;case Vn:e.y=e.y<0?0:1;break;case io:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};hn.DEFAULT_IMAGE=null;hn.DEFAULT_MAPPING=Kc;hn.DEFAULT_ANISOTROPY=1;var At=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,s=1){this.x=e,this.y=t,this.z=n,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,s){return this.x=e,this.y=t,this.z=n,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*s+a[12]*r,this.y=a[1]*t+a[5]*n+a[9]*s+a[13]*r,this.z=a[2]*t+a[6]*n+a[10]*s+a[14]*r,this.w=a[3]*t+a[7]*n+a[11]*s+a[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,s,r,l=e.elements,c=l[0],h=l[4],d=l[8],u=l[1],f=l[5],g=l[9],_=l[2],m=l[6],p=l[10];if(Math.abs(h-u)<.01&&Math.abs(d-_)<.01&&Math.abs(g-m)<.01){if(Math.abs(h+u)<.1&&Math.abs(d+_)<.1&&Math.abs(g+m)<.1&&Math.abs(c+f+p-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let E=(c+1)/2,b=(f+1)/2,w=(p+1)/2,T=(h+u)/4,x=(d+_)/4,M=(g+m)/4;return E>b&&E>w?E<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(E),s=T/n,r=x/n):b>w?b<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(b),n=T/s,r=M/s):w<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(w),n=x/r,s=M/r),this.set(n,s,r,t),this}let y=Math.sqrt((m-g)*(m-g)+(d-_)*(d-_)+(u-h)*(u-h));return Math.abs(y)<.001&&(y=1),this.x=(m-g)/y,this.y=(d-_)/y,this.z=(u-h)/y,this.w=Math.acos((c+f+p-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=at(this.x,e.x,t.x),this.y=at(this.y,e.y,t.y),this.z=at(this.z,e.z,t.z),this.w=at(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=at(this.x,e,t),this.y=at(this.y,e,t),this.z=at(this.z,e,t),this.w=at(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(at(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},ao=class extends Wn{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:cn,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new At(0,0,e,t),this.scissorTest=!1,this.viewport=new At(0,0,e,t),this.textures=[];let s=n.count;for(let r=0;r<s;r++)this.textures[r]=new hn({width:e,height:t,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:cn,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=e,this.textures[s].image.height=t,this.textures[s].image.depth=n,this.textures[s].isData3DTexture!==!0&&(this.textures[s].isArrayTexture=this.textures[s].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let s=Object.assign({},e.textures[t].image);this.textures[t].source=new Es(s)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null)if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture;else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},Mn=class extends ao{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},Er=class extends hn{constructor(e=null,t=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=Gt,this.minFilter=Gt,this.wrapR=Vn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}};var oo=class extends hn{constructor(e=null,t=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=Gt,this.minFilter=Gt,this.wrapR=Vn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}};var yt=class i{static{this.prototype.isMatrix4=!0}constructor(e,t,n,s,r,a,o,l,c,h,d,u,f,g,_,m){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,a,o,l,c,h,d,u,f,g,_,m)}set(e,t,n,s,r,a,o,l,c,h,d,u,f,g,_,m){let p=this.elements;return p[0]=e,p[4]=t,p[8]=n,p[12]=s,p[1]=r,p[5]=a,p[9]=o,p[13]=l,p[2]=c,p[6]=h,p[10]=d,p[14]=u,p[3]=f,p[7]=g,p[11]=_,p[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,s=1/is.setFromMatrixColumn(e,0).length(),r=1/is.setFromMatrixColumn(e,1).length(),a=1/is.setFromMatrixColumn(e,2).length();return t[0]=n[0]*s,t[1]=n[1]*s,t[2]=n[2]*s,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,s=e.y,r=e.z,a=Math.cos(n),o=Math.sin(n),l=Math.cos(s),c=Math.sin(s),h=Math.cos(r),d=Math.sin(r);if(e.order==="XYZ"){let u=a*h,f=a*d,g=o*h,_=o*d;t[0]=l*h,t[4]=-l*d,t[8]=c,t[1]=f+g*c,t[5]=u-_*c,t[9]=-o*l,t[2]=_-u*c,t[6]=g+f*c,t[10]=a*l}else if(e.order==="YXZ"){let u=l*h,f=l*d,g=c*h,_=c*d;t[0]=u+_*o,t[4]=g*o-f,t[8]=a*c,t[1]=a*d,t[5]=a*h,t[9]=-o,t[2]=f*o-g,t[6]=_+u*o,t[10]=a*l}else if(e.order==="ZXY"){let u=l*h,f=l*d,g=c*h,_=c*d;t[0]=u-_*o,t[4]=-a*d,t[8]=g+f*o,t[1]=f+g*o,t[5]=a*h,t[9]=_-u*o,t[2]=-a*c,t[6]=o,t[10]=a*l}else if(e.order==="ZYX"){let u=a*h,f=a*d,g=o*h,_=o*d;t[0]=l*h,t[4]=g*c-f,t[8]=u*c+_,t[1]=l*d,t[5]=_*c+u,t[9]=f*c-g,t[2]=-c,t[6]=o*l,t[10]=a*l}else if(e.order==="YZX"){let u=a*l,f=a*c,g=o*l,_=o*c;t[0]=l*h,t[4]=_-u*d,t[8]=g*d+f,t[1]=d,t[5]=a*h,t[9]=-o*h,t[2]=-c*h,t[6]=f*d+g,t[10]=u-_*d}else if(e.order==="XZY"){let u=a*l,f=a*c,g=o*l,_=o*c;t[0]=l*h,t[4]=-d,t[8]=c*h,t[1]=u*d+_,t[5]=a*h,t[9]=f*d-g,t[2]=g*d-f,t[6]=o*h,t[10]=_*d+u}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(Qp,e,em)}lookAt(e,t,n){let s=this.elements;return yn.subVectors(e,t),yn.lengthSq()===0&&(yn.z=1),yn.normalize(),_i.crossVectors(n,yn),_i.lengthSq()===0&&(Math.abs(n.z)===1?yn.x+=1e-4:yn.z+=1e-4,yn.normalize(),_i.crossVectors(n,yn)),_i.normalize(),Ma.crossVectors(yn,_i),s[0]=_i.x,s[4]=Ma.x,s[8]=yn.x,s[1]=_i.y,s[5]=Ma.y,s[9]=yn.y,s[2]=_i.z,s[6]=Ma.z,s[10]=yn.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,a=n[0],o=n[4],l=n[8],c=n[12],h=n[1],d=n[5],u=n[9],f=n[13],g=n[2],_=n[6],m=n[10],p=n[14],y=n[3],E=n[7],b=n[11],w=n[15],T=s[0],x=s[4],M=s[8],I=s[12],C=s[1],N=s[5],U=s[9],k=s[13],A=s[2],H=s[6],X=s[10],W=s[14],ne=s[3],q=s[7],Q=s[11],te=s[15];return r[0]=a*T+o*C+l*A+c*ne,r[4]=a*x+o*N+l*H+c*q,r[8]=a*M+o*U+l*X+c*Q,r[12]=a*I+o*k+l*W+c*te,r[1]=h*T+d*C+u*A+f*ne,r[5]=h*x+d*N+u*H+f*q,r[9]=h*M+d*U+u*X+f*Q,r[13]=h*I+d*k+u*W+f*te,r[2]=g*T+_*C+m*A+p*ne,r[6]=g*x+_*N+m*H+p*q,r[10]=g*M+_*U+m*X+p*Q,r[14]=g*I+_*k+m*W+p*te,r[3]=y*T+E*C+b*A+w*ne,r[7]=y*x+E*N+b*H+w*q,r[11]=y*M+E*U+b*X+w*Q,r[15]=y*I+E*k+b*W+w*te,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[12],a=e[1],o=e[5],l=e[9],c=e[13],h=e[2],d=e[6],u=e[10],f=e[14],g=e[3],_=e[7],m=e[11],p=e[15],y=l*f-c*u,E=o*f-c*d,b=o*u-l*d,w=a*f-c*h,T=a*u-l*h,x=a*d-o*h;return t*(_*y-m*E+p*b)-n*(g*y-m*w+p*T)+s*(g*E-_*w+p*x)-r*(g*b-_*T+m*x)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[1],a=e[5],o=e[9],l=e[2],c=e[6],h=e[10];return t*(a*h-o*c)-n*(r*h-o*l)+s*(r*c-a*l)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],l=e[6],c=e[7],h=e[8],d=e[9],u=e[10],f=e[11],g=e[12],_=e[13],m=e[14],p=e[15],y=t*o-n*a,E=t*l-s*a,b=t*c-r*a,w=n*l-s*o,T=n*c-r*o,x=s*c-r*l,M=h*_-d*g,I=h*m-u*g,C=h*p-f*g,N=d*m-u*_,U=d*p-f*_,k=u*p-f*m,A=y*k-E*U+b*N+w*C-T*I+x*M;if(A===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let H=1/A;return e[0]=(o*k-l*U+c*N)*H,e[1]=(s*U-n*k-r*N)*H,e[2]=(_*x-m*T+p*w)*H,e[3]=(u*T-d*x-f*w)*H,e[4]=(l*C-a*k-c*I)*H,e[5]=(t*k-s*C+r*I)*H,e[6]=(m*b-g*x-p*E)*H,e[7]=(h*x-u*b+f*E)*H,e[8]=(a*U-o*C+c*M)*H,e[9]=(n*C-t*U-r*M)*H,e[10]=(g*T-_*b+p*y)*H,e[11]=(d*b-h*T-f*y)*H,e[12]=(o*I-a*N-l*M)*H,e[13]=(t*N-n*I+s*M)*H,e[14]=(_*E-g*w-m*y)*H,e[15]=(h*w-d*E+u*y)*H,this}scale(e){let t=this.elements,n=e.x,s=e.y,r=e.z;return t[0]*=n,t[4]*=s,t[8]*=r,t[1]*=n,t[5]*=s,t[9]*=r,t[2]*=n,t[6]*=s,t[10]*=r,t[3]*=n,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,s))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),s=Math.sin(t),r=1-n,a=e.x,o=e.y,l=e.z,c=r*a,h=r*o;return this.set(c*a+n,c*o-s*l,c*l+s*o,0,c*o+s*l,h*o+n,h*l-s*a,0,c*l-s*o,h*l+s*a,r*l*l+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,s,r,a){return this.set(1,n,r,0,e,1,a,0,t,s,1,0,0,0,0,1),this}compose(e,t,n){let s=this.elements,r=t._x,a=t._y,o=t._z,l=t._w,c=r+r,h=a+a,d=o+o,u=r*c,f=r*h,g=r*d,_=a*h,m=a*d,p=o*d,y=l*c,E=l*h,b=l*d,w=n.x,T=n.y,x=n.z;return s[0]=(1-(_+p))*w,s[1]=(f+b)*w,s[2]=(g-E)*w,s[3]=0,s[4]=(f-b)*T,s[5]=(1-(u+p))*T,s[6]=(m+y)*T,s[7]=0,s[8]=(g+E)*x,s[9]=(m-y)*x,s[10]=(1-(u+_))*x,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,n){let s=this.elements;e.x=s[12],e.y=s[13],e.z=s[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),t.identity(),this;let a=is.set(s[0],s[1],s[2]).length(),o=is.set(s[4],s[5],s[6]).length(),l=is.set(s[8],s[9],s[10]).length();r<0&&(a=-a),Rn.copy(this);let c=1/a,h=1/o,d=1/l;return Rn.elements[0]*=c,Rn.elements[1]*=c,Rn.elements[2]*=c,Rn.elements[4]*=h,Rn.elements[5]*=h,Rn.elements[6]*=h,Rn.elements[8]*=d,Rn.elements[9]*=d,Rn.elements[10]*=d,t.setFromRotationMatrix(Rn),n.x=a,n.y=o,n.z=l,this}makePerspective(e,t,n,s,r,a,o=Tn,l=!1){let c=this.elements,h=2*r/(t-e),d=2*r/(n-s),u=(t+e)/(t-e),f=(n+s)/(n-s),g,_;if(l)g=r/(a-r),_=a*r/(a-r);else if(o===Tn)g=-(a+r)/(a-r),_=-2*a*r/(a-r);else if(o===bs)g=-a/(a-r),_=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return c[0]=h,c[4]=0,c[8]=u,c[12]=0,c[1]=0,c[5]=d,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=g,c[14]=_,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,s,r,a,o=Tn,l=!1){let c=this.elements,h=2/(t-e),d=2/(n-s),u=-(t+e)/(t-e),f=-(n+s)/(n-s),g,_;if(l)g=1/(a-r),_=a/(a-r);else if(o===Tn)g=-2/(a-r),_=-(a+r)/(a-r);else if(o===bs)g=-1/(a-r),_=-r/(a-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return c[0]=h,c[4]=0,c[8]=0,c[12]=u,c[1]=0,c[5]=d,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=g,c[14]=_,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<16;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},is=new L,Rn=new yt,Qp=new L(0,0,0),em=new L(1,1,1),_i=new L,Ma=new L,yn=new L,uu=new yt,du=new $n,Kt=class i{constructor(e=0,t=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,s=this._order){return this._x=e,this._y=t,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let s=e.elements,r=s[0],a=s[4],o=s[8],l=s[1],c=s[5],h=s[9],d=s[2],u=s[6],f=s[10];switch(t){case"XYZ":this._y=Math.asin(at(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,f),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(u,c),this._z=0);break;case"YXZ":this._x=Math.asin(-at(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-d,r),this._z=0);break;case"ZXY":this._x=Math.asin(at(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(-d,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-at(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(u,f),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-a,c));break;case"YZX":this._z=Math.asin(at(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-d,r)):(this._x=0,this._y=Math.atan2(o,f));break;case"XZY":this._z=Math.asin(-at(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(u,c),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-h,f),this._y=0);break;default:Oe("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return uu.makeRotationFromQuaternion(e),this.setFromRotationMatrix(uu,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return du.setFromEuler(this),this.setFromQuaternion(du,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Kt.DEFAULT_ORDER="XYZ";var Ts=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},tm=0,fu=new L,ss=new $n,Qn=new yt,va=new L,cr=new L,nm=new L,im=new $n,pu=new L(1,0,0),mu=new L(0,1,0),gu=new L(0,0,1),xu={type:"added"},sm={type:"removed"},rs={type:"childadded",child:null},uc={type:"childremoved",child:null},Vt=class i extends Wn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:tm++}),this.uuid=Li(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let e=new L,t=new Kt,n=new $n,s=new L(1,1,1);function r(){n.setFromEuler(t,!1)}function a(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new yt},normalMatrix:{value:new $e}}),this.matrix=new yt,this.matrixWorld=new yt,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Ts,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return ss.setFromAxisAngle(e,t),this.quaternion.multiply(ss),this}rotateOnWorldAxis(e,t){return ss.setFromAxisAngle(e,t),this.quaternion.premultiply(ss),this}rotateX(e){return this.rotateOnAxis(pu,e)}rotateY(e){return this.rotateOnAxis(mu,e)}rotateZ(e){return this.rotateOnAxis(gu,e)}translateOnAxis(e,t){return fu.copy(e).applyQuaternion(this.quaternion),this.position.add(fu.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(pu,e)}translateY(e){return this.translateOnAxis(mu,e)}translateZ(e){return this.translateOnAxis(gu,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Qn.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?va.copy(e):va.set(e,t,n);let s=this.parent;this.updateWorldMatrix(!0,!1),cr.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Qn.lookAt(cr,va,this.up):Qn.lookAt(va,cr,this.up),this.quaternion.setFromRotationMatrix(Qn),s&&(Qn.extractRotation(s.matrixWorld),ss.setFromRotationMatrix(Qn),this.quaternion.premultiply(ss.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(ze("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(xu),rs.child=e,this.dispatchEvent(rs),rs.child=null):ze("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(sm),uc.child=e,this.dispatchEvent(uc),uc.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Qn.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Qn.multiply(e.parent.matrixWorld)),e.applyMatrix4(Qn),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(xu),rs.child=e,this.dispatchEvent(rs),rs.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,s=this.children.length;n<s;n++){let a=this.children[n].getObjectByProperty(e,t);if(a!==void 0)return a}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(cr,e,nm),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(cr,im,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,s=e.z,r=this.matrix.elements;r[12]+=t-r[0]*t-r[4]*n-r[8]*s,r[13]+=n-r[1]*t-r[5]*n-r[9]*s,r[14]+=s-r[2]*t-r[6]*n-r[10]*s}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let s=this.parent;if(e===!0&&s!==null&&s.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let r=this.children;for(let a=0,o=r.length;a<o;a++)r[a].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,s.name=this.name,s.castShadow=this.castShadow,s.receiveShadow=this.receiveShadow,s.visible=this.visible,s.frustumCulled=this.frustumCulled,s.renderOrder=this.renderOrder,s.static=this.static,s.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.pivot!==null&&(s.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(s.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(s.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(o=>({...o})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(e),s.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(o,l){return o[l.uuid]===void 0&&(o[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let l=o.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){let d=l[c];r(e.shapes,d)}else r(e.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let l=0,c=this.material.length;l<c;l++)o.push(r(e.materials,this.material[l]));s.material=o}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let o=0;o<this.children.length;o++)s.children.push(this.children[o].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let o=0;o<this.animations.length;o++){let l=this.animations[o];s.animations.push(r(e.animations,l))}}if(t){let o=a(e.geometries),l=a(e.materials),c=a(e.textures),h=a(e.images),d=a(e.shapes),u=a(e.skeletons),f=a(e.animations),g=a(e.nodes);o.length>0&&(n.geometries=o),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),d.length>0&&(n.shapes=d),u.length>0&&(n.skeletons=u),f.length>0&&(n.animations=f),g.length>0&&(n.nodes=g)}return n.object=s,n;function a(o){let l=[];for(let c in o){let h=o[c];delete h.metadata,l.push(h)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){let s=e.children[n];this.add(s.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};Vt.DEFAULT_UP=new L(0,1,0);Vt.DEFAULT_MATRIX_AUTO_UPDATE=!0;Vt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Re=class extends Vt{constructor(){super(),this.isGroup=!0,this.type="Group"}},rm={type:"move"},ws=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Re,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Re,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new L,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new L),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Re,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new L,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new L,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let s=null,r=null,a=null,o=this._targetRay,l=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){a=!0;for(let _ of e.hand.values()){let m=t.getJointPose(_,n),p=this._getHandJoint(c,_);m!==null&&(p.matrix.fromArray(m.transform.matrix),p.matrix.decompose(p.position,p.quaternion,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=m.radius),p.visible=m!==null}let h=c.joints["index-finger-tip"],d=c.joints["thumb-tip"],u=h.position.distanceTo(d.position),f=.02,g=.005;c.inputState.pinching&&u>f+g?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&u<=f-g&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else l!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:e,target:this})));o!==null&&(s=t.getPose(e.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(rm)))}return o!==null&&(o.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new Re;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},Md={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Mi={h:0,s:0,l:0},ba={h:0,s:0,l:0};function dc(i,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?i+(e-i)*6*t:t<1/2?e:t<2/3?i+(e-i)*6*(2/3-t):i}var Ve=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=vt){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,rt.colorSpaceToWorking(this,t),this}setRGB(e,t,n,s=rt.workingColorSpace){return this.r=e,this.g=t,this.b=n,rt.colorSpaceToWorking(this,s),this}setHSL(e,t,n,s=rt.workingColorSpace){if(e=ch(e,1),t=at(t,0,1),n=at(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,a=2*n-r;this.r=dc(a,r,e+1/3),this.g=dc(a,r,e),this.b=dc(a,r,e-1/3)}return rt.colorSpaceToWorking(this,s),this}setStyle(e,t=vt){function n(r){r!==void 0&&parseFloat(r)<1&&Oe("Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r,a=s[1],o=s[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,t);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:Oe("Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){let r=s[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(a===6)return this.setHex(parseInt(r,16),t);Oe("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=vt){let n=Md[e.toLowerCase()];return n!==void 0?this.setHex(n,t):Oe("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=si(e.r),this.g=si(e.g),this.b=si(e.b),this}copyLinearToSRGB(e){return this.r=Ms(e.r),this.g=Ms(e.g),this.b=Ms(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=vt){return rt.workingToColorSpace(en.copy(this),e),Math.round(at(en.r*255,0,255))*65536+Math.round(at(en.g*255,0,255))*256+Math.round(at(en.b*255,0,255))}getHexString(e=vt){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=rt.workingColorSpace){rt.workingToColorSpace(en.copy(this),t);let n=en.r,s=en.g,r=en.b,a=Math.max(n,s,r),o=Math.min(n,s,r),l,c,h=(o+a)/2;if(o===a)l=0,c=0;else{let d=a-o;switch(c=h<=.5?d/(a+o):d/(2-a-o),a){case n:l=(s-r)/d+(s<r?6:0);break;case s:l=(r-n)/d+2;break;case r:l=(n-s)/d+4;break}l/=6}return e.h=l,e.s=c,e.l=h,e}getRGB(e,t=rt.workingColorSpace){return rt.workingToColorSpace(en.copy(this),t),e.r=en.r,e.g=en.g,e.b=en.b,e}getStyle(e=vt){rt.workingToColorSpace(en.copy(this),e);let t=en.r,n=en.g,s=en.b;return e!==vt?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(e,t,n){return this.getHSL(Mi),this.setHSL(Mi.h+e,Mi.s+t,Mi.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(Mi),e.getHSL(ba);let n=yr(Mi.h,ba.h,t),s=yr(Mi.s,ba.s,t),r=yr(Mi.l,ba.l,t);return this.setHSL(n,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*s,this.g=r[1]*t+r[4]*n+r[7]*s,this.b=r[2]*t+r[5]*n+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},en=new Ve;Ve.NAMES=Md;var Tr=class i{constructor(e,t=25e-5){this.isFogExp2=!0,this.name="",this.color=new Ve(e),this.density=t}clone(){return new i(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}};var wr=class extends Vt{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Kt,this.environmentIntensity=1,this.environmentRotation=new Kt,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background!==null?e.background.clone():null,this.environment=e.environment!==null?e.environment.clone():null,this.fog=e.fog!==null?e.fog.clone():null,this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial!==null?e.overrideMaterial.clone():null,this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},Cn=new L,ei=new L,fc=new L,ti=new L,as=new L,os=new L,yu=new L,pc=new L,mc=new L,gc=new L,xc=new At,yc=new At,_c=new At,Gn=class i{constructor(e=new L,t=new L,n=new L){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,s){s.subVectors(n,t),Cn.subVectors(e,t),s.cross(Cn);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,n,s,r){Cn.subVectors(s,t),ei.subVectors(n,t),fc.subVectors(e,t);let a=Cn.dot(Cn),o=Cn.dot(ei),l=Cn.dot(fc),c=ei.dot(ei),h=ei.dot(fc),d=a*c-o*o;if(d===0)return r.set(0,0,0),null;let u=1/d,f=(c*l-o*h)*u,g=(a*h-o*l)*u;return r.set(1-f-g,g,f)}static containsPoint(e,t,n,s){return this.getBarycoord(e,t,n,s,ti)===null?!1:ti.x>=0&&ti.y>=0&&ti.x+ti.y<=1}static getInterpolation(e,t,n,s,r,a,o,l){return this.getBarycoord(e,t,n,s,ti)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,ti.x),l.addScaledVector(a,ti.y),l.addScaledVector(o,ti.z),l)}static getInterpolatedAttribute(e,t,n,s,r,a){return xc.setScalar(0),yc.setScalar(0),_c.setScalar(0),xc.fromBufferAttribute(e,t),yc.fromBufferAttribute(e,n),_c.fromBufferAttribute(e,s),a.setScalar(0),a.addScaledVector(xc,r.x),a.addScaledVector(yc,r.y),a.addScaledVector(_c,r.z),a}static isFrontFacing(e,t,n,s){return Cn.subVectors(n,t),ei.subVectors(e,t),Cn.cross(ei).dot(s)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,s){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,n,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Cn.subVectors(this.c,this.b),ei.subVectors(this.a,this.b),Cn.cross(ei).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return i.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return i.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,s,r){return i.getInterpolation(e,this.a,this.b,this.c,t,n,s,r)}containsPoint(e){return i.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return i.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,s=this.b,r=this.c,a,o;as.subVectors(s,n),os.subVectors(r,n),pc.subVectors(e,n);let l=as.dot(pc),c=os.dot(pc);if(l<=0&&c<=0)return t.copy(n);mc.subVectors(e,s);let h=as.dot(mc),d=os.dot(mc);if(h>=0&&d<=h)return t.copy(s);let u=l*d-h*c;if(u<=0&&l>=0&&h<=0&&l-h>0)return a=l/(l-h),t.copy(n).addScaledVector(as,a);gc.subVectors(e,r);let f=as.dot(gc),g=os.dot(gc);if(g>=0&&f<=g)return t.copy(r);let _=f*c-l*g;if(_<=0&&c>=0&&g<=0)return o=c/(c-g),t.copy(n).addScaledVector(os,o);let m=h*g-f*d;if(m<=0&&d-h>=0&&f-g>=0)return yu.subVectors(r,s),o=(d-h)/(d-h+(f-g)),t.copy(s).addScaledVector(yu,o);let p=1/(m+_+u);return a=_*p,o=u*p,t.copy(n).addScaledVector(as,a).addScaledVector(os,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},Ei=class{constructor(e=new L(1/0,1/0,1/0),t=new L(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(Pn.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(Pn.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=Pn.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let a=0,o=r.count;a<o;a++)e.isMesh===!0?e.getVertexPosition(a,Pn):Pn.fromBufferAttribute(r,a),Pn.applyMatrix4(e.matrixWorld),this.expandByPoint(Pn);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Sa.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Sa.copy(n.boundingBox)),Sa.applyMatrix4(e.matrixWorld),this.union(Sa)}let s=e.children;for(let r=0,a=s.length;r<a;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Pn),Pn.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(hr),Ea.subVectors(this.max,hr),ls.subVectors(e.a,hr),cs.subVectors(e.b,hr),hs.subVectors(e.c,hr),vi.subVectors(cs,ls),bi.subVectors(hs,cs),Gi.subVectors(ls,hs);let t=[0,-vi.z,vi.y,0,-bi.z,bi.y,0,-Gi.z,Gi.y,vi.z,0,-vi.x,bi.z,0,-bi.x,Gi.z,0,-Gi.x,-vi.y,vi.x,0,-bi.y,bi.x,0,-Gi.y,Gi.x,0];return!Mc(t,ls,cs,hs,Ea)||(t=[1,0,0,0,1,0,0,0,1],!Mc(t,ls,cs,hs,Ea))?!1:(Ta.crossVectors(vi,bi),t=[Ta.x,Ta.y,Ta.z],Mc(t,ls,cs,hs,Ea))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Pn).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Pn).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(ni[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),ni[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),ni[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),ni[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),ni[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),ni[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),ni[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),ni[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(ni),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},ni=[new L,new L,new L,new L,new L,new L,new L,new L],Pn=new L,Sa=new Ei,ls=new L,cs=new L,hs=new L,vi=new L,bi=new L,Gi=new L,hr=new L,Ea=new L,Ta=new L,Vi=new L;function Mc(i,e,t,n,s){for(let r=0,a=i.length-3;r<=a;r+=3){Vi.fromArray(i,r);let o=s.x*Math.abs(Vi.x)+s.y*Math.abs(Vi.y)+s.z*Math.abs(Vi.z),l=e.dot(Vi),c=t.dot(Vi),h=n.dot(Vi);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>o)return!1}return!0}var Nt=new L,wa=new He,am=0,Ln=class extends Wn{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:am++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=oh,this.updateRanges=[],this.gpuType=Un,this.version=0,this._normalizationScale=e!==void 0?yl(e):void 0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[n+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)wa.fromBufferAttribute(this,t),wa.applyMatrix3(e),this.setXY(t,wa.x,wa.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Nt.fromBufferAttribute(this,t),Nt.applyMatrix3(e),this.setXYZ(t,Nt.x,Nt.y,Nt.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Nt.fromBufferAttribute(this,t),Nt.applyMatrix4(e),this.setXYZ(t,Nt.x,Nt.y,Nt.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Nt.fromBufferAttribute(this,t),Nt.applyNormalMatrix(e),this.setXYZ(t,Nt.x,Nt.y,Nt.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Nt.fromBufferAttribute(this,t),Nt.transformDirection(e),this.setXYZ(t,Nt.x,Nt.y,Nt.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,s){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):uh(e,this.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):dh(e,this.array)}};var Ar=class extends Ln{constructor(e,t,n){super(new Uint16Array(e),t,n)}};var Rr=class extends Ln{constructor(e,t,n){super(new Uint32Array(e),t,n)}};var ot=class extends Ln{constructor(e,t,n){super(new Float32Array(e),t,n)}},om=new Ei,ur=new L,vc=new L,qi=class{constructor(e=new L,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t!==void 0?n.copy(t):om.setFromPoints(e).getCenter(n);let s=0;for(let r=0,a=e.length;r<a;r++)s=Math.max(s,n.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;ur.subVectors(e,this.center);let t=ur.lengthSq();if(t>this.radius*this.radius){let n=Math.sqrt(t),s=(n-this.radius)*.5;this.center.addScaledVector(ur,s/n),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(vc.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(ur.copy(e.center).add(vc)),this.expandByPoint(ur.copy(e.center).sub(vc))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},lm=0,En=new yt,bc=new Vt,us=new L,_n=new Ei,dr=new Ei,zt=new L,Wt=class i extends Wn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:lm++}),this.uuid=Li(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(Dp(e)?Rr:Ar)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new $e().getNormalMatrix(e);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return En.makeRotationFromQuaternion(e),this.applyMatrix4(En),this}rotateX(e){return En.makeRotationX(e),this.applyMatrix4(En),this}rotateY(e){return En.makeRotationY(e),this.applyMatrix4(En),this}rotateZ(e){return En.makeRotationZ(e),this.applyMatrix4(En),this}translate(e,t,n){return En.makeTranslation(e,t,n),this.applyMatrix4(En),this}scale(e,t,n){return En.makeScale(e,t,n),this.applyMatrix4(En),this}lookAt(e){return bc.lookAt(e),bc.updateMatrix(),this.applyMatrix4(bc.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(us).negate(),this.translate(us.x,us.y,us.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let n=[];for(let s=0,r=e.length;s<r;s++){let a=e[s];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new ot(n,3))}else{let n=Math.min(e.length,t.count);for(let s=0;s<n;s++){let r=e[s];t.setXYZ(s,r.x,r.y,r.z||0)}e.length>t.count&&Oe("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Ei);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){ze("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new L(-1/0,-1/0,-1/0),new L(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,s=t.length;n<s;n++){let r=t[n];_n.setFromBufferAttribute(r),this.morphTargetsRelative?(zt.addVectors(this.boundingBox.min,_n.min),this.boundingBox.expandByPoint(zt),zt.addVectors(this.boundingBox.max,_n.max),this.boundingBox.expandByPoint(zt)):(this.boundingBox.expandByPoint(_n.min),this.boundingBox.expandByPoint(_n.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&ze('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new qi);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){ze("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new L,1/0);return}if(e){let n=this.boundingSphere.center;if(_n.setFromBufferAttribute(e),t)for(let r=0,a=t.length;r<a;r++){let o=t[r];dr.setFromBufferAttribute(o),this.morphTargetsRelative?(zt.addVectors(_n.min,dr.min),_n.expandByPoint(zt),zt.addVectors(_n.max,dr.max),_n.expandByPoint(zt)):(_n.expandByPoint(dr.min),_n.expandByPoint(dr.max))}_n.getCenter(n);let s=0;for(let r=0,a=e.count;r<a;r++)zt.fromBufferAttribute(e,r),s=Math.max(s,n.distanceToSquared(zt));if(t)for(let r=0,a=t.length;r<a;r++){let o=t[r],l=this.morphTargetsRelative;for(let c=0,h=o.count;c<h;c++)zt.fromBufferAttribute(o,c),l&&(us.fromBufferAttribute(e,c),zt.add(us)),s=Math.max(s,n.distanceToSquared(zt))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&ze('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){ze("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=t.position,s=t.normal,r=t.uv,a=this.getAttribute("tangent");(a===void 0||a.count!==n.count)&&(a=new Ln(new Float32Array(4*n.count),4),this.setAttribute("tangent",a));let o=[],l=[],c=new Uint8Array(n.count);for(let I=0;I<n.count;I++)o[I]=new L,l[I]=new L;let h=new L,d=new L,u=new L,f=new He,g=new He,_=new He,m=new L,p=new L;function y(I,C,N){c[I]=c[C]=c[N]=1,h.fromBufferAttribute(n,I),d.fromBufferAttribute(n,C),u.fromBufferAttribute(n,N),f.fromBufferAttribute(r,I),g.fromBufferAttribute(r,C),_.fromBufferAttribute(r,N),d.sub(h),u.sub(h),g.sub(f),_.sub(f);let U=1/(g.x*_.y-_.x*g.y);isFinite(U)&&(m.copy(d).multiplyScalar(_.y).addScaledVector(u,-g.y).multiplyScalar(U),p.copy(u).multiplyScalar(g.x).addScaledVector(d,-_.x).multiplyScalar(U),o[I].add(m),o[C].add(m),o[N].add(m),l[I].add(p),l[C].add(p),l[N].add(p))}let E=this.groups;E.length===0&&(E=[{start:0,count:e.count}]);for(let I=0,C=E.length;I<C;++I){let N=E[I],U=N.start,k=N.count;for(let A=U,H=U+k;A<H;A+=3)y(e.getX(A+0),e.getX(A+1),e.getX(A+2))}let b=new L,w=new L,T=new L,x=new L;function M(I){T.fromBufferAttribute(s,I),x.copy(T);let C=o[I];b.copy(C),b.sub(T.multiplyScalar(T.dot(C))).normalize(),w.crossVectors(x,C);let U=w.dot(l[I])<0?-1:1;a.setXYZW(I,b.x,b.y,b.z,U)}for(let I=0,C=n.count;I<C;++I)c[I]&&M(I);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==t.count)n=new Ln(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let u=0,f=n.count;u<f;u++)n.setXYZ(u,0,0,0);let s=new L,r=new L,a=new L,o=new L,l=new L,c=new L,h=new L,d=new L;if(e)for(let u=0,f=e.count;u<f;u+=3){let g=e.getX(u+0),_=e.getX(u+1),m=e.getX(u+2);s.fromBufferAttribute(t,g),r.fromBufferAttribute(t,_),a.fromBufferAttribute(t,m),h.subVectors(a,r),d.subVectors(s,r),h.cross(d),o.fromBufferAttribute(n,g),l.fromBufferAttribute(n,_),c.fromBufferAttribute(n,m),o.add(h),l.add(h),c.add(h),n.setXYZ(g,o.x,o.y,o.z),n.setXYZ(_,l.x,l.y,l.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let u=0,f=t.count;u<f;u+=3)s.fromBufferAttribute(t,u+0),r.fromBufferAttribute(t,u+1),a.fromBufferAttribute(t,u+2),h.subVectors(a,r),d.subVectors(s,r),h.cross(d),n.setXYZ(u+0,h.x,h.y,h.z),n.setXYZ(u+1,h.x,h.y,h.z),n.setXYZ(u+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)zt.fromBufferAttribute(e,t),zt.normalize(),e.setXYZ(t,zt.x,zt.y,zt.z)}toNonIndexed(){function e(o,l){let c=o.array,h=o.itemSize,d=o.normalized,u=new c.constructor(l.length*h),f=0,g=0;for(let _=0,m=l.length;_<m;_++){o.isInterleavedBufferAttribute?f=l[_]*o.data.stride+o.offset:f=l[_]*h;for(let p=0;p<h;p++)u[g++]=c[f++]}return new Ln(u,h,d)}if(this.index===null)return Oe("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new i,n=this.index.array,s=this.attributes;for(let o in s){let l=s[o],c=e(l,n);t.setAttribute(o,c)}let r=this.morphAttributes;for(let o in r){let l=[],c=r[o];for(let h=0,d=c.length;h<d;h++){let u=c[h],f=e(u,n);l.push(f)}t.morphAttributes[o]=l}t.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let o=0,l=a.length;o<l;o++){let c=a[o];t.addGroup(c.start,c.count,c.materialIndex)}return t}toJSON(){let e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(e[c]=l[c]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let l in n){let c=n[l];e.data.attributes[l]=c.toJSON(e.data)}let s={},r=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],h=[];for(let d=0,u=c.length;d<u;d++){let f=c[d];h.push(f.toJSON(e.data))}h.length>0&&(s[l]=h,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let s=e.attributes;for(let c in s){let h=s[c];this.setAttribute(c,h.clone(t))}let r=e.morphAttributes;for(let c in r){let h=[],d=r[c];for(let u=0,f=d.length;u<f;u++)h.push(d[u].clone(t));this.morphAttributes[c]=h}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let c=0,h=a.length;c<h;c++){let d=a[c];this.addGroup(d.start,d.count,d.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let l=e.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}},lo=class{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e!==void 0?e.length/t:0,this.usage=oh,this.updateRanges=[],this.version=0,this.uuid=Li()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let s=0,r=this.stride;s<r;s++)this.array[e+s]=t.array[n+s];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=_u(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=this.array.slice(0).buffer);let n=new this.array.constructor(e.arrayBuffers[t]),s=new this.constructor(n,this.stride);return s.setUsage(this.usage),s}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=_u(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=Array.from(new Uint32Array(this.array.slice(0).buffer)));let n={uuid:this.uuid,buffer:t,type:this.array.constructor.name,stride:this.stride};return n.usage=this.usage,n}};function _u(i){return i.buffer._uuid===void 0&&(i.buffer._uuid=Li()),i.byteOffset===0&&i.byteLength===i.buffer.byteLength?i.buffer._uuid:i.buffer._uuid+":"+i.byteOffset+":"+i.byteLength}var ln=new L,Cr=class i{constructor(e,t,n,s=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=e,this.itemSize=t,this.offset=n,this.normalized=s,this._normalizationScale=e!==void 0?yl(e.array):void 0}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)ln.fromBufferAttribute(this,t),ln.applyMatrix4(e),this.setXYZ(t,ln.x,ln.y,ln.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)ln.fromBufferAttribute(this,t),ln.applyNormalMatrix(e),this.setXYZ(t,ln.x,ln.y,ln.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)ln.fromBufferAttribute(this,t),ln.transformDirection(e),this.setXYZ(t,ln.x,ln.y,ln.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=this._denormalize(t)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=this._denormalize(t)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=this._denormalize(t)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=this._denormalize(t)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,s){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this.data.array[e+3]=r,this}clone(e){if(e===void 0){Sr("InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");let t=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return new Ln(new this.array.constructor(t),this.itemSize,this.normalized)}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.clone(e)),new i(e.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){Sr("InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");let t=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:t,normalized:this.normalized}}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):uh(e,this.data.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):dh(e,this.data.array)}},Sc=new L,cm=new L,hm=new $e,In=class{constructor(e=new L(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,s){return this.normal.set(e,t,n),this.constant=s,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let s=Sc.subVectors(n,t).cross(cm.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(s,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let s=e.delta(Sc),r=this.normal.dot(s);if(r===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/r;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(s,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||hm.getNormalMatrix(e),s=this.coplanarPoint(Sc).applyMatrix4(e),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},um=0,Xn=class extends Wn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:um++}),this.uuid=Li(),this.name="",this.type="Material",this.blending=Ds,this.side=Pi,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Gc,this.blendDst=Vc,this.blendEquation=Ji,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Ve(0,0,0),this.blendAlpha=0,this.depthFunc=vs,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=hd,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Za,this.stencilZFail=Za,this.stencilZPass=Za,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){Oe(`Material: parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){Oe(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector2&&n&&n.isVector2||s&&s.isEuler&&n&&n.isEuler||s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let a=[];for(let o in r){let l=r[o];delete l.metadata,a.push(l)}return a}if(t){let r=s(e.textures),a=s(e.images);r.length>0&&(n.textures=r),a.length>0&&(n.images=a)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new Ve().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(n=>new In().fromJSON(n))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let n=e.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new He().fromArray(n)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new He().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let s=t.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}},oi=class extends Xn{constructor(e){super(),this.isSpriteMaterial=!0,this.type="SpriteMaterial",this.color=new Ve(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.rotation=e.rotation,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},ds,fr=new L,fs=new L,ps=new L,ms=new He,pr=new He,vd=new yt,Aa=new L,mr=new L,Ra=new L,Mu=new He,Ec=new He,vu=new He,Ti=class extends Vt{constructor(e=new oi){if(super(),this.isSprite=!0,this.type="Sprite",ds===void 0){ds=new Wt;let t=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),n=new lo(t,5);ds.setIndex([0,1,2,0,2,3]),ds.setAttribute("position",new Cr(n,3,0,!1)),ds.setAttribute("uv",new Cr(n,2,3,!1))}this.geometry=ds,this.material=e,this.center=new He(.5,.5),this.count=1}intersectsFrustum(e){return e.intersectsSprite(this)}raycast(e,t){e.camera===null&&ze('Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),fs.setFromMatrixScale(this.matrixWorld),vd.copy(e.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(e.camera.matrixWorldInverse,this.matrixWorld),ps.setFromMatrixPosition(this.modelViewMatrix),e.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&fs.multiplyScalar(-ps.z);let n=this.material.rotation,s,r;n!==0&&(r=Math.cos(n),s=Math.sin(n));let a=this.center;Ca(Aa.set(-.5,-.5,0),ps,a,fs,s,r),Ca(mr.set(.5,-.5,0),ps,a,fs,s,r),Ca(Ra.set(.5,.5,0),ps,a,fs,s,r),Mu.set(0,0),Ec.set(1,0),vu.set(1,1);let o=e.ray.intersectTriangle(Aa,mr,Ra,!1,fr);if(o===null&&(Ca(mr.set(-.5,.5,0),ps,a,fs,s,r),Ec.set(0,1),o=e.ray.intersectTriangle(Aa,Ra,mr,!1,fr),o===null))return;let l=e.ray.origin.distanceTo(fr);l<e.near||l>e.far||t.push({distance:l,point:fr.clone(),uv:Gn.getInterpolation(fr,Aa,mr,Ra,Mu,Ec,vu,new He),face:null,object:this})}copy(e,t){return super.copy(e,t),e.center!==void 0&&this.center.copy(e.center),this.material=e.material,this}toJSON(e){let t=super.toJSON(e);return t.object.center=this.center.toArray(),t}};function Ca(i,e,t,n,s,r){ms.subVectors(i,t).addScalar(.5).multiply(n),s!==void 0?(pr.x=r*ms.x-s*ms.y,pr.y=s*ms.x+r*ms.y):pr.copy(ms),i.copy(e),i.x+=pr.x,i.y+=pr.y,i.applyMatrix4(vd)}var ii=new L,Tc=new L,Pa=new L,Ia=new L,As=class{constructor(e=new L,t=new L(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,ii)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=ii.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(ii.copy(this.origin).addScaledVector(this.direction,t),ii.distanceToSquared(e))}distanceSqToSegment(e,t,n,s){Tc.copy(e).add(t).multiplyScalar(.5),Pa.copy(t).sub(e).normalize(),Ia.copy(this.origin).sub(Tc);let r=e.distanceTo(t)*.5,a=-this.direction.dot(Pa),o=Ia.dot(this.direction),l=-Ia.dot(Pa),c=Ia.lengthSq(),h=Math.abs(1-a*a),d,u,f,g;if(h>0)if(d=a*l-o,u=a*o-l,g=r*h,d>=0)if(u>=-g)if(u<=g){let _=1/h;d*=_,u*=_,f=d*(d+a*u+2*o)+u*(a*d+u+2*l)+c}else u=r,d=Math.max(0,-(a*u+o)),f=-d*d+u*(u+2*l)+c;else u=-r,d=Math.max(0,-(a*u+o)),f=-d*d+u*(u+2*l)+c;else u<=-g?(d=Math.max(0,-(-a*r+o)),u=d>0?-r:Math.min(Math.max(-r,-l),r),f=-d*d+u*(u+2*l)+c):u<=g?(d=0,u=Math.min(Math.max(-r,-l),r),f=u*(u+2*l)+c):(d=Math.max(0,-(a*r+o)),u=d>0?r:Math.min(Math.max(-r,-l),r),f=-d*d+u*(u+2*l)+c);else u=a>0?-r:r,d=Math.max(0,-(a*u+o)),f=-d*d+u*(u+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,d),s&&s.copy(Tc).addScaledVector(Pa,u),f}intersectSphere(e,t){if(e.radius<0)return null;ii.subVectors(e.center,this.origin);let n=ii.dot(this.direction),s=ii.dot(ii)-n*n,r=e.radius*e.radius;if(s>r)return null;let a=Math.sqrt(r-s),o=n-a,l=n+a;return l<0?null:o<0?this.at(l,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,s,r,a,o,l,c=1/this.direction.x,h=1/this.direction.y,d=1/this.direction.z,u=this.origin;return c>=0?(n=(e.min.x-u.x)*c,s=(e.max.x-u.x)*c):(n=(e.max.x-u.x)*c,s=(e.min.x-u.x)*c),h>=0?(r=(e.min.y-u.y)*h,a=(e.max.y-u.y)*h):(r=(e.max.y-u.y)*h,a=(e.min.y-u.y)*h),n>a||r>s||((r>n||isNaN(n))&&(n=r),(a<s||isNaN(s))&&(s=a),d>=0?(o=(e.min.z-u.z)*d,l=(e.max.z-u.z)*d):(o=(e.max.z-u.z)*d,l=(e.min.z-u.z)*d),n>l||o>s)||((o>n||n!==n)&&(n=o),(l<s||s!==s)&&(s=l),s<0)?null:this.at(n>=0?n:s,t)}intersectsBox(e){return this.intersectBox(e,ii)!==null}intersectTriangle(e,t,n,s,r){let a=this.origin,o=this.direction,l=o.x,c=o.y,h=o.z,d=e.x-a.x,u=e.y-a.y,f=e.z-a.z,g=t.x-a.x,_=t.y-a.y,m=t.z-a.z,p=n.x-a.x,y=n.y-a.y,E=n.z-a.z,b=Math.abs(l),w=Math.abs(c),T=Math.abs(h),x,M,I,C,N,U,k,A,H,X,W,ne;if(b>=w&&b>=T?(I=l,U=d,H=g,ne=p,l>=0?(x=c,M=h,C=u,N=f,k=_,A=m,X=y,W=E):(x=h,M=c,C=f,N=u,k=m,A=_,X=E,W=y)):w>=T?(I=c,U=u,H=_,ne=y,c>=0?(x=h,M=l,C=f,N=d,k=m,A=g,X=E,W=p):(x=l,M=h,C=d,N=f,k=g,A=m,X=p,W=E)):(I=h,U=f,H=m,ne=E,h>=0?(x=l,M=c,C=d,N=u,k=g,A=_,X=p,W=y):(x=c,M=l,C=u,N=d,k=_,A=g,X=y,W=p)),I===0)return null;let q=x/I,Q=M/I,te=1/I,ve=C-q*U,Ge=N-Q*U,K=k-q*H,le=A-Q*H,Se=X-q*ne,Ie=W-Q*ne,xe=Se*le-Ie*K,We=ve*Ie-Ge*Se,bt=K*Ge-le*ve;if(s){if(xe<0||We<0||bt<0)return null}else if((xe<0||We<0||bt<0)&&(xe>0||We>0||bt>0))return null;let Ne=xe+We+bt;if(Ne===0)return null;let lt=te*(xe*U+We*H+bt*ne);return(Ne>0?lt<0:lt>0)?null:this.at(lt/Ne,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Ue=class extends Xn{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Ve(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Kt,this.combine=Io,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},bu=new yt,Wi=new As,La=new qi,Su=new L,Da=new L,Na=new L,Ba=new L,wc=new L,Ua=new L,Eu=new L,Oa=new L,F=class extends Vt{constructor(e=new Wt,t=new Ue){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(e,t){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(s,e);let o=this.morphTargetInfluences;if(r&&o){Ua.set(0,0,0);for(let l=0,c=r.length;l<c;l++){let h=o[l],d=r[l];h!==0&&(wc.fromBufferAttribute(d,e),a?Ua.addScaledVector(wc,h):Ua.addScaledVector(wc.sub(t),h))}t.add(Ua)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),La.copy(n.boundingSphere),La.applyMatrix4(r),Wi.copy(e.ray).recast(e.near),!(La.containsPoint(Wi.origin)===!1&&(Wi.intersectSphere(La,Su)===null||Wi.origin.distanceToSquared(Su)>(e.far-e.near)**2))&&(bu.copy(r).invert(),Wi.copy(e.ray).applyMatrix4(bu),!(n.boundingBox!==null&&Wi.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,Wi)))}_computeIntersections(e,t,n){let s,r=this.geometry,a=this.material,o=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,d=r.attributes.normal,u=r.groups,f=r.drawRange;if(o!==null)if(Array.isArray(a))for(let g=0,_=u.length;g<_;g++){let m=u[g],p=a[m.materialIndex],y=Math.max(m.start,f.start),E=Math.min(o.count,Math.min(m.start+m.count,f.start+f.count));for(let b=y,w=E;b<w;b+=3){let T=o.getX(b),x=o.getX(b+1),M=o.getX(b+2);s=Fa(this,p,e,n,c,h,d,T,x,M),s&&(s.faceIndex=Math.floor(b/3),s.face.materialIndex=m.materialIndex,t.push(s))}}else{let g=Math.max(0,f.start),_=Math.min(o.count,f.start+f.count);for(let m=g,p=_;m<p;m+=3){let y=o.getX(m),E=o.getX(m+1),b=o.getX(m+2);s=Fa(this,a,e,n,c,h,d,y,E,b),s&&(s.faceIndex=Math.floor(m/3),t.push(s))}}else if(l!==void 0)if(Array.isArray(a))for(let g=0,_=u.length;g<_;g++){let m=u[g],p=a[m.materialIndex],y=Math.max(m.start,f.start),E=Math.min(l.count,Math.min(m.start+m.count,f.start+f.count));for(let b=y,w=E;b<w;b+=3){let T=b,x=b+1,M=b+2;s=Fa(this,p,e,n,c,h,d,T,x,M),s&&(s.faceIndex=Math.floor(b/3),s.face.materialIndex=m.materialIndex,t.push(s))}}else{let g=Math.max(0,f.start),_=Math.min(l.count,f.start+f.count);for(let m=g,p=_;m<p;m+=3){let y=m,E=m+1,b=m+2;s=Fa(this,a,e,n,c,h,d,y,E,b),s&&(s.faceIndex=Math.floor(m/3),t.push(s))}}}};function dm(i,e,t,n,s,r,a,o){let l;if(e.side===un?l=n.intersectTriangle(a,r,s,!0,o):l=n.intersectTriangle(s,r,a,e.side===Pi,o),l===null)return null;Oa.copy(o),Oa.applyMatrix4(i.matrixWorld);let c=t.ray.origin.distanceTo(Oa);return c<t.near||c>t.far?null:{distance:c,point:Oa.clone(),object:i}}function Fa(i,e,t,n,s,r,a,o,l,c){i.getVertexPosition(o,Da),i.getVertexPosition(l,Na),i.getVertexPosition(c,Ba);let h=dm(i,e,t,n,Da,Na,Ba,Eu);if(h){let d=new L;Gn.getBarycoord(Eu,Da,Na,Ba,d),s&&(h.uv=Gn.getInterpolatedAttribute(s,o,l,c,d,new He)),r&&(h.uv1=Gn.getInterpolatedAttribute(r,o,l,c,d,new He)),a&&(h.normal=Gn.getInterpolatedAttribute(a,o,l,c,d,new L),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let u={a:o,b:l,c,normal:new L,materialIndex:0};Gn.getNormal(Da,Na,Ba,u.normal),h.face=u,h.barycoord=d}return h}var co=class extends hn{constructor(e=null,t=1,n=1,s,r,a,o,l,c=Gt,h=Gt,d,u){super(null,a,o,l,c,h,s,r,d,u),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var $i=new qi,fm=new He(.5,.5),ka=new L,wi=class{constructor(e=new In,t=new In,n=new In,s=new In,r=new In,a=new In){this.planes=[e,t,n,s,r,a]}set(e,t,n,s,r,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(s),o[4].copy(r),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=Tn,n=!1){let s=this.planes,r=e.elements,a=r[0],o=r[1],l=r[2],c=r[3],h=r[4],d=r[5],u=r[6],f=r[7],g=r[8],_=r[9],m=r[10],p=r[11],y=r[12],E=r[13],b=r[14],w=r[15];if(s[0].setComponents(c-a,f-h,p-g,w-y).normalize(),s[1].setComponents(c+a,f+h,p+g,w+y).normalize(),s[2].setComponents(c+o,f+d,p+_,w+E).normalize(),s[3].setComponents(c-o,f-d,p-_,w-E).normalize(),n)s[4].setComponents(l,u,m,b).normalize(),s[5].setComponents(c-l,f-u,p-m,w-b).normalize();else if(s[4].setComponents(c-l,f-u,p-m,w-b).normalize(),t===Tn)s[5].setComponents(c+l,f+u,p+m,w+b).normalize();else if(t===bs)s[5].setComponents(l,u,m,b).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),$i.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),$i.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere($i)}intersectsSprite(e){$i.center.set(0,0,0);let t=fm.distanceTo(e.center);return $i.radius=.7071067811865476+t,$i.applyMatrix4(e.matrixWorld),this.intersectsSphere($i)}intersectsSphere(e){let t=this.planes,n=e.center,s=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let s=t[n];if(ka.x=s.normal.x>0?e.max.x:e.min.x,ka.y=s.normal.y>0?e.max.y:e.min.y,ka.z=s.normal.z>0?e.max.z:e.min.z,s.distanceToPoint(ka)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Tu=new yt,ho=class i{constructor(){this.coordinateSystem=Tn,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let s=0;s<t.length;s++){let r=t[s];Tu.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[s]===void 0&&(n[s]=new wi),n[s].setFromProjectionMatrix(Tu,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let s=0;s<e._count;s++)t[s]===void 0&&(t[s]=new wi),t[s].copy(n[s]);return this._count=e._count,this}clone(){return new i().copy(this)}};var Rs=class extends Xn{constructor(e){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new Ve(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},uo=new L,fo=new L,wu=new yt,gr=new As,Ha=new qi,Ac=new L,Au=new L,po=class extends Vt{constructor(e=new Wt,t=new Rs){super(),this.isLine=!0,this.type="Line",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[0];for(let s=1,r=t.count;s<r;s++)uo.fromBufferAttribute(t,s-1),fo.fromBufferAttribute(t,s),n[s]=n[s-1],n[s]+=uo.distanceTo(fo);e.setAttribute("lineDistance",new ot(n,1))}else Oe("Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.matrixWorld,r=e.params.Line.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Ha.copy(n.boundingSphere),Ha.applyMatrix4(s),Ha.radius+=r,e.ray.intersectsSphere(Ha)===!1)return;wu.copy(s).invert(),gr.copy(e.ray).applyMatrix4(wu);let o=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=o*o,c=this.isLineSegments?2:1,h=n.index,u=n.attributes.position;if(h!==null){let f=Math.max(0,a.start),g=Math.min(h.count,a.start+a.count);for(let _=f,m=g-1;_<m;_+=c){let p=h.getX(_),y=h.getX(_+1),E=za(this,e,gr,l,p,y,_);E&&t.push(E)}if(this.isLineLoop){let _=h.getX(g-1),m=h.getX(f),p=za(this,e,gr,l,_,m,g-1);p&&t.push(p)}}else{let f=Math.max(0,a.start),g=Math.min(u.count,a.start+a.count);for(let _=f,m=g-1;_<m;_+=c){let p=za(this,e,gr,l,_,_+1,_);p&&t.push(p)}if(this.isLineLoop){let _=za(this,e,gr,l,g-1,f,g-1);_&&t.push(_)}}}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}};function za(i,e,t,n,s,r,a){let o=i.geometry.attributes.position;if(uo.fromBufferAttribute(o,s),fo.fromBufferAttribute(o,r),t.distanceSqToSegment(uo,fo,Ac,Au)>n)return;Ac.applyMatrix4(i.matrixWorld);let c=e.ray.origin.distanceTo(Ac);if(!(c<e.near||c>e.far))return{distance:c,point:Au.clone().applyMatrix4(i.matrixWorld),index:a,face:null,faceIndex:null,barycoord:null,object:i}}var Ru=new L,Cu=new L,Pr=class extends po{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[];for(let s=0,r=t.count;s<r;s+=2)Ru.fromBufferAttribute(t,s),Cu.fromBufferAttribute(t,s+1),n[s]=s===0?0:n[s-1],n[s+1]=n[s]+Ru.distanceTo(Cu);e.setAttribute("lineDistance",new ot(n,1))}else Oe("LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}};var Ir=class extends hn{constructor(e=[],t=ji,n,s,r,a,o,l,c,h){super(e,t,n,s,r,a,o,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},tn=class extends hn{constructor(e,t,n,s,r,a,o,l,c){super(e,t,n,s,r,a,o,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}};var li=class extends hn{constructor(e,t,n=Bn,s,r,a,o=Gt,l=Gt,c,h=ai,d=1){if(h!==ai&&h!==di)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let u={width:e,height:t,depth:d};super(u,s,r,a,o,l,h,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new Es(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},Lr=class extends li{constructor(e,t=Bn,n=ji,s,r,a=Gt,o=Gt,l,c=ai){let h={width:e,height:e,depth:1},d=[h,h,h,h,h,h];super(e,e,t,n,s,r,a,o,l,c),this.image=d,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},Dr=class extends hn{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},je=class i extends Wt{constructor(e=1,t=1,n=1,s=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:s,heightSegments:r,depthSegments:a};let o=this;s=Math.floor(s),r=Math.floor(r),a=Math.floor(a);let l=[],c=[],h=[],d=[],u=0,f=0;g("z","y","x",-1,-1,n,t,e,a,r,0),g("z","y","x",1,-1,n,t,-e,a,r,1),g("x","z","y",1,1,e,n,t,s,a,2),g("x","z","y",1,-1,e,n,-t,s,a,3),g("x","y","z",1,-1,e,t,n,s,r,4),g("x","y","z",-1,-1,e,t,-n,s,r,5),this.setIndex(l),this.setAttribute("position",new ot(c,3)),this.setAttribute("normal",new ot(h,3)),this.setAttribute("uv",new ot(d,2));function g(_,m,p,y,E,b,w,T,x,M,I){let C=b/x,N=w/M,U=b/2,k=w/2,A=T/2,H=x+1,X=M+1,W=0,ne=0,q=new L;for(let Q=0;Q<X;Q++){let te=Q*N-k;for(let ve=0;ve<H;ve++){let Ge=ve*C-U;q[_]=Ge*y,q[m]=te*E,q[p]=A,c.push(q.x,q.y,q.z),q[_]=0,q[m]=0,q[p]=T>0?1:-1,h.push(q.x,q.y,q.z),d.push(ve/x),d.push(1-Q/M),W+=1}}for(let Q=0;Q<M;Q++)for(let te=0;te<x;te++){let ve=u+te+H*Q,Ge=u+te+H*(Q+1),K=u+(te+1)+H*(Q+1),le=u+(te+1)+H*Q;l.push(ve,Ge,le),l.push(Ge,K,le),ne+=6}o.addGroup(f,ne,I),f+=ne,u+=W}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}},Cs=class i extends Wt{constructor(e=1,t=1,n=4,s=8,r=1){super(),this.type="CapsuleGeometry",this.parameters={radius:e,height:t,capSegments:n,radialSegments:s,heightSegments:r},t=Math.max(0,t),n=Math.max(1,Math.floor(n)),s=Math.max(3,Math.floor(s)),r=Math.max(1,Math.floor(r));let a=[],o=[],l=[],c=[],h=t/2,d=Math.PI/2*e,u=t,f=2*d+u,g=n*2+r,_=s+1,m=new L,p=new L;for(let y=0;y<=g;y++){let E=0,b=0,w=0,T=0;if(y<=n){let I=y/n,C=I*Math.PI/2;b=-h-e*Math.cos(C),w=e*Math.sin(C),T=-e*Math.cos(C),E=I*d}else if(y<=n+r){let I=(y-n)/r;b=-h+I*t,w=e,T=0,E=d+I*u}else{let I=(y-n-r)/n,C=I*Math.PI/2;b=h+e*Math.sin(C),w=e*Math.cos(C),T=e*Math.sin(C),E=d+u+I*d}let x=Math.max(0,Math.min(1,E/f)),M=0;y===0?M=.5/s:y===g&&(M=-.5/s);for(let I=0;I<=s;I++){let C=I/s,N=C*Math.PI*2,U=Math.sin(N),k=Math.cos(N);p.x=-w*k,p.y=b,p.z=w*U,o.push(p.x,p.y,p.z),m.set(-w*k,T,w*U),m.normalize(),l.push(m.x,m.y,m.z),c.push(C+M,x)}if(y>0){let I=(y-1)*_;for(let C=0;C<s;C++){let N=I+C,U=I+C+1,k=y*_+C,A=y*_+C+1;a.push(N,U,k),a.push(U,A,k)}}}this.setIndex(a),this.setAttribute("position",new ot(o,3)),this.setAttribute("normal",new ot(l,3)),this.setAttribute("uv",new ot(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.height,e.capSegments,e.radialSegments,e.heightSegments)}},Dn=class i extends Wt{constructor(e=1,t=32,n=0,s=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:s},t=Math.max(3,t);let r=[],a=[],o=[],l=[],c=new L,h=new He;a.push(0,0,0),o.push(0,0,1),l.push(.5,.5);for(let d=0,u=3;d<=t;d++,u+=3){let f=n+d/t*s;c.x=e*Math.cos(f),c.y=e*Math.sin(f),a.push(c.x,c.y,c.z),o.push(0,0,1),h.x=(a[u]/e+1)/2,h.y=(a[u+1]/e+1)/2,l.push(h.x,h.y)}for(let d=1;d<=t;d++)r.push(d,d+1,0);this.setIndex(r),this.setAttribute("position",new ot(a,3)),this.setAttribute("normal",new ot(o,3)),this.setAttribute("uv",new ot(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.segments,e.thetaStart,e.thetaLength)}},Te=class i extends Wt{constructor(e=1,t=1,n=1,s=32,r=1,a=!1,o=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:s,heightSegments:r,openEnded:a,thetaStart:o,thetaLength:l};let c=this;s=Math.floor(s),r=Math.floor(r);let h=[],d=[],u=[],f=[],g=0,_=[],m=n/2,p=0;y(),a===!1&&(e>0&&E(!0),t>0&&E(!1)),this.setIndex(h),this.setAttribute("position",new ot(d,3)),this.setAttribute("normal",new ot(u,3)),this.setAttribute("uv",new ot(f,2));function y(){let b=new L,w=new L,T=0,x=(t-e)/n;for(let M=0;M<=r;M++){let I=[],C=M/r,N=C*(t-e)+e;for(let U=0;U<=s;U++){let k=U/s,A=k*l+o,H=Math.sin(A),X=Math.cos(A);w.x=N*H,w.y=-C*n+m,w.z=N*X,d.push(w.x,w.y,w.z),b.set(H,x,X).normalize(),u.push(b.x,b.y,b.z),f.push(k,1-C),I.push(g++)}_.push(I)}for(let M=0;M<s;M++)for(let I=0;I<r;I++){let C=_[I][M],N=_[I+1][M],U=_[I+1][M+1],k=_[I][M+1];(e>0||I!==0)&&(h.push(C,N,k),T+=3),(t>0||I!==r-1)&&(h.push(N,U,k),T+=3)}c.addGroup(p,T,0),p+=T}function E(b){let w=g,T=new He,x=new L,M=0,I=b===!0?e:t,C=b===!0?1:-1;for(let U=1;U<=s;U++)d.push(0,m*C,0),u.push(0,C,0),f.push(.5,.5),g++;let N=g;for(let U=0;U<=s;U++){let A=U/s*l+o,H=Math.cos(A),X=Math.sin(A);x.x=I*X,x.y=m*C,x.z=I*H,d.push(x.x,x.y,x.z),u.push(0,C,0),T.x=H*.5+.5,T.y=X*.5*C+.5,f.push(T.x,T.y),g++}for(let U=0;U<s;U++){let k=w+U,A=N+U;b===!0?h.push(A,A+1,k):h.push(A+1,A,k),M+=3}c.addGroup(p,M,b===!0?1:2),p+=M}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},nn=class i extends Te{constructor(e=1,t=1,n=32,s=1,r=!1,a=0,o=Math.PI*2){super(0,e,t,n,s,r,a,o),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:n,heightSegments:s,openEnded:r,thetaStart:a,thetaLength:o}}static fromJSON(e){return new i(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},Nr=class i extends Wt{constructor(e=[],t=[],n=1,s=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:e,indices:t,radius:n,detail:s};let r=[],a=[];o(s),c(n),h(),this.setAttribute("position",new ot(r,3)),this.setAttribute("normal",new ot(r.slice(),3)),this.setAttribute("uv",new ot(a,2)),s===0?this.computeVertexNormals():this.normalizeNormals();function o(y){let E=new L,b=new L,w=new L;for(let T=0;T<t.length;T+=3)f(t[T+0],E),f(t[T+1],b),f(t[T+2],w),l(E,b,w,y)}function l(y,E,b,w){let T=w+1,x=[];for(let M=0;M<=T;M++){x[M]=[];let I=y.clone().lerp(b,M/T),C=E.clone().lerp(b,M/T),N=T-M;for(let U=0;U<=N;U++)U===0&&M===T?x[M][U]=I:x[M][U]=I.clone().lerp(C,U/N)}for(let M=0;M<T;M++)for(let I=0;I<2*(T-M)-1;I++){let C=Math.floor(I/2);I%2===0?(u(x[M][C+1]),u(x[M+1][C]),u(x[M][C])):(u(x[M][C+1]),u(x[M+1][C+1]),u(x[M+1][C]))}}function c(y){let E=new L;for(let b=0;b<r.length;b+=3)E.x=r[b+0],E.y=r[b+1],E.z=r[b+2],E.normalize().multiplyScalar(y),r[b+0]=E.x,r[b+1]=E.y,r[b+2]=E.z}function h(){let y=new L;for(let E=0;E<r.length;E+=3){y.x=r[E+0],y.y=r[E+1],y.z=r[E+2];let b=m(y)/2/Math.PI+.5,w=p(y)/Math.PI+.5;a.push(b,1-w)}g(),d()}function d(){for(let y=0;y<a.length;y+=6){let E=a[y+0],b=a[y+2],w=a[y+4],T=Math.max(E,b,w),x=Math.min(E,b,w);T>.9&&x<.1&&(E<.2&&(a[y+0]+=1),b<.2&&(a[y+2]+=1),w<.2&&(a[y+4]+=1))}}function u(y){r.push(y.x,y.y,y.z)}function f(y,E){let b=y*3;E.x=e[b+0],E.y=e[b+1],E.z=e[b+2]}function g(){let y=new L,E=new L,b=new L,w=new L,T=new He,x=new He,M=new He;for(let I=0,C=0;I<r.length;I+=9,C+=6){y.set(r[I+0],r[I+1],r[I+2]),E.set(r[I+3],r[I+4],r[I+5]),b.set(r[I+6],r[I+7],r[I+8]),T.set(a[C+0],a[C+1]),x.set(a[C+2],a[C+3]),M.set(a[C+4],a[C+5]),w.copy(y).add(E).add(b).divideScalar(3);let N=m(w);_(T,C+0,y,N),_(x,C+2,E,N),_(M,C+4,b,N)}}function _(y,E,b,w){w<0&&y.x===1&&(a[E]=y.x-1),b.x===0&&b.z===0&&(a[E]=w/2/Math.PI+.5)}function m(y){return Math.atan2(y.z,-y.x)}function p(y){return Math.atan2(-y.y,Math.sqrt(y.x*y.x+y.z*y.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.vertices,e.indices,e.radius,e.detail)}},Yi=class i extends Nr{constructor(e=1,t=0){let n=(1+Math.sqrt(5))/2,s=1/n,r=[-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-s,-n,0,-s,n,0,s,-n,0,s,n,-s,-n,0,-s,n,0,s,-n,0,s,n,0,-n,0,-s,n,0,-s,-n,0,s,n,0,s],a=[3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9];super(r,a,e,t),this.type="DodecahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new i(e.radius,e.detail)}},Ga=new L,Va=new L,Rc=new L,Wa=new Gn,Br=class extends Wt{constructor(e=null,t=1){if(super(),this.type="EdgesGeometry",this.parameters={geometry:e,thresholdAngle:t},e!==null){let s=Math.pow(10,4),r=Math.cos(_s*t),a=e.getIndex(),o=e.getAttribute("position"),l=a?a.count:o.count,c=[0,0,0],h=["a","b","c"],d=new Array(3),u=new Map,f=[];for(let g=0;g<l;g+=3){a?(c[0]=a.getX(g),c[1]=a.getX(g+1),c[2]=a.getX(g+2)):(c[0]=g,c[1]=g+1,c[2]=g+2);let{a:_,b:m,c:p}=Wa;if(_.fromBufferAttribute(o,c[0]),m.fromBufferAttribute(o,c[1]),p.fromBufferAttribute(o,c[2]),Wa.getNormal(Rc),d[0]=`${Math.round(_.x*s)},${Math.round(_.y*s)},${Math.round(_.z*s)}`,d[1]=`${Math.round(m.x*s)},${Math.round(m.y*s)},${Math.round(m.z*s)}`,d[2]=`${Math.round(p.x*s)},${Math.round(p.y*s)},${Math.round(p.z*s)}`,!(d[0]===d[1]||d[1]===d[2]||d[2]===d[0]))for(let y=0;y<3;y++){let E=(y+1)%3,b=d[y],w=d[E],T=Wa[h[y]],x=Wa[h[E]],M=`${b}_${w}`,I=`${w}_${b}`,C=u.get(I);C?(Rc.dot(C.normal)<=r&&(f.push(T.x,T.y,T.z),f.push(x.x,x.y,x.z)),u.set(I,null)):u.has(M)||u.set(M,{index0:c[y],index1:c[E],normal:Rc.clone()})}}for(let g of u.values())if(g){let{index0:_,index1:m}=g;Ga.fromBufferAttribute(o,_),Va.fromBufferAttribute(o,m),f.push(Ga.x,Ga.y,Ga.z),f.push(Va.x,Va.y,Va.z)}this.setAttribute("position",new ot(f,3))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}};var ci=class i extends Nr{constructor(e=1,t=0){let n=[1,0,0,-1,0,0,0,1,0,0,-1,0,0,0,1,0,0,-1],s=[0,2,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,3,1,3,4,1,4,2];super(n,s,e,t),this.type="OctahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new i(e.radius,e.detail)}},Nn=class i extends Wt{constructor(e=1,t=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:s};let r=e/2,a=t/2,o=Math.floor(n),l=Math.floor(s),c=o+1,h=l+1,d=e/o,u=t/l,f=[],g=[],_=[],m=[];for(let p=0;p<h;p++){let y=p*u-a;for(let E=0;E<c;E++){let b=E*d-r;g.push(b,-y,0),_.push(0,0,1),m.push(E/o),m.push(1-p/l)}}for(let p=0;p<l;p++)for(let y=0;y<o;y++){let E=y+c*p,b=y+c*(p+1),w=y+1+c*(p+1),T=y+1+c*p;f.push(E,b,T),f.push(b,w,T)}this.setIndex(f),this.setAttribute("position",new ot(g,3)),this.setAttribute("normal",new ot(_,3)),this.setAttribute("uv",new ot(m,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.widthSegments,e.heightSegments)}},Zi=class i extends Wt{constructor(e=.5,t=1,n=32,s=1,r=0,a=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:e,outerRadius:t,thetaSegments:n,phiSegments:s,thetaStart:r,thetaLength:a},n=Math.max(3,n),s=Math.max(1,s);let o=[],l=[],c=[],h=[],d=e,u=(t-e)/s,f=new L,g=new He;for(let _=0;_<=s;_++){for(let m=0;m<=n;m++){let p=r+m/n*a;f.x=d*Math.cos(p),f.y=d*Math.sin(p),l.push(f.x,f.y,f.z),c.push(0,0,1),g.x=(f.x/t+1)/2,g.y=(f.y/t+1)/2,h.push(g.x,g.y)}d+=u}for(let _=0;_<s;_++){let m=_*(n+1);for(let p=0;p<n;p++){let y=p+m,E=y,b=y+n+1,w=y+n+2,T=y+1;o.push(E,b,T),o.push(b,w,T)}}this.setIndex(o),this.setAttribute("position",new ot(l,3)),this.setAttribute("normal",new ot(c,3)),this.setAttribute("uv",new ot(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.innerRadius,e.outerRadius,e.thetaSegments,e.phiSegments,e.thetaStart,e.thetaLength)}};var tt=class i extends Wt{constructor(e=1,t=32,n=16,s=0,r=Math.PI*2,a=0,o=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:s,phiLength:r,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let l=Math.min(a+o,Math.PI),c=0,h=[],d=new L,u=new L,f=[],g=[],_=[],m=[];for(let p=0;p<=n;p++){let y=[],E=p/n,b=a+E*o,w=e*Math.cos(b),T=Math.sqrt(e*e-w*w),x=0;p===0&&a===0?x=.5/t:p===n&&l===Math.PI&&(x=-.5/t);for(let M=0;M<=t;M++){let I=M/t,C=s+I*r;d.x=-T*Math.cos(C),d.y=w,d.z=T*Math.sin(C),g.push(d.x,d.y,d.z),u.copy(d).normalize(),_.push(u.x,u.y,u.z),m.push(I+x,1-E),y.push(c++)}h.push(y)}for(let p=0;p<n;p++)for(let y=0;y<t;y++){let E=h[p][y+1],b=h[p][y],w=h[p+1][y],T=h[p+1][y+1];(p!==0||a>0)&&f.push(E,b,T),(p!==n-1||l<Math.PI)&&f.push(b,w,T)}this.setIndex(f),this.setAttribute("position",new ot(g,3)),this.setAttribute("normal",new ot(_,3)),this.setAttribute("uv",new ot(m,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}};var Et=class i extends Wt{constructor(e=1,t=.4,n=12,s=48,r=Math.PI*2,a=0,o=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:t,radialSegments:n,tubularSegments:s,arc:r,thetaStart:a,thetaLength:o},n=Math.floor(n),s=Math.floor(s);let l=[],c=[],h=[],d=[],u=new L,f=new L,g=new L;for(let _=0;_<=n;_++){let m=a+_/n*o;for(let p=0;p<=s;p++){let y=p/s*r;f.x=(e+t*Math.cos(m))*Math.cos(y),f.y=(e+t*Math.cos(m))*Math.sin(y),f.z=t*Math.sin(m),c.push(f.x,f.y,f.z),u.x=e*Math.cos(y),u.y=e*Math.sin(y),g.subVectors(f,u).normalize(),h.push(g.x,g.y,g.z),d.push(p/s),d.push(_/n)}}for(let _=1;_<=n;_++)for(let m=1;m<=s;m++){let p=(s+1)*_+m-1,y=(s+1)*(_-1)+m-1,E=(s+1)*(_-1)+m,b=(s+1)*_+m;l.push(p,y,b),l.push(y,E,b)}this.setIndex(l),this.setAttribute("position",new ot(c,3)),this.setAttribute("normal",new ot(h,3)),this.setAttribute("uv",new ot(d,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc,e.thetaStart,e.thetaLength)}};function ts(i){let e={};for(let t in i){e[t]={};for(let n in i[t]){let s=i[t][n];if(Pu(s))s.isRenderTargetTexture?(Oe("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=s.clone();else if(Array.isArray(s))if(Pu(s[0])){let r=[];for(let a=0,o=s.length;a<o;a++)r[a]=s[a].clone();e[t][n]=r}else e[t][n]=s.slice();else e[t][n]=s}}return e}function sn(i){let e={};for(let t=0;t<i.length;t++){let n=ts(i[t]);for(let s in n)e[s]=n[s]}return e}function Pu(i){return i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)}function pm(i){let e=[];for(let t=0;t<i.length;t++)e.push(i[t].clone());return e}function fh(i){let e=i.getRenderTarget();return e===null?i.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:rt.workingColorSpace}var bd={clone:ts,merge:sn},mm=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,gm=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,qn=class extends Xn{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=mm,this.fragmentShader=gm,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=ts(e.uniforms),this.uniformsGroups=pm(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let s in this.uniforms){let a=this.uniforms[s].value;a&&a.isTexture?t.uniforms[s]={type:"t",value:a.toJSON(e).uuid}:a&&a.isColor?t.uniforms[s]={type:"c",value:a.getHex()}:a&&a.isVector2?t.uniforms[s]={type:"v2",value:a.toArray()}:a&&a.isVector3?t.uniforms[s]={type:"v3",value:a.toArray()}:a&&a.isVector4?t.uniforms[s]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?t.uniforms[s]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?t.uniforms[s]={type:"m4",value:a.toArray()}:t.uniforms[s]={value:a}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let s=e.uniforms[n];switch(this.uniforms[n]={},s.type){case"t":this.uniforms[n].value=t[s.value]||null;break;case"c":this.uniforms[n].value=new Ve().setHex(s.value);break;case"v2":this.uniforms[n].value=new He().fromArray(s.value);break;case"v3":this.uniforms[n].value=new L().fromArray(s.value);break;case"v4":this.uniforms[n].value=new At().fromArray(s.value);break;case"m3":this.uniforms[n].value=new $e().fromArray(s.value);break;case"m4":this.uniforms[n].value=new yt().fromArray(s.value);break;default:this.uniforms[n].value=s.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let n in e.extensions)this.extensions[n]=e.extensions[n];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},mo=class extends qn{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}};var re=class extends Xn{constructor(e){super(),this.isMeshPhongMaterial=!0,this.type="MeshPhongMaterial",this.color=new Ve(16777215),this.specular=new Ve(1118481),this.shininess=30,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Ve(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=xl,this.normalScale=new He(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Kt,this.combine=Io,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.specular.copy(e.specular),this.shininess=e.shininess,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.envMapIntensity=e.envMapIntensity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}};var go=class extends Xn{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=ld,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},xo=class extends Xn{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function gs(i,e){return!i||i.constructor===e?i:typeof e.BYTES_PER_ELEMENT=="number"?new e(i):Array.prototype.slice.call(i)}function $a(i){return i!==void 0&&i.inTangents!==void 0&&i.outTangents!==void 0}var Ai=class{constructor(e,t,n,s){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new t.constructor(n),this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,s=t[n],r=t[n-1];n:{e:{let a;t:{i:if(!(e<s)){for(let o=n+2;;){if(s===void 0){if(e<r)break i;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===o)break;if(r=s,s=t[++n],e<s)break e}a=t.length;break t}if(!(e>=r)){let o=t[1];e<o&&(n=2,r=o);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(s=r,r=t[--n-1],e>=r)break e}a=n,n=0;break t}break n}for(;n<a;){let o=n+a>>>1;e<t[o]?a=o:n=o+1}if(s=t[n],r=t[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,e,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s;for(let a=0;a!==s;++a)t[a]=n[r+a];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},yo=class extends Ai{constructor(e,t,n,s){super(e,t,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Ic,endingEnd:Ic}}intervalChanged_(e,t,n){let s=this.parameterPositions,r=e-2,a=e+1,o=s[r],l=s[a];if(o===void 0)switch(this.getSettings_().endingStart){case Lc:r=e,o=2*t-n;break;case Dc:r=s.length-2,o=t+s[r]-s[r+1];break;default:r=e,o=n}if(l===void 0)switch(this.getSettings_().endingEnd){case Lc:a=e,l=2*n-t;break;case Dc:a=1,l=n+s[1]-s[0];break;default:a=e-1,l=t}let c=(n-t)*.5,h=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(l-n),this._offsetPrev=r*h,this._offsetNext=a*h}interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=e*o,c=l-o,h=this._offsetPrev,d=this._offsetNext,u=this._weightPrev,f=this._weightNext,g=(n-t)/(s-t),_=g*g,m=_*g,p=-u*m+2*u*_-u*g,y=(1+u)*m+(-1.5-2*u)*_+(-.5+u)*g+1,E=(-1-f)*m+(1.5+f)*_+.5*g,b=f*m-f*_;for(let w=0;w!==o;++w)r[w]=p*a[h+w]+y*a[c+w]+E*a[l+w]+b*a[d+w];return r}},_o=class extends Ai{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=e*o,c=l-o,h=(n-t)/(s-t),d=1-h;for(let u=0;u!==o;++u)r[u]=a[c+u]*d+a[l+u]*h;return r}},Mo=class extends Ai{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e){return this.copySampleValue_(e-1)}},vo=class extends Ai{interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=e*o,c=l-o,h=this.inTangents,d=this.outTangents;if(!h||!d){let g=(n-t)/(s-t),_=1-g;for(let m=0;m!==o;++m)r[m]=a[c+m]*_+a[l+m]*g;return r}let u=o*2,f=e-1;for(let g=0;g!==o;++g){let _=a[c+g],m=a[l+g],p=f*u+g*2,y=d[p],E=d[p+1],b=e*u+g*2,w=h[b],T=h[b+1],x=ym(n,t,y,w,s);r[g]=Sd(x,_,E,T,m)}return r}};function Sd(i,e,t,n,s){let r=1-i;return r*r*r*e+3*r*r*i*t+3*r*i*i*n+i*i*i*s}function xm(i,e,t,n,s){let r=1-i;return 3*r*r*(t-e)+6*r*i*(n-t)+3*i*i*(s-n)}function ym(i,e,t,n,s){let r=(i-e)/(s-e);for(let a=0;a<8;a++){let o=Sd(r,e,t,n,s)-i;if(Math.abs(o)<1e-10)break;let l=xm(r,e,t,n,s);if(Math.abs(l)<1e-10)break;r=Math.max(0,Math.min(1,r-o/l))}return r}var vn=class{constructor(e,t,n,s){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=gs(t,this.TimeBufferType),this.values=gs(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:gs(e.times,Array),values:gs(e.values,Array)};let s=e.getInterpolation();s!==e.DefaultInterpolation&&(n.interpolation=s),$a(e.settings)&&(n.settings={inTangents:gs(e.settings.inTangents,Array),outTangents:gs(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new Mo(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new _o(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new yo(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new vo(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case _r:t=this.InterpolantFactoryMethodDiscrete;break;case so:t=this.InterpolantFactoryMethodLinear;break;case Ya:t=this.InterpolantFactoryMethodSmooth;break;case Pc:t=this.InterpolantFactoryMethodBezier;break}if(t===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return Oe("KeyframeTrack:",n),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return _r;case this.InterpolantFactoryMethodLinear:return so;case this.InterpolantFactoryMethodSmooth:return Ya;case this.InterpolantFactoryMethodBezier:return Pc}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]+=e;$a(this.settings)&&(Iu(this.settings.inTangents,e),Iu(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]*=e;$a(this.settings)&&(Lu(this.settings.inTangents,e),Lu(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,s=n.length,r=0,a=s-1;for(;r!==s&&n[r]<e;)++r;for(;a!==-1&&n[a]>t;)--a;if(++a,r!==0||a!==s){r>=a&&(a=Math.max(a,1),r=a-1);let o=this.getValueSize();this.times=n.slice(r,a),this.values=this.values.slice(r*o,a*o)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(ze("KeyframeTrack: Invalid value size in track.",this),e=!1);let n=this.times,s=this.values,r=n.length;r===0&&(ze("KeyframeTrack: Track is empty.",this),e=!1);let a=null;for(let o=0;o!==r;o++){let l=n[o];if(typeof l=="number"&&isNaN(l)){ze("KeyframeTrack: Time is not a valid number.",this,o,l),e=!1;break}if(a!==null&&a>l){ze("KeyframeTrack: Out of order keys.",this,o,l,a),e=!1;break}a=l}if(s!==void 0&&Np(s))for(let o=0,l=s.length;o!==l;++o){let c=s[o];if(isNaN(c)){ze("KeyframeTrack: Value is not a valid number.",this,o,c),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===Ya,r=e.length-1,a=1;for(let o=1;o<r;++o){let l=!1,c=e[o],h=e[o+1];if(c!==h&&(o!==1||c!==e[0]))if(s)l=!0;else{let d=o*n,u=d-n,f=d+n;for(let g=0;g!==n;++g){let _=t[d+g];if(_!==t[u+g]||_!==t[f+g]){l=!0;break}}}if(l){if(o!==a){e[a]=e[o];let d=o*n,u=a*n;for(let f=0;f!==n;++f)t[u+f]=t[d+f]}++a}}if(r>0){e[a]=e[r];for(let o=r*n,l=a*n,c=0;c!==n;++c)t[l+c]=t[o+c];++a}return a!==e.length?(this.times=e.slice(0,a),this.values=t.slice(0,a*n)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=this.constructor,s=new n(this.name,e,t);return s.createInterpolant=this.createInterpolant,$a(this.settings)&&(s.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),s}};function Iu(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]+=e}function Lu(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]*=e}vn.prototype.ValueTypeName="";vn.prototype.TimeBufferType=Float32Array;vn.prototype.ValueBufferType=Float32Array;vn.prototype.DefaultInterpolation=so;var Ri=class extends vn{constructor(e,t,n){super(e,t,n)}};Ri.prototype.ValueTypeName="bool";Ri.prototype.ValueBufferType=Array;Ri.prototype.DefaultInterpolation=_r;Ri.prototype.InterpolantFactoryMethodLinear=void 0;Ri.prototype.InterpolantFactoryMethodSmooth=void 0;var bo=class extends vn{constructor(e,t,n,s){super(e,t,n,s)}};bo.prototype.ValueTypeName="color";var So=class extends vn{constructor(e,t,n,s){super(e,t,n,s)}};So.prototype.ValueTypeName="number";var Eo=class extends Ai{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=(n-t)/(s-t),c=e*o;for(let h=c+o;c!==h;c+=4)$n.slerpFlat(r,0,a,c-o,a,c,l);return r}},Ur=class extends vn{constructor(e,t,n,s){super(e,t,n,s)}InterpolantFactoryMethodLinear(e){return new Eo(this.times,this.values,this.getValueSize(),e)}};Ur.prototype.ValueTypeName="quaternion";Ur.prototype.InterpolantFactoryMethodSmooth=void 0;var Ci=class extends vn{constructor(e,t,n){super(e,t,n)}};Ci.prototype.ValueTypeName="string";Ci.prototype.ValueBufferType=Array;Ci.prototype.DefaultInterpolation=_r;Ci.prototype.InterpolantFactoryMethodLinear=void 0;Ci.prototype.InterpolantFactoryMethodSmooth=void 0;var To=class extends vn{constructor(e,t,n,s){super(e,t,n,s)}};To.prototype.ValueTypeName="vector";var wo=class{constructor(e,t,n){let s=this,r=!1,a=0,o=0,l,c=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this._abortController=null,this.itemStart=function(h){o++,r===!1&&s.onStart!==void 0&&s.onStart(h,a,o),r=!0},this.itemEnd=function(h){a++,s.onProgress!==void 0&&s.onProgress(h,a,o),a===o&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,d){return c.push(h,d),this},this.removeHandler=function(h){let d=c.indexOf(h);return d!==-1&&c.splice(d,2),this},this.getHandler=function(h){for(let d=0,u=c.length;d<u;d+=2){let f=c[d],g=c[d+1];if(f.global&&(f.lastIndex=0),f.test(h))return g}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Ed=new wo,Ao=class{constructor(e){this.manager=e!==void 0?e:Ed,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let n=this;return new Promise(function(s,r){n.load(e,s,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};Ao.DEFAULT_MATERIAL_NAME="__DEFAULT";var Ps=class extends Vt{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new Ve(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},Or=class extends Ps{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Vt.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Ve(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},Cc=new yt,Du=new L,Nu=new L,Fr=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new He(512,512),this.mapType=fn,this.map=null,this.mapPass=null,this.matrix=new yt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new wi,this._frameExtents=new He(1,1),this._viewportCount=1,this._viewports=[new At(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;Du.setFromMatrixPosition(e.matrixWorld),t.position.copy(Du),Nu.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Nu),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,s){Cc.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(Cc,e.coordinateSystem,e.reversedDepth);let r=this._frameExtents,a=s?s.z/r.x:1,o=s?s.w/r.y:1,l=s?s.x/r.x:0,c=s?s.y/r.y:0;e.coordinateSystem===bs||e.reversedDepth?t.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(Cc)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},Xa=new L,qa=new $n,zn=new L,kr=class extends Vt{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new yt,this.projectionMatrix=new yt,this.projectionMatrixInverse=new yt,this.coordinateSystem=Tn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(Xa,qa,zn),zn.x===1&&zn.y===1&&zn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Xa,qa,zn.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(Xa,qa,zn),zn.x===1&&zn.y===1&&zn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Xa,qa,zn.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},Si=new L,Bu=new He,Uu=new He,Zt=class extends kr{constructor(e=50,t=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=Xi*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(_s*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return Xi*2*Math.atan(Math.tan(_s*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){Si.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Si.x,Si.y).multiplyScalar(-e/Si.z),Si.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Si.x,Si.y).multiplyScalar(-e/Si.z)}getViewSize(e,t){return this.getViewBounds(e,Bu,Uu),t.subVectors(Uu,Bu)}setViewOffset(e,t,n,s,r,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(_s*.5*this.fov)/this.zoom,n=2*t,s=this.aspect*n,r=-.5*s,a=this.view;if(this.view!==null&&this.view.enabled){let l=a.fullWidth,c=a.fullHeight;r+=a.offsetX*s/l,t-=a.offsetY*n/c,s*=a.width/l,n*=a.height/c}let o=this.filmOffset;o!==0&&(r+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},Nc=class extends Fr{constructor(){super(new Zt(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(e){let t=this.camera,n=Xi*2*e.angle*this.focus,s=this.mapSize.width/this.mapSize.height*this.aspect,r=e.distance||t.far;(n!==t.fov||s!==t.aspect||r!==t.far)&&(t.fov=n,t.aspect=s,t.far=r,t.updateProjectionMatrix()),super.updateMatrices(e)}copy(e){return super.copy(e),this.focus=e.focus,this.aspect=e.aspect,this}toJSON(){let e=super.toJSON();return e.focus=this.focus,e.aspect=this.aspect,e}},Hr=class extends Ps{constructor(e,t,n=0,s=Math.PI/3,r=0,a=2){super(e,t),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(Vt.DEFAULT_UP),this.updateMatrix(),this.target=new Vt,this.distance=n,this.angle=s,this.penumbra=r,this.decay=a,this.map=null,this.shadow=new Nc}get power(){return this.intensity*Math.PI}set power(e){this.intensity=e/Math.PI}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.angle=e.angle,this.penumbra=e.penumbra,this.decay=e.decay,this.target=e.target.clone(),this.map=e.map,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.angle=this.angle,t.object.decay=this.decay,t.object.penumbra=this.penumbra,t.object.target=this.target.uuid,this.map&&this.map.isTexture&&(t.object.map=this.map.toJSON(e).uuid),t.object.shadow=this.shadow.toJSON(),t}},Bc=class extends Fr{constructor(){super(new Zt(90,1,.5,500)),this.isPointLightShadow=!0}},hi=class extends Ps{constructor(e,t,n=0,s=2){super(e,t),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=s,this.shadow=new Bc}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}},Ro=class extends kr{constructor(e=-1,t=1,n=1,s=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=s,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,s,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-e,a=n+e,o=s+t,l=s-t;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,a=r+c*this.view.width,o-=h*this.view.offsetY,l=o-h*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}};var xs=-90,ys=1,Is=class extends Vt{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new Zt(xs,ys,e,t);s.layers=this.layers,this.add(s);let r=new Zt(xs,ys,e,t);r.layers=this.layers,this.add(r);let a=new Zt(xs,ys,e,t);a.layers=this.layers,this.add(a);let o=new Zt(xs,ys,e,t);o.layers=this.layers,this.add(o);let l=new Zt(xs,ys,e,t);l.layers=this.layers,this.add(l);let c=new Zt(xs,ys,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,s,r,a,o,l]=t;for(let c of t)this.remove(c);if(e===Tn)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(e===bs)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(let c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[r,a,o,l,c,h]=this.children,d=e.getRenderTarget(),u=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),g=e.xr.enabled;e.xr.enabled=!1;let _=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let m=!1;e.isWebGLRenderer===!0?m=e.state.buffers.depth.getReversed():m=e.reversedDepthBuffer,e.setRenderTarget(n,0,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,r),e.setRenderTarget(n,1,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(n,4,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=_,e.setRenderTarget(n,5,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,h),e.setRenderTarget(d,u,f),e.xr.enabled=g,n.texture.needsPMREMUpdate=!0}},Co=class extends Zt{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}};var ph="\\[\\]\\.:\\/",_m=new RegExp("["+ph+"]","g"),mh="[^"+ph+"]",Mm="[^"+ph.replace("\\.","")+"]",vm=/((?:WC+[\/:])*)/.source.replace("WC",mh),bm=/(WCOD+)?/.source.replace("WCOD",Mm),Sm=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",mh),Em=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",mh),Tm=new RegExp("^"+vm+bm+Sm+Em+"$"),wm=["material","materials","bones","map"],Uc=class{constructor(e,t,n){let s=n||St.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,s)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},St=class i{constructor(e,t,n){this.path=t,this.parsedPath=n||i.parseTrackName(t),this.node=i.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,n){return e&&e.isAnimationObjectGroup?new i.Composite(e,t,n):new i(e,t,n)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(_m,"")}static parseTrackName(e){let t=Tm.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);wm.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return n}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(r){for(let a=0;a<r.length;a++){let o=r[a];if(o.name===t||o.uuid===t)return o;let l=n(o.children);if(l)return l}return null},s=n(e.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)e[t++]=n[s]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,n=t.objectName,s=t.propertyName,r=t.propertyIndex;if(e||(e=i.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){Oe("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let c=t.objectIndex;switch(n){case"materials":if(!e.material){ze("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){ze("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){ze("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===c){c=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){ze("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){ze("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[n]===void 0){ze("PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[n]}if(c!==void 0){if(e[c]===void 0){ze("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[c]}}let a=e[s];if(a===void 0){let c=t.nodeName;ze("PropertyBinding: Trying to update property for track: "+c+"."+s+" but it wasn't found.",e);return}let o=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?o=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!e.geometry){ze("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){ze("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[r]!==void 0&&(r=e.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=r}else a.fromArray!==void 0&&a.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(l=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};St.Composite=Uc;St.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};St.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};St.prototype.GetterByBindingType=[St.prototype._getValue_direct,St.prototype._getValue_array,St.prototype._getValue_arrayElement,St.prototype._getValue_toArray];St.prototype.SetterByBindingTypeAndVersioning=[[St.prototype._setValue_direct,St.prototype._setValue_direct_setNeedsUpdate,St.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[St.prototype._setValue_array,St.prototype._setValue_array_setNeedsUpdate,St.prototype._setValue_array_setMatrixWorldNeedsUpdate],[St.prototype._setValue_arrayElement,St.prototype._setValue_arrayElement_setNeedsUpdate,St.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[St.prototype._setValue_fromArray,St.prototype._setValue_fromArray_setNeedsUpdate,St.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Q_=new Float32Array(1);var Ou=new yt,zr=class{constructor(e,t,n=0,s=1/0){this.ray=new As(e,t),this.near=n,this.far=s,this.camera=null,this.layers=new Ts,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):ze("Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return Ou.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(Ou),this}intersectObject(e,t=!0,n=[]){return Oc(e,this,n,t),n.sort(Fu),n}intersectObjects(e,t=!0,n=[]){for(let s=0,r=e.length;s<r;s++)Oc(e[s],this,n,t);return n.sort(Fu),n}};function Fu(i,e){return i.distance-e.distance}function Oc(i,e,t,n){let s=!0;if(i.layers.test(e.layers)&&i.raycast(e,t)===!1&&(s=!1),s===!0&&n===!0){let r=i.children;for(let a=0,o=r.length;a<o;a++)Oc(r[a],e,t,!0)}}var Fc=class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,s){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,s)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,s){let r=this.elements;return r[0]=e,r[2]=t,r[1]=n,r[3]=s,this}};function gh(i,e,t,n){let s=Am(n);switch(t){case th:return i*e;case ih:return i*e/s.components*s.byteLength;case Fo:return i*e/s.components*s.byteLength;case Ii:return i*e*2/s.components*s.byteLength;case ko:return i*e*2/s.components*s.byteLength;case nh:return i*e*3/s.components*s.byteLength;case Fn:return i*e*4/s.components*s.byteLength;case Ho:return i*e*4/s.components*s.byteLength;case Xr:case qr:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case Yr:case Zr:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Go:case Wo:return Math.max(i,16)*Math.max(e,8)/4;case zo:case Vo:return Math.max(i,8)*Math.max(e,8)/2;case $o:case Xo:case Yo:case Zo:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case qo:case Kr:case Ko:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Jo:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case jo:return Math.floor((i+4)/5)*Math.floor((e+3)/4)*16;case Qo:return Math.floor((i+4)/5)*Math.floor((e+4)/5)*16;case el:return Math.floor((i+5)/6)*Math.floor((e+4)/5)*16;case tl:return Math.floor((i+5)/6)*Math.floor((e+5)/6)*16;case nl:return Math.floor((i+7)/8)*Math.floor((e+4)/5)*16;case il:return Math.floor((i+7)/8)*Math.floor((e+5)/6)*16;case sl:return Math.floor((i+7)/8)*Math.floor((e+7)/8)*16;case rl:return Math.floor((i+9)/10)*Math.floor((e+4)/5)*16;case al:return Math.floor((i+9)/10)*Math.floor((e+5)/6)*16;case ol:return Math.floor((i+9)/10)*Math.floor((e+7)/8)*16;case ll:return Math.floor((i+9)/10)*Math.floor((e+9)/10)*16;case cl:return Math.floor((i+11)/12)*Math.floor((e+9)/10)*16;case hl:return Math.floor((i+11)/12)*Math.floor((e+11)/12)*16;case ul:case dl:case fl:return Math.ceil(i/4)*Math.ceil(e/4)*16;case pl:case ml:return Math.ceil(i/4)*Math.ceil(e/4)*8;case Jr:case gl:return Math.ceil(i/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function Am(i){switch(i){case fn:case Jc:return{byteLength:1,components:1};case Bs:case jc:case On:return{byteLength:2,components:1};case Uo:case Oo:return{byteLength:2,components:4};case Bn:case Bo:case Un:return{byteLength:4,components:1};case Qc:case eh:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?Oe("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");function Xd(){let i=null,e=!1,t=null,n=null;function s(r,a){n=i.requestAnimationFrame(s),t(r,a)}return{start:function(){e!==!0&&t!==null&&i!==null&&(n=i.requestAnimationFrame(s),e=!0)},stop:function(){i!==null&&i.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){i=r}}}function Cm(i){let e=new WeakMap;function t(o,l){let c=o.array,h=o.usage,d=c.byteLength,u=i.createBuffer();i.bindBuffer(l,u),i.bufferData(l,c,h),o.onUploadCallback();let f;if(c instanceof Float32Array)f=i.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)f=i.HALF_FLOAT;else if(c instanceof Uint16Array)o.isFloat16BufferAttribute?f=i.HALF_FLOAT:f=i.UNSIGNED_SHORT;else if(c instanceof Int16Array)f=i.SHORT;else if(c instanceof Uint32Array)f=i.UNSIGNED_INT;else if(c instanceof Int32Array)f=i.INT;else if(c instanceof Int8Array)f=i.BYTE;else if(c instanceof Uint8Array)f=i.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)f=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:u,type:f,bytesPerElement:c.BYTES_PER_ELEMENT,version:o.version,size:d}}function n(o,l,c){let h=l.array,d=l.updateRanges;if(i.bindBuffer(c,o),d.length===0)i.bufferSubData(c,0,h);else{d.sort((f,g)=>f.start-g.start);let u=0;for(let f=1;f<d.length;f++){let g=d[u],_=d[f];_.start<=g.start+g.count+1?g.count=Math.max(g.count,_.start+_.count-g.start):(++u,d[u]=_)}d.length=u+1;for(let f=0,g=d.length;f<g;f++){let _=d[f];i.bufferSubData(c,_.start*h.BYTES_PER_ELEMENT,h,_.start,_.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(o){return o.isInterleavedBufferAttribute&&(o=o.data),e.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);let l=e.get(o);l&&(i.deleteBuffer(l.buffer),e.delete(o))}function a(o,l){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){let h=e.get(o);(!h||h.version<o.version)&&e.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}let c=e.get(o);if(c===void 0)e.set(o,t(o,l));else if(c.version<o.version){if(c.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,o,l),c.version=o.version}}return{get:s,remove:r,update:a}}var Pm=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Im=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Lm=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Dm=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Nm=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Bm=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Um=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,Om=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Fm=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,km=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Hm=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,zm=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Gm=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,Vm=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,Wm=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,$m=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,Xm=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,qm=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Ym=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Zm=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Km=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Jm=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,jm=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,Qm=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,e0=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,t0=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,n0=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,i0=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,s0=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,r0="gl_FragColor = linearToOutputTexel( gl_FragColor );",a0=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,o0=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,l0=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,c0=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,h0=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,u0=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,d0=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,f0=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,p0=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,m0=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,g0=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,x0=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,y0=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,_0=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,M0=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,v0=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,b0=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,S0=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,E0=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,T0=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,w0=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,A0=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,R0=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,C0=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,P0=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,I0=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,L0=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,D0=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,N0=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,B0=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,U0=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,O0=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,F0=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,k0=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,H0=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,z0=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,G0=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,V0=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,W0=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,$0=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,X0=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,q0=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,Y0=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Z0=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,K0=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,J0=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,j0=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Q0=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,eg=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,tg=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,ng=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,ig=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,sg=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,rg=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,ag=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,og=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,lg=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,cg=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,hg=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,ug=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,dg=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,fg=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,pg=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,mg=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,gg=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,xg=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,yg=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,_g=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Mg=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,vg=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,bg=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,Sg=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,Eg=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Tg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,wg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Ag=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,Rg=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Cg=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Pg=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Ig=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Lg=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Dg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Ng=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Bg=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Ug=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,Og=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Fg=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,kg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Hg=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,zg=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Gg=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Vg=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,Wg=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,$g=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Xg=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,qg=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,Yg=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Zg=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,Kg=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,Jg=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,jg=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Qg=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,ex=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,tx=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,nx=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,ix=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,sx=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,rx=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,ax=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,ox=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,lx=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Qe={alphahash_fragment:Pm,alphahash_pars_fragment:Im,alphamap_fragment:Lm,alphamap_pars_fragment:Dm,alphatest_fragment:Nm,alphatest_pars_fragment:Bm,aomap_fragment:Um,aomap_pars_fragment:Om,batching_pars_vertex:Fm,batching_vertex:km,begin_vertex:Hm,beginnormal_vertex:zm,bsdfs:Gm,iridescence_fragment:Vm,bumpmap_pars_fragment:Wm,clipping_planes_fragment:$m,clipping_planes_pars_fragment:Xm,clipping_planes_pars_vertex:qm,clipping_planes_vertex:Ym,color_fragment:Zm,color_pars_fragment:Km,color_pars_vertex:Jm,color_vertex:jm,common:Qm,defaultnormal_vertex:e0,displacementmap_pars_vertex:t0,displacementmap_vertex:n0,emissivemap_fragment:i0,emissivemap_pars_fragment:s0,colorspace_fragment:r0,colorspace_pars_fragment:a0,envmap_fragment:o0,envmap_common_pars_fragment:l0,envmap_pars_fragment:c0,envmap_pars_vertex:h0,envmap_physical_pars_fragment:v0,envmap_vertex:u0,fog_vertex:d0,fog_pars_vertex:f0,fog_fragment:p0,fog_pars_fragment:m0,gradientmap_pars_fragment:g0,lightmap_pars_fragment:x0,lights_lambert_fragment:y0,lights_lambert_pars_fragment:_0,lights_pars_begin:M0,lights_toon_fragment:b0,lights_toon_pars_fragment:S0,lights_phong_fragment:E0,lights_phong_pars_fragment:T0,lights_physical_fragment:w0,lights_physical_pars_fragment:A0,lights_fragment_begin:R0,lights_fragment_maps:C0,lights_fragment_end:P0,lightprobes_pars_fragment:I0,logdepthbuf_fragment:L0,logdepthbuf_pars_fragment:D0,logdepthbuf_pars_vertex:N0,logdepthbuf_vertex:B0,map_fragment:U0,map_pars_fragment:O0,map_particle_fragment:F0,map_particle_pars_fragment:k0,metalnessmap_fragment:H0,metalnessmap_pars_fragment:z0,morphinstance_vertex:G0,morphcolor_vertex:V0,morphnormal_vertex:W0,morphtarget_pars_vertex:$0,morphtarget_vertex:X0,normal_fragment_begin:q0,normal_fragment_maps:Y0,normal_pars_fragment:Z0,normal_pars_vertex:K0,normal_vertex:J0,normalmap_pars_fragment:j0,clearcoat_normal_fragment_begin:Q0,clearcoat_normal_fragment_maps:eg,clearcoat_pars_fragment:tg,iridescence_pars_fragment:ng,opaque_fragment:ig,packing:sg,premultiplied_alpha_fragment:rg,project_vertex:ag,dithering_fragment:og,dithering_pars_fragment:lg,roughnessmap_fragment:cg,roughnessmap_pars_fragment:hg,shadowmap_pars_fragment:ug,shadowmap_pars_vertex:dg,shadowmap_vertex:fg,shadowmask_pars_fragment:pg,skinbase_vertex:mg,skinning_pars_vertex:gg,skinning_vertex:xg,skinnormal_vertex:yg,specularmap_fragment:_g,specularmap_pars_fragment:Mg,tonemapping_fragment:vg,tonemapping_pars_fragment:bg,transmission_fragment:Sg,transmission_pars_fragment:Eg,uv_pars_fragment:Tg,uv_pars_vertex:wg,uv_vertex:Ag,worldpos_vertex:Rg,background_vert:Cg,background_frag:Pg,backgroundCube_vert:Ig,backgroundCube_frag:Lg,cube_vert:Dg,cube_frag:Ng,depth_vert:Bg,depth_frag:Ug,distance_vert:Og,distance_frag:Fg,equirect_vert:kg,equirect_frag:Hg,linedashed_vert:zg,linedashed_frag:Gg,meshbasic_vert:Vg,meshbasic_frag:Wg,meshlambert_vert:$g,meshlambert_frag:Xg,meshmatcap_vert:qg,meshmatcap_frag:Yg,meshnormal_vert:Zg,meshnormal_frag:Kg,meshphong_vert:Jg,meshphong_frag:jg,meshphysical_vert:Qg,meshphysical_frag:ex,meshtoon_vert:tx,meshtoon_frag:nx,points_vert:ix,points_frag:sx,shadow_vert:rx,shadow_frag:ax,sprite_vert:ox,sprite_frag:lx},_e={common:{diffuse:{value:new Ve(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new $e},alphaMap:{value:null},alphaMapTransform:{value:new $e},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new $e}},envmap:{envMap:{value:null},envMapRotation:{value:new $e},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new $e}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new $e}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new $e},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new $e},normalScale:{value:new He(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new $e},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new $e}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new $e}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new $e}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Ve(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Ve(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new $e},alphaTest:{value:0},uvTransform:{value:new $e}},sprite:{diffuse:{value:new Ve(16777215)},opacity:{value:1},center:{value:new He(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new $e},alphaMap:{value:null},alphaMapTransform:{value:new $e},alphaTest:{value:0}}},Kn={basic:{uniforms:sn([_e.common,_e.specularmap,_e.envmap,_e.aomap,_e.lightmap,_e.fog]),vertexShader:Qe.meshbasic_vert,fragmentShader:Qe.meshbasic_frag},lambert:{uniforms:sn([_e.common,_e.specularmap,_e.envmap,_e.aomap,_e.lightmap,_e.emissivemap,_e.bumpmap,_e.normalmap,_e.displacementmap,_e.fog,_e.lights,{emissive:{value:new Ve(0)},envMapIntensity:{value:1}}]),vertexShader:Qe.meshlambert_vert,fragmentShader:Qe.meshlambert_frag},phong:{uniforms:sn([_e.common,_e.specularmap,_e.envmap,_e.aomap,_e.lightmap,_e.emissivemap,_e.bumpmap,_e.normalmap,_e.displacementmap,_e.fog,_e.lights,{emissive:{value:new Ve(0)},specular:{value:new Ve(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Qe.meshphong_vert,fragmentShader:Qe.meshphong_frag},standard:{uniforms:sn([_e.common,_e.envmap,_e.aomap,_e.lightmap,_e.emissivemap,_e.bumpmap,_e.normalmap,_e.displacementmap,_e.roughnessmap,_e.metalnessmap,_e.fog,_e.lights,{emissive:{value:new Ve(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Qe.meshphysical_vert,fragmentShader:Qe.meshphysical_frag},toon:{uniforms:sn([_e.common,_e.aomap,_e.lightmap,_e.emissivemap,_e.bumpmap,_e.normalmap,_e.displacementmap,_e.gradientmap,_e.fog,_e.lights,{emissive:{value:new Ve(0)}}]),vertexShader:Qe.meshtoon_vert,fragmentShader:Qe.meshtoon_frag},matcap:{uniforms:sn([_e.common,_e.bumpmap,_e.normalmap,_e.displacementmap,_e.fog,{matcap:{value:null}}]),vertexShader:Qe.meshmatcap_vert,fragmentShader:Qe.meshmatcap_frag},points:{uniforms:sn([_e.points,_e.fog]),vertexShader:Qe.points_vert,fragmentShader:Qe.points_frag},dashed:{uniforms:sn([_e.common,_e.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Qe.linedashed_vert,fragmentShader:Qe.linedashed_frag},depth:{uniforms:sn([_e.common,_e.displacementmap]),vertexShader:Qe.depth_vert,fragmentShader:Qe.depth_frag},normal:{uniforms:sn([_e.common,_e.bumpmap,_e.normalmap,_e.displacementmap,{opacity:{value:1}}]),vertexShader:Qe.meshnormal_vert,fragmentShader:Qe.meshnormal_frag},sprite:{uniforms:sn([_e.sprite,_e.fog]),vertexShader:Qe.sprite_vert,fragmentShader:Qe.sprite_frag},background:{uniforms:{uvTransform:{value:new $e},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Qe.background_vert,fragmentShader:Qe.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new $e}},vertexShader:Qe.backgroundCube_vert,fragmentShader:Qe.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Qe.cube_vert,fragmentShader:Qe.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Qe.equirect_vert,fragmentShader:Qe.equirect_frag},distance:{uniforms:sn([_e.common,_e.displacementmap,{referencePosition:{value:new L},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Qe.distance_vert,fragmentShader:Qe.distance_frag},shadow:{uniforms:sn([_e.lights,_e.fog,{color:{value:new Ve(0)},opacity:{value:1}}]),vertexShader:Qe.shadow_vert,fragmentShader:Qe.shadow_frag}};Kn.physical={uniforms:sn([Kn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new $e},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new $e},clearcoatNormalScale:{value:new He(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new $e},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new $e},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new $e},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new $e},sheen:{value:0},sheenColor:{value:new Ve(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new $e},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new $e},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new $e},transmissionSamplerSize:{value:new He},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new $e},attenuationDistance:{value:0},attenuationColor:{value:new Ve(0)},specularColor:{value:new Ve(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new $e},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new $e},anisotropyVector:{value:new He},anisotropyMap:{value:null},anisotropyMapTransform:{value:new $e}}]),vertexShader:Qe.meshphysical_vert,fragmentShader:Qe.meshphysical_frag};var _l={r:0,b:0,g:0},cx=new yt,qd=new $e;qd.set(-1,0,0,0,1,0,0,0,1);function hx(i,e,t,n,s,r){let a=new Ve(0),o=s===!0?0:1,l,c,h=null,d=0,u=null;function f(y){let E=y.isScene===!0?y.background:null;if(E&&E.isTexture){let b=y.backgroundBlurriness>0;E=e.get(E,b)}return E}function g(y){let E=!1,b=f(y);b===null?m(a,o):b&&b.isColor&&(m(b,1),E=!0);let w=i.xr.getEnvironmentBlendMode();w==="additive"?t.buffers.color.setClear(0,0,0,1,r):w==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,r),(i.autoClear||E)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function _(y,E){let b=f(E);b&&b.isCubeTexture?(c===void 0&&(c=new F(new je(1,1,1),new qn({name:"BackgroundCubeMaterial",uniforms:ts(Kn.backgroundCube.uniforms),vertexShader:Kn.backgroundCube.vertexShader,fragmentShader:Kn.backgroundCube.fragmentShader,side:un,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(w,T,x){this.matrixWorld.copyPosition(x.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(c)),c.material.uniforms.envMap.value=b,c.material.uniforms.backgroundBlurriness.value=E.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=E.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(cx.makeRotationFromEuler(E.backgroundRotation)).transpose(),b.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(qd),c.material.toneMapped=rt.getTransfer(b.colorSpace)!==ft,(h!==b||d!==b.version||u!==i.toneMapping)&&(c.material.needsUpdate=!0,h=b,d=b.version,u=i.toneMapping),c.layers.enableAll(),y.unshift(c,c.geometry,c.material,0,0,null)):b&&b.isTexture&&(l===void 0&&(l=new F(new Nn(2,2),new qn({name:"BackgroundMaterial",uniforms:ts(Kn.background.uniforms),vertexShader:Kn.background.vertexShader,fragmentShader:Kn.background.fragmentShader,side:Pi,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(l)),l.material.uniforms.t2D.value=b,l.material.uniforms.backgroundIntensity.value=E.backgroundIntensity,l.material.toneMapped=rt.getTransfer(b.colorSpace)!==ft,b.matrixAutoUpdate===!0&&b.updateMatrix(),l.material.uniforms.uvTransform.value.copy(b.matrix),(h!==b||d!==b.version||u!==i.toneMapping)&&(l.material.needsUpdate=!0,h=b,d=b.version,u=i.toneMapping),l.layers.enableAll(),y.unshift(l,l.geometry,l.material,0,0,null))}function m(y,E){y.getRGB(_l,fh(i)),t.buffers.color.setClear(_l.r,_l.g,_l.b,E,r)}function p(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return a},setClearColor:function(y,E=1){a.set(y),o=E,m(a,o)},getClearAlpha:function(){return o},setClearAlpha:function(y){o=y,m(a,o)},render:g,addToRenderList:_,dispose:p}}function ux(i,e){let t=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=u(null),r=s,a=!1;function o(N,U,k,A,H){let X=!1,W=d(N,A,k,U);r!==W&&(r=W,c(r.object)),X=f(N,A,k,H),X&&g(N,A,k,H),H!==null&&e.update(H,i.ELEMENT_ARRAY_BUFFER),(X||a)&&(a=!1,b(N,U,k,A),H!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,e.get(H).buffer))}function l(){return i.createVertexArray()}function c(N){return i.bindVertexArray(N)}function h(N){return i.deleteVertexArray(N)}function d(N,U,k,A){let H=A.wireframe===!0,X=n[U.id];X===void 0&&(X={},n[U.id]=X);let W=N.isInstancedMesh===!0?N.id:0,ne=X[W];ne===void 0&&(ne={},X[W]=ne);let q=ne[k.id];q===void 0&&(q={},ne[k.id]=q);let Q=q[H];return Q===void 0&&(Q=u(l()),q[H]=Q),Q}function u(N){let U=[],k=[],A=[];for(let H=0;H<t;H++)U[H]=0,k[H]=0,A[H]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:U,enabledAttributes:k,attributeDivisors:A,object:N,attributes:{},index:null}}function f(N,U,k,A){let H=r.attributes,X=U.attributes,W=0,ne=k.getAttributes();for(let q in ne)if(ne[q].location>=0){let te=H[q],ve=X[q];if(ve===void 0&&(q==="instanceMatrix"&&N.instanceMatrix&&(ve=N.instanceMatrix),q==="instanceColor"&&N.instanceColor&&(ve=N.instanceColor)),te===void 0||te.attribute!==ve||ve&&te.data!==ve.data)return!0;W++}return r.attributesNum!==W||r.index!==A}function g(N,U,k,A){let H={},X=U.attributes,W=0,ne=k.getAttributes();for(let q in ne)if(ne[q].location>=0){let te=X[q];te===void 0&&(q==="instanceMatrix"&&N.instanceMatrix&&(te=N.instanceMatrix),q==="instanceColor"&&N.instanceColor&&(te=N.instanceColor));let ve={};ve.attribute=te,te&&te.data&&(ve.data=te.data),H[q]=ve,W++}r.attributes=H,r.attributesNum=W,r.index=A}function _(){let N=r.newAttributes;for(let U=0,k=N.length;U<k;U++)N[U]=0}function m(N){p(N,0)}function p(N,U){let k=r.newAttributes,A=r.enabledAttributes,H=r.attributeDivisors;k[N]=1,A[N]===0&&(i.enableVertexAttribArray(N),A[N]=1),H[N]!==U&&(i.vertexAttribDivisor(N,U),H[N]=U)}function y(){let N=r.newAttributes,U=r.enabledAttributes;for(let k=0,A=U.length;k<A;k++)U[k]!==N[k]&&(i.disableVertexAttribArray(k),U[k]=0)}function E(N,U,k,A,H,X,W){W===!0?i.vertexAttribIPointer(N,U,k,H,X):i.vertexAttribPointer(N,U,k,A,H,X)}function b(N,U,k,A){_();let H=A.attributes,X=k.getAttributes(),W=U.defaultAttributeValues;for(let ne in X){let q=X[ne];if(q.location>=0){let Q=H[ne];if(Q===void 0&&(ne==="instanceMatrix"&&N.instanceMatrix&&(Q=N.instanceMatrix),ne==="instanceColor"&&N.instanceColor&&(Q=N.instanceColor)),Q!==void 0){let te=Q.normalized,ve=Q.itemSize,Ge=e.get(Q);if(Ge===void 0)continue;let K=Ge.buffer,le=Ge.type,Se=Ge.bytesPerElement,Ie=le===i.INT||le===i.UNSIGNED_INT||Q.gpuType===Bo;if(Q.isInterleavedBufferAttribute){let xe=Q.data,We=xe.isInterleavedBuffer===!0?xe.stride:xe.itemSize,bt=Q.offset;if(xe.isInstancedInterleavedBuffer||xe.isInstancedBufferAttribute){for(let Ne=0;Ne<q.locationSize;Ne++)p(q.location+Ne,xe.meshPerAttribute);N.isInstancedMesh!==!0&&A._maxInstanceCount===void 0&&(A._maxInstanceCount=xe.meshPerAttribute*xe.count)}else for(let Ne=0;Ne<q.locationSize;Ne++)m(q.location+Ne);i.bindBuffer(i.ARRAY_BUFFER,K);for(let Ne=0;Ne<q.locationSize;Ne++)E(q.location+Ne,ve/q.locationSize,le,te,We*Se,(bt+ve/q.locationSize*Ne)*Se,Ie)}else{if(Q.isInstancedBufferAttribute){for(let xe=0;xe<q.locationSize;xe++)p(q.location+xe,Q.meshPerAttribute);N.isInstancedMesh!==!0&&A._maxInstanceCount===void 0&&(A._maxInstanceCount=Q.meshPerAttribute*Q.count)}else for(let xe=0;xe<q.locationSize;xe++)m(q.location+xe);i.bindBuffer(i.ARRAY_BUFFER,K);for(let xe=0;xe<q.locationSize;xe++)E(q.location+xe,ve/q.locationSize,le,te,ve*Se,ve/q.locationSize*xe*Se,Ie)}}else if(W!==void 0){let te=W[ne];if(te!==void 0)switch(te.length){case 2:i.vertexAttrib2fv(q.location,te);break;case 3:i.vertexAttrib3fv(q.location,te);break;case 4:i.vertexAttrib4fv(q.location,te);break;default:i.vertexAttrib1fv(q.location,te)}}}}y()}function w(){I();for(let N in n){let U=n[N];for(let k in U){let A=U[k];for(let H in A){let X=A[H];for(let W in X)h(X[W].object),delete X[W];delete A[H]}}delete n[N]}}function T(N){if(n[N.id]===void 0)return;let U=n[N.id];for(let k in U){let A=U[k];for(let H in A){let X=A[H];for(let W in X)h(X[W].object),delete X[W];delete A[H]}}delete n[N.id]}function x(N){for(let U in n){let k=n[U];for(let A in k){let H=k[A];if(H[N.id]===void 0)continue;let X=H[N.id];for(let W in X)h(X[W].object),delete X[W];delete H[N.id]}}}function M(N){for(let U in n){let k=n[U],A=N.isInstancedMesh===!0?N.id:0,H=k[A];if(H!==void 0){for(let X in H){let W=H[X];for(let ne in W)h(W[ne].object),delete W[ne];delete H[X]}delete k[A],Object.keys(k).length===0&&delete n[U]}}}function I(){C(),a=!0,r!==s&&(r=s,c(r.object))}function C(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:o,reset:I,resetDefaultState:C,dispose:w,releaseStatesOfGeometry:T,releaseStatesOfObject:M,releaseStatesOfProgram:x,initAttributes:_,enableAttribute:m,disableUnusedAttributes:y}}function dx(i,e,t){let n;function s(l){n=l}function r(l,c){i.drawArrays(n,l,c),t.update(c,n,1)}function a(l,c,h){h!==0&&(i.drawArraysInstanced(n,l,c,h),t.update(c,n,h))}function o(l,c,h){if(h===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,c,0,h);let u=0;for(let f=0;f<h;f++)u+=c[f];t.update(u,n,1)}this.setMode=s,this.render=r,this.renderInstances=a,this.renderMultiDraw=o}function fx(i,e,t,n){let s;function r(){if(s!==void 0)return s;if(e.has("EXT_texture_filter_anisotropic")===!0){let x=e.get("EXT_texture_filter_anisotropic");s=i.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function a(x){return!(x!==Fn&&n.convert(x)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(x){let M=x===On&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(x!==fn&&x!==Un&&!M&&n.convert(x)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE))}function l(x){if(x==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";x="mediump"}return x==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp",h=l(c);h!==c&&(Oe("WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);let d=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),u=t.logarithmicDepthBuffer===!0&&d===!1;t.reversedDepthBuffer===!0&&d===!1&&Oe("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),t.logarithmicDepthBuffer===!0&&d===!0&&Oe("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let f=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),g=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),_=i.getParameter(i.MAX_TEXTURE_SIZE),m=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),p=i.getParameter(i.MAX_VERTEX_ATTRIBS),y=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),E=i.getParameter(i.MAX_VARYING_VECTORS),b=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),w=i.getParameter(i.MAX_SAMPLES),T=i.getParameter(i.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:a,textureTypeReadable:o,precision:c,logarithmicDepthBuffer:u,reversedDepthBuffer:d,maxTextures:f,maxVertexTextures:g,maxTextureSize:_,maxCubemapSize:m,maxAttributes:p,maxVertexUniforms:y,maxVaryings:E,maxFragmentUniforms:b,maxSamples:w,samples:T}}function px(i){let e=this,t=null,n=0,s=!1,r=!1,a=new In,o=new $e,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(d,u){let f=d.length!==0||u||n!==0||s;return s=u,n=d.length,f},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(d,u){t=h(d,u,0)},this.setState=function(d,u,f){let g=d.clippingPlanes,_=d.clipIntersection,m=d.clipShadows,p=i.get(d);if(!s||g===null||g.length===0||r&&!m)r?h(null):c();else{let y=r?0:n,E=y*4,b=p.clippingState||null;l.value=b,b=h(g,u,E,f);for(let w=0;w!==E;++w)b[w]=t[w];p.clippingState=b,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=y}};function c(){l.value!==t&&(l.value=t,l.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function h(d,u,f,g){let _=d!==null?d.length:0,m=null;if(_!==0){if(m=l.value,g!==!0||m===null){let p=f+_*4,y=u.matrixWorldInverse;o.getNormalMatrix(y),(m===null||m.length<p)&&(m=new Float32Array(p));for(let E=0,b=f;E!==_;++E,b+=4)a.copy(d[E]).applyMatrix4(y,o),a.normal.toArray(m,b),m[b+3]=a.constant}l.value=m,l.needsUpdate=!0}return e.numPlanes=_,e.numIntersection=0,m}}var ea=class extends Mn{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},s=[n,n,n,n,n,n];this.texture=new Ir(s),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new je(5,5,5),r=new qn({name:"CubemapFromEquirect",uniforms:ts(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:un,blending:Ki});r.uniforms.tEquirect.value=t;let a=new F(s,r),o=t.minFilter;return t.minFilter===ui&&(t.minFilter=cn),new Is(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,s=!0){let r=e.getRenderTarget();for(let a=0;a<6;a++)e.setRenderTarget(this,a),e.clear(t,n,s);e.setRenderTarget(r)}},Td=256,mx=3,gx=20,Yd=256,Zd=16,xx=3,yx=new L,_x=new Ve,vl=class i{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new Is(1,10,null),this._boxMesh=new F(new je(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,s=100,r={}){let{size:a=256,position:o=yx}=r,l=this._renderer;this._setSize(a);let c=this._allocateTarget(),h=this._getSourceTarget(!0);t>0&&(h.texture.mipmapsAutoUpdate=!1);let d=l.autoClear,u=l.autoClearColor,f=l.autoClearDepth,g=l.autoClearStencil,_=e.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,_===null&&(e.background=l.getClearColor(_x));let m=new Is(n,s,h);return m.position.copy(o),m.update(l,e),l.autoClear=d,l.autoClearColor=u,l.autoClearDepth=f,l.autoClearStencil=g,e.background=_,t>0&&(h.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Rd(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Ad(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(Td,hh(e))}_fromTexture(e,t){e.mapping===ji||e.mapping===Ns?this._setSize(e.image.length===0?Td:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=wd(e,!1,!1),n=Math.log2(e)-mx;for(let s=0;s<=n;s++)t.texture.mipmaps.push({width:e>>s,height:e>>s});return t.texture.name="PMREM",t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=wd(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let s=this._boxMesh,r=this._cubeCamera;s.material=n,r.renderTarget=e,r.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),r.update(this._renderer,s),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===ji||e.mapping===Ns?(this._cubemapMaterial===null&&(this._cubemapMaterial=Rd()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=Ad()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(e){this._ggxMaterial===null&&(this._ggxMaterial=Mx(),this._integrationMaterial=vx());let t=this._cubeSize,n=e.texture.mipmaps.length-1,s=this._ggxMaterial.uniforms;s.envMap.value=this._sourceTarget.texture;let r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(t/Zd);for(let a=0;a<=n;a++){let o=i.lodToRoughness(a,n);if(a>n-xx)r.roughness.value=o,this._renderCube(e,a,this._integrationMaterial);else{let l=o>0?Math.log2(t)+.5*Math.log2(6/(Yd*Math.pow(o,4)))+.5:0;s.roughness.value=o,s.lodBias.value=l,this._renderCube(e,a,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=bx());let n=this._blurMaterial,s=n.uniforms,r=this._sourceTarget;s.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,s.envMap.value=r.texture,this._renderCube(e,0,n),s.envMap.value=e.texture,this._renderCube(r,0,n)}};function wd(i,e,t){return new ea(i,{minFilter:ui,generateMipmaps:e,type:On,colorSpace:Mr,depthBuffer:t})}function ta(i,e,t){return new qn({name:i,uniforms:e,vertexShader:Qe.cube_vert,fragmentShader:t,side:un,blending:Ki,depthTest:!1,depthWrite:!1})}function Mx(){return ta("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${Yd}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function vx(){return ta("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Zd}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function bx(){return ta("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${gx}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function Ad(){return ta("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function Rd(){return ta("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function Sx(i){let e=new WeakMap,t=new WeakMap,n=null;function s(u,f=!1){return u==null?null:f?a(u):r(u)}function r(u){if(u&&u.isTexture){let f=u.mapping;if(f===Lo||f===Do)if(e.has(u)){let g=e.get(u).texture;return o(g,u.mapping)}else{let g=u.image;if(g&&g.height>0){let _=new ea(g.height);return _.fromEquirectangularTexture(i,u),e.set(u,_),u.addEventListener("dispose",c),o(_.texture,u.mapping)}else return null}}return u}function a(u){if(u&&u.isTexture&&u.isPMREMTexture!==!0){let f=u.mapping,g=f===Lo||f===Do,_=f===ji||f===Ns;if(g||_){let m=t.get(u),p=m!==void 0?m.texture.pmremVersion:0;if(u.isRenderTargetTexture&&u.pmremVersion!==p)return n===null&&(n=new vl(i)),m=g?n.fromEquirectangular(u,m):n.fromCubemap(u,m),m.texture.pmremVersion=u.pmremVersion,t.set(u,m),m.texture;if(m!==void 0)return m.texture;{let y=u.image;return g&&y&&y.height>0||_&&y&&l(y)?(n===null&&(n=new vl(i)),m=g?n.fromEquirectangular(u):n.fromCubemap(u),m.texture.pmremVersion=u.pmremVersion,t.set(u,m),u.addEventListener("dispose",h),m.texture):null}}}return u}function o(u,f){return f===Lo?u.mapping=ji:f===Do&&(u.mapping=Ns),u}function l(u){let f=0,g=6;for(let _=0;_<g;_++)u[_]!==void 0&&f++;return f===g}function c(u){let f=u.target;f.removeEventListener("dispose",c);let g=e.get(f);g!==void 0&&(e.delete(f),g.dispose())}function h(u){let f=u.target;f.removeEventListener("dispose",h);let g=t.get(f);g!==void 0&&(t.delete(f),g.dispose())}function d(){e=new WeakMap,t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:s,dispose:d}}function Ex(i){let e={};function t(n){if(e[n]!==void 0)return e[n];let s=i.getExtension(n);return e[n]=s,s}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){let s=t(n);return s===null&&xr("WebGLRenderer: "+n+" extension not supported."),s}}}function Tx(i,e,t,n){let s={},r=new WeakMap,a=new FinalizationRegistry(g=>delete s[g]);function o(g){l(g.target)}function l(g){g.index!==null&&e.remove(g.index);for(let m in g.attributes)e.remove(g.attributes[m]);g.removeEventListener("dispose",o),delete s[g.id],a.unregister(g);let _=r.get(g);_&&(e.remove(_),r.delete(g)),n.releaseStatesOfGeometry(g),g.isInstancedBufferGeometry===!0&&delete g._maxInstanceCount,t.memory.geometries--}function c(g,_){return s[_.id]!==void 0||(_.addEventListener("dispose",o),s[_.id]=new WeakRef(_),a.register(_,_.id,_),t.memory.geometries++),_}function h(g){let _=g.attributes;for(let m in _)e.update(_[m],i.ARRAY_BUFFER)}function d(g){let _=g.index,m=g.attributes.position,p=0;if(m===void 0)return;let y=_!==null?_.array.length:m.array.length/3-1,E=m.count>=65535?Rr:Ar,b=new E(Math.ceil(y/3)*6,1),w=b.array;if(_!==null){let x=_.array;p=_.version;for(let M=0,I=0;M<y;M+=3){let C=x[M+0],N=x[M+1],U=x[M+2];w[I++]=C,w[I++]=N,w[I++]=N,w[I++]=U,w[I++]=U,w[I++]=C}}else{p=m.version;for(let x=0,M=0;x<y;x+=3){let I=x+0,C=x+1,N=x+2;w[M++]=I,w[M++]=C,w[M++]=C,w[M++]=N,w[M++]=N,w[M++]=I}}b.version=p;let T=r.get(g);T&&e.remove(T),r.set(g,b)}function u(g){let _=r.get(g);if(_){let m=g.index;m!==null&&_.version<m.version&&d(g)}else d(g);return r.get(g)}function f(){for(let g in s){let _=s[g].deref();_!==void 0&&l(_)}}return{get:c,update:h,getWireframeAttribute:u,dispose:f}}function wx(i,e,t){let n;function s(d){n=d}let r,a;function o(d){r=d.type,a=d.bytesPerElement}function l(d,u){i.drawElements(n,u,r,d*a),t.update(u,n,1)}function c(d,u,f){f!==0&&(i.drawElementsInstanced(n,u,r,d*a,f),t.update(u,n,f))}function h(d,u,f){if(f===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,u,0,r,d,0,f);let _=0;for(let m=0;m<f;m++)_+=u[m];t.update(_,n,1)}this.setMode=s,this.setIndex=o,this.render=l,this.renderInstances=c,this.renderMultiDraw=h}function Ax(i){let e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,a,o){switch(t.calls++,a){case i.TRIANGLES:t.triangles+=o*(r/3);break;case i.LINES:t.lines+=o*(r/2);break;case i.LINE_STRIP:t.lines+=o*(r-1);break;case i.LINE_LOOP:t.lines+=o*r;break;case i.POINTS:t.points+=o*r;break;default:ze("WebGLInfo: Unknown draw mode:",a);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:s,update:n}}function Rx(i,e,t){let n=new WeakMap,s=new At;function r(a,o,l){let c=a.morphTargetInfluences,h=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,d=h!==void 0?h.length:0,u=n.get(o);if(u===void 0||u.count!==d){let I=function(){x.dispose(),n.delete(o),o.removeEventListener("dispose",I)};u!==void 0&&u.texture.dispose();let f=o.morphAttributes.position!==void 0,g=o.morphAttributes.normal!==void 0,_=o.morphAttributes.color!==void 0,m=o.morphAttributes.position||[],p=o.morphAttributes.normal||[],y=o.morphAttributes.color||[],E=0;f===!0&&(E=1),g===!0&&(E=2),_===!0&&(E=3);let b=o.attributes.position.count*E,w=1;b>e.maxTextureSize&&(w=Math.ceil(b/e.maxTextureSize),b=e.maxTextureSize);let T=new Float32Array(b*w*4*d),x=new Er(T,b,w,d);x.type=Un,x.needsUpdate=!0;let M=E*4;for(let C=0;C<d;C++){let N=m[C],U=p[C],k=y[C],A=b*w*4*C;for(let H=0;H<N.count;H++){let X=H*M;f===!0&&(s.fromBufferAttribute(N,H),T[A+X+0]=s.x,T[A+X+1]=s.y,T[A+X+2]=s.z,T[A+X+3]=0),g===!0&&(s.fromBufferAttribute(U,H),T[A+X+4]=s.x,T[A+X+5]=s.y,T[A+X+6]=s.z,T[A+X+7]=0),_===!0&&(s.fromBufferAttribute(k,H),T[A+X+8]=s.x,T[A+X+9]=s.y,T[A+X+10]=s.z,T[A+X+11]=k.itemSize===4?s.w:1)}}u={count:d,texture:x,size:new He(b,w)},n.set(o,u),o.addEventListener("dispose",I)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)l.getUniforms().setValue(i,"morphTexture",a.morphTexture,t);else{let f=0;for(let _=0;_<c.length;_++)f+=c[_];let g=o.morphTargetsRelative?1:1-f;l.getUniforms().setValue(i,"morphTargetBaseInfluence",g),l.getUniforms().setValue(i,"morphTargetInfluences",c)}l.getUniforms().setValue(i,"morphTargetsTexture",u.texture,t),l.getUniforms().setValue(i,"morphTargetsTextureSize",u.size)}return{update:r}}function Cx(i,e,t,n,s){let r=new WeakMap;function a(c){let h=s.render.frame,d=c.geometry,u=e.get(c,d);if(r.get(u)!==h&&(e.update(u),r.set(u,h)),c.isInstancedMesh&&(c.hasEventListener("dispose",l)===!1&&c.addEventListener("dispose",l),r.get(c)!==h&&(t.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&t.update(c.instanceColor,i.ARRAY_BUFFER),r.set(c,h))),c.isSkinnedMesh){let f=c.skeleton;r.get(f)!==h&&(f.update(),r.set(f,h))}return u}function o(){r=new WeakMap}function l(c){let h=c.target;h.removeEventListener("dispose",l),n.releaseStatesOfObject(h),t.remove(h.instanceMatrix),h.instanceColor!==null&&t.remove(h.instanceColor)}return{update:a,dispose:o}}var Px={[Wc]:"LINEAR_TONE_MAPPING",[$c]:"REINHARD_TONE_MAPPING",[Xc]:"CINEON_TONE_MAPPING",[Wr]:"ACES_FILMIC_TONE_MAPPING",[Yc]:"AGX_TONE_MAPPING",[Zc]:"NEUTRAL_TONE_MAPPING",[qc]:"CUSTOM_TONE_MAPPING"};function Ix(i,e,t,n,s,r){let a=new Mn(e,t,{type:i,depthBuffer:s,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),o=null,l=null,c=null,h=new Wt;h.setAttribute("position",new ot([-1,3,0,-1,-1,0,3,-1,0],3)),h.setAttribute("uv",new ot([0,2,0,0,2,0],2));let d=new mo({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),u=new F(h,d),f=new Ro(-1,1,1,-1,0,1),g=null,_=null,m=!1,p,y=null,E=[],b=!1;this.setSize=function(w,T){a.setSize(w,T),o!==null&&o.setSize(w,T),l!==null&&l.setSize(w,T);for(let x=0;x<E.length;x++){let M=E[x];M.setSize&&M.setSize(w,T)}},this.setEffects=function(w){E=w,b=E.length>0&&E[0].isRenderPass===!0;let T=a.width,x=a.height;E.length>0&&o===null&&(o=new Mn(T,x,{type:On,depthBuffer:!1,stencilBuffer:!1}),l=new Mn(T,x,{type:On,depthBuffer:!1,stencilBuffer:!1}));let M=s===!0&&E.some(I=>I.needsDepthTexture===!0);M!==(a.depthTexture!==null)&&(M===!0&&c===null&&(c=new li(T,x),r===!0&&(c.format=di,c.type=Qi)),a.dispose(),a.depthTexture=M?c:null,a.resolveDepthBuffer=M,a.storeMultisampledDepthBuffer=M);for(let I=0;I<E.length;I++){let C=E[I];C.setSize&&C.setSize(T,x),M&&C.needsDepthTexture===!0&&C.setDepthTexture&&C.setDepthTexture(c)}},this.begin=function(w,T){if(m||w.toneMapping===Yn&&E.length===0)return!1;if(y=T,T!==null){let x=T.width,M=T.height;(a.width!==x||a.height!==M)&&this.setSize(x,M)}return b===!1&&w.setRenderTarget(a),p=w.toneMapping,w.toneMapping=Yn,!0},this.hasRenderPass=function(){return b},this.end=function(w,T){w.toneMapping=p,m=!0;let x=a,M=o;for(let I=0;I<E.length;I++){let C=E[I];C.enabled!==!1&&(C.render(w,M,x,T),C.needsSwap!==!1&&(x=M,M=M===o?l:o))}if(g!==w.outputColorSpace||_!==w.toneMapping){g=w.outputColorSpace,_=w.toneMapping,d.defines={},rt.getTransfer(g)===ft&&(d.defines.SRGB_TRANSFER="");let I=Px[_];I&&(d.defines[I]=""),d.needsUpdate=!0}d.uniforms.tDiffuse.value=x.texture,w.setRenderTarget(y),w.render(u,f),y=null,m=!1},this.isCompositing=function(){return m},this.dispose=function(){a.dispose(),o!==null&&o.dispose(),l!==null&&l.dispose(),h.dispose(),d.dispose()}}var Kd=new hn,Jd=new li(1,1),jd=new Lr(1),Qd=new Er,ef=new oo,tf=new Ir,Cd=[],Pd=[],Id=new Float32Array(16),Ld=new Float32Array(9),Dd=new Float32Array(4);function Os(i,e,t){let n=i[0];if(n<=0||n>0)return i;let s=e*t,r=Cd[s];if(r===void 0&&(r=new Float32Array(s),Cd[s]=r),e!==0){n.toArray(r,0);for(let a=1,o=0;a!==e;++a)o+=t,i[a].toArray(r,o)}return r}function Ut(i,e){if(i.length!==e.length)return!1;for(let t=0,n=i.length;t<n;t++)if(i[t]!==e[t])return!1;return!0}function Ot(i,e){for(let t=0,n=e.length;t<n;t++)i[t]=e[t]}function Sl(i,e){let t=Pd[e];t===void 0&&(t=new Int32Array(e),Pd[e]=t);for(let n=0;n!==e;++n)t[n]=i.allocateTextureUnit();return t}function Lx(i,e){let t=this.cache;t[0]!==e&&(i.uniform1f(this.addr,e),t[0]=e)}function Dx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Ut(t,e))return;i.uniform2fv(this.addr,e),Ot(t,e)}}function Nx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(i.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Ut(t,e))return;i.uniform3fv(this.addr,e),Ot(t,e)}}function Bx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Ut(t,e))return;i.uniform4fv(this.addr,e),Ot(t,e)}}function Ux(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Ut(t,e))return;i.uniformMatrix2fv(this.addr,!1,e),Ot(t,e)}else{if(Ut(t,n))return;Dd.set(n),i.uniformMatrix2fv(this.addr,!1,Dd),Ot(t,n)}}function Ox(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Ut(t,e))return;i.uniformMatrix3fv(this.addr,!1,e),Ot(t,e)}else{if(Ut(t,n))return;Ld.set(n),i.uniformMatrix3fv(this.addr,!1,Ld),Ot(t,n)}}function Fx(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Ut(t,e))return;i.uniformMatrix4fv(this.addr,!1,e),Ot(t,e)}else{if(Ut(t,n))return;Id.set(n),i.uniformMatrix4fv(this.addr,!1,Id),Ot(t,n)}}function kx(i,e){let t=this.cache;t[0]!==e&&(i.uniform1i(this.addr,e),t[0]=e)}function Hx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Ut(t,e))return;i.uniform2iv(this.addr,e),Ot(t,e)}}function zx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Ut(t,e))return;i.uniform3iv(this.addr,e),Ot(t,e)}}function Gx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Ut(t,e))return;i.uniform4iv(this.addr,e),Ot(t,e)}}function Vx(i,e){let t=this.cache;t[0]!==e&&(i.uniform1ui(this.addr,e),t[0]=e)}function Wx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Ut(t,e))return;i.uniform2uiv(this.addr,e),Ot(t,e)}}function $x(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Ut(t,e))return;i.uniform3uiv(this.addr,e),Ot(t,e)}}function Xx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Ut(t,e))return;i.uniform4uiv(this.addr,e),Ot(t,e)}}function El(i){return i.version===0&&(i.compareFunction=ah,i.needsUpdate=!0),i}function qx(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?r=El(Jd):r=Kd,t.setTexture2D(e||r,s)}function Yx(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture3D(e||ef,s)}function Zx(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_CUBE_SHADOW?r=El(jd):r=tf,t.setTextureCube(e||r,s)}function Kx(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture2DArray(e||Qd,s)}function Jx(i){switch(i){case 5126:return Lx;case 35664:return Dx;case 35665:return Nx;case 35666:return Bx;case 35674:return Ux;case 35675:return Ox;case 35676:return Fx;case 5124:case 35670:return kx;case 35667:case 35671:return Hx;case 35668:case 35672:return zx;case 35669:case 35673:return Gx;case 5125:return Vx;case 36294:return Wx;case 36295:return $x;case 36296:return Xx;case 35678:case 36198:case 36298:case 36306:case 35682:return qx;case 35679:case 36299:case 36307:return Yx;case 35680:case 36300:case 36308:case 36293:return Zx;case 36289:case 36303:case 36311:case 36292:return Kx}}function jx(i,e){i.uniform1fv(this.addr,e)}function Qx(i,e){let t=Os(e,this.size,2);i.uniform2fv(this.addr,t)}function ey(i,e){let t=Os(e,this.size,3);i.uniform3fv(this.addr,t)}function ty(i,e){let t=Os(e,this.size,4);i.uniform4fv(this.addr,t)}function ny(i,e){let t=Os(e,this.size,4);i.uniformMatrix2fv(this.addr,!1,t)}function iy(i,e){let t=Os(e,this.size,9);i.uniformMatrix3fv(this.addr,!1,t)}function sy(i,e){let t=Os(e,this.size,16);i.uniformMatrix4fv(this.addr,!1,t)}function ry(i,e){i.uniform1iv(this.addr,e)}function ay(i,e){i.uniform2iv(this.addr,e)}function oy(i,e){i.uniform3iv(this.addr,e)}function ly(i,e){i.uniform4iv(this.addr,e)}function cy(i,e){i.uniform1uiv(this.addr,e)}function hy(i,e){i.uniform2uiv(this.addr,e)}function uy(i,e){i.uniform3uiv(this.addr,e)}function dy(i,e){i.uniform4uiv(this.addr,e)}function fy(i,e,t){let n=this.cache,s=e.length,r=Sl(t,s);Ut(n,r)||(i.uniform1iv(this.addr,r),Ot(n,r));let a;this.type===i.SAMPLER_2D_SHADOW?a=El(Jd):a=Kd;for(let o=0;o!==s;++o)t.setTexture2D(e[o]||a,r[o])}function py(i,e,t){let n=this.cache,s=e.length,r=Sl(t,s);Ut(n,r)||(i.uniform1iv(this.addr,r),Ot(n,r));for(let a=0;a!==s;++a)t.setTexture3D(e[a]||ef,r[a])}function my(i,e,t){let n=this.cache,s=e.length,r=Sl(t,s);Ut(n,r)||(i.uniform1iv(this.addr,r),Ot(n,r));let a;this.type===i.SAMPLER_CUBE_SHADOW?a=El(jd):a=tf;for(let o=0;o!==s;++o)t.setTextureCube(e[o]||a,r[o])}function gy(i,e,t){let n=this.cache,s=e.length,r=Sl(t,s);Ut(n,r)||(i.uniform1iv(this.addr,r),Ot(n,r));for(let a=0;a!==s;++a)t.setTexture2DArray(e[a]||Qd,r[a])}function xy(i){switch(i){case 5126:return jx;case 35664:return Qx;case 35665:return ey;case 35666:return ty;case 35674:return ny;case 35675:return iy;case 35676:return sy;case 5124:case 35670:return ry;case 35667:case 35671:return ay;case 35668:case 35672:return oy;case 35669:case 35673:return ly;case 5125:return cy;case 36294:return hy;case 36295:return uy;case 36296:return dy;case 35678:case 36198:case 36298:case 36306:case 35682:return fy;case 35679:case 36299:case 36307:return py;case 35680:case 36300:case 36308:case 36293:return my;case 36289:case 36303:case 36311:case 36292:return gy}}var _h=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=Jx(t.type)}},Mh=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=xy(t.type)}},vh=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let s=this.seq;for(let r=0,a=s.length;r!==a;++r){let o=s[r];o.setValue(e,t[o.id],n)}}},xh=/(\w+)(\])?(\[|\.)?/g;function Nd(i,e){i.seq.push(e),i.map[e.id]=e}function yy(i,e,t){let n=i.name,s=n.length;for(xh.lastIndex=0;;){let r=xh.exec(n),a=xh.lastIndex,o=r[1],l=r[2]==="]",c=r[3];if(l&&(o=o|0),c===void 0||c==="["&&a+2===s){Nd(t,c===void 0?new _h(o,i,e):new Mh(o,i,e));break}else{let d=t.map[o];d===void 0&&(d=new vh(o),Nd(t,d)),t=d}}}var Us=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let a=0;a<n;++a){let o=e.getActiveUniform(t,a),l=e.getUniformLocation(t,o.name);yy(o,l,this)}let s=[],r=[];for(let a of this.seq)a.type===e.SAMPLER_2D_SHADOW||a.type===e.SAMPLER_CUBE_SHADOW||a.type===e.SAMPLER_2D_ARRAY_SHADOW?s.push(a):r.push(a);s.length>0&&(this.seq=s.concat(r))}setValue(e,t,n,s){let r=this.map[t];r!==void 0&&r.setValue(e,n,s)}setOptional(e,t,n){let s=t[n];s!==void 0&&this.setValue(e,n,s)}static upload(e,t,n,s){for(let r=0,a=t.length;r!==a;++r){let o=t[r],l=n[o.id];l.needsUpdate!==!1&&o.setValue(e,l.value,s)}}static seqWithValue(e,t){let n=[];for(let s=0,r=e.length;s!==r;++s){let a=e[s];a.id in t&&n.push(a)}return n}};function Bd(i,e,t){let n=i.createShader(e);return i.shaderSource(n,t),i.compileShader(n),n}var _y=37297,My=0;function vy(i,e){let t=i.split(`
`),n=[],s=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let a=s;a<r;a++){let o=a+1;n.push(`${o===e?">":" "} ${o}: ${t[a]}`)}return n.join(`
`)}var Ud=new $e;function by(i){rt._getMatrix(Ud,rt.workingColorSpace,i);let e=`mat3( ${Ud.elements.map(t=>t.toFixed(4))} )`;switch(rt.getTransfer(i)){case vr:return[e,"LinearTransferOETF"];case ft:return[e,"sRGBTransferOETF"];default:return Oe("WebGLProgram: Unsupported color space: ",i),[e,"LinearTransferOETF"]}}function Od(i,e,t){let n=i.getShaderParameter(e,i.COMPILE_STATUS),r=(i.getShaderInfoLog(e)||"").trim();if(n&&r==="")return"";let a=/ERROR: 0:(\d+)/.exec(r);if(a){let o=parseInt(a[1]);return t.toUpperCase()+`

`+r+`

`+vy(i.getShaderSource(e),o)}else return r}function Sy(i,e){let t=by(e);return[`vec4 ${i}( vec4 value ) {`,`	return ${t[1]}( vec4( ${t[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var Ey={[Wc]:"Linear",[$c]:"Reinhard",[Xc]:"Cineon",[Wr]:"ACESFilmic",[Yc]:"AgX",[Zc]:"Neutral",[qc]:"Custom"};function Ty(i,e){let t=Ey[e];return t===void 0?(Oe("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+i+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+i+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}var Ml=new L;function wy(){rt.getLuminanceCoefficients(Ml);let i=Ml.x.toFixed(4),e=Ml.y.toFixed(4),t=Ml.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Ay(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Qr).join(`
`)}function Ry(i){let e=[];for(let t in i){let n=i[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function Cy(i,e){let t={},n=i.getProgramParameter(e,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(e,s),a=r.name,o=1;r.type===i.FLOAT_MAT2&&(o=2),r.type===i.FLOAT_MAT3&&(o=3),r.type===i.FLOAT_MAT4&&(o=4),t[a]={type:r.type,location:i.getAttribLocation(e,a),locationSize:o}}return t}function Qr(i){return i!==""}function Fd(i,e){let t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return i.replace(/NUM_SUN_LIGHTS/g,e.numSunLights).replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,e.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,e.numLightProbeGrids)}function kd(i,e){return i.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}var Py=/^[ \t]*#include +<([\w\d./]+)>/gm;function bh(i){return i.replace(Py,Iy)}function Iy(i,e){let t=Qe[e];if(t===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");return bh(t)}var Ly=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Hd(i){return i.replace(Ly,Dy)}function Dy(i,e,t,n){let s="";for(let r=parseInt(e);r<parseInt(t);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function zd(i){let e=`precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;return i.precision==="highp"?e+=`
#define HIGH_PRECISION`:i.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:i.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}var Ny={[Gr]:"SHADOWMAP_TYPE_PCF",[Ls]:"SHADOWMAP_TYPE_VSM"};function By(i){return Ny[i.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var Uy={[Ns]:"ENVMAP_MODE_REFRACTION"};function Oy(i){return i.envMap===!1?"ENVMAP_MODE_REFLECTION":Uy[i.envMapMode]||"ENVMAP_MODE_REFLECTION"}var Fy={[Io]:"ENVMAP_BLENDING_MULTIPLY",[rd]:"ENVMAP_BLENDING_MIX",[ad]:"ENVMAP_BLENDING_ADD"};function ky(i){return i.envMap===!1?"ENVMAP_BLENDING_NONE":Fy[i.combine]||"ENVMAP_BLENDING_NONE"}function Hy(i,e,t,n){let s=i.getContext(),r=t.defines,a=t.vertexShader,o=t.fragmentShader,l=By(t),c=t.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",h=Oy(t),d=ky(t),u=Ay(t),f=Ry(r),g=s.createProgram(),_,m,p=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(_=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f].filter(Qr).join(`
`),_.length>0&&(_+=`
`),m=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f].filter(Qr).join(`
`),m.length>0&&(m+=`
`)):(_=[zd(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+t.diffuseRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Qr).join(`
`),m=[zd(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,f,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+h:"",t.envMap?"#define "+d:"",t.envMapPMREM?"#define ENVMAP_MAX_LOD "+t.envMapMaxLod+".0":"",t.envMapPMREM?"#define ENVMAP_SIZE "+t.envMapSize+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.retroreflection?"#define USE_RETROREFLECTION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==Yn?"#define TONE_MAPPING":"",t.toneMapping!==Yn?Qe.tonemapping_pars_fragment:"",t.toneMapping!==Yn?Ty("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",Qe.colorspace_pars_fragment,Sy("linearToOutputTexel",t.outputColorSpace),wy(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(Qr).join(`
`)),a=bh(a),a=Fd(a,t),a=kd(a,t),o=bh(o),o=Fd(o,t),o=kd(o,t),a=Hd(a),o=Hd(o),t.isRawShaderMaterial!==!0&&(p=`#version 300 es
`,_=[u,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+_,m=["#define varying in",t.glslVersion===lh?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===lh?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+m);let y=p+_+a,E=p+m+o,b=Bd(s,s.VERTEX_SHADER,y),w=Bd(s,s.FRAGMENT_SHADER,E);s.attachShader(g,b),s.attachShader(g,w),t.index0AttributeName!==void 0?s.bindAttribLocation(g,0,t.index0AttributeName):t.hasPositionAttribute===!0&&s.bindAttribLocation(g,0,"position"),s.linkProgram(g);function T(C){if(i.debug.checkShaderErrors){let N=s.getProgramInfoLog(g)||"",U=s.getShaderInfoLog(b)||"",k=s.getShaderInfoLog(w)||"",A=N.trim(),H=U.trim(),X=k.trim(),W=!0,ne=!0;if(s.getProgramParameter(g,s.LINK_STATUS)===!1)if(W=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,g,b,w);else{let q=Od(s,b,"vertex"),Q=Od(s,w,"fragment");ze("WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(g,s.VALIDATE_STATUS)+`

Material Name: `+C.name+`
Material Type: `+C.type+`

Program Info Log: `+A+`
`+q+`
`+Q)}else A!==""?Oe("WebGLProgram: Program Info Log:",A):(H===""||X==="")&&(ne=!1);ne&&(C.diagnostics={runnable:W,programLog:A,vertexShader:{log:H,prefix:_},fragmentShader:{log:X,prefix:m}})}s.deleteShader(b),s.deleteShader(w),x=new Us(s,g),M=Cy(s,g)}let x;this.getUniforms=function(){return x===void 0&&T(this),x};let M;this.getAttributes=function(){return M===void 0&&T(this),M};let I=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return I===!1&&(I=s.getProgramParameter(g,_y)),I},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(g),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=My++,this.cacheKey=e,this.usedTimes=1,this.program=g,this.vertexShader=b,this.fragmentShader=w,this}var zy=0,Sh=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let s=this._getShaderCacheForMaterial(e);return s.has(t)===!1&&(s.add(t),t.usedTimes++),s.has(n)===!1&&(s.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new Eh(e),t.set(e,n)),n}},Eh=class{constructor(e){this.id=zy++,this.code=e,this.usedTimes=0}};function Gy(i){return i===Ii||i===Kr||i===Jr}function Vy(i,e,t,n,s,r){let a=new Ts,o=new Sh,l=new Set,c=[],h=new Map,d=n.logarithmicDepthBuffer,u={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function f(x){return l.add(x),x===0?"uv":`uv${x}`}function g(x,M,I,C,N,U){let k=C.fog,A=N.geometry,H=x.isMeshStandardMaterial||x.isMeshLambertMaterial||x.isMeshPhongMaterial?C.environment:null,X=x.isMeshStandardMaterial||x.isMeshLambertMaterial&&!x.envMap||x.isMeshPhongMaterial&&!x.envMap,W=e.get(x.envMap||H,X),ne=u[x.type],q=n.precision;x.precision!==null&&(q=n.getMaxPrecision(x.precision),q!==x.precision&&Oe("WebGLProgram.getParameters:",x.precision,"not supported, using",q,"instead."));let Q=A.morphAttributes.position||A.morphAttributes.normal||A.morphAttributes.color,te=Q!==void 0?Q.length:0,ve=0;A.morphAttributes.position!==void 0&&(ve=1),A.morphAttributes.normal!==void 0&&(ve=2),A.morphAttributes.color!==void 0&&(ve=3);let Ge,K,le,Se;if(ne){let ye=Kn[ne];Ge=ye.vertexShader,K=ye.fragmentShader}else{Ge=x.vertexShader,K=x.fragmentShader;let ye=o.getVertexShaderStage(x),pt=o.getFragmentShaderStage(x);o.update(x,ye,pt),le=ye.id,Se=pt.id}let Ie=i.getRenderTarget(),xe=i.state.buffers.depth.getReversed(),We=N.isInstancedMesh===!0,bt=N.isBatchedMesh===!0,Ne=!!x.map,lt=!!x.matcap,ht=!!W,Ze=ht&&W.isPMREMTexture===!0,It=!!x.aoMap,_t=!!x.lightMap,qt=!!x.bumpMap&&x.wireframe===!1,Fe=!!x.normalMap,et=!!x.displacementMap,nt=!!x.emissiveMap,Lt=!!x.metalnessMap,rn=!!x.roughnessMap,bn=x.anisotropy>0,O=x.clearcoat>0,Sn=x.diffuseRoughness>0,Tt=x.dispersion>0,wt=x.retroreflectivity>0,ge=x.iridescence>0,Bt=x.sheen>0,ke=x.transmission>0,Xe=bn&&!!x.anisotropyMap,R=O&&!!x.clearcoatMap,v=O&&!!x.clearcoatNormalMap,G=O&&!!x.clearcoatRoughnessMap,se=Sn&&!!x.diffuseRoughnessMap,ee=ge&&!!x.iridescenceMap,ce=ge&&!!x.iridescenceThicknessMap,pe=Bt&&!!x.sheenColorMap,Z=Bt&&!!x.sheenRoughnessMap,J=!!x.specularMap,ue=!!x.specularColorMap,D=!!x.specularIntensityMap,j=ke&&!!x.transmissionMap,Y=ke&&!!x.thicknessMap,de=!!x.gradientMap,oe=!!x.alphaMap,he=x.alphaTest>0,De=!!x.alphaHash,Je=!!x.extensions,ae=Yn;x.toneMapped&&(Ie===null||Ie.isXRRenderTarget===!0)&&(ae=i.toneMapping);let Be=Ze?W.isCompressedCubeTexture?W.image[0].mipmaps:W.mipmaps:null,Ke={shaderID:ne,shaderType:x.type,shaderName:x.name,vertexShader:Ge,fragmentShader:K,defines:x.defines,customVertexShaderID:le,customFragmentShaderID:Se,isRawShaderMaterial:x.isRawShaderMaterial===!0,glslVersion:x.glslVersion,precision:q,batching:bt,batchingColor:bt&&N._colorsTexture!==null,instancing:We,instancingColor:We&&N.instanceColor!==null,instancingMorph:We&&N.morphTexture!==null,outputColorSpace:Ie===null?i.outputColorSpace:Ie.isXRRenderTarget===!0?Ie.texture.colorSpace:rt.workingColorSpace,alphaToCoverage:!!x.alphaToCoverage,map:Ne,matcap:lt,envMap:ht,envMapMode:ht&&W.mapping,envMapPMREM:Ze,envMapMaxLod:Ze?Be.length-1:null,envMapSize:Ze?Be[0].width:null,aoMap:It,lightMap:_t,bumpMap:qt,normalMap:Fe,displacementMap:et,emissiveMap:nt,normalMapObjectSpace:Fe&&x.normalMapType===cd,normalMapTangentSpace:Fe&&x.normalMapType===xl,packedNormalMap:Fe&&x.normalMapType===xl&&Gy(x.normalMap.format),metalnessMap:Lt,roughnessMap:rn,anisotropy:bn,anisotropyMap:Xe,clearcoat:O,clearcoatMap:R,clearcoatNormalMap:v,clearcoatRoughnessMap:G,diffuseRoughness:Sn,diffuseRoughnessMap:se,dispersion:Tt,retroreflection:wt,iridescence:ge,iridescenceMap:ee,iridescenceThicknessMap:ce,sheen:Bt,sheenColorMap:pe,sheenRoughnessMap:Z,specularMap:J,specularColorMap:ue,specularIntensityMap:D,transmission:ke,transmissionMap:j,thicknessMap:Y,gradientMap:de,opaque:x.transparent===!1&&x.blending===Ds&&x.alphaToCoverage===!1,alphaMap:oe,alphaTest:he,alphaHash:De,combine:x.combine,mapUv:Ne&&f(x.map.channel),aoMapUv:It&&f(x.aoMap.channel),lightMapUv:_t&&f(x.lightMap.channel),bumpMapUv:qt&&f(x.bumpMap.channel),normalMapUv:Fe&&f(x.normalMap.channel),displacementMapUv:et&&f(x.displacementMap.channel),emissiveMapUv:nt&&f(x.emissiveMap.channel),metalnessMapUv:Lt&&f(x.metalnessMap.channel),roughnessMapUv:rn&&f(x.roughnessMap.channel),anisotropyMapUv:Xe&&f(x.anisotropyMap.channel),clearcoatMapUv:R&&f(x.clearcoatMap.channel),clearcoatNormalMapUv:v&&f(x.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:G&&f(x.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:se&&f(x.diffuseRoughnessMap.channel),iridescenceMapUv:ee&&f(x.iridescenceMap.channel),iridescenceThicknessMapUv:ce&&f(x.iridescenceThicknessMap.channel),sheenColorMapUv:pe&&f(x.sheenColorMap.channel),sheenRoughnessMapUv:Z&&f(x.sheenRoughnessMap.channel),specularMapUv:J&&f(x.specularMap.channel),specularColorMapUv:ue&&f(x.specularColorMap.channel),specularIntensityMapUv:D&&f(x.specularIntensityMap.channel),transmissionMapUv:j&&f(x.transmissionMap.channel),thicknessMapUv:Y&&f(x.thicknessMap.channel),alphaMapUv:oe&&f(x.alphaMap.channel),vertexTangents:!!A.attributes.tangent&&(Fe||bn),vertexNormals:!!A.attributes.normal,vertexColors:x.vertexColors,vertexAlphas:x.vertexColors===!0&&!!A.attributes.color&&A.attributes.color.itemSize===4,pointsUvs:N.isPoints===!0&&!!A.attributes.uv&&(Ne||oe),fog:!!k,useFog:x.fog===!0,fogExp2:!!k&&k.isFogExp2,flatShading:x.wireframe===!1&&(x.flatShading===!0||A.attributes.normal===void 0&&Fe===!1&&(x.isMeshLambertMaterial||x.isMeshPhongMaterial||x.isMeshStandardMaterial||x.isMeshPhysicalMaterial)),sizeAttenuation:x.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:xe,skinning:N.isSkinnedMesh===!0,hasPositionAttribute:A.attributes.position!==void 0,morphTargets:A.morphAttributes.position!==void 0,morphNormals:A.morphAttributes.normal!==void 0,morphColors:A.morphAttributes.color!==void 0,morphTargetsCount:te,morphTextureStride:ve,numSunLights:M.sun.length,numDirLights:M.directional.length,numPointLights:M.point.length,numSpotLights:M.spot.length,numSpotLightMaps:M.spotLightMap.length,numRectAreaLights:M.rectArea.length,numHemiLights:M.hemi.length,numSunLightShadows:M.sunShadowMap.length,numDirLightShadows:M.directionalShadowMap.length,numPointLightShadows:M.pointShadowMap.length,numSpotLightShadows:M.spotShadowMap.length,numSpotLightShadowsWithMaps:M.numSpotLightShadowsWithMaps,numLightProbes:M.numLightProbes,numLightProbeGrids:U.filter(ye=>ye.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:x.dithering,shadowMapEnabled:i.shadowMap.enabled&&I.length>0,shadowMapType:i.shadowMap.type,toneMapping:ae,decodeVideoTexture:Ne&&x.map.isVideoTexture===!0&&rt.getTransfer(x.map.colorSpace)===ft,decodeVideoTextureEmissive:nt&&x.emissiveMap.isVideoTexture===!0&&rt.getTransfer(x.emissiveMap.colorSpace)===ft,premultipliedAlpha:x.premultipliedAlpha,doubleSided:x.side===$t,flipSided:x.side===un,useDepthPacking:x.depthPacking>=0,depthPacking:x.depthPacking||0,index0AttributeName:x.index0AttributeName,extensionClipCullDistance:Je&&x.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Je&&x.extensions.multiDraw===!0||bt)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:x.customProgramCacheKey()};return Ke.vertexUv1s=l.has(1),Ke.vertexUv2s=l.has(2),Ke.vertexUv3s=l.has(3),l.clear(),Ke}function _(x){let M=[];if(x.shaderID?M.push(x.shaderID):(M.push(x.customVertexShaderID),M.push(x.customFragmentShaderID)),x.defines!==void 0)for(let I in x.defines)M.push(I),M.push(x.defines[I]);return x.isRawShaderMaterial===!1&&(m(M,x),p(M,x),M.push(i.outputColorSpace)),M.push(x.customProgramCacheKey),M.join()}function m(x,M){x.push(M.precision),x.push(M.outputColorSpace),x.push(M.envMapMode),x.push(M.envMapPMREM),x.push(M.envMapMaxLod),x.push(M.envMapSize),x.push(M.mapUv),x.push(M.alphaMapUv),x.push(M.lightMapUv),x.push(M.aoMapUv),x.push(M.bumpMapUv),x.push(M.normalMapUv),x.push(M.displacementMapUv),x.push(M.emissiveMapUv),x.push(M.metalnessMapUv),x.push(M.roughnessMapUv),x.push(M.anisotropyMapUv),x.push(M.clearcoatMapUv),x.push(M.clearcoatNormalMapUv),x.push(M.clearcoatRoughnessMapUv),x.push(M.diffuseRoughnessMapUv),x.push(M.iridescenceMapUv),x.push(M.iridescenceThicknessMapUv),x.push(M.sheenColorMapUv),x.push(M.sheenRoughnessMapUv),x.push(M.specularMapUv),x.push(M.specularColorMapUv),x.push(M.specularIntensityMapUv),x.push(M.transmissionMapUv),x.push(M.thicknessMapUv),x.push(M.combine),x.push(M.fogExp2),x.push(M.sizeAttenuation),x.push(M.morphTargetsCount),x.push(M.numSunLights),x.push(M.numDirLights),x.push(M.numPointLights),x.push(M.numSpotLights),x.push(M.numSpotLightMaps),x.push(M.numHemiLights),x.push(M.numRectAreaLights),x.push(M.numSunLightShadows),x.push(M.numDirLightShadows),x.push(M.numPointLightShadows),x.push(M.numSpotLightShadows),x.push(M.numSpotLightShadowsWithMaps),x.push(M.numLightProbes),x.push(M.numLightProbeGrids),x.push(M.shadowMapType),x.push(M.toneMapping),x.push(M.numClippingPlanes),x.push(M.numClipIntersection),x.push(M.depthPacking)}function p(x,M){a.disableAll(),M.instancing&&a.enable(0),M.instancingColor&&a.enable(1),M.instancingMorph&&a.enable(2),M.matcap&&a.enable(3),M.envMap&&a.enable(4),M.normalMapObjectSpace&&a.enable(5),M.normalMapTangentSpace&&a.enable(6),M.clearcoat&&a.enable(7),M.iridescence&&a.enable(8),M.alphaTest&&a.enable(9),M.vertexColors&&a.enable(10),M.vertexAlphas&&a.enable(11),M.vertexUv1s&&a.enable(12),M.vertexUv2s&&a.enable(13),M.vertexUv3s&&a.enable(14),M.vertexTangents&&a.enable(15),M.anisotropy&&a.enable(16),M.alphaHash&&a.enable(17),M.batching&&a.enable(18),M.dispersion&&a.enable(19),M.retroreflection&&a.enable(24),M.diffuseRoughness&&a.enable(25),M.batchingColor&&a.enable(20),M.gradientMap&&a.enable(21),M.packedNormalMap&&a.enable(22),M.vertexNormals&&a.enable(23),x.push(a.mask),a.disableAll(),M.fog&&a.enable(0),M.useFog&&a.enable(1),M.flatShading&&a.enable(2),M.logarithmicDepthBuffer&&a.enable(3),M.reversedDepthBuffer&&a.enable(4),M.skinning&&a.enable(5),M.morphTargets&&a.enable(6),M.morphNormals&&a.enable(7),M.morphColors&&a.enable(8),M.premultipliedAlpha&&a.enable(9),M.shadowMapEnabled&&a.enable(10),M.doubleSided&&a.enable(11),M.flipSided&&a.enable(12),M.useDepthPacking&&a.enable(13),M.dithering&&a.enable(14),M.transmission&&a.enable(15),M.sheen&&a.enable(16),M.opaque&&a.enable(17),M.pointsUvs&&a.enable(18),M.decodeVideoTexture&&a.enable(19),M.decodeVideoTextureEmissive&&a.enable(20),M.alphaToCoverage&&a.enable(21),M.numLightProbeGrids>0&&a.enable(22),M.hasPositionAttribute&&a.enable(23),x.push(a.mask)}function y(x){let M=u[x.type],I;if(M){let C=Kn[M];I=bd.clone(C.uniforms)}else I=x.uniforms;return I}function E(x,M){let I=h.get(M);return I!==void 0?++I.usedTimes:(I=new Hy(i,M,x,s),c.push(I),h.set(M,I)),I}function b(x){if(--x.usedTimes===0){let M=c.indexOf(x);c[M]=c[c.length-1],c.pop(),h.delete(x.cacheKey),x.destroy()}}function w(x){o.remove(x)}function T(){o.dispose()}return{getParameters:g,getProgramCacheKey:_,getUniforms:y,acquireProgram:E,releaseProgram:b,releaseShaderCache:w,programs:c,dispose:T}}function Wy(){let i=new WeakMap;function e(a){return i.has(a)}function t(a){let o=i.get(a);return o===void 0&&(o={},i.set(a,o)),o}function n(a){i.delete(a)}function s(a,o,l){i.get(a)[o]=l}function r(){i=new WeakMap}return{has:e,get:t,remove:n,update:s,dispose:r}}function $y(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.material.id!==e.material.id?i.material.id-e.material.id:i.materialVariant!==e.materialVariant?i.materialVariant-e.materialVariant:i.z!==e.z?i.z-e.z:i.id-e.id}function Gd(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.z!==e.z?e.z-i.z:i.id-e.id}function Vd(){let i=[],e=0,t=[],n=[],s=[];function r(){e=0,t.length=0,n.length=0,s.length=0}function a(u){let f=0;return u.isInstancedMesh&&(f+=2),u.isSkinnedMesh&&(f+=1),f}function o(u,f,g,_,m,p){let y=i[e];return y===void 0?(y={id:u.id,object:u,geometry:f,material:g,materialVariant:a(u),groupOrder:_,renderOrder:u.renderOrder,z:m,group:p},i[e]=y):(y.id=u.id,y.object=u,y.geometry=f,y.material=g,y.materialVariant=a(u),y.groupOrder=_,y.renderOrder=u.renderOrder,y.z=m,y.group=p),e++,y}function l(u,f,g,_,m,p,y){y.reversedDepth===!0&&(m=-m);let E=o(u,f,g,_,m,p);g.transmission>0?n.push(E):g.transparent===!0?s.push(E):t.push(E)}function c(u,f,g,_,m,p){let y=o(u,f,g,_,m,p);g.transmission>0?n.unshift(y):g.transparent===!0?s.unshift(y):t.unshift(y)}function h(u,f){t.length>1&&t.sort(u||$y),n.length>1&&n.sort(f||Gd),s.length>1&&s.sort(f||Gd)}function d(){for(let u=e,f=i.length;u<f;u++){let g=i[u];if(g.id===null)break;g.id=null,g.object=null,g.geometry=null,g.material=null,g.group=null}}return{opaque:t,transmissive:n,transparent:s,init:r,push:l,unshift:c,finish:d,sort:h}}function Xy(){let i=new WeakMap;function e(n,s){let r=i.get(n),a;return r===void 0?(a=new Vd,i.set(n,[a])):s>=r.length?(a=new Vd,r.push(a)):a=r[s],a}function t(){i=new WeakMap}return{get:e,dispose:t}}function qy(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={direction:new L,color:new Ve};break;case"SpotLight":t={position:new L,direction:new L,color:new Ve,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new L,color:new Ve,distance:0,decay:0};break;case"HemisphereLight":t={direction:new L,skyColor:new Ve,groundColor:new Ve};break;case"RectAreaLight":t={color:new Ve,position:new L,halfWidth:new L,halfHeight:new L};break}return i[e.id]=t,t}}}function Yy(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new He};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new He};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new He,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[e.id]=t,t}}}var Zy=0;function Ky(i,e){return(e.castShadow?2:0)-(i.castShadow?2:0)+(e.map?1:0)-(i.map?1:0)}function Jy(i){let e=new qy,t=Yy(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new L);let s=new L,r=new yt,a=new yt;function o(c){let h=0,d=0,u=0;for(let U=0;U<9;U++)n.probe[U].set(0,0,0);let f=0,g=0,_=0,m=0,p=0,y=0,E=0,b=0,w=0,T=0,x=0,M=0,I=0,C=0;c.sort(Ky);for(let U=0,k=c.length;U<k;U++){let A=c[U],H=A.color,X=A.intensity,W=A.distance,ne=null;if(A.shadow&&A.shadow.map&&(A.shadow.map.texture.format===Ii?ne=A.shadow.map.texture:ne=A.shadow.map.depthTexture||A.shadow.map.texture),A.isAmbientLight)h+=H.r*X,d+=H.g*X,u+=H.b*X;else if(A.isLightProbe){for(let q=0;q<9;q++)n.probe[q].addScaledVector(A.sh.coefficients[q],X);C++}else if(A.isSunLight){let q=e.get(A);if(q.color.copy(A.color).multiplyScalar(A.intensity),A.castShadow){let Q=A.shadow,te=t.get(A);te.shadowIntensity=Q.intensity,te.shadowBias=Q.bias,te.shadowNormalBias=Q.normalBias,te.shadowRadius=Q.radius,te.shadowMapSize.copy(Q.mapSize).multiply(Q.getFrameExtents()),n.sunShadow[g]=te,n.sunShadowMap[g]=ne;let ve=Q.getViewportCount();for(let Ge=0;Ge<ve;Ge++)n.sunShadowMatrix[_+Ge]=Q.getMatrix(Ge),n.sunShadowCascade[_+Ge]=Q._cascadeData[Ge];_+=ve,g++}n.sun[f]=q,f++}else if(A.isDirectionalLight){let q=e.get(A);if(q.color.copy(A.color).multiplyScalar(A.intensity),A.castShadow){let Q=A.shadow,te=t.get(A);te.shadowIntensity=Q.intensity,te.shadowBias=Q.bias,te.shadowNormalBias=Q.normalBias,te.shadowRadius=Q.radius,te.shadowMapSize=Q.mapSize,n.directionalShadow[m]=te,n.directionalShadowMap[m]=ne,n.directionalShadowMatrix[m]=A.shadow.matrix,w++}n.directional[m]=q,m++}else if(A.isSpotLight){let q=e.get(A);q.position.setFromMatrixPosition(A.matrixWorld),q.color.copy(H).multiplyScalar(X),q.distance=W,q.coneCos=Math.cos(A.angle),q.penumbraCos=Math.cos(A.angle*(1-A.penumbra)),q.decay=A.decay,n.spot[y]=q;let Q=A.shadow;if(A.map&&(n.spotLightMap[M]=A.map,M++,Q.updateMatrices(A),A.castShadow&&I++),n.spotLightMatrix[y]=Q.matrix,A.castShadow){let te=t.get(A);te.shadowIntensity=Q.intensity,te.shadowBias=Q.bias,te.shadowNormalBias=Q.normalBias,te.shadowRadius=Q.radius,te.shadowMapSize=Q.mapSize,n.spotShadow[y]=te,n.spotShadowMap[y]=ne,x++}y++}else if(A.isRectAreaLight){let q=e.get(A);q.color.copy(H).multiplyScalar(X),q.halfWidth.set(A.width*.5,0,0),q.halfHeight.set(0,A.height*.5,0),n.rectArea[E]=q,E++}else if(A.isPointLight){let q=e.get(A);if(q.color.copy(A.color).multiplyScalar(A.intensity),q.distance=A.distance,q.decay=A.decay,A.castShadow){let Q=A.shadow,te=t.get(A);te.shadowIntensity=Q.intensity,te.shadowBias=Q.bias,te.shadowNormalBias=Q.normalBias,te.shadowRadius=Q.radius,te.shadowMapSize=Q.mapSize,te.shadowCameraNear=Q.camera.near,te.shadowCameraFar=Q.camera.far,n.pointShadow[p]=te,n.pointShadowMap[p]=ne,n.pointShadowMatrix[p]=A.shadow.matrix,T++}n.point[p]=q,p++}else if(A.isHemisphereLight){let q=e.get(A);q.skyColor.copy(A.color).multiplyScalar(X),q.groundColor.copy(A.groundColor).multiplyScalar(X),n.hemi[b]=q,b++}}E>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=_e.LTC_FLOAT_1,n.rectAreaLTC2=_e.LTC_FLOAT_2):(n.rectAreaLTC1=_e.LTC_HALF_1,n.rectAreaLTC2=_e.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=d,n.ambient[2]=u;let N=n.hash;(N.sunLength!==f||N.directionalLength!==m||N.pointLength!==p||N.spotLength!==y||N.rectAreaLength!==E||N.hemiLength!==b||N.numSunShadows!==g||N.numDirectionalShadows!==w||N.numPointShadows!==T||N.numSpotShadows!==x||N.numSpotMaps!==M||N.numLightProbes!==C)&&(n.sun.length=f,n.directional.length=m,n.spot.length=y,n.rectArea.length=E,n.point.length=p,n.hemi.length=b,n.sunShadow.length=g,n.sunShadowMap.length=g,n.sunShadowMatrix.length=_,n.sunShadowCascade.length=_,n.directionalShadow.length=w,n.directionalShadowMap.length=w,n.directionalShadowMatrix.length=w,n.pointShadow.length=T,n.pointShadowMap.length=T,n.pointShadowMatrix.length=T,n.spotShadow.length=x,n.spotShadowMap.length=x,n.spotLightMatrix.length=x+M-I,n.spotLightMap.length=M,n.numSpotLightShadowsWithMaps=I,n.numLightProbes=C,N.sunLength=f,N.directionalLength=m,N.pointLength=p,N.spotLength=y,N.rectAreaLength=E,N.hemiLength=b,N.numSunShadows=g,N.numDirectionalShadows=w,N.numPointShadows=T,N.numSpotShadows=x,N.numSpotMaps=M,N.numLightProbes=C,n.version=Zy++)}function l(c,h){let d=0,u=0,f=0,g=0,_=0,m=0,p=h.matrixWorldInverse;for(let y=0,E=c.length;y<E;y++){let b=c[y];if(b.isSunLight){let w=n.sun[d];w.direction.setFromMatrixPosition(b.matrixWorld),w.direction.transformDirection(p),d++}else if(b.isDirectionalLight){let w=n.directional[u];w.direction.setFromMatrixPosition(b.matrixWorld),s.setFromMatrixPosition(b.target.matrixWorld),w.direction.sub(s),w.direction.transformDirection(p),u++}else if(b.isSpotLight){let w=n.spot[g];w.position.setFromMatrixPosition(b.matrixWorld),w.position.applyMatrix4(p),w.direction.setFromMatrixPosition(b.matrixWorld),s.setFromMatrixPosition(b.target.matrixWorld),w.direction.sub(s),w.direction.transformDirection(p),g++}else if(b.isRectAreaLight){let w=n.rectArea[_];w.position.setFromMatrixPosition(b.matrixWorld),w.position.applyMatrix4(p),a.identity(),r.copy(b.matrixWorld),r.premultiply(p),a.extractRotation(r),w.halfWidth.set(b.width*.5,0,0),w.halfHeight.set(0,b.height*.5,0),w.halfWidth.applyMatrix4(a),w.halfHeight.applyMatrix4(a),_++}else if(b.isPointLight){let w=n.point[f];w.position.setFromMatrixPosition(b.matrixWorld),w.position.applyMatrix4(p),f++}else if(b.isHemisphereLight){let w=n.hemi[m];w.direction.setFromMatrixPosition(b.matrixWorld),w.direction.transformDirection(p),m++}}}return{setup:o,setupView:l,state:n}}function Wd(i){let e=new Jy(i),t=[],n=[],s=[];function r(d){h.camera=d,t.length=0,n.length=0,s.length=0}function a(d){d.isLightProbeGrid?s.push(d):t.push(d)}function o(d){n.push(d)}function l(){e.setup(t),s.sort((d,u)=>d.priority-u.priority||d.id-u.id)}function c(d){e.setupView(t,d)}let h={lightsArray:t,shadowsArray:n,lightProbeGridArray:s,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:h,setupLights:l,setupLightsView:c,pushLight:a,pushShadow:o}}function jy(i){let e=new WeakMap;function t(s,r=0){let a=e.get(s),o;return a===void 0?(o=new Wd(i),e.set(s,[o])):r>=a.length?(o=new Wd(i),a.push(o)):o=a[r],o}function n(){e=new WeakMap}return{get:t,dispose:n}}var Qy=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,e_=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,t_=[new L(1,0,0),new L(-1,0,0),new L(0,1,0),new L(0,-1,0),new L(0,0,1),new L(0,0,-1)],n_=[new L(0,-1,0),new L(0,-1,0),new L(0,0,1),new L(0,0,-1),new L(0,-1,0),new L(0,-1,0)],$d=new yt,jr=new L,yh=new L;function i_(i,e,t){let n=new wi,s=new He,r=new He,a=new At,o=new go,l=new xo,c={},h=t.maxTextureSize,d={[Pi]:un,[un]:Pi,[$t]:$t},u=new qn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new He},radius:{value:4}},vertexShader:Qy,fragmentShader:e_}),f=u.clone();f.defines.HORIZONTAL_PASS=1;let g=new Wt;g.setAttribute("position",new Ln(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let _=new F(g,u),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Gr;let p=this.type;this.render=function(T,x,M){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||T.length===0)return;this.type===Po&&(Oe("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=Gr);let I=i.getRenderTarget(),C=i.getActiveCubeFace(),N=i.getActiveMipmapLevel(),U=i.state;U.setBlending(Ki),U.buffers.depth.getReversed()===!0?U.buffers.color.setClear(0,0,0,0):U.buffers.color.setClear(1,1,1,1),U.buffers.depth.setTest(!0),U.setScissorTest(!1);let k=p!==this.type;k&&x.traverse(function(A){A.material&&(Array.isArray(A.material)?A.material.forEach(H=>H.needsUpdate=!0):A.material.needsUpdate=!0)});for(let A=0,H=T.length;A<H;A++){let X=T[A],W=X.shadow;if(W===void 0){Oe("WebGLShadowMap:",X,"has no shadow.");continue}if(W.autoUpdate===!1&&W.needsUpdate===!1)continue;s.copy(W.mapSize);let ne=W.getFrameExtents();s.multiply(ne),r.copy(W.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/ne.x),s.x=r.x*ne.x,W.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/ne.y),s.y=r.y*ne.y,W.mapSize.y=r.y));let q=i.state.buffers.depth.getReversed();if(W.camera._reversedDepth=q,W.map===null||k===!0){if(W.map!==null&&(W.map.depthTexture!==null&&(W.map.depthTexture.dispose(),W.map.depthTexture=null),W.map.dispose()),this.type===Ls){if(X.isPointLight){Oe("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}W.map=new Mn(s.x,s.y,{format:Ii,type:On,minFilter:cn,magFilter:cn,generateMipmaps:!1}),W.map.texture.name=X.name+".shadowMap",W.map.depthTexture=new li(s.x,s.y,Un),W.map.depthTexture.name=X.name+".shadowMapDepth",W.map.depthTexture.format=ai,W.map.depthTexture.compareFunction=null,W.map.depthTexture.minFilter=Gt,W.map.depthTexture.magFilter=Gt}else X.isPointLight?(W.map=new ea(s.x),W.map.depthTexture=new Lr(s.x,Bn)):(W.map=new Mn(s.x,s.y),W.map.depthTexture=new li(s.x,s.y,Bn)),W.map.depthTexture.name=X.name+".shadowMap",W.map.depthTexture.format=ai,this.type===Gr?(W.map.depthTexture.compareFunction=q?rh:sh,W.map.depthTexture.minFilter=cn,W.map.depthTexture.magFilter=cn):(W.map.depthTexture.compareFunction=null,W.map.depthTexture.minFilter=Gt,W.map.depthTexture.magFilter=Gt);W.camera.updateProjectionMatrix()}W.map.isWebGLCubeRenderTarget!==!0&&(W.map.width!==s.x||W.map.height!==s.y)&&W.map.setSize(s.x,s.y);let Q=W.map.isWebGLCubeRenderTarget?6:W.getViewportCount();X.isPointLight!==!0&&W.updateMatrices(X,M);let te=(W.camera.layers.mask&4294967294)!==0?W.camera.layers:M.layers;for(let ve=0;ve<Q;ve++){let Ge=W.getCamera(ve);if(X.isPointLight){let K=W.camera,le=W.matrix,Se=X.distance||K.far;Se!==K.far&&(K.far=Se,K.updateProjectionMatrix()),jr.setFromMatrixPosition(X.matrixWorld),K.position.copy(jr),yh.copy(K.position),yh.add(t_[ve]),K.up.copy(n_[ve]),K.lookAt(yh),K.updateMatrixWorld(),le.makeTranslation(-jr.x,-jr.y,-jr.z),$d.multiplyMatrices(K.projectionMatrix,K.matrixWorldInverse),W._frustum.setFromProjectionMatrix($d,K.coordinateSystem,K.reversedDepth)}if(W.map.isWebGLCubeRenderTarget)i.setRenderTarget(W.map,ve),i.clear();else{ve===0&&(i.setRenderTarget(W.map),i.clear());let K=W.getViewport(ve);a.set(r.x*K.x,r.y*K.y,r.x*K.z,r.y*K.w),U.viewport(a)}n=W.getFrustum(ve),b(x,M,Ge,X,te,this.type)}W.isPointLightShadow!==!0&&this.type===Ls&&y(W,M),W.needsUpdate=!1}p=this.type,m.needsUpdate=!1,i.setRenderTarget(I,C,N)};function y(T,x){let M=e.update(_);u.defines.VSM_SAMPLES!==T.blurSamples&&(u.defines.VSM_SAMPLES=T.blurSamples,f.defines.VSM_SAMPLES=T.blurSamples,u.needsUpdate=!0,f.needsUpdate=!0),T.mapPass===null?T.mapPass=new Mn(s.x,s.y,{format:Ii,type:On}):(T.mapPass.width!==T.map.width||T.mapPass.height!==T.map.height)&&T.mapPass.setSize(T.map.width,T.map.height),u.uniforms.shadow_pass.value=T.map.depthTexture,u.uniforms.resolution.value.set(T.map.width,T.map.height),u.uniforms.radius.value=T.radius,i.setRenderTarget(T.mapPass),i.clear(),i.renderBufferDirect(x,null,M,u,_,null),f.uniforms.shadow_pass.value=T.mapPass.texture,f.uniforms.resolution.value.set(T.map.width,T.map.height),f.uniforms.radius.value=T.radius,i.setRenderTarget(T.map),i.clear(),i.renderBufferDirect(x,null,M,f,_,null)}function E(T,x,M,I){let C=null,N=M.isPointLight===!0?T.customDistanceMaterial:T.customDepthMaterial;if(N!==void 0)C=N;else if(C=M.isPointLight===!0?l:o,i.localClippingEnabled&&x.clipShadows===!0&&Array.isArray(x.clippingPlanes)&&x.clippingPlanes.length!==0||x.displacementMap&&x.displacementScale!==0||x.alphaMap&&x.alphaTest>0||x.map&&x.alphaTest>0||x.alphaToCoverage===!0){let U=C.uuid,k=x.uuid,A=c[U];A===void 0&&(A={},c[U]=A);let H=A[k];H===void 0&&(H=C.clone(),A[k]=H,x.addEventListener("dispose",w)),C=H}if(C.visible=x.visible,C.wireframe=x.wireframe,I===Ls?C.side=x.shadowSide!==null?x.shadowSide:x.side:C.side=x.shadowSide!==null?x.shadowSide:d[x.side],C.alphaMap=x.alphaMap,C.alphaTest=x.alphaToCoverage===!0?.5:x.alphaTest,C.map=x.map,C.clipShadows=x.clipShadows,C.clippingPlanes=x.clippingPlanes,C.clipIntersection=x.clipIntersection,C.displacementMap=x.displacementMap,C.displacementScale=x.displacementScale,C.displacementBias=x.displacementBias,C.wireframeLinewidth=x.wireframeLinewidth,C.linewidth=x.linewidth,M.isPointLight===!0&&C.isMeshDistanceMaterial===!0){let U=i.properties.get(C);U.light=M}return C}function b(T,x,M,I,C,N){if(T.visible===!1)return;if(T.layers.test(C)&&(T.isMesh||T.isLine||T.isPoints)&&(T.castShadow||T.receiveShadow&&N===Ls)&&(!T.frustumCulled||T.intersectsFrustum(n))){T.modelViewMatrix.multiplyMatrices(M.matrixWorldInverse,T.matrixWorld);let A=e.update(T),H=T.material;if(Array.isArray(H)){let X=A.groups;for(let W=0,ne=X.length;W<ne;W++){let q=X[W],Q=H[q.materialIndex];if(Q&&Q.visible){let te=E(T,Q,I,N);T.onBeforeShadow(i,T,x,M,A,te,q),i.renderBufferDirect(M,null,A,te,T,q),T.onAfterShadow(i,T,x,M,A,te,q)}}}else if(H.visible){let X=E(T,H,I,N);T.onBeforeShadow(i,T,x,M,A,X,null),i.renderBufferDirect(M,null,A,X,T,null),T.onAfterShadow(i,T,x,M,A,X,null)}}let k=T.children;for(let A=0,H=k.length;A<H;A++)b(k[A],x,M,I,C,N)}function w(T){T.target.removeEventListener("dispose",w);for(let M in c){let I=c[M],C=T.target.uuid;C in I&&(I[C].dispose(),delete I[C])}}}function s_(i,e){function t(){let D=!1,j=new At,Y=null,de=new At(0,0,0,0);return{setMask:function(oe){Y!==oe&&!D&&(i.colorMask(oe,oe,oe,oe),Y=oe)},setLocked:function(oe){D=oe},setClear:function(oe,he,De,Je,ae){ae===!0&&(oe*=Je,he*=Je,De*=Je),j.set(oe,he,De,Je),de.equals(j)===!1&&(i.clearColor(oe,he,De,Je),de.copy(j))},reset:function(){D=!1,Y=null,de.set(-1,0,0,0)}}}function n(){let D=!1,j=!1,Y=null,de=null,oe=null;return{setReversed:function(he){if(j!==he){let De=e.get("EXT_clip_control");he?De.clipControlEXT(De.LOWER_LEFT_EXT,De.ZERO_TO_ONE_EXT):De.clipControlEXT(De.LOWER_LEFT_EXT,De.NEGATIVE_ONE_TO_ONE_EXT),j=he;let Je=oe;oe=null,this.setClear(Je)}},getReversed:function(){return j},setTest:function(he){he?xe(i.DEPTH_TEST):We(i.DEPTH_TEST)},setMask:function(he){Y!==he&&!D&&(i.depthMask(he),Y=he)},setFunc:function(he){if(j&&(he=_d[he]),de!==he){switch(he){case Ka:i.depthFunc(i.NEVER);break;case Ja:i.depthFunc(i.ALWAYS);break;case ja:i.depthFunc(i.LESS);break;case vs:i.depthFunc(i.LEQUAL);break;case Qa:i.depthFunc(i.EQUAL);break;case eo:i.depthFunc(i.GEQUAL);break;case to:i.depthFunc(i.GREATER);break;case no:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}de=he}},setLocked:function(he){D=he},setClear:function(he){oe!==he&&(oe=he,j&&(he=1-he),i.clearDepth(he))},reset:function(){D=!1,Y=null,de=null,oe=null,j=!1}}}function s(){let D=!1,j=null,Y=null,de=null,oe=null,he=null,De=null,Je=null,ae=null;return{setTest:function(Be){D||(Be?xe(i.STENCIL_TEST):We(i.STENCIL_TEST))},setMask:function(Be){j!==Be&&!D&&(i.stencilMask(Be),j=Be)},setFunc:function(Be,Ke,ye){(Y!==Be||de!==Ke||oe!==ye)&&(i.stencilFunc(Be,Ke,ye),Y=Be,de=Ke,oe=ye)},setOp:function(Be,Ke,ye){(he!==Be||De!==Ke||Je!==ye)&&(i.stencilOp(Be,Ke,ye),he=Be,De=Ke,Je=ye)},setLocked:function(Be){D=Be},setClear:function(Be){ae!==Be&&(i.clearStencil(Be),ae=Be)},reset:function(){D=!1,j=null,Y=null,de=null,oe=null,he=null,De=null,Je=null,ae=null}}}let r=new t,a=new n,o=new s,l={},c=new WeakMap,h={},d={},u={},f=new WeakMap,g=[],_=null,m=!1,p=null,y=null,E=null,b=null,w=null,T=null,x=null,M=new Ve(0,0,0),I=0,C=!1,N=null,U=null,k=null,A=null,H=null,X=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),W=!1,ne=0,q=i.getParameter(i.VERSION);q.indexOf("WebGL")!==-1?(ne=parseFloat(/^WebGL (\d)/.exec(q)[1]),W=ne>=1):q.indexOf("OpenGL ES")!==-1&&(ne=parseFloat(/^OpenGL ES (\d)/.exec(q)[1]),W=ne>=2);let Q=null,te={},ve=i.getParameter(i.SCISSOR_BOX),Ge=i.getParameter(i.VIEWPORT),K=new At().fromArray(ve),le=new At().fromArray(Ge);function Se(D,j,Y,de){let oe=new Uint8Array(4),he=i.createTexture();i.bindTexture(D,he),i.texParameteri(D,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(D,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let De=0;De<Y;De++)D===i.TEXTURE_3D||D===i.TEXTURE_2D_ARRAY?i.texImage3D(j,0,i.RGBA,1,1,de,0,i.RGBA,i.UNSIGNED_BYTE,oe):i.texImage2D(j+De,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,oe);return he}let Ie={};Ie[i.TEXTURE_2D]=Se(i.TEXTURE_2D,i.TEXTURE_2D,1),Ie[i.TEXTURE_CUBE_MAP]=Se(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),Ie[i.TEXTURE_2D_ARRAY]=Se(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),Ie[i.TEXTURE_3D]=Se(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),xe(i.DEPTH_TEST),a.setFunc(vs),qt(!1),Fe(kc),xe(i.CULL_FACE),It(Ki);function xe(D){h[D]!==!0&&(i.enable(D),h[D]=!0)}function We(D){h[D]!==!1&&(i.disable(D),h[D]=!1)}function bt(D,j){return u[D]!==j?(i.bindFramebuffer(D,j),u[D]=j,D===i.DRAW_FRAMEBUFFER&&(u[i.FRAMEBUFFER]=j),D===i.FRAMEBUFFER&&(u[i.DRAW_FRAMEBUFFER]=j),!0):!1}function Ne(D,j){let Y=g,de=!1;if(D){Y=f.get(j),Y===void 0&&(Y=[],f.set(j,Y));let oe=D.textures;if(Y.length!==oe.length||Y[0]!==i.COLOR_ATTACHMENT0){for(let he=0,De=oe.length;he<De;he++)Y[he]=i.COLOR_ATTACHMENT0+he;Y.length=oe.length,de=!0}}else Y[0]!==i.BACK&&(Y[0]=i.BACK,de=!0);de&&i.drawBuffers(Y)}function lt(D){return _!==D?(i.useProgram(D),_=D,!0):!1}let ht={[Ji]:i.FUNC_ADD,[Gu]:i.FUNC_SUBTRACT,[Vu]:i.FUNC_REVERSE_SUBTRACT};ht[Wu]=i.MIN,ht[$u]=i.MAX;let Ze={[Xu]:i.ZERO,[qu]:i.ONE,[Yu]:i.SRC_COLOR,[Gc]:i.SRC_ALPHA,[ed]:i.SRC_ALPHA_SATURATE,[ju]:i.DST_COLOR,[Ku]:i.DST_ALPHA,[Zu]:i.ONE_MINUS_SRC_COLOR,[Vc]:i.ONE_MINUS_SRC_ALPHA,[Qu]:i.ONE_MINUS_DST_COLOR,[Ju]:i.ONE_MINUS_DST_ALPHA,[td]:i.CONSTANT_COLOR,[nd]:i.ONE_MINUS_CONSTANT_COLOR,[id]:i.CONSTANT_ALPHA,[sd]:i.ONE_MINUS_CONSTANT_ALPHA};function It(D,j,Y,de,oe,he,De,Je,ae,Be){if(D===Ki){m===!0&&(We(i.BLEND),m=!1);return}if(m===!1&&(xe(i.BLEND),m=!0),D!==zu){if(D!==p||Be!==C){if((y!==Ji||w!==Ji)&&(i.blendEquation(i.FUNC_ADD),y=Ji,w=Ji),Be)switch(D){case Ds:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Vr:i.blendFunc(i.ONE,i.ONE);break;case Hc:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case zc:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:ze("WebGLState: Invalid blending: ",D);break}else switch(D){case Ds:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Vr:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case Hc:ze("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case zc:ze("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:ze("WebGLState: Invalid blending: ",D);break}E=null,b=null,T=null,x=null,M.set(0,0,0),I=0,p=D,C=Be}return}oe=oe||j,he=he||Y,De=De||de,(j!==y||oe!==w)&&(i.blendEquationSeparate(ht[j],ht[oe]),y=j,w=oe),(Y!==E||de!==b||he!==T||De!==x)&&(i.blendFuncSeparate(Ze[Y],Ze[de],Ze[he],Ze[De]),E=Y,b=de,T=he,x=De),(Je.equals(M)===!1||ae!==I)&&(i.blendColor(Je.r,Je.g,Je.b,ae),M.copy(Je),I=ae),p=D,C=!1}function _t(D,j){D.side===$t?We(i.CULL_FACE):xe(i.CULL_FACE);let Y=D.side===un;j&&(Y=!Y),qt(Y),D.blending===Ds&&D.transparent===!1?It(Ki):It(D.blending,D.blendEquation,D.blendSrc,D.blendDst,D.blendEquationAlpha,D.blendSrcAlpha,D.blendDstAlpha,D.blendColor,D.blendAlpha,D.premultipliedAlpha),a.setFunc(D.depthFunc),a.setTest(D.depthTest),a.setMask(D.depthWrite),r.setMask(D.colorWrite);let de=D.stencilWrite;o.setTest(de),de&&(o.setMask(D.stencilWriteMask),o.setFunc(D.stencilFunc,D.stencilRef,D.stencilFuncMask),o.setOp(D.stencilFail,D.stencilZFail,D.stencilZPass)),nt(D.polygonOffset,D.polygonOffsetFactor,D.polygonOffsetUnits),D.alphaToCoverage===!0?xe(i.SAMPLE_ALPHA_TO_COVERAGE):We(i.SAMPLE_ALPHA_TO_COVERAGE)}function qt(D){N!==D&&(D?i.frontFace(i.CW):i.frontFace(i.CCW),N=D)}function Fe(D){D!==ku?(xe(i.CULL_FACE),D!==U&&(D===kc?i.cullFace(i.BACK):D===Hu?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):We(i.CULL_FACE),U=D}function et(D){D!==k&&(W&&i.lineWidth(D),k=D)}function nt(D,j,Y){D?(xe(i.POLYGON_OFFSET_FILL),(A!==j||H!==Y)&&(A=j,H=Y,a.getReversed()&&(j=-j,Y=-Y),i.polygonOffset(j,Y))):We(i.POLYGON_OFFSET_FILL)}function Lt(D){D?xe(i.SCISSOR_TEST):We(i.SCISSOR_TEST)}function rn(D){D===void 0&&(D=i.TEXTURE0+X-1),Q!==D&&(i.activeTexture(D),Q=D)}function bn(D,j,Y){Y===void 0&&(Q===null?Y=i.TEXTURE0+X-1:Y=Q);let de=te[Y];de===void 0&&(de={type:void 0,texture:void 0},te[Y]=de),(de.type!==D||de.texture!==j)&&(Q!==Y&&(i.activeTexture(Y),Q=Y),i.bindTexture(D,j||Ie[D]),de.type=D,de.texture=j)}function O(){let D=te[Q];D!==void 0&&D.type!==void 0&&(i.bindTexture(D.type,null),D.type=void 0,D.texture=void 0)}function Sn(){try{i.compressedTexImage2D(...arguments)}catch(D){ze("WebGLState:",D)}}function Tt(){try{i.compressedTexImage3D(...arguments)}catch(D){ze("WebGLState:",D)}}function wt(){try{i.texSubImage2D(...arguments)}catch(D){ze("WebGLState:",D)}}function ge(){try{i.texSubImage3D(...arguments)}catch(D){ze("WebGLState:",D)}}function Bt(){try{i.compressedTexSubImage2D(...arguments)}catch(D){ze("WebGLState:",D)}}function ke(){try{i.compressedTexSubImage3D(...arguments)}catch(D){ze("WebGLState:",D)}}function Xe(){try{i.texStorage2D(...arguments)}catch(D){ze("WebGLState:",D)}}function R(){try{i.texStorage3D(...arguments)}catch(D){ze("WebGLState:",D)}}function v(){try{i.texImage2D(...arguments)}catch(D){ze("WebGLState:",D)}}function G(){try{i.texImage3D(...arguments)}catch(D){ze("WebGLState:",D)}}function se(D){return d[D]!==void 0?d[D]:i.getParameter(D)}function ee(D,j){d[D]!==j&&(i.pixelStorei(D,j),d[D]=j)}function ce(D){K.equals(D)===!1&&(i.scissor(D.x,D.y,D.z,D.w),K.copy(D))}function pe(D){le.equals(D)===!1&&(i.viewport(D.x,D.y,D.z,D.w),le.copy(D))}function Z(D,j){let Y=c.get(j);Y===void 0&&(Y=new WeakMap,c.set(j,Y));let de=Y.get(D);de===void 0&&(de=i.getUniformBlockIndex(j,D.name),i.uniformBlockBinding(j,de,de),Y.set(D,de))}function J(D,j,Y){let oe=c.get(j).get(D);l[oe]!==Y&&(i.bindBufferBase(i.UNIFORM_BUFFER,oe,Y),l[oe]=Y)}function ue(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),a.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),i.pixelStorei(i.PACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,i.BROWSER_DEFAULT_WEBGL),i.pixelStorei(i.PACK_ROW_LENGTH,0),i.pixelStorei(i.PACK_SKIP_PIXELS,0),i.pixelStorei(i.PACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_ROW_LENGTH,0),i.pixelStorei(i.UNPACK_IMAGE_HEIGHT,0),i.pixelStorei(i.UNPACK_SKIP_PIXELS,0),i.pixelStorei(i.UNPACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_SKIP_IMAGES,0),h={},d={},Q=null,te={},u={},l={},f=new WeakMap,g=[],_=null,m=!1,p=null,y=null,E=null,b=null,w=null,T=null,x=null,M=new Ve(0,0,0),I=0,C=!1,N=null,U=null,k=null,A=null,H=null,K.set(0,0,i.canvas.width,i.canvas.height),le.set(0,0,i.canvas.width,i.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:xe,disable:We,bindFramebuffer:bt,drawBuffers:Ne,useProgram:lt,setBlending:It,setMaterial:_t,setFlipSided:qt,setCullFace:Fe,setLineWidth:et,setPolygonOffset:nt,setScissorTest:Lt,activeTexture:rn,bindTexture:bn,unbindTexture:O,compressedTexImage2D:Sn,compressedTexImage3D:Tt,texImage2D:v,texImage3D:G,pixelStorei:ee,getParameter:se,updateUBOMapping:Z,uniformBlockBinding:J,texStorage2D:Xe,texStorage3D:R,texSubImage2D:wt,texSubImage3D:ge,compressedTexSubImage2D:Bt,compressedTexSubImage3D:ke,scissor:ce,viewport:pe,reset:ue}}function r_(i,e,t,n,s,r,a){let o=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new He,h=new WeakMap,d=new Set,u,f=new WeakMap,g=new Set,_=new FinalizationRegistry(R=>g.delete(R)),m=!1;try{m=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function p(R,v){return m?new OffscreenCanvas(R,v):br("canvas")}function y(R,v,G){let se=1,ee=Xe(R);if((ee.width>G||ee.height>G)&&(se=G/Math.max(ee.width,ee.height)),se<1)if(typeof HTMLImageElement<"u"&&R instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&R instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&R instanceof ImageBitmap||typeof VideoFrame<"u"&&R instanceof VideoFrame){let ce=Math.floor(se*ee.width),pe=Math.floor(se*ee.height);u===void 0&&(u=p(ce,pe));let Z=v?p(ce,pe):u;return Z.width=ce,Z.height=pe,Z.getContext("2d").drawImage(R,0,0,ce,pe),Oe("WebGLRenderer: Texture has been resized from ("+ee.width+"x"+ee.height+") to ("+ce+"x"+pe+")."),Z}else return"data"in R&&Oe("WebGLRenderer: Image in DataTexture is too big ("+ee.width+"x"+ee.height+")."),R;return R}function E(R){return R.generateMipmaps}function b(R){i.generateMipmap(R)}function w(R){return R.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:R.isWebGL3DRenderTarget?i.TEXTURE_3D:R.isWebGLArrayRenderTarget||R.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function T(R,v,G,se,ee,ce=!1){if(R!==null){if(i[R]!==void 0)return i[R];Oe("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+R+"'")}let pe;se&&(pe=e.get("EXT_texture_norm16"),pe||Oe("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let Z=v;if(v===i.RED&&(G===i.FLOAT&&(Z=i.R32F),G===i.HALF_FLOAT&&(Z=i.R16F),G===i.UNSIGNED_BYTE&&(Z=i.R8),G===i.UNSIGNED_SHORT&&pe&&(Z=pe.R16_EXT),G===i.SHORT&&pe&&(Z=pe.R16_SNORM_EXT)),v===i.RED_INTEGER&&(G===i.UNSIGNED_BYTE&&(Z=i.R8UI),G===i.UNSIGNED_SHORT&&(Z=i.R16UI),G===i.UNSIGNED_INT&&(Z=i.R32UI),G===i.BYTE&&(Z=i.R8I),G===i.SHORT&&(Z=i.R16I),G===i.INT&&(Z=i.R32I)),v===i.RG&&(G===i.FLOAT&&(Z=i.RG32F),G===i.HALF_FLOAT&&(Z=i.RG16F),G===i.UNSIGNED_BYTE&&(Z=i.RG8),G===i.UNSIGNED_SHORT&&pe&&(Z=pe.RG16_EXT),G===i.SHORT&&pe&&(Z=pe.RG16_SNORM_EXT)),v===i.RG_INTEGER&&(G===i.UNSIGNED_BYTE&&(Z=i.RG8UI),G===i.UNSIGNED_SHORT&&(Z=i.RG16UI),G===i.UNSIGNED_INT&&(Z=i.RG32UI),G===i.BYTE&&(Z=i.RG8I),G===i.SHORT&&(Z=i.RG16I),G===i.INT&&(Z=i.RG32I)),v===i.RGB_INTEGER&&(G===i.UNSIGNED_BYTE&&(Z=i.RGB8UI),G===i.UNSIGNED_SHORT&&(Z=i.RGB16UI),G===i.UNSIGNED_INT&&(Z=i.RGB32UI),G===i.BYTE&&(Z=i.RGB8I),G===i.SHORT&&(Z=i.RGB16I),G===i.INT&&(Z=i.RGB32I)),v===i.RGBA_INTEGER&&(G===i.UNSIGNED_BYTE&&(Z=i.RGBA8UI),G===i.UNSIGNED_SHORT&&(Z=i.RGBA16UI),G===i.UNSIGNED_INT&&(Z=i.RGBA32UI),G===i.BYTE&&(Z=i.RGBA8I),G===i.SHORT&&(Z=i.RGBA16I),G===i.INT&&(Z=i.RGBA32I)),v===i.RGB&&(G===i.UNSIGNED_SHORT&&pe&&(Z=pe.RGB16_EXT),G===i.SHORT&&pe&&(Z=pe.RGB16_SNORM_EXT),G===i.UNSIGNED_INT_5_9_9_9_REV&&(Z=i.RGB9_E5),G===i.UNSIGNED_INT_10F_11F_11F_REV&&(Z=i.R11F_G11F_B10F)),v===i.RGBA){let J=ce?vr:rt.getTransfer(ee);G===i.FLOAT&&(Z=i.RGBA32F),G===i.HALF_FLOAT&&(Z=i.RGBA16F),G===i.UNSIGNED_BYTE&&(Z=J===ft?i.SRGB8_ALPHA8:i.RGBA8),G===i.UNSIGNED_SHORT&&pe&&(Z=pe.RGBA16_EXT),G===i.SHORT&&pe&&(Z=pe.RGBA16_SNORM_EXT),G===i.UNSIGNED_SHORT_4_4_4_4&&(Z=i.RGBA4),G===i.UNSIGNED_SHORT_5_5_5_1&&(Z=i.RGB5_A1)}return(Z===i.R16F||Z===i.R32F||Z===i.RG16F||Z===i.RG32F||Z===i.RGBA16F||Z===i.RGBA32F)&&e.get("EXT_color_buffer_float"),Z}function x(R,v){let G;return R?v===null||v===Bn||v===Qi?G=i.DEPTH24_STENCIL8:v===Un?G=i.DEPTH32F_STENCIL8:v===Bs&&(G=i.DEPTH24_STENCIL8,Oe("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):v===null||v===Bn||v===Qi?G=i.DEPTH_COMPONENT24:v===Un?G=i.DEPTH_COMPONENT32F:v===Bs&&(G=i.DEPTH_COMPONENT16),G}function M(R,v){return E(R)===!0||R.isFramebufferTexture&&R.minFilter!==Gt&&R.minFilter!==cn?Math.log2(Math.max(v.width,v.height))+1:R.mipmaps.length>0?R.mipmaps.length:R.isCompressedTexture&&Array.isArray(R.image)?v.mipmaps.length:1}function I(R){let v=new WeakRef(R);n.get(R).__ref=v,g.add(v),_.register(R,v,v)}function C(R){let v=n.get(R).__ref;v!==void 0&&(g.delete(v),_.unregister(v))}function N(R){k(R.target)}function U(R){A(R.target)}function k(R){R.removeEventListener("dispose",N),C(R),X(R),R.isVideoTexture&&h.delete(R),R.isHTMLTexture&&d.delete(R)}function A(R){R.removeEventListener("dispose",U),C(R),ne(R)}function H(){for(let R of g){let v=R.deref();v!==void 0&&(v.isRenderTarget===!0?A(v):k(v))}g.clear(),d.clear()}function X(R){let v=n.get(R);if(v.__webglInit===void 0)return;let G=R.source,se=f.get(G);if(se){let ee=se[v.__cacheKey];ee.usedTimes--,ee.usedTimes===0&&W(R),Object.keys(se).length===0&&f.delete(G)}n.remove(R)}function W(R){let v=n.get(R);i.deleteTexture(v.__webglTexture);let G=R.source,se=f.get(G);delete se[v.__cacheKey],a.memory.textures--}function ne(R){let v=n.get(R);v.__depthDisposeCallback&&v.__depthDisposeCallback();let G=R.depthTexture;if(G&&G.renderTarget===R&&k(G),R.isWebGLCubeRenderTarget)for(let ee=0;ee<6;ee++){if(Array.isArray(v.__webglFramebuffer[ee]))for(let ce=0;ce<v.__webglFramebuffer[ee].length;ce++)i.deleteFramebuffer(v.__webglFramebuffer[ee][ce]);else i.deleteFramebuffer(v.__webglFramebuffer[ee]);v.__webglDepthbuffer&&i.deleteRenderbuffer(v.__webglDepthbuffer[ee])}else{if(Array.isArray(v.__webglFramebuffer))for(let ee=0;ee<v.__webglFramebuffer.length;ee++)i.deleteFramebuffer(v.__webglFramebuffer[ee]);else i.deleteFramebuffer(v.__webglFramebuffer);if(v.__webglDepthbuffer&&i.deleteRenderbuffer(v.__webglDepthbuffer),v.__webglMultisampledFramebuffer&&i.deleteFramebuffer(v.__webglMultisampledFramebuffer),v.__webglColorRenderbuffer)for(let ee=0;ee<v.__webglColorRenderbuffer.length;ee++)v.__webglColorRenderbuffer[ee]&&i.deleteRenderbuffer(v.__webglColorRenderbuffer[ee]);v.__webglDepthRenderbuffer&&i.deleteRenderbuffer(v.__webglDepthRenderbuffer)}let se=R.textures;for(let ee=0,ce=se.length;ee<ce;ee++){let pe=n.get(se[ee]);pe.__webglTexture&&(i.deleteTexture(pe.__webglTexture),a.memory.textures--),n.remove(se[ee])}n.remove(R)}let q=0;function Q(){q=0}function te(){return q}function ve(R){q=R}function Ge(){let R=q;return R>=s.maxTextures&&Oe("WebGLTextures: Trying to use "+(R+1)+" texture units while this GPU supports only "+s.maxTextures),q+=1,R}function K(R){let v=[];return v.push(R.wrapS),v.push(R.wrapT),v.push(R.wrapR||0),v.push(R.magFilter),v.push(R.minFilter),v.push(R.anisotropy),v.push(R.internalFormat),v.push(R.format),v.push(R.type),v.push(R.generateMipmaps),v.push(R.mipmapsAutoUpdate),v.push(R.premultiplyAlpha),v.push(R.flipY),v.push(R.unpackAlignment),v.push(R.colorSpace),v.join()}function le(R,v){let G=n.get(R);if(R.isVideoTexture&&Bt(R),R.isRenderTargetTexture===!1&&R.isExternalTexture!==!0&&R.version>0&&G.__version!==R.version){let se=R.image;if(se===null)Oe("WebGLRenderer: Texture marked for update but no image data found.");else if(se.complete===!1)Oe("WebGLRenderer: Texture marked for update but image is incomplete");else{_t(G,R,v);return}}else R.isExternalTexture&&(G.__webglTexture=R.sourceTexture?R.sourceTexture:null);t.bindTexture(i.TEXTURE_2D,G.__webglTexture,i.TEXTURE0+v)}function Se(R,v){let G=n.get(R);if(R.isRenderTargetTexture===!1&&R.version>0&&G.__version!==R.version){_t(G,R,v);return}else R.isExternalTexture&&(G.__webglTexture=R.sourceTexture?R.sourceTexture:null);t.bindTexture(i.TEXTURE_2D_ARRAY,G.__webglTexture,i.TEXTURE0+v)}function Ie(R,v){let G=n.get(R);if(R.isRenderTargetTexture===!1&&R.version>0&&G.__version!==R.version){_t(G,R,v);return}t.bindTexture(i.TEXTURE_3D,G.__webglTexture,i.TEXTURE0+v)}function xe(R,v){let G=n.get(R);if(R.version>0&&G.__version!==R.version){qt(G,R,v);return}t.bindTexture(i.TEXTURE_CUBE_MAP,G.__webglTexture,i.TEXTURE0+v)}let We={[ri]:i.REPEAT,[Vn]:i.CLAMP_TO_EDGE,[io]:i.MIRRORED_REPEAT},bt={[Gt]:i.NEAREST,[od]:i.NEAREST_MIPMAP_NEAREST,[$r]:i.NEAREST_MIPMAP_LINEAR,[cn]:i.LINEAR,[No]:i.LINEAR_MIPMAP_NEAREST,[ui]:i.LINEAR_MIPMAP_LINEAR},Ne={[ud]:i.NEVER,[ah]:i.ALWAYS,[dd]:i.LESS,[sh]:i.LEQUAL,[fd]:i.EQUAL,[rh]:i.GEQUAL,[pd]:i.GREATER,[md]:i.NOTEQUAL};function lt(R,v){if(v.type===Un&&e.has("OES_texture_float_linear")===!1&&(v.magFilter===cn||v.magFilter===No||v.magFilter===$r||v.magFilter===ui||v.minFilter===cn||v.minFilter===No||v.minFilter===$r||v.minFilter===ui)&&Oe("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(R,i.TEXTURE_WRAP_S,We[v.wrapS]),i.texParameteri(R,i.TEXTURE_WRAP_T,We[v.wrapT]),(R===i.TEXTURE_3D||R===i.TEXTURE_2D_ARRAY)&&i.texParameteri(R,i.TEXTURE_WRAP_R,We[v.wrapR]),i.texParameteri(R,i.TEXTURE_MAG_FILTER,bt[v.magFilter]),i.texParameteri(R,i.TEXTURE_MIN_FILTER,bt[v.minFilter]),v.compareFunction&&(i.texParameteri(R,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(R,i.TEXTURE_COMPARE_FUNC,Ne[v.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(v.magFilter===Gt||v.minFilter!==$r&&v.minFilter!==ui||v.type===Un&&e.has("OES_texture_float_linear")===!1)return;if(v.anisotropy>1||n.get(v).__currentAnisotropy){let G=e.get("EXT_texture_filter_anisotropic");i.texParameterf(R,G.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(v.anisotropy,s.getMaxAnisotropy())),n.get(v).__currentAnisotropy=v.anisotropy}}}function ht(R,v){let G=!1;R.__webglInit===void 0&&(R.__webglInit=!0,v.addEventListener("dispose",N),I(v));let se=v.source,ee=f.get(se);ee===void 0&&(ee={},f.set(se,ee));let ce=K(v);if(ce!==R.__cacheKey){ee[ce]===void 0&&(ee[ce]={texture:i.createTexture(),usedTimes:0},a.memory.textures++,G=!0),ee[ce].usedTimes++;let pe=ee[R.__cacheKey];pe!==void 0&&(ee[R.__cacheKey].usedTimes--,pe.usedTimes===0&&W(v)),R.__cacheKey=ce,R.__webglTexture=ee[ce].texture}return G}function Ze(R,v,G){return Math.floor(Math.floor(R/G)/v)}function It(R,v,G,se){let ce=R.updateRanges;if(ce.length===0)t.texSubImage2D(i.TEXTURE_2D,0,0,0,v.width,v.height,G,se,v.data);else{ce.sort((D,j)=>D.start-j.start);let pe=0;for(let D=1;D<ce.length;D++){let j=ce[pe],Y=ce[D],de=j.start+j.count,oe=Ze(Y.start,v.width,4),he=Ze(j.start,v.width,4);Y.start<=de+1&&oe===he&&Ze(Y.start+Y.count-1,v.width,4)===oe?j.count=Math.max(j.count,Y.start+Y.count-j.start):(++pe,ce[pe]=Y)}ce.length=pe+1;let Z=t.getParameter(i.UNPACK_ROW_LENGTH),J=t.getParameter(i.UNPACK_SKIP_PIXELS),ue=t.getParameter(i.UNPACK_SKIP_ROWS);t.pixelStorei(i.UNPACK_ROW_LENGTH,v.width);for(let D=0,j=ce.length;D<j;D++){let Y=ce[D],de=Math.floor(Y.start/4),oe=Math.ceil(Y.count/4),he=de%v.width,De=Math.floor(de/v.width),Je=oe,ae=1;t.pixelStorei(i.UNPACK_SKIP_PIXELS,he),t.pixelStorei(i.UNPACK_SKIP_ROWS,De),t.texSubImage2D(i.TEXTURE_2D,0,he,De,Je,ae,G,se,v.data)}R.clearUpdateRanges(),t.pixelStorei(i.UNPACK_ROW_LENGTH,Z),t.pixelStorei(i.UNPACK_SKIP_PIXELS,J),t.pixelStorei(i.UNPACK_SKIP_ROWS,ue)}}function _t(R,v,G){let se=i.TEXTURE_2D;(v.isDataArrayTexture||v.isCompressedArrayTexture)&&(se=i.TEXTURE_2D_ARRAY),v.isData3DTexture&&(se=i.TEXTURE_3D);let ee=ht(R,v),ce=v.source;t.bindTexture(se,R.__webglTexture,i.TEXTURE0+G);let pe=n.get(ce);if(ce.version!==pe.__version||ee===!0){if(t.activeTexture(i.TEXTURE0+G),(typeof ImageBitmap<"u"&&v.image instanceof ImageBitmap)===!1){let ae=rt.getPrimaries(rt.workingColorSpace),Be=v.colorSpace===fi?null:rt.getPrimaries(v.colorSpace),Ke=v.colorSpace===fi||ae===Be?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,v.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,v.premultiplyAlpha),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ke)}t.pixelStorei(i.UNPACK_ALIGNMENT,v.unpackAlignment);let J=y(v.image,!1,s.maxTextureSize);J=ke(v,J);let ue=r.convert(v.format,v.colorSpace),D=r.convert(v.type),j=T(v.internalFormat,ue,D,v.normalized,v.colorSpace,v.isVideoTexture);lt(se,v);let Y,de=v.mipmaps,oe=v.isVideoTexture!==!0,he=pe.__version===void 0||ee===!0,De=ce.dataReady,Je=M(v,J);if(v.isDepthTexture)j=x(v.format===di,v.type),he&&(oe?t.texStorage2D(i.TEXTURE_2D,1,j,J.width,J.height):t.texImage2D(i.TEXTURE_2D,0,j,J.width,J.height,0,ue,D,null));else if(v.isDataTexture)if(de.length>0){oe&&he&&t.texStorage2D(i.TEXTURE_2D,Je,j,de[0].width,de[0].height);for(let ae=0,Be=de.length;ae<Be;ae++)Y=de[ae],oe?De&&t.texSubImage2D(i.TEXTURE_2D,ae,0,0,Y.width,Y.height,ue,D,Y.data):t.texImage2D(i.TEXTURE_2D,ae,j,Y.width,Y.height,0,ue,D,Y.data);v.generateMipmaps=!1}else oe?(he&&t.texStorage2D(i.TEXTURE_2D,Je,j,J.width,J.height),De&&It(v,J,ue,D)):t.texImage2D(i.TEXTURE_2D,0,j,J.width,J.height,0,ue,D,J.data);else if(v.isCompressedTexture)if(v.isCompressedArrayTexture){oe&&he&&t.texStorage3D(i.TEXTURE_2D_ARRAY,Je,j,de[0].width,de[0].height,J.depth);for(let ae=0,Be=de.length;ae<Be;ae++)if(Y=de[ae],v.format!==Fn)if(ue!==null)if(oe){if(De)if(v.layerUpdates.size>0){let Ke=gh(Y.width,Y.height,v.format,v.type);for(let ye of v.layerUpdates){let pt=Y.data.subarray(ye*Ke/Y.data.BYTES_PER_ELEMENT,(ye+1)*Ke/Y.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,ae,0,0,ye,Y.width,Y.height,1,ue,pt)}}else t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,ae,0,0,0,Y.width,Y.height,J.depth,ue,Y.data)}else t.compressedTexImage3D(i.TEXTURE_2D_ARRAY,ae,j,Y.width,Y.height,J.depth,0,Y.data,0,0);else Oe("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else oe?De&&t.texSubImage3D(i.TEXTURE_2D_ARRAY,ae,0,0,0,Y.width,Y.height,J.depth,ue,D,Y.data):t.texImage3D(i.TEXTURE_2D_ARRAY,ae,j,Y.width,Y.height,J.depth,0,ue,D,Y.data);v.layerUpdates.size>0&&v.clearLayerUpdates()}else{oe&&he&&t.texStorage2D(i.TEXTURE_2D,Je,j,de[0].width,de[0].height);for(let ae=0,Be=de.length;ae<Be;ae++)Y=de[ae],v.format!==Fn?ue!==null?oe?De&&t.compressedTexSubImage2D(i.TEXTURE_2D,ae,0,0,Y.width,Y.height,ue,Y.data):t.compressedTexImage2D(i.TEXTURE_2D,ae,j,Y.width,Y.height,0,Y.data):Oe("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):oe?De&&t.texSubImage2D(i.TEXTURE_2D,ae,0,0,Y.width,Y.height,ue,D,Y.data):t.texImage2D(i.TEXTURE_2D,ae,j,Y.width,Y.height,0,ue,D,Y.data)}else if(v.isDataArrayTexture)if(oe){if(he&&t.texStorage3D(i.TEXTURE_2D_ARRAY,Je,j,J.width,J.height,J.depth),De)if(v.layerUpdates.size>0){let ae=gh(J.width,J.height,v.format,v.type);for(let Be of v.layerUpdates){let Ke=J.data.subarray(Be*ae/J.data.BYTES_PER_ELEMENT,(Be+1)*ae/J.data.BYTES_PER_ELEMENT);t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,Be,J.width,J.height,1,ue,D,Ke)}v.clearLayerUpdates()}else t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,J.width,J.height,J.depth,ue,D,J.data)}else t.texImage3D(i.TEXTURE_2D_ARRAY,0,j,J.width,J.height,J.depth,0,ue,D,J.data);else if(v.isData3DTexture)oe?(he&&t.texStorage3D(i.TEXTURE_3D,Je,j,J.width,J.height,J.depth),De&&t.texSubImage3D(i.TEXTURE_3D,0,0,0,0,J.width,J.height,J.depth,ue,D,J.data)):t.texImage3D(i.TEXTURE_3D,0,j,J.width,J.height,J.depth,0,ue,D,J.data);else if(v.isFramebufferTexture){if(he)if(oe)t.texStorage2D(i.TEXTURE_2D,Je,j,J.width,J.height);else{let ae=J.width,Be=J.height;for(let Ke=0;Ke<Je;Ke++)t.texImage2D(i.TEXTURE_2D,Ke,j,ae,Be,0,ue,D,null),ae>>=1,Be>>=1}}else if(v.isHTMLTexture){if("texElementImage2D"in i){let ae=i.canvas;if(ae.hasAttribute("layoutsubtree")||ae.setAttribute("layoutsubtree","true"),J.parentNode!==ae){ae.appendChild(J),d.add(v),ae.onpaint=Be=>{let Ke=Be.changedElements;for(let ye of d)Ke.includes(ye.image)&&(ye.needsUpdate=!0)},ae.requestPaint();return}if(i.texElementImage2D.length===3)i.texElementImage2D(i.TEXTURE_2D,i.RGBA8,J);else{let Ke=i.RGBA,ye=i.RGBA,pt=i.UNSIGNED_BYTE;i.texElementImage2D(i.TEXTURE_2D,0,Ke,ye,pt,J)}i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}}else if(de.length>0){if(oe&&he){let ae=Xe(de[0]);t.texStorage2D(i.TEXTURE_2D,Je,j,ae.width,ae.height)}for(let ae=0,Be=de.length;ae<Be;ae++)Y=de[ae],oe?De&&t.texSubImage2D(i.TEXTURE_2D,ae,0,0,ue,D,Y):t.texImage2D(i.TEXTURE_2D,ae,j,ue,D,Y);v.generateMipmaps=!1}else if(oe){if(he){let ae=Xe(J);t.texStorage2D(i.TEXTURE_2D,Je,j,ae.width,ae.height)}De&&t.texSubImage2D(i.TEXTURE_2D,0,0,0,ue,D,J)}else t.texImage2D(i.TEXTURE_2D,0,j,ue,D,J);E(v)&&v.mipmapsAutoUpdate===!0&&b(se),pe.__version=ce.version,v.onUpdate&&v.onUpdate(v)}R.__version=v.version}function qt(R,v,G){if(v.image.length!==6)return;let se=ht(R,v),ee=v.source;t.bindTexture(i.TEXTURE_CUBE_MAP,R.__webglTexture,i.TEXTURE0+G);let ce=n.get(ee);if(ee.version!==ce.__version||se===!0){t.activeTexture(i.TEXTURE0+G);let pe=rt.getPrimaries(rt.workingColorSpace),Z=v.colorSpace===fi?null:rt.getPrimaries(v.colorSpace),J=v.colorSpace===fi||pe===Z?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,v.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,v.premultiplyAlpha),t.pixelStorei(i.UNPACK_ALIGNMENT,v.unpackAlignment),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,J);let ue=v.isCompressedTexture||v.image[0].isCompressedTexture,D=v.image[0]&&v.image[0].isDataTexture,j=[];for(let ye=0;ye<6;ye++)!ue&&!D?j[ye]=y(v.image[ye],!0,s.maxCubemapSize):j[ye]=D?v.image[ye].image:v.image[ye],j[ye]=ke(v,j[ye]);let Y=j[0],de=r.convert(v.format,v.colorSpace),oe=r.convert(v.type),he=T(v.internalFormat,de,oe,v.normalized,v.colorSpace),De=v.isVideoTexture!==!0,Je=ce.__version===void 0||se===!0,ae=ee.dataReady,Be=M(v,Y);lt(i.TEXTURE_CUBE_MAP,v);let Ke;if(v.isDepthTexture){if(he=x(v.format===di,v.type),Je)if(De)t.texStorage2D(i.TEXTURE_CUBE_MAP,1,he,Y.width,Y.height);else for(let ye=0;ye<6;ye++)t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ye,0,he,Y.width,Y.height,0,de,oe,null)}else if(ue){De&&Je&&t.texStorage2D(i.TEXTURE_CUBE_MAP,Be,he,Y.width,Y.height);for(let ye=0;ye<6;ye++){Ke=j[ye].mipmaps;for(let pt=0;pt<Ke.length;pt++){let Ft=Ke[pt];v.format!==Fn?de!==null?De?ae&&t.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ye,pt,0,0,Ft.width,Ft.height,de,Ft.data):t.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ye,pt,he,Ft.width,Ft.height,0,Ft.data):Oe("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):De?ae&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ye,pt,0,0,Ft.width,Ft.height,de,oe,Ft.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ye,pt,he,Ft.width,Ft.height,0,de,oe,Ft.data)}}}else{if(Ke=v.mipmaps,De&&Je){Ke.length>0&&Be++;let ye=Xe(j[0]);t.texStorage2D(i.TEXTURE_CUBE_MAP,Be,he,ye.width,ye.height)}for(let ye=0;ye<6;ye++)if(D){De?ae&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ye,0,0,0,j[ye].width,j[ye].height,de,oe,j[ye].data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ye,0,he,j[ye].width,j[ye].height,0,de,oe,j[ye].data);for(let pt=0;pt<Ke.length;pt++){let mi=Ke[pt].image[ye].image;De?ae&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ye,pt+1,0,0,mi.width,mi.height,de,oe,mi.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ye,pt+1,he,mi.width,mi.height,0,de,oe,mi.data)}}else{De?ae&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ye,0,0,0,de,oe,j[ye]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ye,0,he,de,oe,j[ye]);for(let pt=0;pt<Ke.length;pt++){let Ft=Ke[pt];De?ae&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ye,pt+1,0,0,de,oe,Ft.image[ye]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ye,pt+1,he,de,oe,Ft.image[ye])}}}E(v)&&v.mipmapsAutoUpdate===!0&&b(i.TEXTURE_CUBE_MAP),ce.__version=ee.version,v.onUpdate&&v.onUpdate(v)}R.__version=v.version}function Fe(R,v,G,se,ee,ce){let pe=r.convert(G.format,G.colorSpace),Z=r.convert(G.type),J=T(G.internalFormat,pe,Z,G.normalized,G.colorSpace),ue=n.get(v),D=n.get(G);if(D.__renderTarget=v,!ue.__hasExternalTextures){let j=Math.max(1,v.width>>ce),Y=Math.max(1,v.height>>ce);ee===i.TEXTURE_3D||ee===i.TEXTURE_2D_ARRAY?t.texImage3D(ee,ce,J,j,Y,v.depth,0,pe,Z,null):t.texImage2D(ee,ce,J,j,Y,0,pe,Z,null)}t.bindFramebuffer(i.FRAMEBUFFER,R),ge(v)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,se,ee,D.__webglTexture,0,wt(v)):(ee===i.TEXTURE_2D||ee>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&ee<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,se,ee,D.__webglTexture,ce),t.bindFramebuffer(i.FRAMEBUFFER,null)}function et(R,v,G){if(i.bindRenderbuffer(i.RENDERBUFFER,R),v.depthBuffer){let se=v.depthTexture,ee=se&&se.isDepthTexture?se.type:null,ce=x(v.stencilBuffer,ee),pe=v.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;ge(v)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,wt(v),ce,v.width,v.height):G?i.renderbufferStorageMultisample(i.RENDERBUFFER,wt(v),ce,v.width,v.height):i.renderbufferStorage(i.RENDERBUFFER,ce,v.width,v.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,pe,i.RENDERBUFFER,R)}else{let se=v.textures;for(let ee=0;ee<se.length;ee++){let ce=se[ee],pe=r.convert(ce.format,ce.colorSpace),Z=r.convert(ce.type),J=T(ce.internalFormat,pe,Z,ce.normalized,ce.colorSpace);ge(v)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,wt(v),J,v.width,v.height):G?i.renderbufferStorageMultisample(i.RENDERBUFFER,wt(v),J,v.width,v.height):i.renderbufferStorage(i.RENDERBUFFER,J,v.width,v.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function nt(R,v,G){let se=v.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(i.FRAMEBUFFER,R),!(v.depthTexture&&v.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let ee=n.get(v.depthTexture);ee.__renderTarget=v;let ce=se?v.depthTexture.image[0]:v.depthTexture.image;(!ee.__webglTexture||ce.width!==v.width||ce.height!==v.height)&&(ce.width=v.width,ce.height=v.height,v.depthTexture.needsUpdate=!0),se?xe(v.depthTexture,0):le(v.depthTexture,0);let pe=ee.__webglTexture,Z=wt(v),J=se?i.TEXTURE_CUBE_MAP_POSITIVE_X+G:i.TEXTURE_2D,ue=v.depthTexture.format===di?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;if(v.depthTexture.format===ai)ge(v)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,ue,J,pe,0,Z):i.framebufferTexture2D(i.FRAMEBUFFER,ue,J,pe,0);else if(v.depthTexture.format===di)ge(v)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,ue,J,pe,0,Z):i.framebufferTexture2D(i.FRAMEBUFFER,ue,J,pe,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function Lt(R){let v=n.get(R),G=R.isWebGLCubeRenderTarget===!0;if(v.__boundDepthTexture!==R.depthTexture){let se=R.depthTexture;if(v.__depthDisposeCallback&&v.__depthDisposeCallback(),se){let ee=()=>{delete v.__boundDepthTexture,delete v.__depthDisposeCallback,se.removeEventListener("dispose",ee)};se.addEventListener("dispose",ee),v.__depthDisposeCallback=ee}v.__boundDepthTexture=se}if(R.depthTexture&&!v.__autoAllocateDepthBuffer)if(G)for(let se=0;se<6;se++)nt(v.__webglFramebuffer[se],R,se);else R.texture.mipmaps.length>0?nt(v.__webglFramebuffer[0],R,0):nt(v.__webglFramebuffer,R,0);else if(G){v.__webglDepthbuffer=[];for(let se=0;se<6;se++)if(t.bindFramebuffer(i.FRAMEBUFFER,v.__webglFramebuffer[se]),v.__webglDepthbuffer[se]===void 0)v.__webglDepthbuffer[se]=i.createRenderbuffer(),et(v.__webglDepthbuffer[se],R,!1);else{let ee=R.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,ce=v.__webglDepthbuffer[se];i.bindRenderbuffer(i.RENDERBUFFER,ce),i.framebufferRenderbuffer(i.FRAMEBUFFER,ee,i.RENDERBUFFER,ce)}}else if(R.texture.mipmaps.length>0?t.bindFramebuffer(i.FRAMEBUFFER,v.__webglFramebuffer[0]):t.bindFramebuffer(i.FRAMEBUFFER,v.__webglFramebuffer),v.__webglDepthbuffer===void 0)v.__webglDepthbuffer=i.createRenderbuffer(),et(v.__webglDepthbuffer,R,!1);else{let ee=R.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,ce=v.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,ce),i.framebufferRenderbuffer(i.FRAMEBUFFER,ee,i.RENDERBUFFER,ce)}t.bindFramebuffer(i.FRAMEBUFFER,null)}function rn(R,v,G){let se=n.get(R);v!==void 0&&Fe(se.__webglFramebuffer,R,R.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),G!==void 0&&Lt(R)}function bn(R){let v=R.texture,G=n.get(R),se=n.get(v);R.addEventListener("dispose",U),I(R);let ee=R.textures,ce=R.isWebGLCubeRenderTarget===!0,pe=ee.length>1;if(pe||(se.__webglTexture===void 0&&(se.__webglTexture=i.createTexture()),se.__version=v.version,a.memory.textures++),ce){G.__webglFramebuffer=[];for(let Z=0;Z<6;Z++)if(v.mipmaps.length>0){G.__webglFramebuffer[Z]=[];for(let J=0;J<v.mipmaps.length;J++)G.__webglFramebuffer[Z][J]=i.createFramebuffer()}else G.__webglFramebuffer[Z]=i.createFramebuffer()}else{if(v.mipmaps.length>0){G.__webglFramebuffer=[];for(let Z=0;Z<v.mipmaps.length;Z++)G.__webglFramebuffer[Z]=i.createFramebuffer()}else G.__webglFramebuffer=i.createFramebuffer();if(pe)for(let Z=0,J=ee.length;Z<J;Z++){let ue=n.get(ee[Z]);ue.__webglTexture===void 0&&(ue.__webglTexture=i.createTexture(),a.memory.textures++)}if(R.samples>0&&ge(R)===!1){G.__webglMultisampledFramebuffer=i.createFramebuffer(),G.__webglColorRenderbuffer=[],t.bindFramebuffer(i.FRAMEBUFFER,G.__webglMultisampledFramebuffer);for(let Z=0;Z<ee.length;Z++){let J=ee[Z];G.__webglColorRenderbuffer[Z]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,G.__webglColorRenderbuffer[Z]);let ue=r.convert(J.format,J.colorSpace),D=r.convert(J.type),j=T(J.internalFormat,ue,D,J.normalized,J.colorSpace,R.isXRRenderTarget===!0),Y=wt(R);i.renderbufferStorageMultisample(i.RENDERBUFFER,Y,j,R.width,R.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+Z,i.RENDERBUFFER,G.__webglColorRenderbuffer[Z])}i.bindRenderbuffer(i.RENDERBUFFER,null),R.depthBuffer&&(G.__webglDepthRenderbuffer=i.createRenderbuffer(),et(G.__webglDepthRenderbuffer,R,!0)),t.bindFramebuffer(i.FRAMEBUFFER,null)}}if(ce){t.bindTexture(i.TEXTURE_CUBE_MAP,se.__webglTexture),lt(i.TEXTURE_CUBE_MAP,v);for(let Z=0;Z<6;Z++)if(v.mipmaps.length>0)for(let J=0;J<v.mipmaps.length;J++)Fe(G.__webglFramebuffer[Z][J],R,v,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+Z,J);else Fe(G.__webglFramebuffer[Z],R,v,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+Z,0);E(v)?b(i.TEXTURE_CUBE_MAP):v.mipmaps.length>0&&i.texParameteri(i.TEXTURE_CUBE_MAP,i.TEXTURE_MAX_LEVEL,v.mipmaps.length-1),t.unbindTexture()}else if(pe){for(let Z=0,J=ee.length;Z<J;Z++){let ue=ee[Z],D=n.get(ue),j=i.TEXTURE_2D;(R.isWebGL3DRenderTarget||R.isWebGLArrayRenderTarget)&&(j=R.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(j,D.__webglTexture),lt(j,ue),Fe(G.__webglFramebuffer,R,ue,i.COLOR_ATTACHMENT0+Z,j,0),E(ue)&&b(j)}t.unbindTexture()}else{let Z=i.TEXTURE_2D;if((R.isWebGL3DRenderTarget||R.isWebGLArrayRenderTarget)&&(Z=R.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(Z,se.__webglTexture),lt(Z,v),v.mipmaps.length>0)for(let J=0;J<v.mipmaps.length;J++)Fe(G.__webglFramebuffer[J],R,v,i.COLOR_ATTACHMENT0,Z,J);else Fe(G.__webglFramebuffer,R,v,i.COLOR_ATTACHMENT0,Z,0);E(v)?b(Z):v.mipmaps.length>0&&i.texParameteri(Z,i.TEXTURE_MAX_LEVEL,v.mipmaps.length-1),t.unbindTexture()}R.depthBuffer&&Lt(R)}function O(R){let v=R.textures;for(let G=0,se=v.length;G<se;G++){let ee=v[G];if(E(ee)&&ee.mipmapsAutoUpdate===!0){let ce=w(R),pe=n.get(ee).__webglTexture;t.bindTexture(ce,pe),b(ce),t.unbindTexture()}}}let Sn=[];function Tt(R){if(R.samples>0){if(ge(R)===!1){let v=R.textures,G=R.width,se=R.height,ee=i.COLOR_BUFFER_BIT,ce=R.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,pe=n.get(R),Z=v.length>1;if(Z)for(let ue=0;ue<v.length;ue++)t.bindFramebuffer(i.FRAMEBUFFER,pe.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ue,i.RENDERBUFFER,null),t.bindFramebuffer(i.FRAMEBUFFER,pe.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+ue,i.TEXTURE_2D,null,0);t.bindFramebuffer(i.READ_FRAMEBUFFER,pe.__webglMultisampledFramebuffer),R.texture.mipmaps.length>0?t.bindFramebuffer(i.DRAW_FRAMEBUFFER,pe.__webglFramebuffer[0]):t.bindFramebuffer(i.DRAW_FRAMEBUFFER,pe.__webglFramebuffer);for(let ue=0;ue<v.length;ue++){if(R.resolveDepthBuffer&&(R.depthBuffer&&(ee|=i.DEPTH_BUFFER_BIT),R.stencilBuffer&&R.resolveStencilBuffer&&(ee|=i.STENCIL_BUFFER_BIT)),Z){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,pe.__webglColorRenderbuffer[ue]);let D=n.get(v[ue]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,D,0)}i.blitFramebuffer(0,0,G,se,0,0,G,se,ee,i.NEAREST),l===!0&&(Sn.length=0,Sn.push(i.COLOR_ATTACHMENT0+ue),R.depthBuffer&&R.storeMultisampledDepthBuffer===!1&&Sn.push(ce),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,Sn))}if(t.bindFramebuffer(i.READ_FRAMEBUFFER,null),t.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),Z)for(let ue=0;ue<v.length;ue++){t.bindFramebuffer(i.FRAMEBUFFER,pe.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ue,i.RENDERBUFFER,pe.__webglColorRenderbuffer[ue]);let D=n.get(v[ue]).__webglTexture;t.bindFramebuffer(i.FRAMEBUFFER,pe.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+ue,i.TEXTURE_2D,D,0)}t.bindFramebuffer(i.DRAW_FRAMEBUFFER,pe.__webglMultisampledFramebuffer)}else if(R.depthBuffer&&R.storeMultisampledDepthBuffer===!1&&l){let v=R.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[v])}}}function wt(R){return Math.min(s.maxSamples,R.samples)}function ge(R){let v=n.get(R);return R.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&v.__useRenderToTexture!==!1}function Bt(R){let v=a.render.frame;h.get(R)!==v&&(h.set(R,v),R.update())}function ke(R,v){let G=R.colorSpace,se=R.format,ee=R.type;return R.isCompressedTexture===!0||R.isVideoTexture===!0||G!==Mr&&G!==fi&&(rt.getTransfer(G)===ft?(se!==Fn||ee!==fn)&&Oe("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):ze("WebGLTextures: Unsupported texture color space:",G)),v}function Xe(R){return typeof HTMLImageElement<"u"&&R instanceof HTMLImageElement?(c.width=R.naturalWidth||R.width,c.height=R.naturalHeight||R.height):typeof VideoFrame<"u"&&R instanceof VideoFrame?(c.width=R.displayWidth,c.height=R.displayHeight):(c.width=R.width,c.height=R.height),c}this.allocateTextureUnit=Ge,this.resetTextureUnits=Q,this.getTextureUnits=te,this.setTextureUnits=ve,this.setTexture2D=le,this.setTexture2DArray=Se,this.setTexture3D=Ie,this.setTextureCube=xe,this.rebindTextures=rn,this.setupRenderTarget=bn,this.updateRenderTargetMipmap=O,this.updateMultisampleRenderTarget=Tt,this.setupDepthRenderbuffer=Lt,this.setupFrameBufferTexture=Fe,this.useMultisampledRTT=ge,this.dispose=H}function a_(i,e){function t(n,s=fi){let r,a=rt.getTransfer(s);if(n===fn)return i.UNSIGNED_BYTE;if(n===Uo)return i.UNSIGNED_SHORT_4_4_4_4;if(n===Oo)return i.UNSIGNED_SHORT_5_5_5_1;if(n===Qc)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===eh)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===Jc)return i.BYTE;if(n===jc)return i.SHORT;if(n===Bs)return i.UNSIGNED_SHORT;if(n===Bo)return i.INT;if(n===Bn)return i.UNSIGNED_INT;if(n===Un)return i.FLOAT;if(n===On)return i.HALF_FLOAT;if(n===th)return i.ALPHA;if(n===nh)return i.RGB;if(n===Fn)return i.RGBA;if(n===ai)return i.DEPTH_COMPONENT;if(n===di)return i.DEPTH_STENCIL;if(n===ih)return i.RED;if(n===Fo)return i.RED_INTEGER;if(n===Ii)return i.RG;if(n===ko)return i.RG_INTEGER;if(n===Ho)return i.RGBA_INTEGER;if(n===Xr||n===qr||n===Yr||n===Zr)if(a===ft)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===Xr)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===qr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===Yr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Zr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===Xr)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===qr)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===Yr)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Zr)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===zo||n===Go||n===Vo||n===Wo)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===zo)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Go)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Vo)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===Wo)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===$o||n===Xo||n===qo||n===Yo||n===Zo||n===Kr||n===Ko)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(n===$o||n===Xo)return a===ft?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===qo)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===Yo)return r.COMPRESSED_R11_EAC;if(n===Zo)return r.COMPRESSED_SIGNED_R11_EAC;if(n===Kr)return r.COMPRESSED_RG11_EAC;if(n===Ko)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===Jo||n===jo||n===Qo||n===el||n===tl||n===nl||n===il||n===sl||n===rl||n===al||n===ol||n===ll||n===cl||n===hl)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Jo)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===jo)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Qo)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===el)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===tl)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===nl)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===il)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===sl)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===rl)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===al)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===ol)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===ll)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===cl)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===hl)return a===ft?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===ul||n===dl||n===fl)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(n===ul)return a===ft?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===dl)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===fl)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===pl||n===ml||n===Jr||n===gl)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(n===pl)return r.COMPRESSED_RED_RGTC1_EXT;if(n===ml)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Jr)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===gl)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Qi?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:t}}var o_=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,l_=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,Th=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new Dr(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new qn({vertexShader:o_,fragmentShader:l_,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new F(new Nn(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},wh=class extends Wn{constructor(e,t){super();let n=this,s=null,r=1,a=null,o="local-floor",l=1,c=null,h=null,d=null,u=null,f=null,g=null,_=typeof XRWebGLBinding<"u",m=new Th,p={},y=t.getContextAttributes(),E=null,b=null,w=[],T=[],x=new He,M=null,I=null,C=new Zt;C.viewport=new At;let N=new Zt;N.viewport=new At;let U=[C,N],k=new Co,A=null,H=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(K){let le=w[K];return le===void 0&&(le=new ws,w[K]=le),le.getTargetRaySpace()},this.getControllerGrip=function(K){let le=w[K];return le===void 0&&(le=new ws,w[K]=le),le.getGripSpace()},this.getHand=function(K){let le=w[K];return le===void 0&&(le=new ws,w[K]=le),le.getHandSpace()};function X(K){let le=T.indexOf(K.inputSource);if(le===-1)return;let Se=w[le];Se!==void 0&&(Se.update(K.inputSource,K.frame,c||a),Se.dispatchEvent({type:K.type,data:K.inputSource}))}function W(){s.removeEventListener("select",X),s.removeEventListener("selectstart",X),s.removeEventListener("selectend",X),s.removeEventListener("squeeze",X),s.removeEventListener("squeezestart",X),s.removeEventListener("squeezeend",X),s.removeEventListener("end",W),s.removeEventListener("inputsourceschange",ne);for(let K=0;K<w.length;K++){let le=T[K];le!==null&&(T[K]=null,w[K].disconnect(le))}A=null,H=null,m.reset();for(let K in p)delete p[K];if(e.setRenderTarget(E),f=null,u=null,d=null,s=null,b=null,Ge.stop(),n.isPresenting=!1,e.setPixelRatio(M),e.setSize(x.width,x.height,!1),I!==null){let K=I.camera;K.fov=I.fov,K.zoom=I.zoom,K.updateProjectionMatrix(),I=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(K){r=K,n.isPresenting===!0&&Oe("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(K){o=K,n.isPresenting===!0&&Oe("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(K){c=K},this.getBaseLayer=function(){return u!==null?u:f},this.getBinding=function(){return d===null&&_&&(d=new XRWebGLBinding(s,t)),d},this.getFrame=function(){return g},this.getSession=function(){return s},this.setSession=async function(K){if(s=K,s!==null){if(E=e.getRenderTarget(),s.addEventListener("select",X),s.addEventListener("selectstart",X),s.addEventListener("selectend",X),s.addEventListener("squeeze",X),s.addEventListener("squeezestart",X),s.addEventListener("squeezeend",X),s.addEventListener("end",W),s.addEventListener("inputsourceschange",ne),y.xrCompatible!==!0&&await t.makeXRCompatible(),M=e.getPixelRatio(),e.getSize(x),_&&"createProjectionLayer"in XRWebGLBinding.prototype){let Se=null,Ie=null,xe=null;y.depth&&(xe=y.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,Se=y.stencil?di:ai,Ie=y.stencil?Qi:Bn);let We={colorFormat:t.RGBA8,depthFormat:xe,scaleFactor:r};d=this.getBinding(),u=d.createProjectionLayer(We),s.updateRenderState({layers:[u]}),e.setPixelRatio(1),e.setSize(u.textureWidth,u.textureHeight,!1),b=new Mn(u.textureWidth,u.textureHeight,{format:Fn,type:fn,depthTexture:new li(u.textureWidth,u.textureHeight,Ie,void 0,void 0,void 0,void 0,void 0,void 0,Se),stencilBuffer:y.stencil,colorSpace:e.outputColorSpace,samples:y.antialias?4:0,resolveDepthBuffer:u.ignoreDepthValues===!1,resolveStencilBuffer:u.ignoreDepthValues===!1,storeMultisampledDepthBuffer:u.ignoreDepthValues===!1,storeMultisampledStencilBuffer:u.ignoreDepthValues===!1})}else{let Se={antialias:y.antialias,alpha:!0,depth:y.depth,stencil:y.stencil,framebufferScaleFactor:r};f=new XRWebGLLayer(s,t,Se),s.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),b=new Mn(f.framebufferWidth,f.framebufferHeight,{format:Fn,type:fn,colorSpace:e.outputColorSpace,stencilBuffer:y.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}b.isXRRenderTarget=!0,this.setFoveation(l),c=null,a=await s.requestReferenceSpace(o),Ge.setContext(s),Ge.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return m.getDepthTexture()};function ne(K){for(let le=0;le<K.removed.length;le++){let Se=K.removed[le],Ie=T.indexOf(Se);Ie>=0&&(T[Ie]=null,w[Ie].disconnect(Se))}for(let le=0;le<K.added.length;le++){let Se=K.added[le],Ie=T.indexOf(Se);if(Ie===-1){for(let We=0;We<w.length;We++)if(We>=T.length){T.push(Se),Ie=We;break}else if(T[We]===null){T[We]=Se,Ie=We;break}if(Ie===-1)break}let xe=w[Ie];xe&&xe.connect(Se)}}function q(K,le){le===null?K.matrixWorld.copy(K.matrix):K.matrixWorld.multiplyMatrices(le.matrixWorld,K.matrix),K.matrixWorldInverse.copy(K.matrixWorld).invert()}this.updateCamera=function(K){if(s===null)return;let le=K.near,Se=K.far;m.texture!==null&&(m.depthNear>0&&(le=m.depthNear),m.depthFar>0&&(Se=m.depthFar)),k.near=N.near=C.near=le,k.far=N.far=C.far=Se,(A!==k.near||H!==k.far)&&(s.updateRenderState({depthNear:k.near,depthFar:k.far}),A=k.near,H=k.far),k.layers.mask=K.layers.mask|6,C.layers.mask=k.layers.mask&-5,N.layers.mask=k.layers.mask&-3;let Ie=K.parent,xe=k.cameras;q(k,Ie);for(let We=0;We<xe.length;We++)q(xe[We],Ie);k.projectionMatrix.copy(C.projectionMatrix),k.projectionMatrixInverse.copy(C.projectionMatrixInverse),I===null&&K.isPerspectiveCamera&&(I={camera:K,fov:K.fov,zoom:K.zoom}),Q(K,k,Ie)};function Q(K,le,Se){Se===null?K.matrix.copy(le.matrixWorld):(K.matrix.copy(Se.matrixWorld),K.matrix.invert(),K.matrix.multiply(le.matrixWorld)),K.matrix.decompose(K.position,K.quaternion,K.scale),K.updateMatrixWorld(!0),K.projectionMatrix.copy(le.projectionMatrix),K.projectionMatrixInverse.copy(le.projectionMatrixInverse),K.isPerspectiveCamera&&(K.fov=Xi*2*Math.atan(1/K.projectionMatrix.elements[5]),K.zoom=1)}this.getCamera=function(){return k},this.getFoveation=function(){if(!(u===null&&f===null))return l},this.setFoveation=function(K){l=K,u!==null&&(u.fixedFoveation=K),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=K)},this.hasDepthSensing=function(){return m.texture!==null},this.getDepthSensingMesh=function(){return m.getMesh(k)},this.getCameraTexture=function(K){return p[K]};let te=null;function ve(K,le){if(h=le.getViewerPose(c||a),g=le,h!==null){let Se=h.views;f!==null&&(e.setRenderTargetFramebuffer(b,f.framebuffer),e.setRenderTarget(b));let Ie=!1;Se.length!==k.cameras.length&&(k.cameras.length=0,Ie=!0);for(let Ne=0;Ne<Se.length;Ne++){let lt=Se[Ne],ht=null;if(f!==null)ht=f.getViewport(lt);else{let It=d.getViewSubImage(u,lt);ht=It.viewport,Ne===0&&(e.setRenderTargetTextures(b,It.colorTexture,It.depthStencilTexture),e.setRenderTarget(b))}let Ze=U[Ne];Ze===void 0&&(Ze=new Zt,Ze.layers.enable(Ne),Ze.viewport=new At,U[Ne]=Ze),Ze.matrix.fromArray(lt.transform.matrix),Ze.matrix.decompose(Ze.position,Ze.quaternion,Ze.scale),Ze.projectionMatrix.fromArray(lt.projectionMatrix),Ze.projectionMatrixInverse.copy(Ze.projectionMatrix).invert(),Ze.viewport.set(ht.x,ht.y,ht.width,ht.height),Ne===0&&(k.matrix.copy(Ze.matrix),k.matrix.decompose(k.position,k.quaternion,k.scale)),Ie===!0&&k.cameras.push(Ze)}let xe=s.enabledFeatures;if(xe&&xe.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&_){d=n.getBinding();let Ne=d.getDepthInformation(Se[0]);Ne&&Ne.isValid&&Ne.texture&&m.init(Ne,s.renderState)}if(xe&&xe.includes("camera-access")&&_){e.state.unbindTexture(),d=n.getBinding();for(let Ne=0;Ne<Se.length;Ne++){let lt=Se[Ne].camera;if(lt){let ht=p[lt];ht||(ht=new Dr,p[lt]=ht);let Ze=d.getCameraImage(lt);ht.sourceTexture=Ze}}}}for(let Se=0;Se<w.length;Se++){let Ie=T[Se],xe=w[Se];Ie!==null&&xe!==void 0&&xe.update(Ie,le,c||a)}te&&te(K,le),le.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:le}),g=null}let Ge=new Xd;Ge.setAnimationLoop(ve),this.setAnimationLoop=function(K){te=K},this.dispose=function(){}}},c_=new yt,nf=new $e;nf.set(-1,0,0,0,1,0,0,0,1);function h_(i,e){function t(m,p){m.matrixAutoUpdate===!0&&m.updateMatrix(),p.value.copy(m.matrix)}function n(m,p){p.color.getRGB(m.fogColor.value,fh(i)),p.isFog?(m.fogNear.value=p.near,m.fogFar.value=p.far):p.isFogExp2&&(m.fogDensity.value=p.density)}function s(m,p,y,E,b){p.isNodeMaterial?p.uniformsNeedUpdate=!1:p.isMeshBasicMaterial?r(m,p):p.isMeshLambertMaterial?(r(m,p),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)):p.isMeshToonMaterial?(r(m,p),d(m,p)):p.isMeshPhongMaterial?(r(m,p),h(m,p),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)):p.isMeshStandardMaterial?(r(m,p),u(m,p),p.isMeshPhysicalMaterial&&f(m,p,b)):p.isMeshMatcapMaterial?(r(m,p),g(m,p)):p.isMeshDepthMaterial?r(m,p):p.isMeshDistanceMaterial?(r(m,p),_(m,p)):p.isMeshNormalMaterial?r(m,p):p.isLineBasicMaterial?(a(m,p),p.isLineDashedMaterial&&o(m,p)):p.isPointsMaterial?l(m,p,y,E):p.isSpriteMaterial?c(m,p):p.isShadowMaterial?(m.color.value.copy(p.color),m.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function r(m,p){m.opacity.value=p.opacity,p.color&&m.diffuse.value.copy(p.color),p.emissive&&m.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(m.map.value=p.map,t(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,t(p.alphaMap,m.alphaMapTransform)),p.bumpMap&&(m.bumpMap.value=p.bumpMap,t(p.bumpMap,m.bumpMapTransform),m.bumpScale.value=p.bumpScale,p.side===un&&(m.bumpScale.value*=-1)),p.normalMap&&(m.normalMap.value=p.normalMap,t(p.normalMap,m.normalMapTransform),m.normalScale.value.copy(p.normalScale),p.side===un&&m.normalScale.value.negate()),p.displacementMap&&(m.displacementMap.value=p.displacementMap,t(p.displacementMap,m.displacementMapTransform),m.displacementScale.value=p.displacementScale,m.displacementBias.value=p.displacementBias),p.emissiveMap&&(m.emissiveMap.value=p.emissiveMap,t(p.emissiveMap,m.emissiveMapTransform)),p.specularMap&&(m.specularMap.value=p.specularMap,t(p.specularMap,m.specularMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest);let y=e.get(p),E=y.envMap,b=y.envMapRotation;E&&(m.envMap.value=E,m.envMapRotation.value.setFromMatrix4(c_.makeRotationFromEuler(b)).transpose(),E.isCubeTexture&&E.isRenderTargetTexture===!1&&m.envMapRotation.value.premultiply(nf),m.reflectivity.value=p.reflectivity,m.ior.value=p.ior,m.refractionRatio.value=p.refractionRatio),p.lightMap&&(m.lightMap.value=p.lightMap,m.lightMapIntensity.value=p.lightMapIntensity,t(p.lightMap,m.lightMapTransform)),p.aoMap&&(m.aoMap.value=p.aoMap,m.aoMapIntensity.value=p.aoMapIntensity,t(p.aoMap,m.aoMapTransform))}function a(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,p.map&&(m.map.value=p.map,t(p.map,m.mapTransform))}function o(m,p){m.dashSize.value=p.dashSize,m.totalSize.value=p.dashSize+p.gapSize,m.scale.value=p.scale}function l(m,p,y,E){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.size.value=p.size*y,m.scale.value=E*.5,p.map&&(m.map.value=p.map,t(p.map,m.uvTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,t(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function c(m,p){m.diffuse.value.copy(p.color),m.opacity.value=p.opacity,m.rotation.value=p.rotation,p.map&&(m.map.value=p.map,t(p.map,m.mapTransform)),p.alphaMap&&(m.alphaMap.value=p.alphaMap,t(p.alphaMap,m.alphaMapTransform)),p.alphaTest>0&&(m.alphaTest.value=p.alphaTest)}function h(m,p){m.specular.value.copy(p.specular),m.shininess.value=Math.max(p.shininess,1e-4)}function d(m,p){p.gradientMap&&(m.gradientMap.value=p.gradientMap)}function u(m,p){m.metalness.value=p.metalness,p.metalnessMap&&(m.metalnessMap.value=p.metalnessMap,t(p.metalnessMap,m.metalnessMapTransform)),m.roughness.value=p.roughness,p.roughnessMap&&(m.roughnessMap.value=p.roughnessMap,t(p.roughnessMap,m.roughnessMapTransform)),p.envMap&&(m.envMapIntensity.value=p.envMapIntensity)}function f(m,p,y){m.ior.value=p.ior,p.diffuseRoughness>0&&(m.diffuseRoughness.value=p.diffuseRoughness,p.diffuseRoughnessMap&&(m.diffuseRoughnessMap.value=p.diffuseRoughnessMap,t(p.diffuseRoughnessMap,m.diffuseRoughnessMapTransform))),p.sheen>0&&(m.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),m.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(m.sheenColorMap.value=p.sheenColorMap,t(p.sheenColorMap,m.sheenColorMapTransform)),p.sheenRoughnessMap&&(m.sheenRoughnessMap.value=p.sheenRoughnessMap,t(p.sheenRoughnessMap,m.sheenRoughnessMapTransform))),p.clearcoat>0&&(m.clearcoat.value=p.clearcoat,m.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(m.clearcoatMap.value=p.clearcoatMap,t(p.clearcoatMap,m.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,t(p.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(m.clearcoatNormalMap.value=p.clearcoatNormalMap,t(p.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===un&&m.clearcoatNormalScale.value.negate())),p.dispersion>0&&(m.dispersion.value=p.dispersion),p.retroreflectivity>0&&(m.retroreflectivity.value=p.retroreflectivity),p.iridescence>0&&(m.iridescence.value=p.iridescence,m.iridescenceIOR.value=p.iridescenceIOR,m.iridescenceThicknessMinimum.value=p.iridescenceThicknessMinimum,m.iridescenceThicknessMaximum.value=p.iridescenceThicknessMaximum,p.iridescenceMap&&(m.iridescenceMap.value=p.iridescenceMap,t(p.iridescenceMap,m.iridescenceMapTransform)),p.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=p.iridescenceThicknessMap,t(p.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),p.transmission>0&&(m.transmission.value=p.transmission,m.transmissionSamplerMap.value=y.texture,m.transmissionSamplerSize.value.set(y.width,y.height),p.transmissionMap&&(m.transmissionMap.value=p.transmissionMap,t(p.transmissionMap,m.transmissionMapTransform)),m.thickness.value=p.thickness,p.thicknessMap&&(m.thicknessMap.value=p.thicknessMap,t(p.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=p.attenuationDistance,m.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(m.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(m.anisotropyMap.value=p.anisotropyMap,t(p.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=p.specularIntensity,m.specularColor.value.copy(p.specularColor),p.specularColorMap&&(m.specularColorMap.value=p.specularColorMap,t(p.specularColorMap,m.specularColorMapTransform)),p.specularIntensityMap&&(m.specularIntensityMap.value=p.specularIntensityMap,t(p.specularIntensityMap,m.specularIntensityMapTransform))}function g(m,p){p.matcap&&(m.matcap.value=p.matcap)}function _(m,p){let y=e.get(p).light;m.referencePosition.value.setFromMatrixPosition(y.matrixWorld),m.nearDistance.value=y.shadow.camera.near,m.farDistance.value=y.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function u_(i,e,t,n){let s={},r={};function a(y,E){let b=E.program;n.uniformBlockBinding(y,b,s[y.id])}function o(y,E){let b=s[y.id];b===void 0&&(g(y),b=l(y),s[y.id]=b,y.addEventListener("dispose",m));let w=E.program;n.updateUBOMapping(y,w);let T=e.render.frame;r[y.id]!==T&&(c(y),r[y.id]=T)}function l(y){let E=i.createBuffer(),b=y.__size,w=y.usage;return i.bindBuffer(i.UNIFORM_BUFFER,E),i.bufferData(i.UNIFORM_BUFFER,b,w),i.bindBuffer(i.UNIFORM_BUFFER,null),E}function c(y){let E=s[y.id],b=y.uniforms,w=y.__cache;i.bindBuffer(i.UNIFORM_BUFFER,E);for(let T=0,x=b.length;T<x;T++){let M=b[T];if(Array.isArray(M))for(let I=0,C=M.length;I<C;I++)h(M[I],T,I,w);else h(M,T,0,w)}i.bindBuffer(i.UNIFORM_BUFFER,null)}function h(y,E,b,w){if(u(y,E,b,w)===!0){let T=y.__offset,x=y.value;if(Array.isArray(x)){let M=0;for(let I=0;I<x.length;I++){let C=x[I],N=_(C,!0);d(C,y.__data,M),M+=N.storage/Float32Array.BYTES_PER_ELEMENT}}else d(x,y.__data,0);i.bufferSubData(i.UNIFORM_BUFFER,T,y.__data)}}function d(y,E,b){typeof y=="number"||typeof y=="boolean"?E[b]=y:y.isMatrix3?(E[b]=y.elements[0],E[b+1]=y.elements[1],E[b+2]=y.elements[2],E[b+3]=0,E[b+4]=y.elements[3],E[b+5]=y.elements[4],E[b+6]=y.elements[5],E[b+7]=0,E[b+8]=y.elements[6],E[b+9]=y.elements[7],E[b+10]=y.elements[8],E[b+11]=0):ArrayBuffer.isView(y)?E.set(y.subarray(0,E.length-b),b):y.toArray(E,b)}function u(y,E,b,w){let T=y.value,x=E+"_"+b;if(Array.isArray(T)){w[x]===void 0&&(w[x]=[]);let M=w[x],I=!1;for(let C=0;C<T.length;C++)f(T[C],M,C)===!0&&(I=!0);return I}return f(T,w,x)}function f(y,E,b){if(E[b]===void 0)return typeof y=="number"||typeof y=="boolean"?E[b]=y:ArrayBuffer.isView(y)?E[b]=y.slice():E[b]=y.clone(),!0;{let w=E[b];if(typeof y=="number"||typeof y=="boolean"){if(w!==y)return E[b]=y,!0}else{if(ArrayBuffer.isView(y))return!0;if(w.equals(y)===!1)return w.copy(y),!0}}return!1}function g(y){let E=y.uniforms,b=0,w=16;for(let x=0,M=E.length;x<M;x++){let I=Array.isArray(E[x])?E[x]:[E[x]];for(let C=0,N=I.length;C<N;C++){let U=I[C],k=Array.isArray(U.value)?U.value:[U.value],A=Array.isArray(E[x])||Array.isArray(U.value),H=b;for(let W=0,ne=k.length;W<ne;W++){let q=k[W],Q=_(q,A),te=b%w,ve=te%Q.boundary,Ge=te+ve;b+=ve,Ge!==0&&w-Ge<Q.storage&&(b+=w-Ge),W===0&&(H=b),b+=Q.storage}let X=U.type==="int"?Int32Array:U.type==="uint"?Uint32Array:Float32Array;U.__data=new X((b-H)/Float32Array.BYTES_PER_ELEMENT),U.__offset=H}}let T=b%w;return T>0&&(b+=w-T),y.__size=b,y.__cache={},this}function _(y,E){let b={boundary:0,storage:0};return typeof y=="number"||typeof y=="boolean"?(b.boundary=4,b.storage=4):y.isVector2?(b.boundary=8,b.storage=8):y.isVector3||y.isColor?(b.boundary=16,b.storage=12):y.isVector4?(b.boundary=16,b.storage=16):y.isMatrix3?(b.boundary=16,b.storage=48):y.isMatrix4?(b.boundary=16,b.storage=64):y.isTexture?Oe("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(y)?(b.boundary=16,b.storage=y.byteLength):Oe("WebGLRenderer: Unsupported uniform value type.",y),E===!0&&(b.boundary=16,b.storage=Math.ceil(b.storage/16)*16),b}function m(y){let E=y.target;E.removeEventListener("dispose",m),i.deleteBuffer(s[E.id]),delete s[E.id],delete r[E.id]}function p(){for(let y in s)i.deleteBuffer(s[y]);s={},r={}}return{bind:a,update:o,dispose:p}}var d_=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Zn=null;function f_(){return Zn===null&&(Zn=new co(d_,16,16,Ii,On),Zn.name="DFG_LUT",Zn.minFilter=cn,Zn.magFilter=cn,Zn.wrapS=Vn,Zn.wrapT=Vn,Zn.generateMipmaps=!1,Zn.needsUpdate=!0),Zn}var bl=class{constructor(e={}){let{canvas:t=gd(),context:n=null,depth:s=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:d=!1,reversedDepthBuffer:u=!1,outputBufferType:f=fn}=e;this.isWebGLRenderer=!0;let g;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");g=n.getContextAttributes().alpha}else g=a;let _=f,m=new Set([Ho,ko,Fo]),p=new Set([fn,Bn,Bs,Qi,Uo,Oo]),y=new Uint32Array(4),E=new Int32Array(4),b={textures:[],min:[],max:[],resolution:[]},w=null,T=null,x=[],M=[],I=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=Yn,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let C=this,N=!1,U=null,k=null,A=null,H=null;this._outputColorSpace=vt;let X=0,W=0,ne=null,q=-1,Q=null,te=new At,ve=new At,Ge=null,K=new Ve(0),le=0,Se=t.width,Ie=t.height,xe=1,We=null,bt=null,Ne=new At(0,0,Se,Ie),lt=new At(0,0,Se,Ie),ht=!1,Ze=new wi,It=new ho,_t=!1,qt=!1,Fe=new yt,et=new L,nt=new At,Lt={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},rn=!1;function bn(){return ne===null?xe:1}let O=n;function Sn(S,B){return t.getContext(S,B)}let Tt,wt,ge,Bt,ke,Xe,R,v,G,se,ee,ce,pe,Z,J,ue,D,j,Y,de,oe,he,De;try{let S={alpha:!0,depth:s,stencil:r,antialias:o,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:d};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${"187"}`),t.addEventListener("webglcontextlost",Be,!1),t.addEventListener("webglcontextrestored",Ke,!1),t.addEventListener("webglcontextcreationerror",ye,!1),O===null){let B="webgl2";if(O=Sn(B,S),O===null)throw Sn(B)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}Je()}catch(S){throw t.removeEventListener("webglcontextlost",Be,!1),t.removeEventListener("webglcontextrestored",Ke,!1),t.removeEventListener("webglcontextcreationerror",ye,!1),ze("WebGLRenderer: "+S.message),S}function Je(){Tt=new Ex(O),Tt.init(),oe=new a_(O,Tt),wt=new fx(O,Tt,e,oe),ge=new s_(O,Tt),wt.reversedDepthBuffer&&u&&ge.buffers.depth.setReversed(!0),k=O.createFramebuffer(),A=O.createFramebuffer(),H=O.createFramebuffer(),Bt=new Ax(O),ke=new Wy,Xe=new r_(O,Tt,ge,ke,wt,oe,Bt),R=new Sx(C),v=new Cm(O),he=new ux(O,v),G=new Tx(O,v,Bt,he),se=new Cx(O,G,v,he,Bt),j=new Rx(O,wt,Xe),J=new px(ke),ee=new Vy(C,R,Tt,wt,he,J),ce=new h_(C,ke),pe=new Xy,Z=new jy(Tt),D=new hx(C,R,ge,se,g,l),ue=new i_(C,se,wt),De=new u_(O,Bt,wt,ge),Y=new dx(O,Tt,Bt),de=new wx(O,Tt,Bt),Bt.programs=ee.programs,C.capabilities=wt,C.extensions=Tt,C.properties=ke,C.renderLists=pe,C.shadowMap=ue,C.state=ge,C.info=Bt}_!==fn&&(I=new Ix(_,t.width,t.height,o,s,r));let ae=new wh(C,O);this.xr=ae,this.getContext=function(){return O},this.getContextAttributes=function(){return O.getContextAttributes()},this.forceContextLoss=function(){let S=Tt.get("WEBGL_lose_context");S&&S.loseContext()},this.forceContextRestore=function(){let S=Tt.get("WEBGL_lose_context");S&&S.restoreContext()},this.getPixelRatio=function(){return xe},this.setPixelRatio=function(S){S!==void 0&&(xe=S,this.setSize(Se,Ie,!1))},this.getSize=function(S){return S.set(Se,Ie)},this.setSize=function(S,B,$=!0){if(ae.isPresenting){Oe("WebGLRenderer: Can't change size while VR device is presenting.");return}Se=S,Ie=B,t.width=Math.floor(S*xe),t.height=Math.floor(B*xe),$===!0&&(t.style.width=S+"px",t.style.height=B+"px"),I!==null&&I.setSize(t.width,t.height),this.setViewport(0,0,S,B)},this.getDrawingBufferSize=function(S){return S.set(Se*xe,Ie*xe).floor()},this.setDrawingBufferSize=function(S,B,$){Se=S,Ie=B,xe=$,t.width=Math.floor(S*$),t.height=Math.floor(B*$),this.setViewport(0,0,S,B)},this.setEffects=function(S){if(_===fn){ze("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(S){for(let B=0;B<S.length;B++)if(S[B].isOutputPass===!0){Oe("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}I.setEffects(S||[])},this.getCurrentViewport=function(S){return S.copy(te)},this.getViewport=function(S){return S.copy(Ne)},this.setViewport=function(S,B,$,z){S.isVector4?Ne.set(S.x,S.y,S.z,S.w):Ne.set(S,B,$,z),ge.viewport(te.copy(Ne).multiplyScalar(bn()).round())},this.getScissor=function(S){return S.copy(lt)},this.setScissor=function(S,B,$,z){S.isVector4?lt.set(S.x,S.y,S.z,S.w):lt.set(S,B,$,z),ge.scissor(ve.copy(lt).multiplyScalar(bn()).round())},this.getScissorTest=function(){return ht},this.setScissorTest=function(S){ge.setScissorTest(ht=S)},this.setOpaqueSort=function(S){We=S},this.setTransparentSort=function(S){bt=S},this.getClearColor=function(S){return S.copy(D.getClearColor())},this.setClearColor=function(){D.setClearColor(...arguments)},this.getClearAlpha=function(){return D.getClearAlpha()},this.setClearAlpha=function(){D.setClearAlpha(...arguments)},this.clear=function(S=!0,B=!0,$=!0){let z=0;if(S){let V=!1;if(ne!==null){let me=ne.texture.format;V=m.has(me)}if(V){let me=ne.texture.type,Ee=p.has(me),fe=D.getClearColor(),Me=D.getClearAlpha(),Pe=fe.r,qe=fe.g,it=fe.b;Ee?(y[0]=Pe,y[1]=qe,y[2]=it,y[3]=Me,O.clearBufferuiv(O.COLOR,0,y)):(E[0]=Pe,E[1]=qe,E[2]=it,E[3]=Me,O.clearBufferiv(O.COLOR,0,E))}else z|=O.COLOR_BUFFER_BIT}B&&(z|=O.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),$&&(z|=O.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),z!==0&&O.clear(z)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(S){S.setRenderer(this),U=S},this.dispose=function(){t.removeEventListener("webglcontextlost",Be,!1),t.removeEventListener("webglcontextrestored",Ke,!1),t.removeEventListener("webglcontextcreationerror",ye,!1),D.dispose(),pe.dispose(),Z.dispose(),Xe.dispose(),ke.dispose(),R.dispose(),se.dispose(),G.dispose(),he.dispose(),De.dispose(),ee.dispose(),ae.dispose(),ae.removeEventListener("sessionstart",Vh),ae.removeEventListener("sessionend",Wh),ki.stop()};function Be(S){S.preventDefault(),Sr("WebGLRenderer: Context Lost."),N=!0}function Ke(){Sr("WebGLRenderer: Context Restored."),N=!1;let S=Bt.autoReset,B=ue.enabled,$=ue.autoUpdate,z=ue.needsUpdate,V=ue.type;Je(),Bt.autoReset=S,ue.enabled=B,ue.autoUpdate=$,ue.needsUpdate=z,ue.type=V}function ye(S){ze("WebGLRenderer: A WebGL context could not be created. Reason: ",S.statusMessage)}function pt(S){let B=S.target;B.removeEventListener("dispose",pt),Ft(B)}function Ft(S){mi(S),ke.remove(S)}function mi(S){let B=ke.get(S).programs;B!==void 0&&(B.forEach(function($){ee.releaseProgram($)}),S.isShaderMaterial&&ee.releaseShaderCache(S))}this.renderBufferDirect=function(S,B,$,z,V,me){B===null&&(B=Lt);let Ee=V.isMesh&&V.matrixWorld.determinantAffine()<0,fe=Cp(S,B,$,z,V);ge.setMaterial(z,Ee);let Me=$.index,Pe=1;if(z.wireframe===!0){if(Me=G.getWireframeAttribute($),Me===void 0)return;Pe=2}let qe=$.drawRange,it=$.attributes.position,we=qe.start*Pe,st=(qe.start+qe.count)*Pe;me!==null&&(we=Math.max(we,me.start*Pe),st=Math.min(st,(me.start+me.count)*Pe)),Me!==null?(we=Math.max(we,0),st=Math.min(st,Me.count)):it!=null&&(we=Math.max(we,0),st=Math.min(st,it.count));let Dt=st-we;if(Dt<0||Dt===1/0)return;he.setup(V,z,fe,$,Me);let Mt,xt=Y;if(Me!==null&&(Mt=v.get(Me),xt=de,xt.setIndex(Mt)),V.isMesh)z.wireframe===!0?(ge.setLineWidth(z.wireframeLinewidth*bn()),xt.setMode(O.LINES)):xt.setMode(O.TRIANGLES);else if(V.isLine){let Jt=z.linewidth;Jt===void 0&&(Jt=1),ge.setLineWidth(Jt*bn()),V.isLineSegments?xt.setMode(O.LINES):V.isLineLoop?xt.setMode(O.LINE_LOOP):xt.setMode(O.LINE_STRIP)}else V.isPoints?xt.setMode(O.POINTS):V.isSprite&&xt.setMode(O.TRIANGLES);if(V.isBatchedMesh)if(Tt.get("WEBGL_multi_draw"))xt.renderMultiDraw(V._multiDrawStarts,V._multiDrawCounts,V._multiDrawCount);else{let Jt=V._multiDrawStarts,Ae=V._multiDrawCounts,an=V._multiDrawCount,ut=Me?v.get(Me).bytesPerElement:1,Hi=ke.get(z).currentProgram.getUniforms();for(let jt=0;jt<an;jt++)Hi.setValue(O,"_gl_DrawID",jt),xt.render(Jt[jt]/ut,Ae[jt])}else if(V.isInstancedMesh)xt.renderInstances(we,Dt,V.count);else if($.isInstancedBufferGeometry){let Jt=$._maxInstanceCount!==void 0?$._maxInstanceCount:1/0,Ae=Math.min($.instanceCount,Jt);xt.renderInstances(we,Dt,Ae)}else xt.render(we,Dt)};function Gh(S,B,$,z){U!==null&&S.isNodeMaterial&&U.setObject(z,S),_t===!0&&J.setState(S,$,!1),S.transparent===!0&&S.side===$t&&S.forceSinglePass===!1?(S.side=un,S.needsUpdate=!0,rr(S,B,z),S.side=Pi,S.needsUpdate=!0,rr(S,B,z),S.side=$t):rr(S,B,z)}this.compile=function(S,B,$=null){$===null&&($=S),U!==null&&U.renderStart(S,B,$),T=Z.get($),T.init(B),M.push(T),$.traverseVisible(function(V){V.isLight&&V.layers.test(B.layers)&&(T.pushLight(V),V.castShadow&&T.pushShadow(V))}),S!==$&&S.traverseVisible(function(V){V.isLight&&V.layers.test(B.layers)&&(T.pushLight(V),V.castShadow&&T.pushShadow(V))}),T.setupLights(),U!==null&&U.updateLights(T.state.lightsArray),qt=this.localClippingEnabled,_t=J.init(this.clippingPlanes,qt),_t===!0&&J.setGlobalState(this.clippingPlanes,B),U!==null&&ue.render(T.state.shadowsArray,$,B);let z=new Set;return S.traverse(function(V){if(!(V.isMesh||V.isPoints||V.isLine||V.isSprite))return;let me=V.material;if(me)if(Array.isArray(me))for(let Ee=0;Ee<me.length;Ee++){let fe=me[Ee];Gh(fe,$,B,V),z.add(fe)}else Gh(me,$,B,V),z.add(me)}),T=M.pop(),U!==null&&U.renderEnd(),z},this.compileAsync=function(S,B,$=null){let z=this.compile(S,B,$);return new Promise(V=>{function me(){if(z.forEach(function(Ee){let Me=ke.get(Ee).currentProgram;(Me===void 0||Me.isReady())&&z.delete(Ee)}),z.size===0){V(S);return}setTimeout(me,10)}Tt.get("KHR_parallel_shader_compile")!==null?me():setTimeout(me,10)})};let ic=null;function Ap(S){ic&&ic(S)}function Vh(){ki.stop()}function Wh(){ki.start()}let ki=new Xd;ki.setAnimationLoop(Ap),typeof self<"u"&&ki.setContext(self),this.setAnimationLoop=function(S){ic=S,ae.setAnimationLoop(S),S===null?ki.stop():ki.start()},ae.addEventListener("sessionstart",Vh),ae.addEventListener("sessionend",Wh),this.render=function(S,B){if(B!==void 0&&B.isCamera!==!0){ze("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(N===!0)return;U!==null&&U.renderStart(S,B);let $=ae.enabled===!0&&ae.isPresenting===!0,z=I!==null&&(ne===null||$)&&I.begin(C,ne);if(S.matrixWorldAutoUpdate===!0&&S.updateMatrixWorld(),B.parent===null&&B.matrixWorldAutoUpdate===!0&&B.updateMatrixWorld(),ae.enabled===!0&&ae.isPresenting===!0&&(I===null||I.isCompositing()===!1)&&(ae.cameraAutoUpdate===!0&&ae.updateCamera(B),B=ae.getCamera()),S.isScene===!0&&S.onBeforeRender(C,S,B,ne),T=Z.get(S,M.length),T.init(B),T.state.textureUnits=Xe.getTextureUnits(),M.push(T),Fe.multiplyMatrices(B.projectionMatrix,B.matrixWorldInverse),B.isArrayCamera?It.setFromArrayCamera(B):Ze.setFromProjectionMatrix(Fe,Tn,B.reversedDepth),qt=this.localClippingEnabled,_t=J.init(this.clippingPlanes,qt),w=pe.get(S,x.length),w.init(),x.push(w),this.info.render.frame++,ae.enabled===!0&&ae.isPresenting===!0){let Ee=C.xr.getDepthSensingMesh();Ee!==null&&sc(Ee,B,-1/0,C.sortObjects)}sc(S,B,0,C.sortObjects),w.finish(),U!==null&&U.updateLights(T.state.lightsArray),C.sortObjects===!0&&w.sort(We,bt),rn=ae.enabled===!1||ae.isPresenting===!1||ae.hasDepthSensing()===!1,rn&&D.addToRenderList(w,S),this.info.autoReset===!0&&this.info.reset(),_t===!0&&J.beginShadows();let V=T.state.shadowsArray;if(ue.render(V,S,B),_t===!0&&J.endShadows(),(z&&I.hasRenderPass())===!1){let Ee=w.opaque,fe=w.transmissive;if(T.setupLights(),B.isArrayCamera){let Me=B.cameras;if(fe.length>0)for(let Pe=0,qe=Me.length;Pe<qe;Pe++){let it=Me[Pe];Xh(Ee,fe,S,it)}rn&&D.render(S);for(let Pe=0,qe=Me.length;Pe<qe;Pe++){let it=Me[Pe];$h(w,S,it,it.viewport)}}else fe.length>0&&Xh(Ee,fe,S,B),rn&&D.render(S),$h(w,S,B)}ne!==null&&W===0&&(Xe.updateMultisampleRenderTarget(ne),Xe.updateRenderTargetMipmap(ne)),z&&I.end(C),S.isScene===!0&&S.onAfterRender(C,S,B),he.resetDefaultState(),q=-1,Q=null,M.pop(),M.length>0?(T=M[M.length-1],Xe.setTextureUnits(T.state.textureUnits),_t===!0&&J.setGlobalState(C.clippingPlanes,T.state.camera)):T=null,x.pop(),x.length>0?w=x[x.length-1]:w=null,U!==null&&U.renderEnd()};function sc(S,B,$,z){if(S.visible===!1)return;if(S.layers.test(B.layers)){if(S.isGroup)$=S.renderOrder;else if(S.isLOD)S.autoUpdate===!0&&S.update(B);else if(S.isLight)T.pushLight(S),S.castShadow&&T.pushShadow(S);else if(S.isSprite){let Ee=B.isArrayCamera?It:Ze;if(!S.frustumCulled||S.intersectsFrustum(Ee)){z&&nt.setFromMatrixPosition(S.matrixWorld).applyMatrix4(Fe);let fe=se.update(S),Me=S.material;Me.visible&&w.push(S,fe,Me,$,nt.z,null,B)}}else if(S.isMesh||S.isLine||S.isPoints){let Ee=B.isArrayCamera?It:Ze;if(!S.frustumCulled||S.intersectsFrustum(Ee)){let fe=se.update(S),Me=S.material;if(z&&(S.boundingSphere!==void 0?(S.boundingSphere===null&&S.computeBoundingSphere(),nt.copy(S.boundingSphere.center)):(fe.boundingSphere===null&&fe.computeBoundingSphere(),nt.copy(fe.boundingSphere.center)),nt.applyMatrix4(S.matrixWorld).applyMatrix4(Fe)),Array.isArray(Me)){let Pe=fe.groups;for(let qe=0,it=Pe.length;qe<it;qe++){let we=Pe[qe],st=Me[we.materialIndex];st&&st.visible&&w.push(S,fe,st,$,nt.z,we,B)}}else Me.visible&&w.push(S,fe,Me,$,nt.z,null,B)}}}let me=S.children;for(let Ee=0,fe=me.length;Ee<fe;Ee++)sc(me[Ee],B,$,z)}function $h(S,B,$,z){let{opaque:V,transmissive:me,transparent:Ee}=S;T.setupLightsView($),_t===!0&&J.setGlobalState(C.clippingPlanes,$),z&&ge.viewport(te.copy(z)),V.length>0&&fa(V,B,$),me.length>0&&fa(me,B,$),Ee.length>0&&fa(Ee,B,$),ge.buffers.depth.setTest(!0),ge.buffers.depth.setMask(!0),ge.buffers.color.setMask(!0),ge.setPolygonOffset(!1)}function Xh(S,B,$,z){if(($.isScene===!0?$.overrideMaterial:null)!==null)return;if(T.state.transmissionRenderTarget[z.id]===void 0){let we=Tt.has("EXT_color_buffer_half_float")||Tt.has("EXT_color_buffer_float");T.state.transmissionRenderTarget[z.id]=new Mn(1,1,{generateMipmaps:!0,type:we?On:fn,minFilter:ui,samples:Math.max(4,wt.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:rt.workingColorSpace})}let me=T.state.transmissionRenderTarget[z.id],Ee=z.viewport||te;me.setSize(Ee.z*C.transmissionResolutionScale,Ee.w*C.transmissionResolutionScale);let fe=C.getRenderTarget(),Me=C.getActiveCubeFace(),Pe=C.getActiveMipmapLevel();C.setRenderTarget(me),C.getClearColor(K),le=C.getClearAlpha(),le<1&&C.setClearColor(16777215,.5),C.clear(),rn&&D.render($);let qe=C.toneMapping;C.toneMapping=Yn;let it=z.viewport;if(z.viewport!==void 0&&(z.viewport=void 0),T.setupLightsView(z),_t===!0&&J.setGlobalState(C.clippingPlanes,z),fa(S,$,z),Xe.updateMultisampleRenderTarget(me),Xe.updateRenderTargetMipmap(me),Tt.has("WEBGL_multisampled_render_to_texture")===!1){let we=!1;for(let st=0,Dt=B.length;st<Dt;st++){let Mt=B[st],{object:xt,geometry:Jt,material:Ae,group:an}=Mt;if(Ae.side===$t&&xt.layers.test(z.layers)){let ut=Ae.side;Ae.side=un,Ae.needsUpdate=!0,qh(xt,$,z,Jt,Ae,an),Ae.side=ut,Ae.needsUpdate=!0,we=!0}}we===!0&&(Xe.updateMultisampleRenderTarget(me),Xe.updateRenderTargetMipmap(me))}C.setRenderTarget(fe,Me,Pe),C.setClearColor(K,le),it!==void 0&&(z.viewport=it),C.toneMapping=qe}function fa(S,B,$){let z=B.isScene===!0?B.overrideMaterial:null;for(let V=0,me=S.length;V<me;V++){let Ee=S[V],{object:fe,geometry:Me,group:Pe}=Ee,qe=Ee.material;qe.allowOverride===!0&&z!==null&&(qe=z),fe.layers.test($.layers)&&qh(fe,B,$,Me,qe,Pe)}}function qh(S,B,$,z,V,me){U!==null&&V.isNodeMaterial&&U.setObject(S,V),S.onBeforeRender(C,B,$,z,V,me),S.modelViewMatrix.multiplyMatrices($.matrixWorldInverse,S.matrixWorld),S.normalMatrix.getNormalMatrix(S.modelViewMatrix),V.onBeforeRender(C,B,$,z,S,me),V.transparent===!0&&V.side===$t&&V.forceSinglePass===!1?(V.side=un,V.needsUpdate=!0,C.renderBufferDirect($,B,z,V,S,me),V.side=Pi,V.needsUpdate=!0,C.renderBufferDirect($,B,z,V,S,me),V.side=$t):C.renderBufferDirect($,B,z,V,S,me),S.onAfterRender(C,B,$,z,V,me)}function Yh(S){let B=0;for(let $ of S)$.texture!==null&&B++;return B}function rr(S,B,$){B.isScene!==!0&&(B=Lt);let z=ke.get(S),V=T.state.lights,me=T.state.shadowsArray,Ee=V.state.version,fe=ee.getParameters(S,V.state,me,B,$,T.state.lightProbeGridArray),Me=ee.getProgramCacheKey(fe),Pe=z.programs;z.environment=S.isMeshStandardMaterial||S.isMeshLambertMaterial||S.isMeshPhongMaterial?B.environment:null,z.fog=B.fog;let qe=S.isMeshStandardMaterial||S.isMeshLambertMaterial&&!S.envMap||S.isMeshPhongMaterial&&!S.envMap;z.envMap=R.get(S.envMap||z.environment,qe),z.envMapRotation=z.environment!==null&&S.envMap===null?B.environmentRotation:S.envMapRotation,Pe===void 0&&(S.addEventListener("dispose",pt),Pe=new Map,z.programs=Pe,z.programVariants=new Map);let it=Pe.get(Me);if(it!==void 0){if(z.currentProgram===it&&z.lightsStateVersion===Ee)return Kh(S,fe),it}else fe.uniforms=ee.getUniforms(S),U!==null&&S.isNodeMaterial&&U.build(S,$,fe),S.onBeforeCompile(fe,C),it=ee.acquireProgram(fe,Me),Pe.set(Me,it),z.uniforms=fe.uniforms;let we=z.uniforms;return(!S.isShaderMaterial&&!S.isRawShaderMaterial||S.clipping===!0)&&(we.clippingPlanes=J.uniform),Kh(S,fe),z.needsLights=Ip(S),z.lightsStateVersion=Ee,z.needsLights&&(we.ambientLightColor.value=V.state.ambient,we.lightProbe.value=V.state.probe,we.sunLights.value=V.state.sun,we.sunLightShadows.value=V.state.sunShadow,we.directionalLights.value=V.state.directional,we.directionalLightShadows.value=V.state.directionalShadow,we.spotLights.value=V.state.spot,we.spotLightShadows.value=V.state.spotShadow,we.rectAreaLights.value=V.state.rectArea,we.ltc_1.value=V.state.rectAreaLTC1,we.ltc_2.value=V.state.rectAreaLTC2,we.pointLights.value=V.state.point,we.pointLightShadows.value=V.state.pointShadow,we.hemisphereLights.value=V.state.hemi,we.sunShadowMatrix.value=V.state.sunShadowMatrix,we.sunShadowCascade.value=V.state.sunShadowCascade,we.directionalShadowMatrix.value=V.state.directionalShadowMatrix,we.spotLightMatrix.value=V.state.spotLightMatrix,we.spotLightMap.value=V.state.spotLightMap,we.pointShadowMatrix.value=V.state.pointShadowMatrix),z.numLightProbeGrids=Yh(T.state.lightProbeGridArray),z.currentProgram=it,z.uniformsList=null,it}function Rp(S,B,$,z,V){let me=ke.get(S),Ee=me.currentProgram.id+","+z+","+V,fe=me.programVariants.get(Ee);return fe===void 0?(fe=rr(S,B,$),me.programVariants.set(Ee,fe)):(me.currentProgram=fe,me.uniformsList=null,me.outputColorSpace=z,me.toneMapping=V),fe}function Zh(S){if(S.uniformsList===null){let B=S.currentProgram.getUniforms();S.uniformsList=Us.seqWithValue(B.seq,S.uniforms)}return S.uniformsList}function Kh(S,B){let $=ke.get(S);$.outputColorSpace=B.outputColorSpace,$.batching=B.batching,$.batchingColor=B.batchingColor,$.instancing=B.instancing,$.instancingColor=B.instancingColor,$.instancingMorph=B.instancingMorph,$.skinning=B.skinning,$.morphTargets=B.morphTargets,$.morphNormals=B.morphNormals,$.morphColors=B.morphColors,$.morphTargetsCount=B.morphTargetsCount,$.numClippingPlanes=B.numClippingPlanes,$.numIntersection=B.numClipIntersection,$.vertexAlphas=B.vertexAlphas,$.vertexTangents=B.vertexTangents,$.toneMapping=B.toneMapping}function Cp(S,B,$,z,V){B.isScene!==!0&&(B=Lt),Xe.resetTextureUnits();let me=B.fog,Ee=z.isMeshStandardMaterial||z.isMeshLambertMaterial||z.isMeshPhongMaterial?B.environment:null,fe=ne===null?C.outputColorSpace:ne.isXRRenderTarget===!0?ne.texture.colorSpace:rt.workingColorSpace,Me=z.isMeshStandardMaterial||z.isMeshLambertMaterial&&!z.envMap||z.isMeshPhongMaterial&&!z.envMap,Pe=R.get(z.envMap||Ee,Me),qe=z.vertexColors===!0&&!!$.attributes.color&&$.attributes.color.itemSize===4,it=!!$.attributes.tangent&&(!!z.normalMap||z.anisotropy>0),we=!!$.morphAttributes.position,st=!!$.morphAttributes.normal,Dt=!!$.morphAttributes.color,Mt=Yn;z.toneMapped&&(ne===null||ne.isXRRenderTarget===!0)&&(Mt=C.toneMapping);let xt=$.morphAttributes.position||$.morphAttributes.normal||$.morphAttributes.color,Jt=xt!==void 0?xt.length:0,Ae=ke.get(z),an=T.state.lights;if(_t===!0&&(qt===!0||S!==Q)){let Ct=S===Q&&z.id===q;J.setState(z,S,Ct)}let ut=!1,Hi=!1;z.version===Ae.__version?Ae.needsLights&&Ae.lightsStateVersion!==an.state.version||V.isBatchedMesh&&Ae.batching===!1||!V.isBatchedMesh&&Ae.batching===!0||V.isBatchedMesh&&Ae.batchingColor===!0&&V._colorsTexture===null||V.isBatchedMesh&&Ae.batchingColor===!1&&V._colorsTexture!==null||V.isInstancedMesh&&Ae.instancing===!1||!V.isInstancedMesh&&Ae.instancing===!0||V.isSkinnedMesh&&Ae.skinning===!1||!V.isSkinnedMesh&&Ae.skinning===!0||V.isInstancedMesh&&Ae.instancingColor===!0&&V.instanceColor===null||V.isInstancedMesh&&Ae.instancingColor===!1&&V.instanceColor!==null||V.isInstancedMesh&&Ae.instancingMorph===!0&&V.morphTexture===null||V.isInstancedMesh&&Ae.instancingMorph===!1&&V.morphTexture!==null||Ae.envMap!==Pe||z.fog===!0&&Ae.fog!==me||Ae.numClippingPlanes!==void 0&&(Ae.numClippingPlanes!==J.numPlanes||Ae.numIntersection!==J.numIntersection)||Ae.vertexAlphas!==qe||Ae.vertexTangents!==it||Ae.morphTargets!==we||Ae.morphNormals!==st||Ae.morphColors!==Dt||Ae.morphTargetsCount!==Jt||Ae.numLightProbeGrids!==Yh(T.state.lightProbeGridArray)?ut=!0:(Ae.outputColorSpace!==fe||Ae.toneMapping!==Mt)&&(Hi=!0):(ut=!0,Ae.__version=z.version);let jt=Ae.currentProgram;(ut===!0||Hi===!0)&&(jt=Hi===!0?Rp(z,B,V,fe,Mt):rr(z,B,V),U&&z.isNodeMaterial&&U.onUpdateProgram(z,jt,Ae));let pa=!1,gi=!1,zi=!1,ct=jt.getUniforms(),Yt=Ae.uniforms;if(ge.useProgram(jt.program)&&(pa=!0,gi=!0,zi=!0),z.id!==q&&(q=z.id,gi=!0),pa||Q!==S){ge.buffers.depth.getReversed()&&S.reversedDepth!==!0&&(S._reversedDepth=!0,S.updateProjectionMatrix()),ct.setValue(O,"projectionMatrix",S.projectionMatrix),ct.setValue(O,"viewMatrix",S.matrixWorldInverse);let kt=ct.map.cameraPosition;kt!==void 0&&kt.setValue(O,et.setFromMatrixPosition(S.matrixWorld)),wt.logarithmicDepthBuffer&&ct.setValue(O,"logDepthBufFC",2/(Math.log(S.far+1)/Math.LN2)),(z.isMeshPhongMaterial||z.isMeshToonMaterial||z.isMeshLambertMaterial||z.isMeshBasicMaterial||z.isMeshStandardMaterial||z.isShaderMaterial)&&ct.setValue(O,"isOrthographic",S.isOrthographicCamera===!0),Q!==S&&(Q=S,gi=!0,zi=!0)}if(Ae.needsLights&&(an.state.sunShadowMap.length>0&&ct.setValue(O,"sunShadowMap",an.state.sunShadowMap,Xe),an.state.directionalShadowMap.length>0&&ct.setValue(O,"directionalShadowMap",an.state.directionalShadowMap,Xe),an.state.spotShadowMap.length>0&&ct.setValue(O,"spotShadowMap",an.state.spotShadowMap,Xe),an.state.pointShadowMap.length>0&&ct.setValue(O,"pointShadowMap",an.state.pointShadowMap,Xe)),V.isSkinnedMesh){ct.setOptional(O,V,"bindMatrix"),ct.setOptional(O,V,"bindMatrixInverse");let Ct=V.skeleton;Ct&&(Ct.boneTexture===null&&Ct.computeBoneTexture(),ct.setValue(O,"boneTexture",Ct.boneTexture,Xe))}V.isBatchedMesh&&(ct.setOptional(O,V,"batchingTexture"),ct.setValue(O,"batchingTexture",V._matricesTexture,Xe),ct.setOptional(O,V,"batchingIdTexture"),ct.setValue(O,"batchingIdTexture",V._indirectTexture,Xe),ct.setOptional(O,V,"batchingColorTexture"),V._colorsTexture!==null&&ct.setValue(O,"batchingColorTexture",V._colorsTexture,Xe));let An=$.morphAttributes;if((An.position!==void 0||An.normal!==void 0||An.color!==void 0)&&j.update(V,$,jt),(gi||Ae.receiveShadow!==V.receiveShadow)&&(Ae.receiveShadow=V.receiveShadow,ct.setValue(O,"receiveShadow",V.receiveShadow)),(z.isMeshStandardMaterial||z.isMeshLambertMaterial||z.isMeshPhongMaterial)&&z.envMap===null&&B.environment!==null&&(Yt.envMapIntensity.value=B.environmentIntensity),Yt.dfgLUT!==void 0&&(Yt.dfgLUT.value=f_()),gi){if(ct.setValue(O,"toneMappingExposure",C.toneMappingExposure),Ae.needsLights&&Pp(Yt,zi),me&&z.fog===!0&&ce.refreshFogUniforms(Yt,me),ce.refreshMaterialUniforms(Yt,z,xe,Ie,T.state.transmissionRenderTarget[S.id]),Ae.needsLights&&Ae.numLightProbeGrids>0){let Ct=b,kt=0;for(let jn of T.state.lightProbeGridArray)jn.texture!==null&&(Ct.textures[kt]=jn.texture,Ct.min[kt]=jn.boundingBox.min,Ct.max[kt]=jn.boundingBox.max,Ct.resolution[kt]=jn.resolution,kt++);for(let jn in Ct)Ct[jn].length=kt;Yt.probesSH.value=Ct.textures,Yt.probesMin.value=Ct.min,Yt.probesMax.value=Ct.max,Yt.probesResolution.value=Ct.resolution}Us.upload(O,Zh(Ae),Yt,Xe)}if(z.isShaderMaterial&&z.uniformsNeedUpdate===!0&&(Us.upload(O,Zh(Ae),Yt,Xe),z.uniformsNeedUpdate=!1),z.isSpriteMaterial&&ct.setValue(O,"center",V.center),ct.setValue(O,"modelViewMatrix",V.modelViewMatrix),ct.setValue(O,"normalMatrix",V.normalMatrix),ct.setValue(O,"modelMatrix",V.matrixWorld),z.uniformsGroups!==void 0){let Ct=z.uniformsGroups;for(let kt=0,jn=Ct.length;kt<jn;kt++){let jh=Ct[kt];De.update(jh,jt),De.bind(jh,jt)}}return jt}function Pp(S,B){S.ambientLightColor.needsUpdate=B,S.lightProbe.needsUpdate=B,S.sunLights.needsUpdate=B,S.sunLightShadows.needsUpdate=B,S.directionalLights.needsUpdate=B,S.directionalLightShadows.needsUpdate=B,S.pointLights.needsUpdate=B,S.pointLightShadows.needsUpdate=B,S.spotLights.needsUpdate=B,S.spotLightShadows.needsUpdate=B,S.rectAreaLights.needsUpdate=B,S.hemisphereLights.needsUpdate=B}function Ip(S){return S.isMeshLambertMaterial||S.isMeshToonMaterial||S.isMeshPhongMaterial||S.isMeshStandardMaterial||S.isShadowMaterial||S.isShaderMaterial&&S.lights===!0}this.getActiveCubeFace=function(){return X},this.getActiveMipmapLevel=function(){return W},this.getRenderTarget=function(){return ne},this.setRenderTargetTextures=function(S,B,$){let z=ke.get(S);z.__autoAllocateDepthBuffer=S.resolveDepthBuffer===!1,z.__autoAllocateDepthBuffer===!1&&(z.__useRenderToTexture=!1),ke.get(S.texture).__webglTexture=B,ke.get(S.depthTexture).__webglTexture=z.__autoAllocateDepthBuffer?void 0:$,z.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(S,B){let $=ke.get(S);$.__webglFramebuffer=B,$.__useDefaultFramebuffer=B===void 0},this.setRenderTarget=function(S,B=0,$=0){ne=S,X=B,W=$;let z=null,V=!1,me=!1;if(S){let fe=ke.get(S);if(fe.__useDefaultFramebuffer!==void 0){ge.bindFramebuffer(O.FRAMEBUFFER,fe.__webglFramebuffer),te.copy(S.viewport),ve.copy(S.scissor),Ge=S.scissorTest,ge.viewport(te),ge.scissor(ve),ge.setScissorTest(Ge),q=-1;return}else if(fe.__webglFramebuffer===void 0)Xe.setupRenderTarget(S);else if(fe.__hasExternalTextures)Xe.rebindTextures(S,ke.get(S.texture).__webglTexture,ke.get(S.depthTexture).__webglTexture);else if(S.depthBuffer){let qe=S.depthTexture;if(fe.__boundDepthTexture!==qe){if(qe!==null&&ke.has(qe)&&(S.width!==qe.image.width||S.height!==qe.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");Xe.setupDepthRenderbuffer(S)}}let Me=S.texture;(Me.isData3DTexture||Me.isDataArrayTexture||Me.isCompressedArrayTexture)&&(me=!0);let Pe=ke.get(S).__webglFramebuffer;S.isWebGLCubeRenderTarget?(Array.isArray(Pe[B])?z=Pe[B][$]:z=Pe[B],V=!0):S.samples>0&&Xe.useMultisampledRTT(S)===!1?z=ke.get(S).__webglMultisampledFramebuffer:Array.isArray(Pe)?z=Pe[$]:z=Pe,te.copy(S.viewport),ve.copy(S.scissor),Ge=S.scissorTest}else te.copy(Ne).multiplyScalar(xe).floor(),ve.copy(lt).multiplyScalar(xe).floor(),Ge=ht;if($!==0&&(z=k),ge.bindFramebuffer(O.FRAMEBUFFER,z)&&ge.drawBuffers(S,z),ge.viewport(te),ge.scissor(ve),ge.setScissorTest(Ge),V){let fe=ke.get(S.texture);O.framebufferTexture2D(O.FRAMEBUFFER,O.COLOR_ATTACHMENT0,O.TEXTURE_CUBE_MAP_POSITIVE_X+B,fe.__webglTexture,$)}else if(me){let fe=B;for(let Me=0;Me<S.textures.length;Me++){let Pe=ke.get(S.textures[Me]);O.framebufferTextureLayer(O.FRAMEBUFFER,O.COLOR_ATTACHMENT0+Me,Pe.__webglTexture,$,fe)}}else if(S!==null&&$!==0){let fe=ke.get(S.texture);O.framebufferTexture2D(O.FRAMEBUFFER,O.COLOR_ATTACHMENT0,O.TEXTURE_2D,fe.__webglTexture,$)}q=-1};function Jh(S){let B=ke.get(S);return(B.__readFormat!==S.format||B.__readType!==S.type)&&(B.__readFormat=S.format,B.__readType=S.type,B.__formatReadable=wt.textureFormatReadable(S.format),B.__typeReadable=wt.textureTypeReadable(S.type)),B}this.readRenderTargetPixels=function(S,B,$,z,V,me,Ee,fe=0){if(!(S&&S.isWebGLRenderTarget)){ze("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Me=ke.get(S).__webglFramebuffer;if(S.isWebGLCubeRenderTarget&&Ee!==void 0&&(Me=Me[Ee],Array.isArray(Me)&&(Me=Me[0])),Me){ge.bindFramebuffer(O.FRAMEBUFFER,Me);try{let Pe=S.textures[fe],qe=Pe.format,it=Pe.type;S.textures.length>1&&O.readBuffer(O.COLOR_ATTACHMENT0+fe);let we=Jh(Pe);if(we.__formatReadable===!1){ze("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(we.__typeReadable===!1){ze("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}B>=0&&B<=S.width-z&&$>=0&&$<=S.height-V&&O.readPixels(B,$,z,V,oe.convert(qe),oe.convert(it),me)}finally{let Pe=ne!==null?ke.get(ne).__webglFramebuffer:null;ge.bindFramebuffer(O.FRAMEBUFFER,Pe)}}},this.readRenderTargetPixelsAsync=async function(S,B,$,z,V,me,Ee,fe=0){if(!(S&&S.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Me=ke.get(S).__webglFramebuffer;if(S.isWebGLCubeRenderTarget&&Ee!==void 0&&(Me=Me[Ee],Array.isArray(Me)&&(Me=Me[0])),Me)if(B>=0&&B<=S.width-z&&$>=0&&$<=S.height-V){ge.bindFramebuffer(O.FRAMEBUFFER,Me);let Pe=S.textures[fe],qe=Pe.format,it=Pe.type;S.textures.length>1&&O.readBuffer(O.COLOR_ATTACHMENT0+fe);let we=Jh(Pe);if(we.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(we.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let st=O.createBuffer();O.bindBuffer(O.PIXEL_PACK_BUFFER,st),O.bufferData(O.PIXEL_PACK_BUFFER,me.byteLength,O.STREAM_READ),O.readPixels(B,$,z,V,oe.convert(qe),oe.convert(it),0),O.bindBuffer(O.PIXEL_PACK_BUFFER,null);let Dt=ne!==null?ke.get(ne).__webglFramebuffer:null;ge.bindFramebuffer(O.FRAMEBUFFER,Dt);let Mt=O.fenceSync(O.SYNC_GPU_COMMANDS_COMPLETE,0);return O.flush(),await yd(O,Mt,4),O.bindBuffer(O.PIXEL_PACK_BUFFER,st),O.getBufferSubData(O.PIXEL_PACK_BUFFER,0,me),O.bindBuffer(O.PIXEL_PACK_BUFFER,null),O.deleteBuffer(st),O.deleteSync(Mt),me}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(S,B=null,$=0){let z=Math.pow(2,-$),V=Math.floor(S.image.width*z),me=Math.floor(S.image.height*z),Ee=B!==null?B.x:0,fe=B!==null?B.y:0;Xe.setTexture2D(S,0),O.copyTexSubImage2D(O.TEXTURE_2D,$,0,0,Ee,fe,V,me),ge.unbindTexture()},this.copyTextureToTexture=function(S,B,$=null,z=null,V=0,me=0){let Ee,fe,Me,Pe,qe,it,we,st,Dt,Mt=S.isCompressedTexture?S.mipmaps[me]:S.image;if($!==null)Ee=$.max.x-$.min.x,fe=$.max.y-$.min.y,Me=$.isBox3?$.max.z-$.min.z:1,Pe=$.min.x,qe=$.min.y,it=$.isBox3?$.min.z:0;else{let ct=Math.pow(2,-V);Ee=Math.floor(Mt.width*ct),fe=Math.floor(Mt.height*ct),S.isDataArrayTexture?Me=Mt.depth:S.isData3DTexture?Me=Math.floor(Mt.depth*ct):Me=1,Pe=0,qe=0,it=0}z!==null?(we=z.x,st=z.y,Dt=z.z):(we=0,st=0,Dt=0);let xt=oe.convert(B.format),Jt=oe.convert(B.type),Ae;B.isData3DTexture?(Xe.setTexture3D(B,0),Ae=O.TEXTURE_3D):B.isDataArrayTexture||B.isCompressedArrayTexture?(Xe.setTexture2DArray(B,0),Ae=O.TEXTURE_2D_ARRAY):(Xe.setTexture2D(B,0),Ae=O.TEXTURE_2D),ge.activeTexture(O.TEXTURE0),ge.pixelStorei(O.UNPACK_FLIP_Y_WEBGL,B.flipY),ge.pixelStorei(O.UNPACK_PREMULTIPLY_ALPHA_WEBGL,B.premultiplyAlpha),ge.pixelStorei(O.UNPACK_ALIGNMENT,B.unpackAlignment);let an=ge.getParameter(O.UNPACK_ROW_LENGTH),ut=ge.getParameter(O.UNPACK_IMAGE_HEIGHT),Hi=ge.getParameter(O.UNPACK_SKIP_PIXELS),jt=ge.getParameter(O.UNPACK_SKIP_ROWS),pa=ge.getParameter(O.UNPACK_SKIP_IMAGES);ge.pixelStorei(O.UNPACK_ROW_LENGTH,Mt.width),ge.pixelStorei(O.UNPACK_IMAGE_HEIGHT,Mt.height),ge.pixelStorei(O.UNPACK_SKIP_PIXELS,Pe),ge.pixelStorei(O.UNPACK_SKIP_ROWS,qe),ge.pixelStorei(O.UNPACK_SKIP_IMAGES,it);let gi=S.isDataArrayTexture||S.isData3DTexture,zi=B.isDataArrayTexture||B.isData3DTexture;if(S.isDepthTexture){let ct=ke.get(S),Yt=ke.get(B),An=ke.get(ct.__renderTarget),Ct=ke.get(Yt.__renderTarget);ge.bindFramebuffer(O.READ_FRAMEBUFFER,An.__webglFramebuffer),ge.bindFramebuffer(O.DRAW_FRAMEBUFFER,Ct.__webglFramebuffer);for(let kt=0;kt<Me;kt++)gi&&(O.framebufferTextureLayer(O.READ_FRAMEBUFFER,O.COLOR_ATTACHMENT0,ke.get(S).__webglTexture,V,it+kt),O.framebufferTextureLayer(O.DRAW_FRAMEBUFFER,O.COLOR_ATTACHMENT0,ke.get(B).__webglTexture,me,Dt+kt)),O.blitFramebuffer(Pe,qe,Pe+Ee,qe+fe,we,st,we+Ee,st+fe,O.DEPTH_BUFFER_BIT,O.NEAREST);ge.bindFramebuffer(O.READ_FRAMEBUFFER,null),ge.bindFramebuffer(O.DRAW_FRAMEBUFFER,null)}else if(V!==0||S.isRenderTargetTexture||ke.has(S)){let ct=ke.get(S),Yt=ke.get(B);ge.bindFramebuffer(O.READ_FRAMEBUFFER,A),ge.bindFramebuffer(O.DRAW_FRAMEBUFFER,H);for(let An=0;An<Me;An++)gi?O.framebufferTextureLayer(O.READ_FRAMEBUFFER,O.COLOR_ATTACHMENT0,ct.__webglTexture,V,it+An):O.framebufferTexture2D(O.READ_FRAMEBUFFER,O.COLOR_ATTACHMENT0,O.TEXTURE_2D,ct.__webglTexture,V),zi?O.framebufferTextureLayer(O.DRAW_FRAMEBUFFER,O.COLOR_ATTACHMENT0,Yt.__webglTexture,me,Dt+An):O.framebufferTexture2D(O.DRAW_FRAMEBUFFER,O.COLOR_ATTACHMENT0,O.TEXTURE_2D,Yt.__webglTexture,me),V!==0?O.blitFramebuffer(Pe,qe,Pe+Ee,qe+fe,we,st,we+Ee,st+fe,O.COLOR_BUFFER_BIT,O.NEAREST):zi?O.copyTexSubImage3D(Ae,me,we,st,Dt+An,Pe,qe,Ee,fe):O.copyTexSubImage2D(Ae,me,we,st,Pe,qe,Ee,fe);ge.bindFramebuffer(O.READ_FRAMEBUFFER,null),ge.bindFramebuffer(O.DRAW_FRAMEBUFFER,null)}else zi?S.isDataTexture||S.isData3DTexture?O.texSubImage3D(Ae,me,we,st,Dt,Ee,fe,Me,xt,Jt,Mt.data):B.isCompressedArrayTexture?O.compressedTexSubImage3D(Ae,me,we,st,Dt,Ee,fe,Me,xt,Mt.data):O.texSubImage3D(Ae,me,we,st,Dt,Ee,fe,Me,xt,Jt,Mt):S.isDataTexture?O.texSubImage2D(O.TEXTURE_2D,me,we,st,Ee,fe,xt,Jt,Mt.data):S.isCompressedTexture?O.compressedTexSubImage2D(O.TEXTURE_2D,me,we,st,Mt.width,Mt.height,xt,Mt.data):O.texSubImage2D(O.TEXTURE_2D,me,we,st,Ee,fe,xt,Jt,Mt);ge.pixelStorei(O.UNPACK_ROW_LENGTH,an),ge.pixelStorei(O.UNPACK_IMAGE_HEIGHT,ut),ge.pixelStorei(O.UNPACK_SKIP_PIXELS,Hi),ge.pixelStorei(O.UNPACK_SKIP_ROWS,jt),ge.pixelStorei(O.UNPACK_SKIP_IMAGES,pa),me===0&&B.generateMipmaps===!0&&B.mipmapsAutoUpdate===!0&&O.generateMipmap(Ae),ge.unbindTexture()},this.initRenderTarget=function(S){ke.get(S).__webglFramebuffer===void 0&&Xe.setupRenderTarget(S)},this.initTexture=function(S){S.isCubeTexture?Xe.setTextureCube(S,0):S.isData3DTexture?Xe.setTexture3D(S,0):S.isDataArrayTexture||S.isCompressedArrayTexture?Xe.setTexture2DArray(S,0):Xe.setTexture2D(S,0),ge.unbindTexture()},this.resetState=function(){X=0,W=0,ne=null,ge.reset(),he.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Tn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=rt._getDrawingBufferColorSpace(e),t.unpackColorSpace=rt._getUnpackColorSpace()}};var pn=14,dn=7,af={5:"#c8323a",10:"#2b67c4",25:"#2d9357",50:"#e06d24",100:"#232329",500:"#8a3ec2",1e3:"#d8a124"},ks=[{key:"place4",label:"4",sub:"9:5",x:-5.3,z:-2.05,w:1.5,d:1.55,kind:"place"},{key:"place5",label:"5",sub:"7:5",x:-3.7,z:-2.05,w:1.5,d:1.55,kind:"place"},{key:"place6",label:"SIX",sub:"7:6",x:-2.1,z:-2.05,w:1.5,d:1.55,kind:"place"},{key:"place8",label:"8",sub:"7:6",x:-.5,z:-2.05,w:1.5,d:1.55,kind:"place"},{key:"place9",label:"NINE",sub:"7:5",x:1.1,z:-2.05,w:1.5,d:1.55,kind:"place"},{key:"place10",label:"10",sub:"9:5",x:2.7,z:-2.05,w:1.5,d:1.55,kind:"place"},{key:"come",label:"COME",sub:"WIN 7/11",x:-2.85,z:-.55,w:5.5,d:1.15,kind:"come"},{key:"dc",label:"DON'T COME",sub:"BAR 12",x:1.75,z:-.55,w:3.35,d:1.15,kind:"dc"},{key:"field",label:"FIELD",sub:"2(2x) 3 4 9 10 11 12(3x)",x:-1.3,z:.72,w:9.45,d:1.08,kind:"field"},{key:"dp",label:"DON'T PASS BAR 12",sub:"1:1",x:-1.3,z:1.75,w:9.45,d:.72,kind:"dp"},{key:"pass",label:"PASS LINE",sub:"WIN 7 / 11 \xB7 ODDS",x:-1.3,z:2.65,w:9.45,d:.85,kind:"pass"},{key:"any7",label:"ANY 7",sub:"4:1",x:5.15,z:-2.55,w:2.9,d:.62,kind:"prop"},{key:"hard4",label:"HARD 4",sub:"7:1",x:4.42,z:-1.78,w:1.4,d:.72,kind:"hard"},{key:"hard6",label:"HARD 6",sub:"9:1",x:5.88,z:-1.78,w:1.4,d:.72,kind:"hard"},{key:"hard8",label:"HARD 8",sub:"9:1",x:4.42,z:-.96,w:1.4,d:.72,kind:"hard"},{key:"hard10",label:"HARD 10",sub:"7:1",x:5.88,z:-.96,w:1.4,d:.72,kind:"hard"},{key:"prop2",label:"2 ACES",sub:"30:1",x:4.42,z:-.05,w:1.4,d:.82,kind:"prop"},{key:"prop3",label:"3",sub:"15:1",x:5.88,z:-.05,w:1.4,d:.82,kind:"prop"},{key:"prop11",label:"11 YO",sub:"15:1",x:4.42,z:.85,w:1.4,d:.82,kind:"prop"},{key:"prop12",label:"12 BOX",sub:"30:1",x:5.88,z:.85,w:1.4,d:.82,kind:"prop"},{key:"horn",label:"HORN",sub:"2\xB73\xB711\xB712",x:5.15,z:1.65,w:2.9,d:.62,kind:"prop"},{key:"ce",label:"C & E",sub:"CRAPS / 11",x:5.15,z:2.32,w:2.9,d:.56,kind:"prop"},{key:"anyCraps",label:"ANY CRAPS",sub:"7:1",x:5.15,z:2.94,w:2.9,d:.56,kind:"prop"}],mn=Object.fromEntries(ks.map(i=>[i.key,i]));function gn(i){let e={pass:"Pass Line",passOdds:"Pass Odds",dp:"Don't Pass",dpOdds:"DP Odds",come:"Come",dc:"Don't Come",field:"Field",any7:"Any 7",anyCraps:"Any Craps",prop2:"2 Aces",prop3:"3 Ace-Deuce",prop11:"11 Yo",prop12:"12 Box",horn:"Horn",ce:"C&E"};if(e[i])return e[i];let t;return(t=String(i).match(/^place(\d+)$/))?`Place ${t[1]}`:(t=String(i).match(/^come(\d+)$/))?`Come ${t[1]}`:(t=String(i).match(/^comeOdds(\d+)$/))?`Come ${t[1]} Odds`:(t=String(i).match(/^dc(\d+)$/))?`Don't Come ${t[1]}`:(t=String(i).match(/^dcOdds(\d+)$/))?`Don't Come ${t[1]} Odds`:(t=String(i).match(/^hard(\d+)$/))?`Hard ${t[1]}`:mn[i]?.label||String(i)}function Hs(i){if(mn[i])return i;if(i==="passOdds")return"pass";if(i==="dpOdds")return"dp";let e=i.match(/^(?:come|comeOdds|dc|dcOdds)(\d+)$/);return e?"place"+e[1]:"field"}function of(){let t=document.createElement("canvas");t.width=2048,t.height=1024;let n=t.getContext("2d"),s=n.createRadialGradient(2048*.45,1024*.45,80,2048*.5,1024*.5,2048*.65);s.addColorStop(0,"#14884b"),s.addColorStop(.65,"#0c6638"),s.addColorStop(1,"#074023"),n.fillStyle=s,n.fillRect(0,0,2048,1024),n.fillStyle="rgba(255,255,255,0.025)";for(let h=0;h<6500;h++)n.fillRect(Math.random()*2048,Math.random()*1024,2,2);n.strokeStyle="rgba(255, 224, 140, 0.72)",n.lineWidth=8,n.strokeRect(22,22,2004,980),n.strokeStyle="rgba(255, 255, 255, 0.25)",n.lineWidth=3,n.strokeRect(36,36,1976,952),n.save(),n.fillStyle="rgba(255,255,255,0.06)",n.font='900 104px "Arial Black", Impact, sans-serif',n.textAlign="center",n.textBaseline="middle",n.fillText("CRAPS",2048*.36,1024*.5),n.restore();let r=h=>(h+pn/2)/pn*2048,a=h=>(h+dn/2)/dn*1024,o=h=>h/pn*2048,l=h=>h/dn*1024;for(let h of ks){let d=r(h.x-h.w/2),u=a(h.z-h.d/2),f=o(h.w),g=l(h.d);n.save();let _="rgba(0,0,0,0.16)",m="rgba(255, 232, 165, 0.85)",p="#fff6dc";h.kind==="pass"?(_="rgba(216, 161, 36, 0.22)",m="#ffd966"):h.kind==="dp"?(_="rgba(180, 42, 42, 0.22)",m="#ff8b8b"):h.kind==="come"?(_="rgba(255, 255, 255, 0.1)",p="#ff8585"):h.kind==="field"?(_="rgba(10, 45, 70, 0.26)",m="#8fe8ff"):h.kind==="hard"?(_="rgba(140, 42, 175, 0.22)",m="#e5a3ff"):h.kind==="prop"?(_="rgba(180, 45, 90, 0.24)",m="#ffb3c7"):h.kind==="place"&&(_="rgba(0, 0, 0, 0.28)",m="#ffe082");let y=14;n.beginPath(),n.moveTo(d+y,u),n.lineTo(d+f-y,u),n.quadraticCurveTo(d+f,u,d+f,u+y),n.lineTo(d+f,u+g-y),n.quadraticCurveTo(d+f,u+g,d+f-y,u+g),n.lineTo(d+y,u+g),n.quadraticCurveTo(d,u+g,d,u+g-y),n.lineTo(d,u+y),n.quadraticCurveTo(d,u,d+y,u),n.closePath(),n.fillStyle=_,n.fill(),n.lineWidth=5,n.strokeStyle=m,n.stroke(),n.fillStyle=p,n.textAlign="center",n.textBaseline="middle";let E=h.kind==="place"?76:h.kind==="pass"||h.kind==="come"?54:h.kind==="field"?52:34;if(n.font=`900 ${E}px "Arial Black", Impact, sans-serif`,n.shadowColor=h.kind==="come"?"rgba(0,0,0,0.88)":"rgba(0,0,0,0.65)",n.shadowBlur=h.kind==="come"?10:8,n.fillText(h.label,d+f/2,u+g*(h.sub?.42:.5)),h.sub){n.shadowBlur=4,n.fillStyle="#ffe599";let b=h.kind==="place"?28:22;n.font=`700 ${b}px system-ui, sans-serif`,n.fillText(h.sub,d+f/2,u+g*.77)}n.restore()}n.fillStyle="#ffd166",n.font="900 22px system-ui, sans-serif",n.textAlign="center",n.fillText("PROPOSITION BETS",r(5.15),a(-3.1)),n.fillStyle="rgba(255, 255, 255, 0.55)",n.font="800 20px system-ui, sans-serif",n.textAlign="left",n.fillText("MINIMUM $5  \u2022  3-4-5x ODDS  \u2022  PAYS TRUE ODDS",r(-6.05),a(-3.1));let c=new tn(t);return c.anisotropy=8,c.colorSpace=vt,c}function lf(){let i=document.createElement("canvas");i.width=512,i.height=512;let e=i.getContext("2d");e.fillStyle="#1a1d24",e.fillRect(0,0,512,512),e.strokeStyle="rgba(212, 162, 58, 0.16)",e.lineWidth=3;for(let n=0;n<512;n+=64)for(let s=0;s<512;s+=64)e.beginPath(),e.moveTo(s+32,n+6),e.lineTo(s+58,n+32),e.lineTo(s+32,n+58),e.lineTo(s+6,n+32),e.closePath(),e.stroke();e.strokeStyle="rgba(255, 255, 255, 0.03)",e.lineWidth=1;for(let n=-512;n<1024;n+=16)e.beginPath(),e.moveTo(n,0),e.lineTo(n+512,512),e.stroke();let t=new tn(i);return t.wrapS=ri,t.wrapT=ri,t.repeat.set(6,6),t.colorSpace=vt,t}function cf(){let i=document.createElement("canvas");i.width=512,i.height=512;let e=i.getContext("2d");e.fillStyle="#120826",e.fillRect(0,0,512,512);let t=["#ff2f7a","#00f5a0","#ffea00","#00d9ff","#b04cff"];for(let s=0;s<42;s++)e.save(),e.translate(Math.random()*512,Math.random()*512),e.rotate(Math.random()*Math.PI*2),e.strokeStyle=t[s%t.length],e.lineWidth=4+Math.random()*6,s%3===0?(e.beginPath(),e.moveTo(-24,0),e.lineTo(-8,-12),e.lineTo(8,12),e.lineTo(24,0),e.stroke()):s%3===1?(e.beginPath(),e.arc(0,0,10+Math.random()*14,0,Math.PI*2),e.stroke()):(e.fillStyle=t[s%t.length],e.fillRect(-16,-5,32,10)),e.restore();let n=new tn(i);return n.wrapS=ri,n.wrapT=ri,n.repeat.set(6,6),n.colorSpace=vt,n}function hf(i,e=!1){let t=document.createElement("canvas");t.width=256,t.height=256;let n=t.getContext("2d"),s=n.createRadialGradient(100,90,20,128,128,180);e?(s.addColorStop(0,"#fff2e6"),s.addColorStop(.7,"#ff7aa8"),s.addColorStop(1,"#7a0a2d")):(s.addColorStop(0,"#ff3545"),s.addColorStop(.75,"#c40f24"),s.addColorStop(1,"#6e0512")),n.fillStyle=s,n.fillRect(0,0,256,256),n.strokeStyle="rgba(255,255,255,0.42)",n.lineWidth=10,n.strokeRect(8,8,240,240);let r={1:[[128,128]],2:[[68,68],[188,188]],3:[[68,68],[128,128],[188,188]],4:[[68,68],[188,68],[68,188],[188,188]],5:[[68,68],[188,68],[128,128],[68,188],[188,188]],6:[[68,60],[188,60],[68,128],[188,128],[68,196],[188,196]]};for(let[o,l]of r[i]||[])if(n.beginPath(),n.arc(o,l,e?30:25,0,Math.PI*2),n.fillStyle="#fffef9",n.fill(),e){n.strokeStyle="#d41226",n.lineWidth=2;for(let c=0;c<6;c++){let h=c/6*Math.PI*2;n.beginPath(),n.moveTo(o+Math.cos(h)*14,l+Math.sin(h)*14),n.lineTo(o+Math.cos(h)*28,l+Math.sin(h)*28),n.stroke()}n.beginPath(),n.arc(o,l,13,0,Math.PI*2),n.fillStyle="#ffea00",n.fill(),n.beginPath(),n.arc(o+2,l,7,0,Math.PI*2),n.fillStyle="#09090b",n.fill()}let a=new tn(t);return a.colorSpace=vt,a}var sf=[1,2,3,4,5,6].map(i=>new re({map:hf(i,!1),shininess:140,specular:new Ve("#ffffff")})),p_=[1,2,3,4,5,6].map(i=>new re({map:hf(i,!0),shininess:160,specular:new Ve("#ffe066"),emissive:new Ve("#3b0014")})),rf=[3,4,1,6,2,5];function m_(i){switch(i){case 1:return new Kt(0,0,0);case 6:return new Kt(Math.PI,0,0);case 2:return new Kt(-Math.PI/2,0,0);case 5:return new Kt(Math.PI/2,0,0);case 3:return new Kt(0,0,Math.PI/2);case 4:return new Kt(0,0,-Math.PI/2);default:return new Kt(0,0,0)}}function kn(i=.52){let e=new Re,t=new je(i,i,i),n=new F(t,rf.map(c=>sf[c-1]));n.castShadow=!0,n.receiveShadow=!0,e.add(n);let s=new Re;s.visible=!1;let r=new re({color:16777215,shininess:150,emissive:2228224}),a=new Ue({color:328965}),o=new Ue({color:16764928}),l=[];for(let c of[-1,1]){let h=new Re,d=new F(new tt(i*.28,12,12),r),u=new F(new tt(i*.14,10,10),o);u.position.z=i*.21;let f=new F(new tt(i*.08,8,8),a);f.position.z=i*.28,h.add(d,u,f),h.position.set(c*i*.25,i*.34,i*.42),s.add(h),l.push(h)}return e.add(s),e.userData={body:n,eyeGroup:s,eyes:l,setCursed(c){n.material=rf.map(h=>c?p_[h-1]:sf[h-1]),s.visible=c},setValue(c){let h=m_(c);n.rotation.copy(h)},setMorphProgress(c){let h=Math.max(0,Math.min(1,c));if(h>.2){this.setCursed(!0);let d=Math.min(1.4,h*1.45);s.scale.setScalar(d)}else this.setCursed(!1),s.scale.setScalar(.01)}},e}function g_(i,e="$"){let t=document.createElement("canvas");t.width=256,t.height=256;let n=t.getContext("2d");n.fillStyle=i,n.fillRect(0,0,256,256),n.save(),n.translate(128,128);for(let r=0;r<8;r++)n.rotate(Math.PI/4),n.fillStyle="#ffffff",n.fillRect(-16,-128,32,34);n.restore(),n.beginPath(),n.arc(128,128,86,0,Math.PI*2),n.strokeStyle="rgba(255,255,255,0.85)",n.lineWidth=6,n.stroke(),n.beginPath(),n.arc(128,128,76,0,Math.PI*2),n.fillStyle="#18181c",n.fill(),n.fillStyle="#ffe58f",n.font='900 54px "Arial Black", sans-serif',n.textAlign="center",n.textBaseline="middle",n.fillText(e,128,130);let s=new tn(t);return s.colorSpace=vt,s}var Ah=new Map;function uf(i,e){let t=`${i}|${e}`;return Ah.has(t)||Ah.set(t,g_(i,e)),Ah.get(t)}function df(i="#e2b04a",e=25){let t=new Re,n=Math.min(10,Math.max(1,Math.ceil(Math.log2(Math.max(1,e)/2.5))+1)),s=e>=1e3?`${Math.round(e/100)/10}k`:`${Math.round(e)}`,r=uf(i,s),a=new re({color:i,shininess:90}),o=new re({map:r,shininess:120,specular:16777215}),l=new Te(.32,.32,.085,20);for(let c=0;c<n;c++){let h=new F(l,[a,o,a]);h.position.y=.045+c*.088,h.position.x=(c%2===0?1:-1)*.008,h.rotation.y=c*.35,h.castShadow=!0,h.receiveShadow=!0,t.add(h)}return t.userData={colorHex:i,amount:e,height:n*.088},t}function Fs(i,e="rgba(0,0,0,0.75)",t="#ffffff",n="rgba(255,255,255,0.5)"){let s=document.createElement("canvas");s.width=256,s.height=64;let r=s.getContext("2d");r.fillStyle=e,r.beginPath(),r.roundRect(8,8,240,48,20),r.fill(),r.strokeStyle=n,r.lineWidth=n!=="rgba(255,255,255,0.5)"?4:3,r.stroke(),r.fillStyle=t,r.font="900 26px system-ui, sans-serif",r.textAlign="center",r.textBaseline="middle",r.fillText(i.slice(0,14),128,34);let a=new tn(s);a.colorSpace=vt;let o=new oi({map:a,transparent:!0,depthTest:!1}),l=new Ti(o);return l.scale.set(1.45,.36,1),l}function x_(i){let e=new Re,t=new re({color:14278118,shininess:180,specular:16777215}),n=new re({color:2105384,shininess:80});if(i<=0){let s=new F(new Yi(.14,0),new re({color:9146522,flatShading:!0}));s.position.set(.18,0,.1),e.add(s)}else if(i===1){let s=new re({color:16777215,shininess:110}),r=new F(new je(.06,.55,.04),s);r.position.y=.2;let a=new F(new je(.16,.2,.04),s);a.position.y=.52,e.add(r,a)}else if(i===2){let s=new re({color:16103746,shininess:200,specular:16777130});for(let r=0;r<4;r++){let a=new F(new Et(.065,.025,8,14),s);a.position.set((r-1.5)*.1,.12,0),e.add(a)}}else if(i===3){let s=new re({color:10246695,shininess:65}),r=new F(new Te(.09,.04,.95,10),s);r.position.y=.42,e.add(r);for(let a=0;a<6;a++){let o=new F(new nn(.032,.14,6),t),l=a/6*Math.PI*2;o.position.set(Math.cos(l)*.09,.58+a%2*.16,Math.sin(l)*.09),o.rotation.z=-Math.cos(l)*1.4,o.rotation.x=Math.sin(l)*1.4,e.add(o)}}else if(i===4){let s=new re({color:16733440,shininess:140}),r=new F(new je(.32,.24,.26),s);r.position.set(0,.18,.1);let a=new F(new je(.06,.16,.88),t);a.position.set(0,.2,.62);let o=new Re;for(let l=0;l<8;l++){let c=new F(new je(.09,.06,.06),n);c.position.set(0,.28,.25+l*.1),o.add(c)}e.add(r,a,o),e.userData.blade=o}else{let s=new F(new Te(.04,.04,1.38,10),n);s.position.y=.58;let r=new re({color:65535,emissive:52479,emissiveIntensity:.9,shininess:220}),a=new F(new nn(.28,.68,4),r);a.scale.set(.25,1,1),a.position.set(.14,1.02,0),a.rotation.z=-Math.PI/5;let o=new F(new Et(.24,.03,8,16),r);o.position.set(0,1.15,0),e.add(s,a,o),e.userData.glow=r}return e}function ff({color:i="#ff3b8d",name:e="Chip",amount:t=10,tier:n=1,scale:s=1}){let r=new Re,a=new Re;r.add(a);let o=t>0?`$${Math.round(t)}`:"$0",l=uf(i,o),c=new re({color:i,shininess:130,specular:16777215}),h=new re({map:l,shininess:150,specular:16777215}),d=new F(new Te(.46,.46,.17,24),[c,h,h]);d.rotation.x=Math.PI/2,d.position.y=.72,d.castShadow=!0,a.add(d);let u=new re({color:16777215,shininess:180}),f=new Ue({color:592139}),g=[];for(let k of[-.17,.17]){let A=new Re,H=new F(new tt(.14,12,12),u),X=new F(new tt(.068,8,8),f);X.position.z=.11,A.add(H,X),A.position.set(k,.85,.12),a.add(A),g.push(A)}let _=new F(new Et(.14,.032,8,16,Math.PI),new Ue({color:1572869}));_.position.set(0,.62,.11),_.rotation.z=Math.PI,a.add(_);let m=new re({color:16769220,shininess:90}),p=new F(new Te(.06,.055,.44,8),m);p.position.set(-.18,.24,0);let y=new F(new Te(.06,.055,.44,8),m);y.position.set(.18,.24,0);let E=new re({color:1118488,shininess:120});for(let k of[p,y]){let A=new F(new je(.14,.1,.24),E);A.position.set(0,-.21,.06),k.add(A)}let b=new Re;b.position.set(-.48,.76,0);let w=new F(new Te(.05,.045,.44,8),m);w.position.y=-.18,b.add(w);let T=new Re;T.position.set(.48,.76,0);let x=new F(new Te(.05,.045,.44,8),m);x.position.y=-.18,T.add(x);let M=x_(n);M.position.set(0,-.34,.06),T.add(M),a.add(p,y,b,T);let I=Fs(e,"rgba(10,10,18,0.78)",i);I.position.set(0,1.55,0),a.add(I);let C=new F(new Dn(.45,16),new Ue({color:0,transparent:!0,opacity:.42}));C.rotation.x=-Math.PI/2,C.position.y=.02,r.add(C),r.scale.setScalar(s);let N=0,U=0;return r.userData={inner:a,body:d,leftLeg:p,rightLeg:y,leftArm:b,rightArm:T,weapon:M,eyes:g,mouth:_,tag:I,setStandProgress(k){let A=Math.max(0,Math.min(1,k));d.rotation.x=Math.PI/2*A,d.position.y=.1+.62*A;let H=Math.max(.01,A);p.scale.setScalar(H),y.scale.setScalar(H),b.scale.setScalar(H),T.scale.setScalar(H);for(let X of g)X.scale.setScalar(H);_.scale.setScalar(H),I.visible=A>.35},triggerSwing(){N=.28},triggerHit(){U=.22},animate(k,A,H=0){let X=Math.min(1,H/4),W=Math.sin(A*14)*X;if(p.rotation.x=W*.65,y.rotation.x=-W*.65,b.rotation.x=-W*.55,a.position.y=Math.abs(Math.sin(A*14))*.12*X,g[0].position.y=.85+Math.sin(A*11)*.018,g[1].position.y=.85+Math.cos(A*13)*.018,N>0){N=Math.max(0,N-k);let ne=Math.sin((1-N/.28)*Math.PI);T.rotation.x=-1.75*ne,T.rotation.z=-.5*ne}else T.rotation.x=W*.4-.35,T.rotation.z=-.18;M.userData.blade&&(M.userData.blade.position.y=Math.sin(A*60)*.015),U>0?(U=Math.max(0,U-k),d.material=[new Ue({color:16777215}),h,h]):d.material=[c,h,h]}},r}function Tl(i=1.05){let e=new Re,t=new re({color:6428098,emissive:2228298,shininess:220,specular:16755455}),n=new F(new tt(i,24,24),t);n.castShadow=!0,e.add(n);let s=new Ue({color:16771584}),r=new Ue({color:328965});for(let o of[-.34,.34]){let l=new F(new tt(i*.2,12,12),s);l.position.set(o*i,i*.28,i*.85);let c=new F(new tt(i*.09,8,8),r);c.position.set(o*i,i*.26,i*.99),e.add(l,c)}let a=new F(new Et(i*.42,i*.08,8,20,Math.PI),new Ue({color:16719706}));return a.position.set(0,-i*.12,i*.88),a.rotation.z=Math.PI,e.add(a),e}function Rh(){let i=new Re,e=new re({color:16711422,shininess:150}),t=new re({color:15080494,shininess:140}),n=new F(new Te(.22,.14,.72,12),e);n.position.y=.36;let s=new F(new Te(.145,.145,.1,12),t);s.position.y=.76;let r=new F(new tt(.17,12,12),e);r.position.y=.96;let a=new F(new tt(.06,8,8),new Ue({color:328965}));return a.position.set(0,.92,.14),i.add(n,s,r,a),i.castShadow=!0,i}function zs(i="#ff2244",e=14){let t=new Re,n=[],s=new re({color:i,shininess:120}),r=new Ue({color:16717636}),a=new Ue({color:16771584});for(let o=0;o<e;o++){let l=o%3,c=new F(l===0?new je(.14,.08,.14):new tt(.08,6,6),l===0?s:l===1?r:a),h=Math.random()*Math.PI*2,d=2.5+Math.random()*5.5;t.add(c),n.push({mesh:c,vx:Math.cos(h)*d,vy:3.5+Math.random()*5.5,vz:Math.sin(h)*d,rx:(Math.random()-.5)*14,rz:(Math.random()-.5)*14})}return{group:t,parts:n,age:0,maxAge:1.05}}function Gs(){let i=new Re,e=new F(new nn(.36,.16,12),new Ue({color:2236966}));e.position.y=.08;let t=new re({color:16052968,shininess:80}),n=new F(new tt(.17,10,10),t);n.position.y=.24;let s=new Ue({color:328965});for(let o of[-.06,.06]){let l=new F(new tt(.04,6,6),s);l.position.set(o,.26,.14),i.add(l)}let r=new F(new Te(.03,.03,.56,6),t);r.rotation.z=Math.PI/2,r.rotation.y=.6,r.position.y=.14;let a=r.clone();return a.rotation.y=-.6,i.add(e,n,r,a),i}function Ch(i="pint",e="#f0b93b"){let t=new Re,n=new Ve(e||"#f0b93b"),s=new re({color:16777215,transparent:!0,opacity:.48,shininess:180,specular:16777215}),r=new re({color:n,emissive:n.clone().multiplyScalar(.32),shininess:120});if(i==="martini"){let a=new F(new Te(.11,.13,.025,12),s);a.position.y=.012;let o=new F(new Te(.018,.018,.18,8),s);o.position.y=.11;let l=new F(new nn(.14,.17,14),s);l.rotation.x=Math.PI,l.position.y=.28;let c=new F(new nn(.115,.12,12),r);c.rotation.x=Math.PI,c.position.y=.285;let h=new F(new tt(.028,8,8),new re({color:6042646,shininess:90}));h.position.set(.03,.34,0),t.add(a,o,l,c,h)}else if(i==="shot"){let a=new F(new Te(.08,.065,.16,12),s);a.position.y=.08;let o=new F(new Te(.068,.056,.11,10),r);o.position.y=.075;let l=new F(new Et(.035,.012,6,10),new re({color:6809658}));l.position.set(.07,.16,0),l.rotation.y=Math.PI/2,t.add(a,o,l)}else if(i==="tropical"){let a=new F(new Te(.11,.085,.28,12),s);a.position.y=.14;let o=new F(new Te(.095,.074,.21,10),r);o.position.y=.125;let l=new F(new Te(.012,.012,.34,6),new Ue({color:62975}));l.position.set(.04,.24,0),l.rotation.z=-.22;let c=new F(new Te(.008,.008,.16,5),new Ue({color:16047264}));c.position.set(-.04,.29,.02),c.rotation.z=.28;let h=new F(new nn(.09,.05,8),new Ue({color:16771584}));h.position.set(-.06,.36,.02),h.rotation.z=.28,t.add(a,o,l,c,h)}else if(i==="coupe"){let a=new F(new Te(.11,.13,.025,12),s);a.position.y=.012;let o=new F(new Te(.02,.02,.15,8),s);o.position.y=.095;let l=new F(new Te(.14,.09,.12,14),s);l.position.y=.22;let c=new F(new Te(.125,.08,.085,12),r);c.position.y=.21;let h=new F(new Et(.135,.012,6,16),new Ue({color:n}));h.rotation.x=Math.PI/2,h.position.y=.28,t.add(a,o,l,c,h)}else if(i==="water"){let a=new F(new Te(.09,.075,.22,12),s);a.position.y=.11;let o=new F(new Te(.078,.066,.16,10),r);o.position.y=.095;let l=new re({color:15268351,transparent:!0,opacity:.78}),c=new F(new je(.05,.05,.05),l);c.position.set(-.02,.15,.01),c.rotation.set(.4,.5,.2);let h=c.clone();h.position.set(.025,.165,-.02),t.add(a,o,c,h)}else{let a=new F(new Te(.105,.08,.29,12),s);a.position.y=.145;let o=new F(new Te(.092,.07,.22,10),r);o.position.y=.125;let l=new F(new Te(.098,.094,.05,10),new re({color:16775398,shininess:40}));l.position.y=.255,t.add(a,o,l)}return t}function pf(i="Brenda"){let e=new Re,t=new re({color:14229338,emissive:4326681,shininess:140,specular:16754372}),n=new re({color:15780201,emissive:5060103,shininess:180}),s=new re({color:15909531,shininess:60}),r=new re({color:3875604,shininess:80}),a=new re({color:14476526,shininess:220,specular:16777215}),o=new Re;e.add(o);for(let I of[-.14,.14]){let C=new F(new Te(.07,.055,.72,8),s);C.position.set(I,.36,0),o.add(C);let N=new F(new je(.14,.08,.24),n);N.position.set(I,.04,.05),o.add(N)}let l=new F(new nn(.54,.92,14),t);l.position.y=1.05,l.castShadow=!0,o.add(l);let c=new F(new Te(.24,.2,.62,12),t);c.position.y=1.56,c.castShadow=!0,o.add(c);let h=new F(new Et(.22,.045,8,16),n);h.rotation.x=Math.PI/2,h.position.y=1.32,o.add(h);let d=new F(new tt(.28,14,14),s);d.position.y=2.15,d.castShadow=!0,o.add(d);let u=new F(new tt(.3,12,10,0,Math.PI*2,0,Math.PI*.6),r);u.position.set(0,2.18,-.04),o.add(u);let f=new F(new Et(.28,.04,6,16,Math.PI),n);f.position.set(0,2.28,.08),f.rotation.x=Math.PI/2-.35,o.add(f);let g=new F(new ci(.1),new Ue({color:16723834}));g.position.set(.2,2.4,.05),o.add(g);let _=new Ue({color:1446421});for(let I of[-.09,.09]){let C=new F(new tt(.032,6,6),_);C.position.set(I,2.18,.25),o.add(C)}let m=new F(new Et(.075,.018,6,10,Math.PI),new Ue({color:14229338}));m.position.set(0,2.09,.25),m.rotation.x=Math.PI,o.add(m);let p=new F(new Te(.055,.045,.56,8),s);p.position.set(-.34,1.56,.05),p.rotation.z=.42,o.add(p);let y=new Re;y.position.set(.56,1.98,.32),o.add(y);let E=new F(new Te(.055,.048,.62,8),s);E.position.set(.38,1.72,.16),E.rotation.z=-.65,E.rotation.x=.4,o.add(E);let b=new F(new Te(.52,.48,.05,18),a);b.castShadow=!0,y.add(b);let w=new F(new Et(.5,.025,6,20),n);w.rotation.x=Math.PI/2,w.position.y=.03,y.add(w);let T=[["pint","#f0b93b",-.22,-.14],["tropical","#ff2f92",.2,-.12],["martini","#8d5524",-.12,.2],["coupe","#39ff14",.2,.16]];for(let[I,C,N,U]of T){let k=Ch(I,C);k.scale.setScalar(1.05),k.position.set(N,.025,U),y.add(k)}let x=Fs(`\u{1F378} ${i.toUpperCase()} \xB7 COCKTAILS!`,"rgba(26,6,20,0.92)","#ffe6f0","#ff2f7a");x.scale.set(2.9,.56,1),x.position.set(0,2.95,0),e.add(x);let M=new F(new Te(.95,.95,3.1,10),new Ue({visible:!1}));return M.position.set(.1,1.55,.1),M.userData.isWaitress=!0,e.add(M),e.userData.hitMesh=M,e.userData.setName=I=>{I&&(e.remove(x),x=Fs(`\u{1F378} ${String(I).toUpperCase()} \xB7 COCKTAILS!`,"rgba(26,6,20,0.92)","#ffe6f0","#ff2f7a"),x.scale.set(2.9,.56,1),x.position.set(0,2.95,0),e.add(x))},e.userData.animate=(I,C,N=!0)=>{let U=N?7.5:2.6,k=N?.11:.04;o.position.y=Math.abs(Math.sin(C*U))*k,o.rotation.z=Math.sin(C*U*.5)*(N?.065:.02),y.rotation.x=Math.sin(C*2.2)*.04,y.rotation.z=Math.cos(C*1.9)*.04,x.position.y=2.95+Math.sin(C*3)*.07},e}var wl=class{constructor(e){this.s=e,this.fxGroup=new Re,this.s.scene.add(this.fxGroup),this.active=null,this.bursts=[],this.tempObjects=[]}zonePos(e){let t=mn[Hs(e||"field")]||mn.field;return new L(t.x,.1,t.z)}clearFX(){for(;this.fxGroup.children.length;)this.fxGroup.remove(this.fxGroup.children[0]);this.bursts=[],this.tempObjects=[],this.s.tableGroup.position.set(0,0,0),this.s.tableGroup.rotation.set(0,0,0),this.s.setMoodLight(null),this.s.setAcidMode(!1)}play(e){if(!e)return;this.clearFX(),this.s.setAcidMode(!0);let t=e.kind;this.active={disaster:e,kind:t,elapsed:0,duration:t==="earthquake"?3.8:t==="tornado"?4:3.6,hitDone:!1,movers:[]};for(let n of e.effects||[]){if(n.type==="move"||n.type==="swap"||n.type==="blast"){let s=this.zonePos(n.fromKey),r=this.zonePos(n.toKey),a=new F(new Te(.32,.32,.14,18),new re({color:n.color||"#ffd166",shininess:160}));a.position.copy(s),this.fxGroup.add(a),this.active.movers.push({mesh:a,from:s,to:r,delay:Math.random()*.45,type:n.type})}if(n.type==="mutate"){let s=this.zonePos(n.fromKey),r=new F(new tt(.65,16,16),new Ue({color:3800852,transparent:!0,opacity:.45}));r.position.copy(s),r.position.y=.4,this.fxGroup.add(r),this.tempObjects.push({mesh:r,kind:"pulse"})}if(n.type==="bonus"){let s=new L((Math.random()-.5)*6,.2,(Math.random()-.5)*3),r=zs("#ffd700",10);r.group.position.copy(s),this.fxGroup.add(r.group),this.bursts.push(r)}}if(t==="flood"){this.s.setMoodLight({ambient:2911889,fog:731708,accent:55807});let n=new F(new je(15.5,.85,8.2,24,1,12),new re({color:46296,transparent:!0,opacity:.58,shininess:220,specular:16777215}));n.position.set((e.direction||1)*-10,.28,0),this.fxGroup.add(n),this.active.water=n}else if(t==="lightning"){this.s.setMoodLight({ambient:2500925,fog:723992,accent:16774557});let n=this.zonePos(e.craterKey||"field"),s=new Re,r=new Ue({color:16775344});for(let o=0;o<6;o++){let l=new F(new Te(.11,.16,1.8,6),r);l.position.set(n.x+(o%2===0?.35:-.35)*(1-o*.1),1+o*1.45,n.z+(Math.random()-.5)*.3),l.rotation.z=o%2===0?.38:-.38,s.add(l)}this.fxGroup.add(s),this.active.bolt=s,this.active.target=n;let a=new hi(16777215,18,18);a.position.set(n.x,2.5,n.z),this.fxGroup.add(a),this.active.flash=a}else if(t==="tornado"){this.s.setMoodLight({ambient:4542295,fog:1712164,accent:10944459});let n=new Re;for(let s=0;s<9;s++){let r=.35+s*.24,a=new F(new Et(r,.08+s*.015,8,22),new re({color:s%2===0?10134961:5398637,transparent:!0,opacity:.65}));a.rotation.x=Math.PI/2,a.position.y=.25+s*.52,n.add(a)}n.position.set(-7.5,0,0),this.fxGroup.add(n),this.active.funnel=n}else if(t==="earthquake")this.s.setMoodLight({ambient:7032634,fog:2364942,accent:16755268});else if(t==="acid_rain"){this.s.setMoodLight({ambient:2383392,fog:663817,accent:3800852});let n=[],s=new Te(.02,.02,.65,4),r=new Ue({color:6750003});for(let a=0;a<85;a++){let o=new F(s,r);o.position.set((Math.random()-.5)*16,Math.random()*9,(Math.random()-.5)*9),this.fxGroup.add(o),n.push(o)}this.active.drops=n}else if(t==="meteor"){this.s.setMoodLight({ambient:7219997,fog:2361605,accent:16731392});let n=this.zonePos(e.craterKey||"field"),s=new F(new Yi(.95,1),new re({color:4333851,emissive:16727040,emissiveIntensity:.85,flatShading:!0}));s.position.set(n.x+8,12,n.z-5),this.fxGroup.add(s),this.active.meteor=s,this.active.target=n}}update(e){for(let s=this.bursts.length-1;s>=0;s--){let r=this.bursts[s];r.age+=e;for(let a of r.parts)a.vy-=14*e,a.mesh.position.x+=a.vx*e,a.mesh.position.y=Math.max(.05,a.mesh.position.y+a.vy*e),a.mesh.position.z+=a.vz*e,a.mesh.rotation.x+=a.rx*e,a.mesh.rotation.z+=a.rz*e;r.age>=r.maxAge&&(this.fxGroup.remove(r.group),this.bursts.splice(s,1))}for(let s of this.tempObjects)if(s.kind==="pulse"){let r=1+Math.sin(performance.now()*.015)*.25;s.mesh.scale.setScalar(r)}if(!this.active)return;let t=this.active;t.elapsed+=e;let n=Math.min(1,t.elapsed/t.duration);for(let s of t.movers){let r=Math.max(0,Math.min(1,(t.elapsed-s.delay)/1.35));if(s.mesh.position.lerpVectors(s.from,s.to,r),t.kind==="tornado"){let a=(1-r)*Math.sin(r*Math.PI)*2.2;s.mesh.position.y=.2+Math.sin(r*Math.PI)*3.1,s.mesh.position.x+=Math.cos(r*18)*a*.45,s.mesh.position.z+=Math.sin(r*18)*a*.45,s.mesh.rotation.x+=e*10}else s.mesh.position.y=.14+Math.sin(r*Math.PI)*(t.kind==="flood"?.65:1.5),s.mesh.rotation.z+=e*4;s.mesh.visible=r<1}if(t.kind==="flood"&&t.water){let s=t.disaster.direction||1;t.water.position.x=s*(-13+n*26),t.water.position.y=.3+Math.sin(t.elapsed*9)*.08,t.water.material.opacity=Math.sin(n*Math.PI)*.62}else if(t.kind==="lightning"&&t.bolt){if(t.bolt.visible=t.elapsed<.75&&Math.floor(t.elapsed*24)%2===0,t.flash&&(t.flash.intensity=Math.max(0,(1-t.elapsed/.55)*22)),!t.hitDone&&t.elapsed>.12){t.hitDone=!0,this.s.addScreenShake(.42);let s=Gs();s.position.copy(t.target),this.fxGroup.add(s);let r=zs("#fff176",16);r.group.position.copy(t.target),this.fxGroup.add(r.group),this.bursts.push(r)}}else if(t.kind==="tornado"&&t.funnel)t.funnel.position.x=-7.5+n*15,t.funnel.position.z=Math.sin(n*Math.PI*3)*1.9,t.funnel.rotation.y+=e*12,t.funnel.children.forEach((s,r)=>{s.position.x=Math.sin(t.elapsed*10+r)*.18}),this.s.addScreenShake(.12);else if(t.kind==="earthquake"){let s=Math.sin(n*Math.PI)*.32;this.s.tableGroup.position.x=(Math.random()-.5)*s*1.8,this.s.tableGroup.position.z=(Math.random()-.5)*s*1.2,this.s.tableGroup.rotation.z=(Math.random()-.5)*s*.08,this.s.addScreenShake(s*.65)}else if(t.kind==="acid_rain"&&t.drops)for(let s of t.drops)s.position.y-=13*e,s.position.y<0&&(s.position.y=8.5+Math.random()*2);else if(t.kind==="meteor"&&t.meteor){let s=Math.min(1,t.elapsed/.65);if(s<1)t.meteor.position.set(t.target.x+(1-s)*8,12*(1-s)+.5,t.target.z-(1-s)*5),t.meteor.rotation.x+=e*6,t.meteor.rotation.y+=e*8;else if(t.hitDone){if(t.shock){let r=(t.elapsed-.65)/.9;t.shock.scale.setScalar(1+r*11),t.shock.material.opacity=Math.max(0,1-r)}}else{t.hitDone=!0,t.meteor.visible=!1,this.s.addScreenShake(.65);let r=new F(new Dn(1.15,24),new Ue({color:1444102,transparent:!0,opacity:.9}));r.rotation.x=-Math.PI/2,r.position.set(t.target.x,.03,t.target.z),this.fxGroup.add(r);let a=new F(new Et(.4,.12,8,28),new Ue({color:16739072,transparent:!0,opacity:.9}));a.rotation.x=-Math.PI/2,a.position.set(t.target.x,.16,t.target.z),this.fxGroup.add(a),this.active.shock=a;let o=zs("#ff5500",22);o.group.position.copy(t.target),this.fxGroup.add(o.group),this.bursts.push(o)}}n>=1&&(this.clearFX(),this.active=null)}};var Al=[{id:"hype",label:"Hype",emoji:"\u{1F389}",hotkey:"1",bubble:"LET'S GO!!",color:"#00f5a0",lines:["Let's go!","Big money!","Pay the table!","Hot shooter!"]},{id:"pray",label:"Pray",emoji:"\u{1F64F}",hotkey:"2",bubble:"COME ON!!",color:"#ffd166",lines:["Baby needs shoes!","Come on dice!","No whammy!","Daddy needs rent!"]},{id:"rage",label:"Rage",emoji:"\u{1F92C}",hotkey:"3",bubble:"RIGGED!!",color:"#ff4d6d",lines:["This table is rigged!","Are you kidding me?!","Unbelievable!","Flip the table!"]},{id:"laugh",label:"Mock",emoji:"\u{1F923}",hotkey:"4",bubble:"HAHAHA!!",color:"#ffea00",lines:["Hahaha!","Get wrecked!","Pass the dice!","Better luck next time!"]},{id:"sweat",label:"Sweat",emoji:"\u{1F630}",hotkey:"5",bubble:"UH OH...",color:"#5ce1e6",lines:["I am sweating!","Do not seven out!","Hold my chips!","My heart!"]},{id:"cry",label:"Broke",emoji:"\u{1F62D}",hotkey:"6",bubble:"I'M BROKE!",color:"#8ab4ff",lines:["My rent money!","Call the ATM!","I am ruined!","Somebody spot me!"]}],Vs=Object.fromEntries(Al.map(i=>[i.id,i])),y_={win:["We are so back!","Tendies secured!","Absolute cinema!","Literally free money!","Check em!"],big_win:["Generational wealth unlocked!","Quit your job right now!","We are eating wagyu tonight!","Absolute peak cinema!","Call the pit boss, we broke the table!"],lose:["It is so over!","Skill issue!","Pure unadulterated pain!","My landlord is gonna be furious!","Liquidated again!"],seven_out:["Seven out! Back to Wendys!","Bogged! He bought and they dumped it!","It is officially so over!","Ratio plus seven out!","Pack your bags, the heater is dead!"],bailout:["Walk of shame to the ATM!","Mom! Wire me another thousand!","Broke boy alert! Paper bag revoked!","Maxed out the credit card again!","Generational debt achieved!"],disaster:["The glowies activated the weather machine!","What in the unhinged fever dream is this?!","Save my chips, leave the children!","Normal day in Las Vegas!","The pit boss pressed the red button!"]};function Rl(i,e=0){let t=Vs[i];if(!t||!t.lines?.length)return"";let n=Math.abs(Math.floor(Number(e)||0))%t.lines.length;return t.lines[n]}function Ws(i,e=0){let t=y_[i];if(!t?.length)return"";let n=Math.abs(Math.floor(Number(e)||0))%t.length;return t[n]}function pi(i){let e=String(i??""),t=2166136261;for(let n=0;n<e.length;n++)t^=e.charCodeAt(n),t=Math.imul(t,16777619);return t>>>0}var mf=["visor","cowboy","clown_wig","fedora","crown_mini","propeller"],gf=["none","giant_shades","monocle","star_shades"],xf=["none","cigar","toothpick","mustache"],yf=["round","pear","bean"],_f=[16764072,15902329,14923912,14075903,13101225,16758725];function Cl(i,e=""){let t=pi(`${i}|${e}`),n=pi(`${t}:hat`),s=pi(`${t}:eye`),r=pi(`${t}:mouth`),a=pi(`${t}:bling`),o=pi(`${t}:shape`),l=pi(`${t}:skin`),c=pi(`${t}:pitch`),h=pi(`${t}:rate`),d=c%1e3/1e3,u=h%1e3/1e3;return{hat:mf[n%mf.length],eyewear:gf[s%gf.length],mouthProp:xf[r%xf.length],bling:a%100<45,headShape:yf[o%yf.length],skinTone:_f[l%_f.length],voicePitch:Number((.65+d*1.2).toFixed(3)),voiceRate:Number((.98+u*.38).toFixed(3))}}function Mf(i){let e=Array.isArray(i)?i:[],t=e.length;if(t===0)return[];let n=(o,l=-4.6)=>({x:o,z:l,rotY:0,railDirX:0,railDirZ:1}),s=o=>({x:-8.15,z:o,rotY:Math.PI/2,railDirX:1,railDirZ:0}),r=o=>({x:8.15,z:o,rotY:-Math.PI/2,railDirX:-1,railDirZ:0}),a=[];if(t===1)a=[n(0)];else if(t===2)a=[n(-2.9),n(2.9)];else if(t===3)a=[n(-4.3),n(0),n(4.3)];else if(t===4)a=[n(-4.6),n(-1.55),n(1.55),n(4.6)];else{a=[n(-5.2),n(-2.6),n(0),n(2.6),n(5.2),s(-1.35),r(-1.35),s(1.35),r(1.35)];for(let o=9;o<t;o++){let l=o-9,c=l%5,h=Math.floor(l/5),d=-4.4+c*2.2+(h%2===0?.55:-.55);a.push(n(d,-5.85-h*1.25))}}return e.map((o,l)=>({id:o,...a[l]}))}function __(){let i=document.createElement("canvas");i.width=256,i.height=256;let e=i.getContext("2d");e.fillStyle="#c49a6c",e.fillRect(0,0,256,256),e.fillStyle="rgba(0,0,0,0.06)",e.fillRect(0,0,256,24),e.fillRect(0,224,256,32),e.strokeStyle="rgba(60,35,10,0.18)",e.lineWidth=4,e.beginPath(),e.moveTo(20,40),e.lineTo(128,70),e.lineTo(236,38),e.stroke(),e.strokeStyle="#1e140c",e.lineWidth=14,e.lineCap="round";for(let n of[78,178])e.beginPath(),e.moveTo(n-24,88),e.lineTo(n+24,134),e.moveTo(n+24,88),e.lineTo(n-24,134),e.stroke();e.beginPath(),e.arc(128,210,44,Math.PI*1.15,Math.PI*1.85),e.stroke(),e.fillStyle="#7a1f1f",e.font="900 28px Comic Sans MS, system-ui, sans-serif",e.textAlign="center",e.fillText("BROKE",128,240);let t=new tn(i);return t.colorSpace=vt,t}var Pl=null;function M_(){return Pl||(Pl=__()),Pl}function v_(i,{name:e,bankroll:t,statusText:n,statusColor:s,playerColor:r,isShooter:a,isMockBot:o}){let l=i.getContext("2d"),c=i.width,h=i.height;l.clearRect(0,0,c,h),l.fillStyle="rgba(12, 13, 20, 0.88)",l.beginPath(),l.roundRect(10,8,c-20,h-16,22),l.fill(),l.lineWidth=a?6:3.5,l.strokeStyle=a?"#ffd966":r||"#ffffff",l.stroke();let d=(o?`${e} (BOT)`:e||"Player").slice(0,15);l.textAlign="center",l.textBaseline="middle",l.font="900 26px system-ui, sans-serif",l.fillStyle="#fffdf5",l.fillText(`${d} \xB7 $${Number(t||0).toLocaleString()}`,c/2,34);let u=Math.min(c-60,Math.max(120,n.length*14+34));l.fillStyle=s||"rgba(255,255,255,0.14)",l.beginPath(),l.roundRect((c-u)/2,54,u,30,14),l.fill(),l.font="900 18px system-ui, sans-serif",l.fillStyle="#0e1014",s==="rgba(255,255,255,0.18)"&&(l.fillStyle="#d7dae0"),l.fillText(n,c/2,69)}function b_(i,e,t="#ffffff"){let n=i.getContext("2d"),s=i.width,r=i.height;n.clearRect(0,0,s,r),n.fillStyle="#fffdf7",n.strokeStyle=t||"#16161d",n.lineWidth=10,n.beginPath(),n.roundRect(14,10,s-28,r-38,30),n.fill(),n.stroke(),n.fillStyle="#fffdf7",n.beginPath(),n.moveTo(s/2-18,r-32),n.lineTo(s/2+18,r-32),n.lineTo(s/2,r-4),n.closePath(),n.fill(),n.strokeStyle=t||"#16161d",n.lineWidth=7,n.beginPath(),n.moveTo(s/2-18,r-29),n.lineTo(s/2,r-5),n.lineTo(s/2+18,r-29),n.stroke();let a=String(e||"").slice(0,22),o=a.length>=18?27:a.length>=14?32:38;n.fillStyle="#121319",n.font=`900 ${o}px "Arial Black", system-ui, sans-serif`,n.textAlign="center",n.textBaseline="middle",n.fillText(a,s/2,(r-28)/2+5)}function S_(i,e){let t=new Re,n=null;if(i==="visor"){let s=new F(new Et(.46,.055,8,22),new re({color:1447452,shininess:110}));s.rotation.x=Math.PI/2-.1;let r=new F(new Te(.56,.56,.045,20,1,!1,-Math.PI*.42,Math.PI*.84),new re({color:55678,transparent:!0,opacity:.78,shininess:220,specular:13434862}));r.rotation.y=Math.PI,r.rotation.x=.28,r.position.set(0,-.04,.18),t.add(s,r),t.position.set(0,.24,0)}else if(i==="cowboy"){let s=new re({color:10246695,shininess:35}),r=new F(new Te(.74,.72,.06,20),s);r.scale.set(1,1,1.18);let a=new F(new Te(.32,.38,.42,16),s);a.position.y=.2;let o=new F(new Te(.385,.385,.08,16),new re({color:2822924,shininess:90}));o.position.y=.06,t.add(r,a,o),t.position.set(0,.36,0),t.rotation.x=-.08}else if(i==="clown_wig"){let s=[16723834,16771584,55807,16743168,62880];[[-.48,.1,-.04,.25],[.48,.1,-.04,.25],[-.36,.32,-.1,.24],[.36,.32,-.1,.24],[0,.38,-.18,.26],[-.46,.16,-.24,.22],[.46,.16,-.24,.22]].forEach(([a,o,l,c],h)=>{let d=new F(new tt(c,10,10),new re({color:s[h%s.length],shininess:40}));d.position.set(a,o,l),t.add(d)})}else if(i==="fedora"){let s=new re({color:2236972,shininess:45}),r=new F(new Te(.62,.62,.05,20),s),a=new F(new Te(.28,.36,.36,16),s);a.position.y=.18;let o=new F(new Te(.362,.362,.075,16),new re({color:e||13935162,shininess:90}));o.position.y=.06,t.add(r,a,o),t.position.set(0,.34,.02),t.rotation.z=.08}else if(i==="crown_mini"){let s=new re({color:16765286,emissive:3876352,shininess:210}),r=new F(new Te(.28,.24,.22,12),s);t.add(r);for(let a=0;a<5;a++){let o=a/5*Math.PI*2,l=new F(new nn(.08,.22,6),s);l.position.set(Math.cos(o)*.22,.2,Math.sin(o)*.22),t.add(l)}t.position.set(0,.44,0),t.rotation.z=-.14}else if(i==="propeller"){let s=new F(new tt(.41,14,10,0,Math.PI*2,0,Math.PI/2),new re({color:16726876,shininess:90})),r=new F(new Te(.03,.03,.16,8),new re({color:16771584,shininess:140}));r.position.y=.44,n=new Re,n.position.y=.52;let a=new F(new je(.76,.028,.11),new re({color:55807,shininess:120})),o=new F(new je(.11,.028,.76),new re({color:16771584,shininess:120}));n.add(a,o),t.add(s,r,n),t.position.set(0,.26,-.02)}return t.userData.propellerBlade=n,t}function E_(i){let e=new Re;if(i==="giant_shades"){let t=new re({color:790036,shininess:220,specular:8965375}),n=new re({color:16777215,shininess:150});for(let r of[-.21,.21]){let a=new F(new je(.32,.21,.08),n);a.position.set(r,0,0);let o=new F(new je(.26,.15,.095),t);o.position.set(r,0,.01),e.add(a,o)}let s=new F(new je(.14,.05,.07),n);e.add(s),e.position.set(0,.06,.56)}else if(i==="monocle"){let t=new re({color:16765286,shininess:220}),n=new F(new Et(.165,.024,8,20),t);n.position.set(.2,.06,.54);let s=new F(new Dn(.155,16),new Ue({color:10090239,transparent:!0,opacity:.26}));s.position.set(.2,.06,.545),e.add(n,s)}else if(i==="star_shades"){let t=new re({color:16723834,shininess:190}),n=new re({color:16771584,emissive:3351040,shininess:220});for(let s of[-.21,.21]){let r=new F(new ci(.17,0),t);r.scale.set(1.1,1.1,.25),r.position.set(s,0,0);let a=new F(new Dn(.11,5),n);a.position.set(s,0,.05),e.add(r,a)}e.position.set(0,.06,.56)}return e}function T_(i){let e=new Re;if(i==="cigar"){let t=new F(new Te(.036,.042,.34,8),new re({color:7028254,shininess:35}));t.rotation.x=Math.PI/2,t.rotation.z=.28;let n=new F(new tt(.04,8,8),new Ue({color:16734751}));n.position.set(-.045,0,.17),e.add(t,n),e.position.set(.14,-.18,.52)}else if(i==="toothpick"){let t=new F(new Te(.012,.012,.3,6),new re({color:16047272}));t.rotation.x=Math.PI/2,t.rotation.z=-.35,e.add(t),e.position.set(-.14,-.19,.5)}else if(i==="mustache"){let t=new re({color:2496530,shininess:30});for(let n of[-1,1]){let s=new F(new Cs(.045,.16,4,8),t);s.rotation.z=Math.PI/2+n*.28,s.position.set(n*.11,-.12,.48),e.add(s)}}return e}function vf(i=.16){let e=new re({color:15081525,shininess:180,specular:16777215});return new F(new je(i,i,i),e)}function bf(i){i&&i.traverse(e=>{e.geometry&&typeof e.geometry.dispose=="function"&&e.geometry.dispose();let t=Array.isArray(e.material)?e.material:e.material?[e.material]:[];for(let n of t)n&&(n.map&&n.map!==Pl&&typeof n.map.dispose=="function"&&n.map.dispose(),typeof n.dispose=="function"&&n.dispose())})}function w_(i,e){let t=new Re,n=new Re;t.add(n);let s=new Re;n.add(s);let r=i.color||"#e2b04a",a=new re({color:r,shininess:75}),o=new re({color:e.skinTone,shininess:48}),l=new re({color:16710902,shininess:95}),c=new re({color:1447709,shininess:110}),h=new F(new Te(.42,.56,1.12,16),a);h.position.y=.56,h.castShadow=!0,s.add(h);let d=new F(new je(.28,.44,.22),l);d.position.set(0,.88,.34),s.add(d);let u=new F(new nn(.08,.14,6),c);u.rotation.z=-Math.PI/2,u.position.set(-.07,1.03,.46);let f=u.clone();if(f.rotation.z=Math.PI/2,f.position.x=.07,s.add(u,f),e.bling){let Fe=new re({color:16765286,emissive:3022592,shininess:220}),et=new F(new Et(.22,.025,6,16,Math.PI),Fe);et.rotation.z=Math.PI,et.position.set(0,.96,.43);let nt=new F(new Te(.095,.095,.03,12),Fe);nt.rotation.x=Math.PI/2,nt.position.set(0,.72,.46),s.add(et,nt)}let g=Fe=>{let et=new Re;et.position.set(Fe*.54,.98,.04);let nt=new F(new Cs(.085,.54,6,10),a);nt.position.set(Fe*.04,-.26,.14),nt.rotation.x=-.65,nt.rotation.z=Fe*-.14,nt.castShadow=!0;let Lt=new F(new tt(.155,12,12),l);return Lt.scale.set(1.05,.9,1.15),Lt.position.set(Fe*.06,-.44,.36),et.add(nt,Lt),et.userData={glove:Lt},et},_=g(-1),m=g(1);s.add(_,m);let p=new Re,y=vf(.15);y.position.set(-.08,.08,.09);let E=vf(.15);E.position.set(.09,.12,.04),E.rotation.set(.6,.4,.2),p.add(y,E),p.position.copy(m.userData.glove.position),p.visible=!1,m.add(p);let b=new Re;b.position.set(0,1.56,.04),s.add(b);let w=e.headShape==="pear"?[1.06,1,.98]:e.headShape==="bean"?[.9,1.16,.94]:[1,1,1],T=new F(new tt(.49,20,16),o);T.scale.set(w[0],w[1],w[2]),T.castShadow=!0,b.add(T);for(let Fe of[-1,1]){let et=new F(new tt(.13,10,10),o);et.position.set(Fe*.47*w[0],-.02,-.02),b.add(et);let nt=new F(new Dn(.09,10),new Ue({color:16739211,transparent:!0,opacity:.48}));nt.position.set(Fe*.27,-.09,.44*w[2]),b.add(nt)}let x=new F(new tt(.09,10,10),o);x.scale.set(1,.85,1.25),x.position.set(0,-.05,.51*w[2]),b.add(x);let M=new re({color:16777215,shininess:200}),I=new Ue({color:592141}),C=[],N=[];for(let Fe of[-.18,.18]){let et=new Re,nt=new F(new tt(.165,14,14),M),Lt=new Re,rn=new F(new tt(.072,10,10),I);rn.position.z=.135,Lt.add(rn),et.add(nt,Lt),et.position.set(Fe,.11,.39*w[2]),b.add(et),C.push(et),N.push(Lt)}let U=new re({color:1774866,shininess:30}),k=new F(new je(.24,.055,.06),U);k.position.set(-.19,.29,.45*w[2]);let A=k.clone();A.position.x=.19,b.add(k,A);let H=new F(new Et(.13,.036,8,16,Math.PI),new Ue({color:1902091}));H.position.set(0,-.2,.43*w[2]),H.rotation.z=Math.PI,b.add(H);let X=S_(e.hat,r);b.add(X);let W=E_(e.eyewear);b.add(W);let ne=T_(e.mouthProp);b.add(ne);let q=new re({map:M_(),shininess:8}),Q=new re({color:12160348,shininess:8}),te=new F(new je(1.06,1.08,1.02),[Q,Q,Q,Q,q,Q]);te.position.set(0,.04,.04),te.visible=!1,b.add(te);let ve=new Re,Ge=new re({color:16250088,emissive:4473890,shininess:90}),K=new F(new tt(.51,14,14),Ge);ve.add(K);for(let Fe of[-.18,.18]){let et=new F(new tt(.12,8,8),c);et.position.set(Fe,.06,.42),ve.add(et)}ve.visible=!1,b.add(ve);let le=new Re,Se=new re({color:16769126,emissive:7359744,shininess:240}),Ie=new Re,xe=new F(new Te(.32,.28,.16,10),Se);Ie.add(xe);for(let Fe=0;Fe<6;Fe++){let et=Fe/6*Math.PI*2,nt=new F(new nn(.08,.24,5),Se);nt.position.set(Math.cos(et)*.26,.18,Math.sin(et)*.26),Ie.add(nt)}Ie.position.y=2.66,le.add(Ie);let We=new F(new nn(1.4,5.2,18,1,!0),new Ue({color:16767334,transparent:!0,opacity:.14,side:$t,depthWrite:!1,blending:Vr}));We.position.y=2.55,le.add(We),le.visible=!1,n.add(le);let bt=new F(new Te(.24,.24,.3,14),new re({color:r,shininess:140}));bt.position.set(.45,.65,.72),bt.castShadow=!0,t.add(bt);let Ne=document.createElement("canvas");Ne.width=512,Ne.height=104;let lt=new tn(Ne);lt.colorSpace=vt;let ht=new Ti(new oi({map:lt,transparent:!0,depthTest:!1}));ht.scale.set(2.85,.58,1),ht.position.set(0,3.05,0),t.add(ht);let Ze=document.createElement("canvas");Ze.width=512,Ze.height=160;let It=new tn(Ze);It.colorSpace=vt;let _t=new Ti(new oi({map:It,transparent:!0,depthTest:!1,opacity:0}));_t.scale.set(3.1,.96,1),_t.position.set(0,3.82,.2),_t.visible=!1,t.add(_t);let qt=new Re;return t.add(qt),t.userData={inner:n,bodyPivot:s,headGroup:b,leftArm:_,rightArm:m,leftBrow:k,rightBrow:A,mouth:H,eyes:C,pupils:N,handDice:p,hatMesh:X,paperBag:te,skullHead:ve,shooterFx:le,crown:Ie,railChips:bt,nameCanvas:Ne,nameTex:lt,nameSprite:ht,bubbleCanvas:Ze,bubbleTex:It,bubbleSprite:_t,fxGroup:qt,nameCacheKey:"",updateNameplate(Fe){let et=`${Fe.name}|${Fe.bankroll}|${Fe.statusText}|${Fe.isShooter?1:0}|${Fe.isMockBot?1:0}`;et!==this.nameCacheKey&&(this.nameCacheKey=et,v_(Ne,Fe),lt.needsUpdate=!0)},showBubble(Fe,et="#16161d"){b_(Ze,Fe,et),It.needsUpdate=!0,_t.visible=!0}},t}var Il=class{constructor(e,t=null){this.s=e,this.audio=t,this.group=new Re,this.s.scene.add(this.group),this.gremlins=new Map,this.poofs=[],this.visible=!0}attachAudio(e){this.audio=e}setVisible(e){this.visible=!!e,this.group.visible=this.visible}spawnPoof(e,t,n,s=16777215,r=10){let a=new Re;a.position.set(e,t,n);let o=new Ue({color:s,transparent:!0,opacity:.9}),l=new tt(.16,7,7),c=[];for(let h=0;h<r;h++){let d=new F(l,o),u=h/r*Math.PI*2+Math.random()*.4,f=1.4+Math.random()*2.2;a.add(d),c.push({mesh:d,vx:Math.cos(u)*f,vy:.6+Math.random()*2.2,vz:Math.sin(u)*f})}this.group.add(a),this.poofs.push({group:a,mat:o,parts:c,age:0,maxAge:.55})}spawnGremlinParticles(e,t){let n=e.mesh.userData.fxGroup,s={confetti:{count:16,colors:[16723834,16771584,62880,55807,16743168],geo:"box",originY:2.3},sweat:{count:6,colors:[7071999],geo:"sphere",originY:1.9},tears:{count:8,colors:[5088255,8443135],geo:"sphere",originY:1.65},steam:{count:8,colors:[16731501,16777215],geo:"sphere",originY:1.95},sparks:{count:12,colors:[16773222,6087142],geo:"box",originY:1.6}}[t];if(s)for(let r=0;r<s.count;r++){let a=s.colors[r%s.colors.length],o=s.geo==="box"?new je(.11,.08,.04):new tt(.065,6,6),l=new Ue({color:a,transparent:!0,opacity:1}),c=new F(o,l),h=r%2===0?-1:1;c.position.set(t==="tears"?h*.2:(Math.random()-.5)*.4,s.originY,t==="tears"?.55:.1);let d=(Math.random()-.5)*2.4,u=1.8+Math.random()*2.6,f=(Math.random()-.5)*2,g=7;t==="tears"?(d=h*(.9+Math.random()*.7),u=1.2+Math.random()*.9,f=.8+Math.random()*.6):t==="steam"?(d=(Math.random()-.5)*1.1,u=2+Math.random()*1.4,f=(Math.random()-.5)*.6,g=-.8):t==="sweat"&&(d=(Math.random()-.5)*2.6,u=1.1+Math.random()*1.2,f=.4+Math.random()*.6),n.add(c),e.particles.push({mesh:c,mat:l,vx:d,vy:u,vz:f,gravity:g,age:0,maxAge:t==="confetti"?1.5:.95})}}syncPlayers(e,t=null,n=[]){if(!e)return;let s=(e.order||[]).map(h=>e.players?.[h]).filter(h=>h&&h.connected&&h.id!==t),r=Array.isArray(n)?n.filter(h=>h&&h.id!==t):[],a=[...s,...r],o=Mf(a.map(h=>h.id)),l=new Map(o.map(h=>[h.id,h])),c=new Set(a.map(h=>h.id));for(let[h,d]of this.gremlins.entries())c.has(h)||(this.spawnPoof(d.mesh.position.x,1.4,d.mesh.position.z,14211302,9),this.group.remove(d.mesh),bf(d.mesh),this.gremlins.delete(h),this.audio?.gremlinPoof?.());for(let h of a){let d=l.get(h.id),u=Object.values(h.bets||{}).reduce((b,w)=>b+(Number(w)||0),0),f=Number(h.bankroll)||0,g=e.shooter===h.id,_=f<100&&u<=0,m="WATCHING",p="rgba(255,255,255,0.18)";g?(m="\u{1F3B2} SHOOTER",p="#ffd966"):_?(m="\u{1F62D} BROKE",p="#8ab4ff"):u>0&&(m=`BET $${Math.round(u).toLocaleString()}`,p="#5bd18b");let y=this.gremlins.get(h.id);if(y)y.player=h,y.seat=d,y.targetPos.set(d.x,0,d.z),y.targetRotY=d.rotY,y.isShooter=g,y.isBroke=_,y.onTable=u,y.bankroll=f;else{let b=Cl(h.id,h.name),w=w_(h,b);w.position.set(d.x,-.35,d.z),w.rotation.y=d.rotY,w.scale.setScalar(.01),this.group.add(w),y={id:h.id,player:h,traits:b,mesh:w,seat:d,targetPos:new L(d.x,0,d.z),targetRotY:d.rotY,spawnScale:.01,isShooter:g,isBroke:_,onTable:u,bankroll:f,anim:null,bubbleTimer:0,bubbleMax:2.6,particles:[],idleSeed:(h.id.charCodeAt(0)||1)*1.37+Math.random()*6,particleAccum:0},this.gremlins.set(h.id,y),this.spawnPoof(d.x,1.3,d.z,16769126,8)}let E=y.mesh.userData;if(E.shooterFx.visible=g,E.handDice.visible=g,E.paperBag.visible=_,f<=0)E.railChips.visible=!1;else{E.railChips.visible=!0;let b=Math.max(.28,Math.min(2.2,f/900));E.railChips.scale.set(1,b,1),E.railChips.position.y=.5+.15*b}E.updateNameplate({name:h.name,bankroll:f,statusText:m,statusColor:p,playerColor:h.color,isShooter:g,isMockBot:!!(h.isBot||h.isMockBot)})}}getShooterHandWorldPos(e){let t=this.gremlins.get(e);if(!t)return null;let n=new L;return n.copy(t.targetPos),n.x+=(t.seat?.railDirX||0)*1.1,n.z+=(t.seat?.railDirZ||1)*1.1,n.y=2.05,n}setStateAnim(e,t,n,{bubble:s=null,bubbleColor:r="#16161d",particles:a=null}={}){e.anim={kind:t,elapsed:0,duration:n},e.particleAccum=0,s&&(e.mesh.userData.showBubble(s,r),e.bubbleMax=Math.max(2.2,n),e.bubbleTimer=e.bubbleMax),a&&this.spawnGremlinParticles(e,a)}triggerEmote(e,t,{lineIdx:n=0,customBubble:s=null,customLine:r=null,speak:a=!0,playSfx:o=!0}={}){let l=this.gremlins.get(e),c=Vs[t];if(!l||!c)return;let h=t==="hype"?"confetti":t==="rage"?"steam":t==="sweat"?"sweat":t==="cry"?"tears":null;if(this.setStateAnim(l,t,2.4,{bubble:`${c.emoji} ${s||c.bubble}`,bubbleColor:c.color,particles:h}),t==="rage"&&this.s.addScreenShake(.18),o&&this.audio?.playEmoteSfx?.(t),a){let d=r||Rl(t,n);this.audio?.speakLine?.(d,{pitch:l.traits.voicePitch,rate:l.traits.voiceRate})}}onRollStart(e){for(let[t,n]of this.gremlins.entries())t===e?this.setStateAnim(n,"throw",.65,{bubble:"\u{1F3B2} HERE WE GO!",bubbleColor:"#ffd966"}):n.onTable>0&&this.setStateAnim(n,"anticipate",1.15)}onRollSettled(e,t=null){if(!e)return;let n=e.results||{},s=null,r=null,a=!1,o=!1,l=!1;for(let[c,h]of this.gremlins.entries()){let d=n[c],u=Number(d?.net)||0;if(u>0){a=!0;let f=u>=100||!!e.pointMade;f&&(o=!0),this.setStateAnim(h,f?"hype":"win",f?2.6:2,{bubble:`+$${u.toLocaleString()}!`,bubbleColor:"#00f5a0",particles:"confetti"}),(!s||u>s.net)&&(s={st:h,net:u,isBig:f})}else if(u<0){l=!0;let f=!!e.sevenOut;this.setStateAnim(h,f?"rage":"cry",f?2.7:2.1,{bubble:f?`7-OUT! -$${Math.abs(u)}`:`-$${Math.abs(u).toLocaleString()}`,bubbleColor:"#ff4d6d",particles:f?"steam":"tears"}),(!r||u<r.net)&&(r={st:h,net:u,isSeven:f})}else e.sevenOut&&this.setStateAnim(h,"laugh",2.4,{bubble:"HAHA 7-OUT!",bubbleColor:"#ffea00"})}if(e.sevenOut){this.audio?.loseGroan?.(!0);let c=r?.st||[...this.gremlins.values()][0];c&&this.audio?.speakLine?.(Ws("seven_out",e.total+Date.now()),{pitch:c.traits.voicePitch,rate:c.traits.voiceRate})}else s?(this.audio?.winCheer?.(o),this.audio?.speakLine?.(Ws(s.isBig?"big_win":"win",s.net+e.total),{pitch:s.st.traits.voicePitch,rate:s.st.traits.voiceRate})):r?(this.audio?.loseGroan?.(!1),this.audio?.speakLine?.(Ws("lose",Math.abs(r.net)+e.total),{pitch:r.st.traits.voicePitch,rate:r.st.traits.voiceRate})):a?this.audio?.winCheer?.(o):l&&this.audio?.loseGroan?.(!1)}onBailout(e,t="Player"){let n=this.gremlins.get(e)||[...this.gremlins.values()][0];for(let[s,r]of this.gremlins.entries())s===e?this.setStateAnim(r,"cry",2.8,{bubble:"BAILOUT \u{1F62D}",bubbleColor:"#8ab4ff",particles:"tears"}):this.setStateAnim(r,"laugh",2.5,{bubble:"ATM RUN! \u{1F923}",bubbleColor:"#ffea00"});n&&this.audio?.speakLine?.(Ws("bailout",Date.now()),{pitch:n.traits.voicePitch,rate:n.traits.voiceRate})}onDisaster(e){if(!e)return;let t=e.kind||"earthquake",n=new Set((e.effects||[]).map(a=>a.playerId).filter(Boolean)),s={flood:"GLUB GLUB!",lightning:"ZAP!!",tornado:"WHOAAA!!",earthquake:"QUAKE!!",acid_rain:"IT BURNS!",meteor:"DUCK!!"},r=[...this.gremlins.values()];for(let a of r){let o=n.has(a.id);this.setStateAnim(a,`disaster_${t}`,2.9,{bubble:o&&t==="lightning"?"FRIED!!":s[t]||"OH NO!!",bubbleColor:t==="acid_rain"?"#00f5a0":"#ffea00",particles:t==="lightning"?"sparks":t==="flood"?"sweat":null})}if(r.length){let a=r[Math.floor(Math.random()*r.length)];this.audio?.speakLine?.(Ws("disaster",e.seq||Date.now()),{pitch:a.traits.voicePitch,rate:Math.min(1.5,a.traits.voiceRate+.1)})}}update(e,t){for(let s=this.poofs.length-1;s>=0;s--){let r=this.poofs[s];r.age+=e;let a=r.age/r.maxAge;if(a>=1){this.group.remove(r.group),r.mat.dispose(),r.parts[0]?.mesh?.geometry&&r.parts[0].mesh.geometry.dispose(),this.poofs.splice(s,1);continue}r.mat.opacity=1-a;for(let o of r.parts)o.mesh.position.x+=o.vx*e,o.mesh.position.y+=o.vy*e,o.mesh.position.z+=o.vz*e,o.vy-=4.5*e,o.mesh.scale.setScalar(1+a*.9)}if(!this.visible)return;let n=this.s.die1?this.s.die1.position:new L(0,.3,0);for(let s of this.gremlins.values()){let r=s.mesh.userData;s.spawnScale=Math.min(1,s.spawnScale+e*5.2);let a=s.spawnScale<1?1+Math.sin(s.spawnScale*Math.PI)*.22:1;s.mesh.scale.setScalar(Math.max(.01,s.spawnScale*a)),s.mesh.position.lerp(s.targetPos,Math.min(1,e*6)),s.mesh.rotation.y+=(s.targetRotY-s.mesh.rotation.y)*Math.min(1,e*6),r.shooterFx.visible&&(r.crown.rotation.y+=e*1.9,r.crown.position.y=2.66+Math.sin(t*3.5+s.idleSeed)*.08),r.hatMesh?.userData?.propellerBlade&&(r.hatMesh.userData.propellerBlade.rotation.y+=e*11);let o=0,l=0,c=s.onTable>0?.18:s.isBroke?.24:-.05,h=Math.sin(t*1.7+s.idleSeed)*.04,d=Math.sin(t*2.1+s.idleSeed)*.05,u=Math.cos(t*1.4+s.idleSeed)*.04,f=-.15,g=.08,_=s.isShooter?-.65:-.15,m=s.isShooter?-.12:-.08,p=0,y=1,E=Math.PI,b=!1;if(s.isBroke&&!s.anim?(o=-.12,d=.22,E=0,p=-.35):s.isShooter&&!s.anim&&(_=-.75+Math.sin(t*16+s.idleSeed)*.18,m=-.12+Math.cos(t*19+s.idleSeed)*.12),s.anim){s.anim.elapsed+=e;let x=s.anim,M=x.elapsed,I=Math.min(1,M/x.duration);switch(x.kind){case"hype":case"win":{let C=x.kind==="hype"?.52:.34;o=Math.abs(Math.sin(M*11))*C,f=-2.45+Math.sin(M*18)*.28,_=-2.45-Math.sin(M*18)*.28,u=Math.sin(M*12)*.16,y=1.65,E=Math.PI;break}case"pray":{o=Math.sin(M*14)*.04,c=.32+Math.sin(M*28)*.03,f=-1.25,g=-.62,_=-1.25,m=.62,d=-.22+Math.sin(M*32)*.02,p=-.32,y=.65;break}case"rage":{let C=Math.abs(Math.sin(M*16));c=.2+C*.34,f=-1.85+C*1.45,_=-1.85+C*1.45,u=Math.sin(M*36)*.14,p=.55,E=0,y=1.45,s.particleAccum+=e,s.particleAccum>.35&&I<.75&&(s.particleAccum=0,this.spawnGremlinParticles(s,"steam"));break}case"laugh":{o=Math.abs(Math.sin(M*15))*.16,c=-.18+Math.sin(M*15)*.16,_=-1.45,m=-.15,f=-.5,d=-.2+Math.sin(M*18)*.14,y=1.85,E=Math.PI;break}case"sweat":{c=.2+Math.sin(M*42)*.03,u=Math.sin(M*10)*.18,f=-.9,_=-.9,p=-.38,E=0,y=.7,s.particleAccum+=e,s.particleAccum>.28&&I<.8&&(s.particleAccum=0,this.spawnGremlinParticles(s,"sweat"));break}case"cry":{c=.42,o=-.18+Math.sin(M*18)*.03,d=.25,f=-1.6,g=-.35,_=-1.6,m=.35,p=-.45,E=0,y=1.3,s.particleAccum+=e,s.particleAccum>.2&&I<.82&&(s.particleAccum=0,this.spawnGremlinParticles(s,"tears"));break}case"throw":{let C=Math.sin(I*Math.PI);c=.28*C,_=-.5-1.9*C;break}case"anticipate":{c=.34,f=-.55,_=-.55,d=.12;break}case"disaster_flood":{o=.35+Math.sin(M*9+s.idleSeed)*.22,f=-2.3+Math.sin(M*16)*.4,_=-2.3-Math.sin(M*16)*.4,d=-.25,y=1.7;break}case"disaster_lightning":{b=Math.floor(M*18)%2===0&&I<.7,o=Math.abs(Math.sin(M*38))*.14,u=Math.sin(M*60)*.24,f=-1.8+Math.sin(M*45)*.3,_=-1.8-Math.sin(M*45)*.3;break}case"disaster_tornado":{l=M*14,o=.22+Math.sin(M*10)*.18,f=-2.2,_=-2.2;break}case"disaster_earthquake":{h=Math.sin(M*40)*.2,u=Math.cos(M*46)*.28,c=.25,f=-.7,_=-.7;break}case"disaster_acid_rain":{o=Math.abs(Math.sin(M*14))*.22,f=-2.6,g=-.5,_=-2.6,m=.5,d=.2;break}case"disaster_meteor":{o=I<.65?-.95:es.lerp(-.95,-.15,(I-.65)/.35),c=.35,f=-2.4,_=-2.4;break}default:break}x.elapsed>=x.duration&&(s.anim=null)}r.inner.position.y=o,r.inner.rotation.y=l,r.bodyPivot.rotation.x=c,r.bodyPivot.rotation.z=h,r.headGroup.rotation.x=d,r.headGroup.rotation.z=u,r.leftArm.rotation.x=f,r.leftArm.rotation.z=g,r.rightArm.rotation.x=_,r.rightArm.rotation.z=m,r.leftBrow.rotation.z=p,r.rightBrow.rotation.z=-p,r.mouth.scale.set(1,y,1),r.mouth.rotation.z=E,r.skullHead.visible=b;let w=es.clamp((n.x-s.mesh.position.x)*.02,-.055,.055),T=es.clamp((n.y-1.55)*.02,-.04,.03);for(let x of r.pupils)x.position.x=w,x.position.y=T;if(s.bubbleTimer>0){s.bubbleTimer=Math.max(0,s.bubbleTimer-e);let x=s.bubbleMax-s.bubbleTimer,M=x<.16?Math.sin(x/.16*(Math.PI/2))*1.12:1,I=s.bubbleTimer<.35?s.bubbleTimer/.35:1;r.bubbleSprite.scale.set(3.1*M,.96*M,1),r.bubbleSprite.position.y=3.82+Math.sin(t*5+s.idleSeed)*.05,r.bubbleSprite.material.opacity=I,r.bubbleSprite.visible=!0}else r.bubbleSprite.visible=!1;for(let x=s.particles.length-1;x>=0;x--){let M=s.particles[x];if(M.age+=e,M.age>=M.maxAge){r.fxGroup.remove(M.mesh),M.mesh.geometry.dispose(),M.mat.dispose(),s.particles.splice(x,1);continue}M.vy-=M.gravity*e,M.mesh.position.x+=M.vx*e,M.mesh.position.y+=M.vy*e,M.mesh.position.z+=M.vz*e,M.mesh.rotation.x+=e*5,M.mesh.rotation.z+=e*4,M.mat.opacity=1-M.age/M.maxAge}}}dispose(){for(let e of this.gremlins.values())this.group.remove(e.mesh),bf(e.mesh);this.gremlins.clear();for(let e of this.poofs)this.group.remove(e.group),e.mat.dispose(),e.parts[0]?.mesh?.geometry&&e.parts[0].mesh.geometry.dispose();this.poofs=[],this.s.scene.remove(this.group)}};var ia={table:{pos:new L(0,8.6,7.6),look:new L(0,-.35,.3)},overhead:{pos:new L(0,12.2,1.4),look:new L(0,0,.15)},dramatic:{pos:new L(-6.2,4.4,7.2),look:new L(.4,.2,-.2)}},Ll=class{constructor(e,{onZoneClick:t,onZoneHover:n,onDiceLand:s,onWaitressClick:r,audio:a}={}){this.container=e,this.onZoneClick=t,this.onZoneHover=n,this.onDiceLand=s,this.onWaitressClick=r,this.audio=a||null,this.scene=new wr,this.scene.background=new Ve(1316637),this.scene.fog=new Tr(1316637,.02),this.acidMode=!1;let o=Math.max(1,e.clientWidth||window.innerWidth),l=Math.max(1,e.clientHeight||window.innerHeight);this.camera=new Zt(44,o/l,.1,140),this.camera.position.copy(ia.table.pos),this.camBasePos=ia.table.pos.clone(),this.camLook=ia.table.look.clone(),this.cameraPreset="table",this.cameraOverride=null,this.renderer=new bl({antialias:!0,powerPreference:"high-performance"}),this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2)),this.renderer.setSize(o,l),this.renderer.shadowMap.enabled=!0,this.renderer.shadowMap.type=Po,this.renderer.toneMapping=Wr,this.renderer.toneMappingExposure=1.12,e.innerHTML="",e.appendChild(this.renderer.domElement),this.raycaster=new zr,this.pointer=new He(-10,-10),this.hoveredZone=null,this.shake=0,this.lastTime=performance.now(),this.running=!0,this.diceAnim=null,this.chipMeshes=new Map,this.hitMeshes=[],this.interactive=!0,this.buildLights(),this.buildRoomAndTable(),this.buildDiceAndPuck(),this.disasters=new wl(this),this.avatars=new Il(this,this.audio),this.minigameUpdate=null,this.drunkState={buzz:0,wobble:0,hallucinate:!1,blackoutBuff:null},this.waitressGroup=new Re,this.scene.add(this.waitressGroup),this.waitressMesh=null,this.waitressName=null,this.waitressState={active:!1,x:-12,targetX:0,strollTimer:0,strollDir:1},this.bindEvents(),this.loop=this.loop.bind(this),requestAnimationFrame(this.loop)}buildLights(){this.ambient=new Or(16773340,2760218,.98),this.scene.add(this.ambient);let e=new Hr(16774365,1.9,48,Math.PI/3,.42,.75);e.position.set(0,13,4),e.castShadow=!0,e.shadow.mapSize.width=1024,e.shadow.mapSize.height=1024,this.scene.add(e),this.rimLeft=new hi(16767392,.95,32),this.rimLeft.position.set(-10,4.5,-4),this.scene.add(this.rimLeft),this.rimRight=new hi(16767392,.95,32),this.rimRight.position.set(10,4.5,-4),this.scene.add(this.rimRight),this.moodLight=new hi(16777215,0,32),this.moodLight.position.set(0,6,0),this.scene.add(this.moodLight)}setAcidMode(e){this.acidMode=!!e,this.floorMesh&&(this.floorMesh.material=this.acidMode?this.acidFloorMat:this.classyFloorMat),this.acidMode?(this.rimLeft.color.setHex(16723834),this.rimLeft.intensity=1.6,this.rimRight.color.setHex(58879),this.rimRight.intensity=1.6,this.railNeonMat&&this.railNeonMat.color.setHex(16723834)):(this.rimLeft.color.setHex(16767392),this.rimLeft.intensity=.95,this.rimRight.color.setHex(16767392),this.rimRight.intensity=.95,this.railNeonMat&&this.railNeonMat.color.setHex(13214283),this.scene.fog.color.setHex(1316637),this.scene.background.setHex(1316637))}setMoodLight(e){if(!e){let t=this.acidMode?985118:1316637;this.scene.fog.color.setHex(t),this.scene.background.setHex(t),this.moodLight.intensity=0;return}this.scene.fog.color.setHex(e.fog),this.scene.background.setHex(e.fog),this.moodLight.color.setHex(e.accent),this.moodLight.intensity=2.6}buildRoomAndTable(){this.classyFloorMat=new re({map:lf(),shininess:18}),this.acidFloorMat=new re({map:cf(),shininess:30}),this.carpetMat=this.acidFloorMat;let e=new F(new Nn(90,90),this.classyFloorMat);e.rotation.x=-Math.PI/2,e.position.y=-2.25,e.receiveShadow=!0,this.floorMesh=e,this.scene.add(e),this.tableGroup=new Re,this.scene.add(this.tableGroup);let t=new re({color:2822924,shininess:70}),n=new F(new je(pn+.6,2.1,dn+.4),t);n.position.y=-1.15,this.tableGroup.add(n),this.feltTex=of(),this.feltMat=new re({map:this.feltTex,shininess:35,specular:1459240}),this.feltMesh=new F(new Nn(pn,dn),this.feltMat),this.feltMesh.rotation.x=-Math.PI/2,this.feltMesh.receiveShadow=!0,this.tableGroup.add(this.feltMesh);let s=new re({color:7286044,shininess:160,specular:12746838}),r=new re({color:2235423,shininess:120,specular:8153202}),a=new Ue({color:13214283});this.railNeonMat=a;let o=.65,l=[{w:pn+o*2,d:o,x:0,z:-(dn/2+o/2),h:.72,padH:.22},{w:pn+o*2,d:o,x:0,z:dn/2+o/2,h:.22,padH:.1},{w:o,d:dn,x:-(pn/2+o/2),z:0,h:.72,padH:.22},{w:o,d:dn,x:pn/2+o/2,z:0,h:.72,padH:.22}];for(let d of l){let u=new F(new je(d.w,d.h,d.d),s);u.position.set(d.x,d.h/2-.1,d.z),u.castShadow=!0,u.receiveShadow=!0,this.tableGroup.add(u);let f=new F(new je(d.w+.12,d.padH,d.d+.12),r);f.position.set(d.x,d.h-(d.padH>.15?.05:.08),d.z),this.tableGroup.add(f)}let c=[{w:pn,d:.06,x:0,z:-dn/2+.03},{w:pn,d:.06,x:0,z:dn/2-.03},{w:.06,d:dn,x:-pn/2+.03,z:0},{w:.06,d:dn,x:pn/2-.03,z:0}];for(let d of c){let u=new F(new je(d.w,.06,d.d),a);u.position.set(d.x,.05,d.z),this.tableGroup.add(u)}this.hitGroup=new Re,this.tableGroup.add(this.hitGroup);let h=new Ue({visible:!1});for(let d of ks){let u=new F(new Nn(d.w,d.d),h);u.rotation.x=-Math.PI/2,u.position.set(d.x,.02,d.z),u.userData.zoneKey=d.key,this.hitGroup.add(u),this.hitMeshes.push(u)}this.hoverMesh=new F(new Nn(1,1),new Ue({color:16769126,transparent:!0,opacity:.28,side:$t})),this.hoverMesh.rotation.x=-Math.PI/2,this.hoverMesh.position.y=.025,this.hoverMesh.visible=!1,this.tableGroup.add(this.hoverMesh),this.myBetGlowGroup=new Re,this.tableGroup.add(this.myBetGlowGroup),this.myBetPadMat=new Ue({color:15780201,transparent:!0,opacity:.16,side:$t,depthWrite:!1}),this.myBetOutlineMat=new Rs({color:16768880,transparent:!0,opacity:.92}),this.myChipRingGeo=new Zi(.35,.45,24),this.myChipRingMat=new Ue({color:16768880,transparent:!0,opacity:.92,side:$t}),this.chipGroup=new Re,this.tableGroup.add(this.chipGroup),this.railGlassGroup=new Re,this.tableGroup.add(this.railGlassGroup)}buildDiceAndPuck(){this.diceGroup=new Re,this.die1=kn(.56),this.die2=kn(.56),this.die1.position.set(-.9,.28,.1),this.die2.position.set(-.05,.28,.35),this.diceGroup.add(this.die1,this.die2),this.tableGroup.add(this.diceGroup);let e=this.makePuckTex("OFF","#18181f","#ffffff"),t=this.makePuckTex("ON","#fffaf0","#111115");this.puckOffMat=new re({map:e,shininess:140}),this.puckOnMat=new re({map:t,shininess:140});let n=new re({color:2236968,shininess:120});this.puck=new F(new Te(.42,.42,.14,24),[n,this.puckOffMat,this.puckOnMat]),this.puck.position.set(-6.2,.08,-2.05),this.puck.castShadow=!0,this.tableGroup.add(this.puck)}makePuckTex(e,t,n){let s=document.createElement("canvas");s.width=128,s.height=128;let r=s.getContext("2d");r.fillStyle=t,r.fillRect(0,0,128,128),r.strokeStyle=n,r.lineWidth=8,r.beginPath(),r.arc(64,64,52,0,Math.PI*2),r.stroke(),r.fillStyle=n,r.font='900 42px "Arial Black", sans-serif',r.textAlign="center",r.textBaseline="middle",r.fillText(e,64,66);let a=new tn(s);return a.colorSpace=vt,a}bindEvents(){this.onResize=()=>{let n=Math.max(1,this.container.clientWidth||window.innerWidth),s=Math.max(1,this.container.clientHeight||window.innerHeight);this.camera.aspect=n/s,this.camera.updateProjectionMatrix(),this.renderer.setSize(n,s)},window.addEventListener("resize",this.onResize);let e=this.renderer.domElement,t=(n,s)=>{let r=e.getBoundingClientRect();return this.pointer.x=(n-r.left)/r.width*2-1,this.pointer.y=-((s-r.top)/r.height)*2+1,this.raycaster.setFromCamera(this.pointer,this.camera),this.raycaster.intersectObjects(this.hitMeshes,!1)[0]?.object?.userData?.zoneKey||null};e.addEventListener("pointermove",n=>{if(!this.interactive||this.cameraOverride){this.hoverMesh.visible=!1;return}let s=t(n.clientX,n.clientY);if(s!==this.hoveredZone&&(this.hoveredZone=s,this.onZoneHover&&this.onZoneHover(s)),s&&mn[s]){let r=mn[s];this.hoverMesh.scale.set(r.w,r.d,1),this.hoverMesh.position.set(r.x,.028,r.z),this.hoverMesh.visible=!0,e.style.cursor="pointer"}else this.hoverMesh.visible=!1,e.style.cursor="default"}),e.addEventListener("pointerdown",n=>{if(!this.interactive||this.cameraOverride||n.button!==void 0&&n.button!==0)return;if(this.waitressMesh&&this.waitressMesh.visible&&this.onWaitressClick){let r=e.getBoundingClientRect();if(this.pointer.x=(n.clientX-r.left)/r.width*2-1,this.pointer.y=-((n.clientY-r.top)/r.height)*2+1,this.raycaster.setFromCamera(this.pointer,this.camera),this.raycaster.intersectObject(this.waitressMesh.userData.hitMesh,!1).length>0){this.onWaitressClick();return}}let s=t(n.clientX,n.clientY);s&&this.onZoneClick&&this.onZoneClick(s)})}cycleCameraPreset(){let e=["table","overhead","dramatic"],t=e[(e.indexOf(this.cameraPreset)+1)%e.length];return this.cameraPreset=t,t}setTableVisible(e){this.tableGroup.visible=e}setDiceVisible(e){this.diceGroup.visible=e}attachAudio(e){this.audio=e,this.avatars?.attachAudio(e)}setAvatarsVisible(e){this.avatars?.setVisible(e)}setChipsVisible(e){this.chipGroup.visible=e}setInteractive(e){this.interactive=e,e||(this.hoverMesh.visible=!1)}setDrunkState(e){if(!e){this.drunkState={buzz:0,wobble:0,hallucinate:!1,blackoutBuff:null};return}this.drunkState={buzz:Math.max(0,Number(e.buzz)||0),wobble:Math.max(0,Number(e.wobble)||0),hallucinate:!!e.hallucinate,blackoutBuff:e.blackoutBuff||null}}syncWaitress(e){!!(e&&e.active)?(this.waitressMesh?e.name&&e.name!==this.waitressName&&(this.waitressName=e.name,this.waitressMesh.userData.setName(e.name)):(this.waitressMesh=pf(e.name||"Brenda"),this.waitressName=e.name||"Brenda",this.waitressMesh.position.set(-12,-1.65,-4.45),this.waitressGroup.add(this.waitressMesh)),this.waitressMesh.visible=!0,this.waitressState.active||(this.waitressState.x=-12,this.waitressState.targetX=0,this.waitressState.strollTimer=0,this.waitressState.strollDir=1),this.waitressState.active=!0):(this.waitressState.active=!1,this.waitressState.targetX=12.5)}syncRailGlasses(e){if(!this.railGlassGroup)return;for(;this.railGlassGroup.children.length;)this.railGlassGroup.remove(this.railGlassGroup.children[0]);let t=(e.order||[]).map(s=>e.players?.[s]).filter(Boolean),n=Math.max(1,t.length);t.forEach((s,r)=>{let a=Array.isArray(s.glasses)?s.glasses:[];if(!a.length)return;let o=n===1?-4.8:-5.6+r/Math.max(1,n-1)*11.2,l=-(dn/2+.34),c=Math.max(0,Number(s.buzz)||0);a.slice(-6).forEach((h,d)=>{let u=Ch(h.glass,h.color);u.scale.setScalar(.95);let f=o+d%3*.36,g=l+(d>=3?-.18:.14);if(u.position.set(f,.72,g),c>=2){let _=Math.min(.45,(c-1)*.12)*(d%2===0?1:-1);u.rotation.z=_}this.railGlassGroup.add(u)})})}addScreenShake(e){this.shake=Math.max(this.shake,Math.min(.85,e))}getDiceWorldPos(){return[this.die1.position.clone(),this.die2.position.clone()]}getZoneWorldPos(e){let t=mn[Hs(e||"field")]||mn.field;return new L(t.x,.1,t.z)}highlightZone(e){if(this.hoverMesh){if(e){let t=Hs(e),n=mn[t];if(n){this.hoverMesh.scale.set(n.w,n.d,1),this.hoverMesh.position.set(n.x,.028,n.z),this.hoverMesh.visible=!0;return}}this.hoveredZone||(this.hoverMesh.visible=!1)}}syncTable(e,t=null){if(!e)return;if(e.phase==="point"&&e.point){let r=mn["place"+e.point];r&&(this.puckTarget=new L(r.x,.08,r.z-.62),this.puckRotX=0,this.puck.material=[this.puck.material[0],this.puckOnMat,this.puckOffMat])}else this.puckTarget=new L(-6.2,.08,-2.05),this.puck.material=[this.puck.material[0],this.puckOffMat,this.puckOnMat];if(this.myBetGlowGroup)for(;this.myBetGlowGroup.children.length;){let r=this.myBetGlowGroup.children[0];r.geometry&&r.geometry.dispose(),this.myBetGlowGroup.remove(r)}for(;this.chipGroup.children.length;)this.chipGroup.remove(this.chipGroup.children[0]);this.chipMeshes.clear();let n=new Map,s=new Set;for(let r of Object.values(e.players||{}))for(let[a,o]of Object.entries(r.bets||{})){if(!o||o<=0)continue;let l=Hs(a);n.has(l)||n.set(l,[]),n.get(l).push({player:r,key:a,amt:o}),t&&r.id===t&&s.add(l)}if(this.myBetGlowGroup)for(let r of s){let a=mn[r];if(!a)continue;let o=new Nn(a.w,a.d),l=new F(o,this.myBetPadMat);l.rotation.x=-Math.PI/2,l.position.set(a.x,.022,a.z),this.myBetGlowGroup.add(l);let c=new Br(o),h=new Pr(c,this.myBetOutlineMat);h.rotation.x=-Math.PI/2,h.position.set(a.x,.024,a.z),this.myBetGlowGroup.add(h)}for(let[r,a]of n.entries()){let o=mn[r];if(!o)continue;let l=a.length;a.forEach((c,h)=>{let d=!!(t&&c.player.id===t),u=df(c.player.color,c.amt),f=Math.min(o.w*.72,l*.72),g=l===1?0:(h/(l-1)-.5)*f,_=/Odds/.test(c.key)?.25:0;if(u.position.set(o.x+g,.01,o.z+_),d&&this.myChipRingGeo&&this.myChipRingMat){let p=new F(this.myChipRingGeo,this.myChipRingMat);p.rotation.x=-Math.PI/2,p.position.set(0,.015,0),u.add(p)}let m=d?Fs(`$${c.amt}`,"rgba(16,14,10,0.92)","#fff7db","#f0c969"):Fs(`$${c.amt}`,"rgba(10,10,14,0.82)",c.player.color);d?m.scale.set(1.12,.3,1):m.scale.set(.92,.24,1),m.position.set(0,u.userData.height+.25,0),u.add(m),this.chipGroup.add(u),this.chipMeshes.set(`${c.player.id}:${c.key}`,u)})}this.syncRailGlasses(e)}playDiceRoll(e,t,n,s=null,r={}){this.die1.userData.setCursed(!1),this.die2.userData.setCursed(!1),this.diceGroup.visible=!0;let a=Math.max(0,Number(r?.shooterBuzz)||0),o=a>=2?Math.min(1.6,.55+(a-2)*.4):0,l=-1.6+Math.random()*1.1+(o?(Math.random()-.5)*o*1.4:0),c=-.3+Math.random()*.9+(o?(Math.random()-.5)*o*1.1:0),h=l+.85+Math.random()*(.45+o*.65),d=c+(Math.random()-.5)*(.6+o*.9),u=Math.max(-5.8,Math.min(3.5,l)),f=Math.max(-5.4,Math.min(4,h)),g=Math.max(-2.6,Math.min(2.6,c)),_=Math.max(-2.6,Math.min(2.6,d)),m=s?new L(s.x-.14,s.y+o*.5,s.z):new L(.2,2.25+o*.7,4.1),p=s?new L(s.x+.18,s.y+.12+o*.65,s.z+.1):new L(.75,2.38+o*.85,4.25);this.diceAnim={d1:e,d2:t,elapsed:0,duration:o?1.25:1.05,wild:o,start1:m,start2:p,end1:new L(u,.28,g),end2:new L(f,.28,_),settled:!1,onSettled:n}}loop(e){if(!this.running)return;requestAnimationFrame(this.loop);let t=Math.min(.05,(e-this.lastTime)/1e3);this.lastTime=e;let n=e*.001;if(this.acidMode&&this.acidFloorMat?.map&&(this.acidFloorMat.map.offset.x=n*.03%1,this.acidFloorMat.map.offset.y=n*.02%1),this.puckTarget&&this.puck.position.lerp(this.puckTarget,Math.min(1,t*8)),this.diceAnim){let o=this.diceAnim;o.elapsed+=t;let l=Math.min(1,o.elapsed/o.duration),c=1-Math.pow(1-l,3),h=o.wild?1+o.wild*.42:1,d=Math.abs(Math.sin(l*Math.PI*(o.wild?4:3)))*(1-l)*2.1*h;if(this.die1.position.lerpVectors(o.start1,o.end1,c),this.die1.position.y=.28+d,this.die2.position.lerpVectors(o.start2,o.end2,c),o.wild&&(this.die1.position.z+=Math.sin(l*Math.PI*2)*(1-l)*o.wild*.95,this.die2.position.z+=Math.cos(l*Math.PI*2.5)*(1-l)*o.wild*1.1),this.die2.position.y=.28+Math.abs(Math.sin((l+.08)*Math.PI*(o.wild?4:3)))*(1-l)*2.2*h,l<.92?(this.die1.userData.body.rotation.x+=t*15,this.die1.userData.body.rotation.z+=t*12,this.die2.userData.body.rotation.x+=t*13,this.die2.userData.body.rotation.y+=t*17):(this.die1.userData.setValue(o.d1),this.die2.userData.setValue(o.d2)),l>=1&&!o.settled){o.settled=!0,this.addScreenShake(.14);let u=o.onSettled;this.diceAnim=null,this.onDiceLand&&this.onDiceLand(o.d1,o.d2),u&&u()}}if(this.waitressMesh){let o=this.waitressState;o.active?(o.strollTimer+=t,Math.abs(o.x-o.targetX)<.25&&(o.targetX=o.strollDir*3.4,o.strollDir*=-1),o.x+=Math.sign(o.targetX-o.x)*Math.min(Math.abs(o.targetX-o.x),t*(Math.abs(o.x)>5.5?6.2:1.55)),this.waitressMesh.position.x=o.x,this.waitressMesh.position.z=-4.45+Math.sin(n*1.1)*.12,this.waitressMesh.rotation.y=Math.sin(n*.8)*.22,this.waitressMesh.userData.animate(t,n,!0)):this.waitressMesh.visible&&(o.x+=t*6.8,this.waitressMesh.position.x=o.x,this.waitressMesh.rotation.y=Math.PI*.45,this.waitressMesh.userData.animate(t,n,!0),o.x>12.2&&(this.waitressMesh.visible=!1))}!this.cameraOverride&&this.drunkState.hallucinate?(this.moodLight.color.setHSL(n*.22%1,.95,.56),this.moodLight.intensity=2):!this.cameraOverride&&!this.acidMode&&this.moodLight.intensity>0&&(this.moodLight.intensity=Math.max(0,this.moodLight.intensity-t*2.5)),this.disasters.update(t),this.avatars?.update(t,n),this.minigameUpdate&&this.minigameUpdate(t,n);let s,r;if(this.cameraOverride)s=this.cameraOverride.pos,r=this.cameraOverride.look;else{let o=ia[this.cameraPreset]||ia.table,l=es.degToRad(44),c=2*Math.atan(Math.tan(l/2)*Math.max(.45,this.camera.aspect)),h=o.pos.clone().sub(o.look),d=15.6/2/Math.tan(c/2),u=this.cameraPreset==="table"?Math.min(2.35,Math.max(1,d/h.length())):1;s=o.look.clone().addScaledVector(h,u),r=o.look}this.camBasePos.lerp(s,Math.min(1,t*(this.cameraOverride?5.5:3.2))),this.camLook.lerp(r,Math.min(1,t*5.5)),this.camera.position.copy(this.camBasePos),this.shake>.001&&(this.camera.position.x+=(Math.random()-.5)*this.shake,this.camera.position.y+=(Math.random()-.5)*this.shake,this.shake*=Math.pow(.06,t));let a=this.drunkState?.wobble||0;if(a>.01){let l=typeof window<"u"&&window.matchMedia?.("(prefers-reduced-motion: reduce)").matches?a*.2:a;this.camera.position.x+=Math.sin(n*.9)*l*.42,this.camera.position.y+=Math.cos(n*.7)*l*.16;let c=Math.sin(n*.75)*l*.048;this.camera.up.set(Math.sin(c),Math.cos(c),0);let h=44+Math.sin(n*1.05)*l*1.1;Math.abs(this.camera.fov-h)>.05&&(this.camera.fov=h,this.camera.updateProjectionMatrix())}else(this.camera.up.x!==0||this.camera.fov!==44)&&(this.camera.up.set(0,1,0),Math.abs(this.camera.fov-44)>.05&&(this.camera.fov=44,this.camera.updateProjectionMatrix()));this.camera.lookAt(this.camLook),this.renderer.render(this.scene,this.camera)}dispose(){this.running=!1,window.removeEventListener("resize",this.onResize),this.avatars?.dispose(),this.renderer.dispose()}};var Dl={x:0,y:.75,z:2.8},A_=11.5,Sf=.35,Ef=.55,Tf=1.35,wf=1.85,Af=1.4,Rf=[{z:-4,y:3.4,x:0,m:2,color:62880},{z:-9.5,y:4.5,x:-1.6,m:3,color:16771584},{z:-15,y:3.8,x:1.4,m:5,color:16723834}],Cf=(()=>{let i=[];for(let e=0;e<4;e++)for(let t=0;t<=e;t++)i.push({x:(t-e/2)*.9,z:-18-e*.85,row:e});return i})();function Pf(i){let t=7.6+Math.max(0,Math.min(1,Number(i)||0))*6.4;return{x:0,y:t*.7,z:-t}}function If(i,e,t,n,s){let r=n?.x||0,a=n?.z||0,o=!1;if(t.grounded){t.skidTime+=s;let c=r*4.5;e.x+=(c-e.x)*Math.min(1,6*s),e.z*=Math.pow(.035,s),i.x=Math.max(-4.5,Math.min(4.5,i.x+e.x*s)),i.z+=e.z*s}else{let c=r*8.5;e.x+=(c-e.x)*Math.min(1,9*s);let h=a>0?-5.5*a:-3.2*a;e.y+=(-A_+h)*s,i.x=Math.max(-4.5,Math.min(4.5,i.x+e.x*s)),i.y+=e.y*s,i.z+=e.z*s,i.y<=Sf&&(i.y=Sf,e.y=0,t.grounded=!0,o=!0)}let l=t.grounded&&(Math.abs(e.z)<2.2||t.skidTime>=.55)||i.z<-25;return{justLanded:o,finished:l}}var Nl=class{constructor(e,t,{getMyId:n,getInput:s,getDrinkMod:r,sendSync:a,onFinish:o,onHudUpdate:l,onMorphErupt:c}){this.s=e,this.audio=t,this.getMyId=n,this.getInput=s,this.getDrinkMod=r||null,this.sendSync=a,this.onFinish=o,this.onHudUpdate=l,this.onMorphErupt=c,this.hiccupTimer=3.8,this.group=new Re,this.s.scene.add(this.group),this.arenaGroup=new Re,this.group.add(this.arenaGroup),this.mg=null,this.phase=null,this.phaseTime=0,this.morphStage="closeup",this.rumblePlayed=!1,this.heroDice=[],this.heroBasePos=[],this.morphCenter=new L,this.morphRing=null,this.morphBall=null,this.fighters=[],this.remoteState=new Map,this.bursts=[],this.syncAccum=0,this.finishSent=!1,this.hudAccum=0,this.mitosisDice=[],this.mitosisPopStage=0,this.pips=[],this.balls=[],this.pins=[],this.coins=[],this.hoops=[],this.potato=null,this.potatoHolderId=null,this.potatoTimer=5.5,this.bumpers=[],this.launchState=null,this.s.minigameUpdate=(h,d)=>this.update(h,d)}clearScene(){for(;this.arenaGroup.children.length;)this.arenaGroup.remove(this.arenaGroup.children[0]);for(let e=this.group.children.length-1;e>=0;e--){let t=this.group.children[e];t!==this.arenaGroup&&this.group.remove(t)}this.arenaGroup.visible=!0,this.heroDice=[],this.heroBasePos=[],this.morphRing=null,this.morphBall=null,this.morphStage="closeup",this.rumblePlayed=!1,this.fighters=[],this.bursts=[],this.mitosisDice=[],this.pips=[],this.balls=[],this.pins=[],this.coins=[],this.hoops=[],this.bumpers=[],this.potato=null,this.launchState=null,this.remoteState.clear(),this.s.cameraOverride=null,this.s.setMoodLight(null),this.s.setAcidMode(!1),this.s.setDiceVisible(!0),this.s.setChipsVisible(!0),this.s.setAvatarsVisible?.(!0),this.s.setInteractive(!0),this.s.tableGroup.rotation.set(0,0,0),this.s.tableGroup.position.set(0,0,0)}applyMinigameState(e){if(!e){this.mg=null,this.phase=null,this.clearScene();return}let t=!this.mg||this.mg.id!==e.id,n=this.phase;this.mg=e,this.phase=e.phase,this.phaseTime=0,t&&(this.finishSent=!1,this.setupMinigame(e)),e.phase!==n&&(e.phase==="morph"||(e.phase==="playing"?this.audio.goHorn():e.phase==="outro"&&(this.audio.victoryJingle(),this.spawnVictoryBurst()))),e.phase!=="morph"&&this.activateAcidArena(e)}activateAcidArena(e){this.arenaGroup.visible=!0,this.s.setAcidMode(!0),this.s.setChipsVisible(!1),this.s.setDiceVisible(!1),this.s.setAvatarsVisible?.(!1);let t={mitosis:{ambient:5249082,fog:1770776,accent:16723834},brawl:{ambient:5054984,fog:2034690,accent:16743168},bowling:{ambient:2757714,fog:1049894,accent:11029759},launch:{ambient:671797,fog:203286,accent:62880},hotpotato:{ambient:5194500,fog:1840898,accent:16771584}};if(this.s.setMoodLight(t[e.type]||t.mitosis),this.morphStage==="erupt"&&e.type!=="mitosis")for(let n of this.heroDice)n.visible=!1;this.morphRing&&(this.morphRing.visible=!1),this.morphBall&&(this.morphBall.visible=!1)}receiveRemoteSync(e,t){!this.mg||!e||!t||this.remoteState.set(e,t)}spawnBurst(e,t,n=16){let s=zs(t,n);s.group.position.copy(e),this.group.add(s.group),this.bursts.push(s)}spawnVictoryBurst(){let e=this.mg?.results?.winnerId,t=this.fighters.find(n=>n.id===e)||this.fighters[0];if(t)for(let n=0;n<3;n++)this.spawnBurst(t.mesh.position.clone().add(new L((n-1)*.8,.8,0)),t.color,18)}setupMinigame(e){this.clearScene(),this.s.setInteractive(!1),this.s.setDiceVisible(!1);let t=e.phase==="morph";t?(this.morphStage="closeup",this.rumblePlayed=!1,this.arenaGroup.visible=!1,this.s.setChipsVisible(!0),this.s.setAcidMode(!1)):(this.morphStage="erupt",this.activateAcidArena(e));let[n,s]=this.s.getDiceWorldPos();this.morphCenter=n.clone().add(s).multiplyScalar(.5),this.morphCenter.y=.28;let r=e.triggerRoll||{d1:1,d2:1};if(t){let o=kn(.58),l=kn(.58);o.position.copy(n),l.position.copy(s),o.userData.setValue(r.d1||1),l.userData.setValue(r.d2||1),this.group.add(o,l),this.heroDice=[o,l],this.heroBasePos=[n.clone(),s.clone()];let c=new F(new Zi(.95,1.18,32),new Ue({color:14725708,transparent:!0,opacity:.78,side:$t}));if(c.rotation.x=-Math.PI/2,c.position.set(this.morphCenter.x,.035,this.morphCenter.z),this.group.add(c),this.morphRing=c,e.type==="bowling"){let h=Tl(.95);h.position.set(this.morphCenter.x,.95,this.morphCenter.z),h.scale.setScalar(.01),h.visible=!1,this.group.add(h),this.morphBall=h}}let a=e.participants.length;if(e.participants.forEach((o,l)=>{let c=ff({color:o.color,name:o.name,amount:o.betAmount,tier:o.tier,scale:e.type==="brawl"?o.scale:.92}),h=l/Math.max(1,a)*Math.PI*2,d=e.type==="bowling"?new L((l/Math.max(1,a-1)-.5)*4.5,0,2.3):e.type==="launch"?new L(0,0,2.8):e.type==="brawl"?new L(Math.cos(h)*2.8,0,Math.sin(h)*1.4):new L(Math.cos(h)*3.4,0,Math.sin(h)*1.9);c.position.copy(d),c.userData.setStandProgress(0),this.arenaGroup.add(c);let u=e.type==="brawl"?Math.round(o.hp*1.45):o.hp;this.fighters.push({id:o.id,name:o.name,color:o.color,isBot:o.isBot,betAmount:o.betAmount,weapon:o.weapon,tier:o.tier,power:o.power,maxHp:u,hp:u,mesh:c,pos:d.clone(),vel:new L,facing:0,score:0,kos:0,eliminated:!1,exploded:!1,cooldown:0,dashCooldown:0,dashTimer:0,invuln:0,aiTimer:0,aiTarget:new L,lastHitBy:null})}),e.type==="mitosis"){this.mitosisPopStage=0;let o=kn(.75),l=kn(.75);o.position.copy(n),l.position.copy(s),o.userData.setValue(1),l.userData.setValue(1),this.arenaGroup.add(o,l),this.mitosisDice.push({mesh:o,vel:new L(1.6,0,1.2),phase:0},{mesh:l,vel:new L(-1.5,0,-1.1),phase:1.4}),this.spawnGoldenPips(6)}else if(e.type==="brawl"){let o=new F(new je(11.6,.14,5.8),new Ue({color:16733440,wireframe:!0,transparent:!0,opacity:.45}));o.position.y=.08,this.arenaGroup.add(o);let l=kn(1.4);l.position.set(0,2.5,-3.5),l.userData.setCursed(!0),this.arenaGroup.add(l),this.mitosisDice.push({mesh:l,vel:new L,ref:!0})}else if(e.type==="bowling"){let o=new F(new je(7.2,.06,28),new re({color:2099772,shininess:180,specular:11167487}));o.position.set(0,.02,-9.5),this.arenaGroup.add(o);for(let c of[-3.75,3.75]){let h=new F(new je(.35,.18,28),new Ue({color:16723834}));h.position.set(c,.08,-9.5),this.arenaGroup.add(h)}let l=Tl(1.25);l.position.set(0,1.25,-18),this.arenaGroup.add(l),this.balls.push({mesh:l,z:-18,x:0,speed:0,boss:!0,curve:0});for(let c=0;c<8;c++){let h=Rh();h.position.set((c%2===0?-1:1)*3.1,0,-2-Math.floor(c/2)*3.5),this.arenaGroup.add(h),this.pins.push({mesh:h,alive:!0,decor:!0})}}else if(e.type==="launch"){let o=this.getMyId();this.fighters.forEach(h=>{h.mesh.visible=h.id===o||!this.fighters.some(d=>d.id===o)&&h===this.fighters[0]});let l=new F(new je(2.6,.25,4.5),new re({color:62880,emissive:23612,shininess:180}));l.position.set(0,.55,2.6),l.rotation.x=.36,this.arenaGroup.add(l);for(let h of Rf){let d=new F(new Et(1.45,.14,10,28),new Ue({color:h.color}));d.position.set(h.x,h.y,h.z),this.arenaGroup.add(d),this.hoops.push({mesh:d,...h,hit:!1})}this.spawnLaunchPins();let c=new F(new Et(1.1,.22,8,8),new Ue({color:16717636}));c.position.set(2.2,2.2,-11),this.arenaGroup.add(c),this.launchState={shot:1,maxShots:3,subphase:"aim",meter:0,meterDir:1,power:.75,mult:1,vel:new L,shredder:c,grounded:!1,skidTime:0,shredderHit:!1,wait:0,totalScore:0,spaceWasDown:!1}}else if(e.type==="hotpotato"){this.potato=kn(.7),this.potato.userData.setCursed(!0),this.potato.position.set(0,1.8,0),this.arenaGroup.add(this.potato),this.potatoHolderId=this.fighters[0]?.id||null,this.potatoTimer=5.5;let o=[[-2.8,-1.2],[2.8,-1.2],[0,1.1]];for(let[l,c]of o){let h=new F(new Te(.62,.72,.55,16),new re({color:16723834,emissive:5570594,shininess:180}));h.position.set(l,.28,c),this.arenaGroup.add(h),this.bumpers.push({x:l,z:c,r:.78,mesh:h})}}}spawnLaunchPins(){for(let e of Cf){let t=Rh();t.position.set(e.x,0,e.z),this.arenaGroup.add(t),this.pins.push({mesh:t,alive:!0,decor:!1})}}spawnGoldenPips(e){for(let t=0;t<e;t++){let n=new F(new ci(.28,0),new re({color:16771584,emissive:8939008,shininess:220}));n.position.set((Math.random()-.5)*9.5,.42,(Math.random()-.5)*4.8),this.group.add(n),this.pips.push({mesh:n,alive:!0})}}mitosisCloneStep(){if(this.mitosisDice.length>=24)return;this.mitosisPopStage++,this.audio.mitosisPop(this.mitosisPopStage),this.s.addScreenShake(.18+this.mitosisPopStage*.03);let e=this.mitosisDice.slice(),t=Math.min(e.length,24-e.length);for(let n=0;n<t;n++){let s=e[n],r=kn(Math.max(.42,.75-this.mitosisPopStage*.06));r.position.copy(s.mesh.position),r.userData.setCursed(!0),r.userData.setValue(1),this.group.add(r),this.spawnBurst(s.mesh.position,"#ff2f7a",6);let a=Math.random()*Math.PI*2,o=2.4+Math.random()*2.2;this.mitosisDice.push({mesh:r,vel:new L(Math.cos(a)*o,0,Math.sin(a)*o),phase:Math.random()*6})}}getLocalFighter(){let e=this.getMyId();return this.fighters.find(t=>t.id===e)||this.fighters[0]}finishGame(){if(this.finishSent)return;this.finishSent=!0;let e={};for(let t of this.fighters)e[t.id]={score:Math.max(0,Math.round(t.score)),kos:t.kos,eliminated:t.eliminated,exploded:t.exploded};this.onFinish&&this.onFinish(e)}update(e,t){for(let a=this.bursts.length-1;a>=0;a--){let o=this.bursts[a];o.age+=e;for(let l of o.parts)l.vy-=14*e,l.mesh.position.x+=l.vx*e,l.mesh.position.y=Math.max(.05,l.mesh.position.y+l.vy*e),l.mesh.position.z+=l.vz*e,l.mesh.rotation.x+=l.rx*e,l.mesh.rotation.z+=l.rz*e;o.age>=o.maxAge&&(this.group.remove(o.group),this.bursts.splice(a,1))}if(!this.mg)return;if(this.phaseTime+=e,this.phase==="morph"){let o=Math.max(3.5,this.mg.meta.morphMs/1e3);if(this.phaseTime<1.85){let c=this.morphCenter,h=Math.max(0,(this.phaseTime-.65)/(1.85-.65));if(h>0&&!this.rumblePlayed&&(this.rumblePlayed=!0,this.audio.diceRumble()),this.heroDice.forEach((d,u)=>{let f=this.heroBasePos[u],g=h*.095;d.position.set(f.x+(Math.random()-.5)*g,f.y+h*.22+Math.abs(Math.sin(t*28+u))*h*.06,f.z+(Math.random()-.5)*g),d.scale.setScalar(1+Math.sin(t*24)*.09*h+h*.14),h>.68&&d.userData.setMorphProgress((h-.68)/.32*.45)}),this.morphRing){let d=1+Math.sin(t*(8+h*24))*.1;this.morphRing.scale.setScalar(d),this.morphRing.material.color.setHex(h>.35?16723834:14725708)}h>.2&&this.s.addScreenShake(h*.14),this.s.cameraOverride={pos:new L(c.x+Math.sin(t*1.1)*.22,2.35-h*.25,c.z+2.65-h*.35),look:new L(c.x,.26+h*.14,c.z)};return}if(this.morphStage!=="erupt"){this.morphStage="erupt",this.arenaGroup.visible=!0,this.s.setChipsVisible(!1),this.s.setAcidMode(!0);let c={mitosis:{ambient:5249082,fog:1770776,accent:16723834},brawl:{ambient:5054984,fog:2034690,accent:16743168},bowling:{ambient:2757714,fog:1049894,accent:11029759},launch:{ambient:671797,fog:203286,accent:62880},hotpotato:{ambient:5194500,fog:1840898,accent:16771584}};if(this.s.setMoodLight(c[this.mg.type]||c.mitosis),this.morphRing&&(this.morphRing.visible=!1),this.audio.bowlingFanfare(),this.s.addScreenShake(.35),this.spawnBurst(this.morphCenter,this.mg.meta.accent||"#ff2f7a",20),this.mg.type==="mitosis")for(let h of this.heroDice)h.visible=!1;this.mg.type==="bowling"&&this.morphBall&&(this.morphBall.visible=!0),this.onMorphErupt&&this.onMorphErupt(this.mg)}let l=Math.min(1,(this.phaseTime-1.85)/(o-1.85));for(let c of this.fighters)c.mesh.userData.setStandProgress(Math.min(1,l*1.4)),c.mesh.userData.animate(e,t,0);if(this.mg.type==="mitosis"){for(let c of this.mitosisDice)c.mesh.userData.setMorphProgress(Math.min(1,.35+l)),c.mesh.position.x+=(Math.random()-.5)*.08*(1-l),c.mesh.scale.setScalar(1+Math.sin(t*26)*.14);l>.22&&this.mitosisPopStage===0&&this.mitosisCloneStep(),l>.62&&this.mitosisPopStage===1&&this.mitosisCloneStep()}else this.mg.type==="bowling"&&this.morphBall?(this.heroDice.forEach(c=>{c.position.lerp(this.morphCenter,Math.min(1,e*8)),c.scale.setScalar(Math.max(.01,1-l*2.2))}),this.morphBall.scale.setScalar(Math.min(1.25,.15+l*1.35)),this.morphBall.position.z=this.morphCenter.z-Math.max(0,l-.45)*18,this.morphBall.rotation.x-=e*8):(this.mg.type==="brawl"||this.mg.type==="launch"||this.mg.type==="hotpotato")&&this.heroDice.forEach((c,h)=>{c.position.y=.5+l*2.2,c.rotation.y+=e*9,c.rotation.x+=e*7,this.mg.type==="hotpotato"?c.position.lerp(this.morphCenter.clone().add(new L(0,1.8,0)),Math.min(1,e*5)):c.position.x+=(h===0?-1:1)*e*.6,c.scale.setScalar(Math.max(.01,1-Math.max(0,l-.5)*2.1))});this.s.cameraOverride={pos:new L(Math.sin(l*1.2)*3.5,2.5+l*2.3,3+l*4.4),look:new L(0,.6,0)};return}if(this.phase==="intro"||this.phase==="countdown"){for(let a of this.fighters)a.mesh.userData.setStandProgress(1),a.mesh.userData.animate(e,t,1.5),a.mesh.rotation.y=Math.sin(t*1.2+a.pos.x)*.4;for(let a of this.mitosisDice)a.mesh.userData.setCursed(!0),a.mesh.rotation.y+=e*1.6;this.potato&&(this.potato.rotation.y+=e*4,this.potato.position.y=2+Math.sin(t*6)*.25),this.s.cameraOverride={pos:new L(Math.sin(t*.4)*5.2,4.2,7.2),look:new L(0,.8,0)};return}if(this.phase==="outro"){let a=this.mg?.results?.winnerId,o=this.fighters.find(l=>l.id===a)||this.fighters[0];o&&(o.mesh.position.y=Math.abs(Math.sin(t*9))*.75,o.mesh.rotation.y+=e*4.5,this.s.cameraOverride={pos:new L(o.mesh.position.x+Math.sin(t*1.8)*3.8,2.4,o.mesh.position.z+Math.cos(t*1.8)*3.8),look:new L(o.mesh.position.x,.9,o.mesh.position.z)});return}let n=this.getInput()||{x:0,z:0,action:!1,dash:!1},s=this.getMyId();this.mg.type==="mitosis"?this.stepMitosis(e,t,n,s):this.mg.type==="brawl"?this.stepBrawl(e,t,n,s):this.mg.type==="bowling"?this.stepBowling(e,t,n,s):this.mg.type==="launch"?this.stepLaunch(e,t,n,s):this.mg.type==="hotpotato"&&this.stepHotPotato(e,t,n,s),this.syncAccum+=e;let r=this.getLocalFighter();if(r&&this.syncAccum>=.065&&(this.syncAccum=0,this.sendSync({id:r.id,x:+r.pos.x.toFixed(2),z:+r.pos.z.toFixed(2),y:+r.mesh.position.y.toFixed(2),ry:+r.mesh.rotation.y.toFixed(2),hp:Math.round(r.hp),score:Math.round(r.score),eliminated:r.eliminated})),this.hudAccum+=e,this.hudAccum>=.1&&this.onHudUpdate){this.hudAccum=0;let a=Math.max(0,this.mg.meta.durationMs/1e3-this.phaseTime);this.onHudUpdate({type:this.mg.type,timeLeft:a,fighters:this.fighters.map(o=>({id:o.id,name:o.name,color:o.color,score:Math.round(o.score),hp:Math.round(o.hp),maxHp:o.maxHp,eliminated:o.eliminated,exploded:o.exploded,weapon:o.weapon,isPotato:this.potatoHolderId===o.id})),launch:this.launchState?{shot:Math.min(this.launchState.maxShots,this.launchState.shot),maxShots:this.launchState.maxShots,subphase:this.launchState.subphase,meter:this.launchState.meter,mult:this.launchState.mult}:null,potatoTimer:this.mg.type==="hotpotato"?this.potatoTimer:null,drunkMod:this.getDrinkMod?this.getDrinkMod():null})}this.phaseTime>=this.mg.meta.durationMs/1e3&&this.finishGame()}driveFighterMovement(e,t,n,s=5.4,r=5.8,a=2.8,o=!1){if(e.eliminated)return;e.cooldown=Math.max(0,e.cooldown-n),e.dashCooldown=Math.max(0,(e.dashCooldown||0)-n),e.invuln=Math.max(0,e.invuln-n),e.dashTimer=Math.max(0,e.dashTimer-n);let l=t.x||0,c=t.z||0,d=e.id===this.getMyId()&&this.getDrinkMod?this.getDrinkMod():null;if(d){if(d.minigameSpeedMult&&d.minigameSpeedMult>1&&(s*=d.minigameSpeedMult),d.buzz>=2&&!d.drunkMaster){let g=Math.sin(performance.now()*.0022)*(d.wobble||.4)*.34,_=Math.cos(g),m=Math.sin(g),p=l*_-c*m,y=l*m+c*_;l=p,c=y,e.vel.x+=Math.sin(performance.now()*.0017)*(d.wobble||.4)*1.4*n,e.vel.z+=Math.cos(performance.now()*.0014)*(d.wobble||.4)*1.2*n}if(d.buzz>=2){if(e.score+=n*(d.drunkMaster?12:4+d.buzz),this.hiccupTimer-=n,this.hiccupTimer<=0){this.hiccupTimer=3.6+Math.random()*2;let g=Math.sin(e.facing),_=Math.cos(e.facing);e.vel.x+=g*7.5,e.vel.z+=_*7.5,this.audio.hiccup?.(),this.spawnBurst(e.pos,"#39ff14",8);for(let m of this.fighters)if(!(m===e||m.eliminated)&&m.pos.distanceTo(e.pos)<1.9){let p=m.pos.clone().sub(e.pos).setY(0).normalize();m.vel.add(p.multiplyScalar(9.5)),e.score+=12}}}else d.drunkMaster&&(e.score+=n*10)}let u=Math.hypot(l,c);if(u>1&&(l/=u,c/=u),t.dash&&e.dashTimer<=0&&(e.dashCooldown||0)<=0){e.dashTimer=.2,e.dashCooldown=.85;let g=u>.1?l:Math.sin(e.facing),_=u>.1?c:Math.cos(e.facing);e.vel.x+=g*12,e.vel.z+=_*12}let f=e.dashTimer>0?1.55:1;if(e.pos.x+=(l*s*f+e.vel.x)*n,e.pos.z+=(c*s*f+e.vel.z)*n,e.vel.multiplyScalar(Math.pow(.015,n)),u>.15&&(e.facing=Math.atan2(l,c),e.mesh.rotation.y=e.facing),o==="electric"){let g=Math.abs(e.pos.x)>r,_=Math.abs(e.pos.z)>a;if((g||_)&&(g&&(e.pos.x=Math.sign(e.pos.x)*r,e.vel.x*=-.75),_&&(e.pos.z=Math.sign(e.pos.z)*a,e.vel.z*=-.75),e.invuln<=0&&(e.invuln=.35,e.hp=Math.max(0,e.hp-6),e.mesh.userData.triggerHit(),this.spawnBurst(e.pos,"#00e5ff",10),this.audio.hit(2),e.id===this.getMyId()&&this.s.addScreenShake(.18),e.hp<=0))){e.eliminated=!0,this.audio.scream(.9+Math.random()*.4),this.spawnBurst(e.pos,e.color,22);let m=Gs();if(m.position.copy(e.pos),this.group.add(m),e.lastHitBy){let p=this.fighters.find(y=>y.id===e.lastHitBy);p&&(p.kos++,p.score+=120)}e.mesh.visible=!1}}else if(o){if(Math.abs(e.pos.x)>r||Math.abs(e.pos.z)>a){if(e.eliminated=!0,e.hp=0,this.audio.scream(.9+Math.random()*.4),this.spawnBurst(e.pos,e.color,20),e.lastHitBy){let g=this.fighters.find(_=>_.id===e.lastHitBy);g&&(g.kos++,g.score+=120)}e.mesh.visible=!1}}else e.pos.x=Math.max(-r,Math.min(r,e.pos.x)),e.pos.z=Math.max(-a,Math.min(a,e.pos.z));e.mesh.position.set(e.pos.x,e.mesh.position.y,e.pos.z),e.mesh.userData.animate(n,performance.now()*.001,Math.hypot(l*s,c*s)+e.vel.length())}applyRemoteOrAI(e,t,n){let s=this.remoteState.get(e.id);return!e.isBot&&s?(e.pos.x+=(s.x-e.pos.x)*Math.min(1,t*12),e.pos.z+=(s.z-e.pos.z)*Math.min(1,t*12),e.mesh.position.set(e.pos.x,s.y||0,e.pos.z),e.mesh.rotation.y=s.ry||0,e.hp=s.hp??e.hp,e.score=Math.max(e.score,s.score??0),e.eliminated=!!s.eliminated,e.mesh.visible=!e.eliminated,e.mesh.userData.animate(t,performance.now()*.001,2.5),!0):e.isBot&&n?(n(),!0):!1}stepMitosis(e,t,n,s){Math.min(4,Math.floor(this.phaseTime/3.2)+2)>this.mitosisPopStage&&this.mitosisCloneStep(),this.s.tableGroup.rotation.z=Math.sin(t*1.4)*.04,this.s.tableGroup.rotation.x=Math.cos(t*1.1)*.03;for(let o of this.mitosisDice)o.mesh.position.x+=o.vel.x*e,o.mesh.position.z+=o.vel.z*e,Math.abs(o.mesh.position.x)>6.2&&(o.vel.x*=-1,o.mesh.position.x=Math.sign(o.mesh.position.x)*6.2),Math.abs(o.mesh.position.z)>2.95&&(o.vel.z*=-1,o.mesh.position.z=Math.sign(o.mesh.position.z)*2.95),o.mesh.position.y=.38+Math.abs(Math.sin(t*7+o.phase))*.9,o.mesh.rotation.y+=e*4.2,o.mesh.rotation.x+=e*2.5;let a=0;for(let o of this.pips)o.alive&&(a++,o.mesh.rotation.y+=e*3,o.mesh.position.y=.45+Math.sin(t*5+o.mesh.position.x)*.14);a<3&&this.spawnGoldenPips(4);for(let o of this.fighters)if(!o.eliminated){if(o.id===s||!this.fighters.some(l=>l.id===s)&&o===this.fighters[0]){if(this.driveFighterMovement(o,n,e,5.6,6.2,3),n.action&&o.cooldown<=0){o.cooldown=.45,o.mesh.userData.triggerSwing(),this.audio.hit(1);for(let l of this.fighters)if(!(l===o||l.eliminated)&&l.pos.distanceTo(o.pos)<1.7){let c=l.pos.clone().sub(o.pos).normalize();l.vel.add(c.multiplyScalar(11)),o.score+=15}}}else this.applyRemoteOrAI(o,e,()=>{let l=new L(Math.sin(t+o.name.length)*3,0,Math.cos(t)*1.5),c=this.pips.find(d=>d.alive);c&&l.copy(c.mesh.position);let h=l.sub(o.pos).setY(0).normalize();this.driveFighterMovement(o,{x:h.x,z:h.z,dash:Math.random()<.01},e,4.4,6.2,3)});for(let l of this.pips)l.alive&&o.pos.distanceTo(l.mesh.position)<.9&&(l.alive=!1,this.group.remove(l.mesh),o.score+=35,this.audio.collect(),this.spawnBurst(l.mesh.position,"#ffea00",8));if(o.invuln<=0){for(let l of this.mitosisDice)if(l.mesh.position.y<1&&o.pos.distanceTo(new L(l.mesh.position.x,0,l.mesh.position.z))<.72){o.invuln=1,o.hp=Math.max(0,o.hp-22),o.score=Math.max(0,o.score-10);let c=o.pos.clone().sub(l.mesh.position).setY(0).normalize();o.vel.add(c.multiplyScalar(10)),o.mesh.userData.triggerHit(),this.audio.splat(),this.spawnBurst(o.pos,"#ff2244",10),o.id===s&&this.s.addScreenShake(.28);break}}o.score+=e*6}this.s.cameraOverride={pos:new L(0,8.2,7.5),look:new L(0,.2,.2)}}stepBrawl(e,t,n,s){let r=this.mitosisDice[0]?.mesh;r&&(r.rotation.y=Math.sin(t*1.4)*.6,r.position.y=2.5+Math.sin(t*3.5)*.25);let a=l=>{l.cooldown=Math.max(.28,.56-l.tier*.04),l.mesh.userData.triggerSwing(),l.tier>=4?this.audio.chainsawRev():this.audio.hit(l.tier);for(let c of this.fighters){if(c===l||c.eliminated||c.invuln>0)continue;let h=1.65+l.tier*.22;if(c.pos.distanceTo(l.pos)<h){let d=1-c.hp/c.maxHp,u=(4.2+l.power*2.2)*(.7+d*1.15),f=c.pos.clone().sub(l.pos).setY(0).normalize();if(c.vel.add(f.multiplyScalar(u)),c.hp=Math.max(0,c.hp-Math.round(9*l.power)),c.invuln=.34,c.lastHitBy=l.id,c.mesh.userData.triggerHit(),l.score+=Math.round(25*l.power),this.spawnBurst(c.pos,c.color,12),this.audio.splat(),(l.id===s||c.id===s)&&this.s.addScreenShake(.24),c.hp<=0){c.eliminated=!0,c.mesh.visible=!1,l.kos++,l.score+=120,this.audio.scream(1.2);let g=Gs();g.position.copy(c.pos),this.group.add(g)}}}};for(let l of this.fighters)l.eliminated||(l.id===s||!this.fighters.some(c=>c.id===s)&&l===this.fighters[0]?(this.driveFighterMovement(l,n,e,5.2,5.8,2.9,"electric"),n.action&&l.cooldown<=0&&a(l)):this.applyRemoteOrAI(l,e,()=>{let c=this.fighters.filter(f=>f!==l&&!f.eliminated);if(!c.length)return;c.sort((f,g)=>f.pos.distanceTo(l.pos)-g.pos.distanceTo(l.pos));let h=c[0],d=h.pos.clone().sub(l.pos).setY(0).normalize(),u=h.pos.distanceTo(l.pos);this.driveFighterMovement(l,{x:d.x,z:d.z,dash:u>2.2&&Math.random()<.03},e,4.1,5.8,2.9,"electric"),u<1.9&&l.cooldown<=0&&Math.random()<.14&&a(l)}));let o=this.fighters.filter(l=>!l.eliminated);o.length<=1&&(o[0]&&(o[0].score+=100),this.finishGame()),this.s.cameraOverride={pos:new L(0,6.2,7.6),look:new L(0,.5,0)}}stepBowling(e,t,n,s){if(this.balls.filter(r=>!r.boss).length<4&&Math.random()<e*1.45){let r=Tl(.95),a=(Math.random()-.5)*5.6;r.position.set(a,.95,-20),this.group.add(r),this.balls.push({mesh:r,x:a,z:-20,speed:10.5+Math.min(8,this.phaseTime*.45),curve:(Math.random()-.5)*1.2})}if(this.coins.length<4&&Math.random()<e*1.2){let r=new F(new Te(.32,.32,.1,14),new re({color:16766720,emissive:6702080,shininess:220}));r.rotation.x=Math.PI/2,r.position.set((Math.random()-.5)*5.2,.5,-18),this.group.add(r),this.coins.push({mesh:r,alive:!0})}for(let r=this.balls.length-1;r>=0;r--){let a=this.balls[r];if(a.boss){a.mesh.position.y=1.25+Math.abs(Math.sin(t*4))*.3,a.mesh.rotation.x+=e*4;continue}a.z+=a.speed*e,a.x+=Math.sin(t*2+a.z*.25)*a.curve*e,a.mesh.position.set(a.x,.95,a.z),a.mesh.rotation.x+=a.speed*e*.85,a.z>6&&(this.group.remove(a.mesh),this.balls.splice(r,1))}for(let r=this.coins.length-1;r>=0;r--){let a=this.coins[r];a.mesh.position.z+=7.5*e,a.mesh.rotation.z+=e*5,(!a.alive||a.mesh.position.z>6)&&(this.group.remove(a.mesh),this.coins.splice(r,1))}for(let r of this.fighters)if(!r.eliminated){r.id===s||!this.fighters.some(a=>a.id===s)&&r===this.fighters[0]?this.driveFighterMovement(r,{...n,dash:n.action||n.dash},e,5.8,3.2,2.9):this.applyRemoteOrAI(r,e,()=>{let a=this.balls.find(l=>!l.boss&&l.z>-10&&Math.abs(l.x-r.pos.x)<1.35),o=a?r.pos.x>a.x?1:-1:Math.sin(t*1.3+r.name.length)*.5;this.driveFighterMovement(r,{x:o,z:0},e,4.5,3.2,2.9)}),r.score+=e*10;for(let a of this.coins)a.alive&&r.pos.distanceTo(new L(a.mesh.position.x,0,a.mesh.position.z))<.95&&(a.alive=!1,r.score+=45,this.audio.collect(),this.spawnBurst(a.mesh.position,"#ffd700",8));if(r.invuln<=0){for(let a of this.balls)if(!a.boss&&r.pos.distanceTo(new L(a.x,0,a.z))<1.15){r.invuln=1.2,r.hp=Math.max(0,r.hp-34),r.score=Math.max(0,r.score-20),r.vel.z+=9,r.mesh.userData.triggerHit(),this.audio.bowlingStrike(),this.spawnBurst(r.pos,"#a84cff",18),this.s.addScreenShake(.42),r.hp<=0&&(r.eliminated=!0,r.mesh.visible=!1);break}}}this.s.cameraOverride={pos:new L(0,4.6,8.2),look:new L(0,.9,-4.5)}}stepLaunch(e,t,n,s){let r=this.launchState;if(!r)return;let a=this.getLocalFighter();if(!a)return;r.shredder.rotation.z+=e*5,r.shredder.position.x=Math.sin(t*2.1)*3.1;let o=n.action&&!r.spaceWasDown;if(r.spaceWasDown=!!n.action,r.subphase==="aim"){if(r.meter+=r.meterDir*e*1.65,r.meter>=1?(r.meter=1,r.meterDir=-1):r.meter<=0&&(r.meter=0,r.meterDir=1),a.pos.set(Dl.x,Dl.y,Dl.z),a.mesh.position.copy(a.pos),a.mesh.rotation.y=Math.PI,this.s.cameraOverride={pos:new L(2.8,3.6,7.6),look:new L(0,2,-6)},o){r.power=r.meter,r.mult=1,r.grounded=!1,r.skidTime=0,r.shredderHit=!1;let l=Pf(r.meter);r.vel.set(l.x,l.y,l.z),r.subphase="flying",this.audio.goHorn(),this.spawnBurst(a.pos,"#00f5a0",12)}}else if(r.subphase==="flying"){let{justLanded:l,finished:c}=If(a.pos,r.vel,r,n,e);a.mesh.position.copy(a.pos),a.mesh.rotation.x-=e*(r.grounded?12:8),l&&this.spawnBurst(a.pos,"#00f5a0",8);for(let h of this.hoops)!h.hit&&Math.hypot(a.pos.x-h.x,a.pos.y-h.y,a.pos.z-h.z)<wf&&(h.hit=!0,r.mult*=h.m,a.score+=35*h.m,this.audio.collect(),this.spawnBurst(h.mesh.position,"#00f5a0",14));for(let h of this.pins){if(!h.alive)continue;let d=h.mesh.position;Math.hypot(a.pos.x-d.x,a.pos.y-(d.y+Ef),a.pos.z-d.z)<Tf&&(h.alive=!1,a.score+=22*r.mult,this.audio.bowlingStrike(),this.spawnBurst(d,"#ffffff",10),h.mesh.parent?.remove(h.mesh))}if(!r.shredderHit){let h=r.shredder.position;Math.hypot(a.pos.x-h.x,a.pos.y-h.y,a.pos.z-h.z)<Af&&(r.shredderHit=!0,a.score=Math.max(0,a.score-25),this.audio.splat(),this.s.addScreenShake(.35),this.spawnBurst(h,"#ff1744",12))}this.s.cameraOverride={pos:new L(a.pos.x*.4,Math.max(2.5,a.pos.y+2.2),a.pos.z+6.5),look:new L(a.pos.x,a.pos.y,a.pos.z-5)},c&&(r.subphase="reset",r.wait=.65,a.score+=Math.max(10,Math.round(Math.abs(a.pos.z)*3*r.mult)),this.audio.explosion(),this.spawnBurst(a.pos,a.color,16))}else if(r.subphase==="reset"&&(r.wait-=e,r.wait<=0))if(r.shot++,r.shot>r.maxShots){for(let l of this.fighters)l!==a&&l.isBot&&(l.score=60+Math.floor(Math.random()*140));this.finishGame()}else{r.subphase="aim",r.mult=1,r.grounded=!1,r.skidTime=0,r.shredderHit=!1,r.vel.set(0,0,0),a.mesh.rotation.set(0,Math.PI,0);for(let l of this.hoops)l.hit=!1;this.pins.length>0&&this.pins.every(l=>!l.alive)&&(this.pins=[],this.spawnLaunchPins())}}stepHotPotato(e,t,n,s){this.potatoTimer-=e;let r=this.fighters.find(a=>a.id===this.potatoHolderId&&!a.eliminated);if(!r){let a=this.fighters.find(o=>!o.eliminated);this.potatoHolderId=a?.id||null}for(let a of this.bumpers)a.mesh.scale.setScalar(1+Math.sin(t*8+a.x)*.06);for(let a of this.fighters){if(a.eliminated)continue;let o=a.id===this.potatoHolderId,l=o?6.2:5;a.id===s||!this.fighters.some(c=>c.id===s)&&a===this.fighters[0]?this.driveFighterMovement(a,{...n,dash:n.action||n.dash},e,l,5.8,2.9):this.applyRemoteOrAI(a,e,()=>{let c=this.fighters.filter(d=>d!==a&&!d.eliminated);if(!c.length)return;let h;if(o)c.sort((d,u)=>d.pos.distanceTo(a.pos)-u.pos.distanceTo(a.pos)),h=c[0].pos.clone().sub(a.pos).setY(0).normalize();else{let d=r?r.pos:new L;h=a.pos.clone().sub(d).setY(0).normalize()}this.driveFighterMovement(a,{x:h.x,z:h.z,dash:o&&Math.random()<.03},e,l*.85,5.8,2.9)});for(let c of this.bumpers){let h=Math.hypot(a.pos.x-c.x,a.pos.z-c.z);if(h<c.r+.4){let d=(a.pos.x-c.x)/(h||1),u=(a.pos.z-c.z)/(h||1);a.vel.x+=d*12,a.vel.z+=u*12,this.audio.hit(2)}}o||(a.score+=e*10)}if(r&&this.potato){this.potato.position.set(r.pos.x,1.85+Math.sin(t*16)*.14,r.pos.z),this.potato.rotation.y+=e*(4+(5.5-this.potatoTimer)*3);let a=1+Math.sin(t*(12+(5.5-this.potatoTimer)*6))*.18;if(this.potato.scale.setScalar(a),r.invuln<=0){for(let o of this.fighters)if(!(o===r||o.eliminated||o.invuln>0)&&o.pos.distanceTo(r.pos)<1.15){this.potatoHolderId=o.id,o.invuln=.75,r.invuln=.75,r.score+=30,this.audio.mitosisPop(3),this.spawnBurst(o.pos,"#ffea00",10);break}}}if(this.potatoTimer<=0){if(r){r.exploded=!0,r.eliminated=!0,r.hp=0,r.mesh.visible=!1,this.audio.explosion(),this.audio.scream(1.1),this.s.addScreenShake(.65),this.spawnBurst(r.pos,"#ff3300",26);let o=Gs();o.position.copy(r.pos),this.group.add(o)}let a=this.fighters.filter(o=>!o.eliminated);a.length<=1?(a[0]&&(a[0].score+=100),this.finishGame()):(this.potatoHolderId=a[Math.floor(Math.random()*a.length)].id,this.potatoTimer=5)}this.s.cameraOverride={pos:new L(0,7.6,7.2),look:new L(0,.4,0)}}};var Bf=["beer","tequila","jungle","espresso","absinthe","water"],Bl={beer:{id:"beer",name:"Well Beer",icon:"\u{1F37A}",color:"#f0b93b",glass:"pint",buzz:1,durationRolls:3,payoutMult:1.25,chaosMult:1.15,minigameSpeedMult:1,hallucinate:!1,desc:"1.25\xD7 chip wins \xB7 +15% Chaos \xB7 Easy buzz"},tequila:{id:"tequila",name:"Liquid Courage Tequila",icon:"\u{1F943}",color:"#ff8c24",glass:"shot",buzz:2,durationRolls:3,payoutMult:1.15,hardPropMult:2,chaosMult:1.5,minigameSpeedMult:1,hallucinate:!1,desc:"2\xD7 Hardways & Props (1.15\xD7 other wins) \xB7 1.5\xD7 Chaos"},jungle:{id:"jungle",name:"Neon Jungle Juice",icon:"\u{1F379}",color:"#ff2f92",glass:"tropical",buzz:2,durationRolls:3,payoutMult:"wild",wildMin:.5,wildMax:3.5,chaosMult:1.6,minigameSpeedMult:1,hallucinate:!1,desc:"Random 0.5\xD7\u20133.5\xD7 payout multiplier EVERY roll \xB7 1.6\xD7 Chaos"},espresso:{id:"espresso",name:"Espresso Martini",icon:"\u{1F378}",color:"#8d5524",glass:"martini",buzz:1,durationRolls:3,payoutMult:1.5,chaosMult:1.35,minigameSpeedMult:1.28,hallucinate:!1,desc:"1.5\xD7 chip wins \xB7 Hyper mini-game speed \xB7 +35% Chaos"},absinthe:{id:"absinthe",name:"Pit Boss Absinthe",icon:"\u{1F9EA}",color:"#39ff14",glass:"coupe",buzz:3,durationRolls:2,payoutMult:3,chaosMult:2.25,minigameSpeedMult:1.12,hallucinate:!0,desc:"3\xD7 chip wins \xB7 2.25\xD7 Chaos \xB7 Psychedelic vision"},water:{id:"water",name:"Casino Tap Water",icon:"\u{1F4A7}",color:"#64d2ff",glass:"water",buzz:-2,durationRolls:2,payoutMult:1,chaosMult:1,clearsBlackout:!0,shieldsSplash:!0,minigameSpeedMult:1,hallucinate:!1,desc:"-2 Buzz \xB7 Cures Hangover \xB7 Shields chips from spills"}},Uf=5;var Of=50,Ff=100;function $s(i=0){let e=Math.max(0,Math.floor(Number(i)||0));return e<=0?{tier:0,label:"Sober",icon:"",slipChance:0,wobble:0,drunkChaosBonus:0}:e===1?{tier:1,label:"Buzzed",icon:"\u{1F37A}",slipChance:0,wobble:.12,drunkChaosBonus:.1}:e===2?{tier:2,label:"Tipsy",icon:"\u{1F974}",slipChance:.18,wobble:.3,drunkChaosBonus:.25}:e===3?{tier:3,label:"Sloshed",icon:"\u{1F635}\u200D\u{1F4AB}",slipChance:.35,wobble:.58,drunkChaosBonus:.5}:{tier:4,label:"Hammered",icon:"\u{1F92A}",slipChance:.52,wobble:.92,drunkChaosBonus:.85}}function Ul(i=0){return(Math.max(0,Number(i)||0)*.055).toFixed(2)}var kf=i=>Math.round(i*100)/100,Lf=i=>kf(Math.min(5,Math.max(.5,i)));function Hf(i,e=Math.random){if(!i)return{active:!1,payoutMult:1,hardPropMult:1,chaosMult:1,label:null};let t=Math.max(0,Number(i.buzz)||0),n=i.activeDrink||null,s=i.blackoutBuff||null;if(t===0&&!n&&!s)return{active:!1,payoutMult:1,hardPropMult:1,chaosMult:1,label:null};let r=1,a=null,o=1,l=[];if(n)if(n.wateredDown)r=.85,l.push("Warm Flat Beer");else if(typeof n.customMult=="number")r=n.customMult+(n.tipBonus||0),o=n.customChaosMult||1.25,l.push(n.name);else{let u=Bl[n.id];u&&(u.payoutMult==="wild"?r=.5+Math.floor(e()*13)*.25:r=u.payoutMult,r+=n.tipBonus||0,typeof u.hardPropMult=="number"&&(a=u.hardPropMult+(n.tipBonus||0)),o=u.chaosMult||1,l.push(n.name||u.name))}let c=r,h=a!==null?a:r;s?.kind==="drunken_master"?(c=Math.max(2.5,c*1.5),h=Math.max(2.5,h*1.5),o*=2,l.push("Drunken Master")):s?.kind==="hangover"&&(c*=.75,h*=.75,l.push("Hangover"));let d=$s(t);return o=kf(o+d.drunkChaosBonus),c=Lf(c),h=Lf(h),{active:!0,payoutMult:c,hardPropMult:h,chaosMult:o,label:l.join(" + ")||d.label,isWild:n?.id==="jungle"&&!n?.wateredDown}}function zf(i){if(!i)return 1;let e=i.activeDrink;return!e||e.wateredDown||e.customMult?1:Bl[e.id]?.minigameSpeedMult||1}var Df={"PASS LINE":"PASH LYNE","Pass Line":"Pash Lyne","DON'T PASS":"DONT PASHH","Don't Pass":"Dont Pashh","DON'T PASS BAR 12":"DONT PASHH BUR 12",FIELD:"FEELD",Field:"Feeld",COME:"C\u2019MON",Come:"C\u2019mon","DON'T COME":"DONT C\u2019MON","Don't Come":"Dont C\u2019mon","ANY 7":"ANY SEBEN?","Any 7":"Any Seben?","ANY CRAPS":"ANY CRAPSH","Any Craps":"Any Crapsh","COME OUT":"C\u2019MONNN OUT",ROLL:"SHEND IT!","Waiting\u2026":"Wayting\u2026",HORN:"HOOOORN",Horn:"Hoooorn"},Nf={"Pass Line":"Pash Line","PASS LINE":"PASH LINE","COME OUT":"C'mon Out",ROLL:"ROLLL",Field:"Feeld","Any 7":"Any Seben"};function Di(i,e=0){let t=String(i??""),n=Math.floor(Number(e)||0);return n<=1||!t?t:n===2?Nf[t]?Nf[t]:t.replace(/\bPOINT:/g,"POYNT:").replace(/s\b/gi,s=>s==="S"?"SH":"sh"):Df[t]?Df[t]:t.replace(/\bPOINT:/g,"POYNT:").replace(/\bPlace (\d+)\b/g,"Plash $1").replace(/\bHard (\d+)\b/g,"Harrd $1").replace(/\bTap any zone on the table to bet\b/i,"Tap sumthing shiny to bet\u2026 hic!").replace(/s(?=[aeiou\s.,!?]|$)/g,"sh").replace(/S(?=[AEIOU\s.,!?]|$)/g,"SH")}var P=i=>document.querySelector(i),Jn=i=>[...document.querySelectorAll(i)],Le=i=>Number(i||0).toLocaleString(),C_=[5,10,25,50,100,500,1e3],Ql={get me(){try{return JSON.parse(localStorage.getItem("crapsMe"))}catch{return null}},set me(i){i?localStorage.setItem("crapsMe",JSON.stringify(i)):localStorage.removeItem("crapsMe")}},be=new _a,Ce=Ql.me,ie=null,Hn=null,Vf=0,Qs=null,Vl=0,Wl=Number(localStorage.getItem("crapsChip"))||25,Bi=!1,Oh=[],dt=null,Ys=null,Wf=null,$f=null,Xf=null,aa=null,oa=!1,qf=0,Fh=!1,Ui=!1,Hl="closeup",Js=null,js=null,Zs=null,sa=null,la=null,er=!1,Ks=0,ec=null,Ph=null,Nh=null,Bh=null,Yf=0,Zf=null,Kf=null,$l=null,P_=[5e3,1e4,25e3,1e5],Ih=2e3,Lh=1e7,zl=new Map,Xs={bank:null,wager:null};function I_(i,e){return e==="pass"?i?.phase==="comeout":!/^come\d+$/.test(e)}function L_(i,e){return i?.phase==="comeout"&&/^(place|hard|comeOdds)\d+$/.test(e)}function Ni(i){return Object.values(i||{}).reduce((e,t)=>e+(Number(t)||0),0)}function Xt(i){let e=Math.round(Number(i)||0);return e>0?`+$${Le(e)}`:e<0?`-$${Le(Math.abs(e))}`:"$0"}function Jf(i,e,t,n){if(!i)return;if(Xs[n]&&(cancelAnimationFrame(Xs[n]),Xs[n]=null),window.matchMedia?.("(prefers-reduced-motion: reduce)").matches||e===t||!Number.isFinite(e)){i.textContent=`$${Le(t)}`;return}let r=performance.now(),a=360,o=l=>{let c=Math.min(1,(l-r)/a),h=1-Math.pow(1-c,3),d=Math.round(e+(t-e)*h);i.textContent=`$${Le(d)}`,c<1?Xs[n]=requestAnimationFrame(o):Xs[n]=null};Xs[n]=requestAnimationFrame(o)}function jf(i,e,t){if(!e)return;let n=P(i);if(!n)return;let s=document.createElement("span");for(s.className=`delta-float ${t}`,s.textContent=Xt(e),n.appendChild(s),setTimeout(()=>s.remove(),1650);n.children.length>3;)n.removeChild(n.firstChild)}function Qf(i,e){i&&(i.classList.remove("flash-gain","flash-loss","flash-neutral"),i.offsetWidth,i.classList.add(`flash-${e}`),setTimeout(()=>i.classList.remove(`flash-${e}`),680))}function Xl({bankFrom:i,bankTo:e,bankDelta:t,wagerFrom:n,wagerTo:s,wagerDelta:r,bankTone:a,wagerTone:o}){if(t){let l=a||(t>0?"gain":"loss");Jf(P("#myBankVal"),i,e,"bank"),jf("#bankDeltaSlot",t,l),Qf(P("#myBankInfo"),l)}if(r){let l=o||"neutral";Jf(P("#myWagerVal"),n,s,"wager"),jf("#wagerDeltaSlot",r,l),Qf(P("#myWagerInfo"),l)}}function tc(){clearTimeout(la),la=null,er=!1;let i=P("#chipEventCard");i&&(i.classList.add("hidden"),i.innerHTML="")}function op(){clearTimeout(la),!er&&(la=setTimeout(()=>{er||tc()},6500))}function Gl({title:i,netText:e="",netTone:t="neutral",tone:n="neutral",lines:s=[],summaryHtml:r="",announce:a=""}){let o=P("#chipEventCard");if(!o)return;o.className=`chip-event-card ${n}`;let l=s.length?`<div class="chip-event-lines">${s.map(d=>`<div class="chip-event-line ${d.kind||"neutral"}">
            <span class="ce-left"><span class="ce-icon" aria-hidden="true">${Ye(d.icon||"\u2022")}</span><span>${Ye(d.label)}</span></span>
            <span class="ce-right">${Ye(d.right||"")}</span>
          </div>`).join("")}</div>`:"";o.innerHTML=`
    <div class="chip-event-head">
      <div class="chip-event-title">
        <span>${Ye(i)}</span>
        ${e?`<span class="chip-event-net ${t}">${Ye(e)}</span>`:""}
      </div>
      <button type="button" class="chip-event-close" aria-label="Dismiss chip event">&times;</button>
    </div>
    ${l}
    ${r?`<div class="chip-event-summary">${r}</div>`:""}
  `,o.querySelector(".chip-event-close")?.addEventListener("click",()=>tc()),er=!1,op();let h=a||`${i}${e?` ${e}`:""}`;if(typeof document.ariaNotify=="function")try{document.ariaNotify(h)}catch{}}function D_(i){let e=P("#myBetsBar");if(!e)return;let t=Object.entries(i?.bets||{}).filter(([,s])=>(Number(s)||0)>0);if(!t.length){e.classList.add("hidden"),e.innerHTML="",dt?.highlightZone(null);return}e.classList.remove("hidden");let n=i?.color||"#f0c969";e.innerHTML=t.map(([s,r])=>{let a=I_(ie,s),o=L_(ie,s),l=Number(ie?.players?.[Ce?.id]?.buzz)||0,c=Di(gn(s),l);return`<div class="active-bet-pill${a?"":" no-remove"}" data-bet-key="${Ye(s)}" role="button" tabindex="0" title="${a?`Tap to add to ${Ye(c)}, or \xD7 to remove`:`${Ye(c)} (contract bet \u2014 cannot remove)`}">
        <span class="ab-dot" style="background:${Ye(n)}"></span>
        <span class="ab-label">${Ye(c)}</span>
        <span class="ab-amt">$${Le(r)}</span>
        ${o?'<span class="ab-off">OFF</span>':""}
        ${a?`<button type="button" class="ab-remove" data-rm-key="${Ye(s)}" aria-label="Remove ${Ye(c)}">&times;</button>`:""}
      </div>`}).join("");for(let s of e.querySelectorAll(".active-bet-pill")){let r=s.dataset.betKey;s.addEventListener("mouseenter",()=>dt?.highlightZone(r)),s.addEventListener("mouseleave",()=>dt?.highlightZone(null)),s.addEventListener("focus",()=>dt?.highlightZone(r)),s.addEventListener("blur",()=>dt?.highlightZone(null)),s.addEventListener("click",a=>{a.target.closest(".ab-remove")||Kl(r)}),s.addEventListener("keydown",a=>{a.target.closest(".ab-remove")||(a.key==="Enter"||a.key===" ")&&(a.preventDefault(),Kl(r))})}for(let s of e.querySelectorAll(".ab-remove"))s.addEventListener("click",r=>{r.stopPropagation(),be.unlock(),!(!ie||ie.minigame)&&(Pt({t:"remove",key:s.dataset.rmKey}),be.chipRemove())})}var ep={1:[[50,50]],2:[[26,26],[74,74]],3:[[26,26],[50,50],[74,74]],4:[[26,26],[74,26],[26,74],[74,74]],5:[[26,26],[74,26],[50,50],[26,74],[74,74]],6:[[28,22],[72,22],[28,50],[72,50],[28,78],[72,78]]};function Ol(i,e=!1){let t=(ep[i]||ep[1]).map(([n,s])=>`<circle cx="${n}" cy="${s}" r="10.5" fill="#fff"/>`).join("");return`<span class="die-pip-badge${e?" lg":""}" aria-label="Die ${i}"><svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">${t}</svg></span>`}var lp='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',cp='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>',ql={music:.2,ambience:.55,sfx:.85};function tr(){be.setGameState({phase:ie?.phase||"comeout",minigame:ie?.minigame||null,disaster:oa,acid:!!(dt?.acidMode&&!oa&&!ie?.minigame)})}function Fi(i){let e=P("#audioMixer"),t=P("#btnMute");if(!e)return;let n=!!i;e.classList.toggle("hidden",!n),t&&t.setAttribute("aria-expanded",String(n)),n&&(P("#chaosDrawer")?.classList.add("hidden"),ca())}function ca(){let i=be.getSettings();N_(i.muted);let e=P("#audioVibeBadge");e&&(e.textContent=i.modeLabel,e.classList.toggle("acid",i.mode==="arcade"||i.mode==="disaster"));let t=P("#btnMixerMuteAll"),n=P("#mixerMuteIcon"),s=P("#mixerMuteLabel");t&&(t.classList.toggle("muted",i.muted),t.setAttribute("aria-pressed",String(i.muted))),n&&(n.innerHTML=i.muted?cp:lp),s&&(s.textContent=i.muted?"Unmute All":"Mute All");let r=[["music","#volMusic","#volMusicVal"],["ambience","#volAmbience","#volAmbienceVal"],["sfx","#volSfx","#volSfxVal"]];for(let[a,o,l]of r){let c=Math.round((i[a]??0)*100);c>0&&(ql[a]=i[a]);let h=P(o),d=P(l),u=document.querySelector(`[data-mute-channel="${a}"]`);h&&document.activeElement!==h&&(h.value=String(c)),d&&(d.textContent=`${c}%`),u&&(u.classList.toggle("is-zero",c===0),u.setAttribute("aria-pressed",String(c===0)))}}function N_(i){let e=P("#btnMute");e&&(e.innerHTML=i?cp:lp,e.classList.toggle("is-muted",!!i),e.setAttribute("aria-label",i?"Audio mixer (muted)":"Audio mixer"))}be.onStateChange=()=>ca();var Yl=new URLSearchParams(location.search),Oi=sessionStorage.getItem("crapsHostChaos")==="1"||Yl.has("chaos")||Yl.has("admin");(Yl.has("chaos")||Yl.has("admin"))&&(sessionStorage.setItem("crapsHostChaos","1"),history.replaceState(null,"",location.pathname));function hp(){P("#chaosSelect")?.classList.toggle("hidden",!Oi),P("#btnForceChaos")?.classList.toggle("hidden",!Oi),Oi||P("#chaosDrawer")?.classList.add("hidden")}function up(){Oi=!Oi,sessionStorage.setItem("crapsHostChaos",Oi?"1":"0"),hp(),Rt(Oi?"Host chaos controls unlocked":"Host chaos controls hidden","chaos")}var mt=new Set,wn={x:0,z:0,action:!1,dash:!1},xn={actionDown:!1,actionPulse:!1},B_=new Set(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space","ShiftLeft","ShiftRight","KeyJ","KeyK"]),Zl={brawl:[{bind:"move",keys:["WASD","Arrows"],label:"Move"},{bind:"action",keys:["Space","Click"],label:"Swing"},{bind:"dash",keys:["Shift"],label:"Dash-Slam"}],mitosis:[{bind:"move",keys:["WASD","Arrows"],label:"Run"},{bind:"action",keys:["Space","Click"],label:"Shove / Jump"},{bind:"dash",keys:["Shift"],label:"Panic Dash"}],bowling:[{bind:"move",keys:["WASD","Arrows"],label:"Strafe / Dodge"},{bind:"action",keys:["Space","Shift"],label:"Dive-Dodge"}],launch:[{bind:"action",keys:["Space","Click"],label:"Lock Power & Fire"},{bind:"move",keys:["WASD","Arrows"],label:"Air-Steer / Dive"}],hotpotato:[{bind:"move",keys:["WASD","Arrows"],label:"Chase / Flee"},{bind:"dash",keys:["Space","Shift"],label:"Lunge-Tag Dash"}]},tp={brawl:[{keys:["Stick"],label:"Move"},{keys:["SLASH"],label:"Attack"},{keys:["SLAM"],label:"Heavy Dash"}],mitosis:[{keys:["Stick"],label:"Run"},{keys:["SHOVE"],label:"Knockback"},{keys:["DASH"],label:"Panic Sprint"}],bowling:[{keys:["Stick"],label:"Dodge"},{keys:["DIVE"],label:"Roll / Leap"}],launch:[{keys:["FIRE"],label:"Lock & Launch"},{keys:["Stick"],label:"Air-Steer"}],hotpotato:[{keys:["Stick"],label:"Move"},{keys:["DASH"],label:"Lunge-Tag Pass"}]};function np(i){return i.map(e=>`<li><span class="mg-ctrl-keys">${e.keys.map(t=>`<kbd>${Ye(t)}</kbd>`).join('<span class="kbd-sep" aria-hidden="true">/</span>')}</span><span class="mg-ctrl-action">${Ye(e.label)}</span></li>`).join("")}function U_(i){let e=P("#mgDesktopControls");if(!e)return;let t=Zl[i]||Zl.brawl;e.innerHTML=t.map(n=>`<span class="mg-ctrl-item" data-bind="${n.bind}">${n.keys.map(s=>`<kbd>${Ye(s)}</kbd>`).join("")}<span>${Ye(n.label)}</span></span>`).join("")}function sr(){let i=P("#mgDesktopControls");if(!i)return;let e=mt.has("KeyW")||mt.has("KeyA")||mt.has("KeyS")||mt.has("KeyD")||mt.has("ArrowUp")||mt.has("ArrowDown")||mt.has("ArrowLeft")||mt.has("ArrowRight"),t=xn.actionDown||mt.has("Space")||mt.has("KeyJ"),n=mt.has("ShiftLeft")||mt.has("ShiftRight")||mt.has("KeyK"),s=ie?.minigame?.type,r={move:e,action:s==="bowling"?t||n:t,dash:s==="hotpotato"&&t||n};for(let a of i.querySelectorAll(".mg-ctrl-item"))a.classList.toggle("active",!!r[a.dataset.bind])}function dp(){mt.clear(),xn.actionDown=!1,xn.actionPulse=!1,wn.action=!1,wn.dash=!1,sr()}function O_(){let i=wn.x,e=wn.z;(mt.has("KeyA")||mt.has("ArrowLeft"))&&(i-=1),(mt.has("KeyD")||mt.has("ArrowRight"))&&(i+=1),(mt.has("KeyW")||mt.has("ArrowUp"))&&(e-=1),(mt.has("KeyS")||mt.has("ArrowDown"))&&(e+=1);let t=xn.actionPulse;return xn.actionPulse=!1,{x:Math.max(-1,Math.min(1,i)),z:Math.max(-1,Math.min(1,e)),action:wn.action||xn.actionDown||t||mt.has("Space")||mt.has("KeyJ"),dash:wn.dash||mt.has("ShiftLeft")||mt.has("ShiftRight")||mt.has("KeyK")}}function Pt(i){Hn&&Hn.readyState===WebSocket.OPEN&&Hn.send(JSON.stringify(i))}function Rt(i,e=""){let t=P("#toastStack");if(!t)return;let n=document.createElement("div");n.className=`toast ${e}`,n.textContent=i,t.appendChild(n);let s=e==="chaos"||e==="win"||e==="err"?9500:8500,r=400;for(setTimeout(()=>{n.classList.add("fade-out"),setTimeout(()=>n.remove(),r)},s-r);t.children.length>6;)t.removeChild(t.firstChild)}function F_(i){let e=P("#disasterBanner");P("#disasterTitle").textContent=i.title||"DISASTER!",P("#disasterSub").textContent=i.subtitle||"",e.classList.remove("hidden"),clearTimeout(Xf),Xf=setTimeout(()=>e.classList.add("hidden"),6500)}function Dh(i){i!=="#screenTable"&&da();for(let e of Jn(".screen"))e.classList.add("hidden");P(i).classList.remove("hidden")}function ha(){let i=location.pathname.match(/^\/t\/([A-Z0-9]{4})$/i),e=i&&i[1].toUpperCase();if(!Ce)return Jl(),be.setTableActive(!1),Fi(!1),Dh("#screenJoin");if(!e)return Jl(),be.setTableActive(!1),Fi(!1),P("#lobbyName").textContent=Ce.name,Dh("#screenLobby");Qs=e,P("#tableCode").textContent=e,Dh("#screenTable"),k_(),pp(e),be.setTableActive(!0),tr()}function ua(i){history.pushState(null,"",i),ha()}window.addEventListener("popstate",ha);function k_(){dt||(dt=new Ll(P("#stage3d"),{onZoneClick:i=>Kl(i),onZoneHover:i=>{if(!i){let r=Number(ie?.players?.[Ce?.id]?.buzz)||0;P("#hoverLabel").textContent=Bi?"Remove mode \u2014 tap a bet to pull it back":Di("Tap any zone on the table to bet",r);return}let e=ks.find(r=>r.key===i),t=ie?.players?.[Ce?.id],n=t?.bets?.[i]||0,s=Di(e?.label||i,Number(t?.buzz)||0);P("#hoverLabel").textContent=Bi?`Remove ${s} (${n?"$"+n:"empty"})`:`${s} ${e?.sub?`(${e.sub})`:""} \xB7 Your bet: $${Le(n)}`},onDiceLand:()=>be.diceLand(),onWaitressClick:()=>Tp(),audio:be}),Ys=new Nl(dt,be,{getMyId:()=>Ce?.id,getInput:O_,getDrinkMod:()=>$_(),sendSync:i=>Pt({t:"mg_input",payload:i}),onFinish:i=>Pt({t:"mg_result",scores:i}),onHudUpdate:i=>G_(i),onMorphErupt:i=>{Hl="erupt",ra(i,"erupt")}}))}function Kl(i){if(be.unlock(),!(!ie||ie.minigame||ie.winner)){if(Bi){Pt({t:"remove",key:i}),be.chipRemove();return}Pt({t:"bet",key:i,amount:Wl}),Oh.push(i),be.chipPlace(Wl)}}function H_(){let i=P("#chipRack");i.innerHTML="";for(let e of C_){let t=document.createElement("button");t.type="button",t.className=`chip-btn${e===1e3?" dark-ink":""}${Wl===e?" selected":""}`,t.style.background=af[e],t.textContent=e>=1e3?`${e/1e3}k`:`${e}`,t.addEventListener("click",()=>{be.unlock(),Wl=e,Bi=!1,P("#btnRemoveMode").classList.remove("remove-active"),P("#hoverLabel").textContent="Tap any zone on the table to bet",localStorage.setItem("crapsChip",String(e));for(let n of Jn(".chip-btn"))n.classList.remove("selected");t.classList.add("selected"),be.chipPlace(e)}),i.appendChild(t)}}function z_(){let i=P("#quickBetSheet");if(!ie)return;let e=[["pass","Pass"],["passOdds","Pass Odds"],["dp","Don't Pass"],["dpOdds","DP Odds"],["field","Field"],["come","Come"],["dc","Don't Come"],["place4","Place 4"],["place5","Place 5"],["place6","Place 6"],["place8","Place 8"],["place9","Place 9"],["place10","Place 10"],["hard4","Hard 4"],["hard6","Hard 6"],["hard8","Hard 8"],["hard10","Hard 10"],["any7","Any 7"],["anyCraps","Any Craps"],["prop2","2 Aces"],["prop3","3 Ace-Deuce"],["prop11","11 Yo"],["prop12","12 Box"],["horn","Horn"],["ce","C&E"]],t=Number(ie.players?.[Ce?.id]?.buzz)||0;i.innerHTML=e.map(([n,s])=>{let r=ie.players?.[Ce?.id]?.bets?.[n]||0;return`<button class="btn tiny ${r?"active":""}" data-qbet="${n}">${Ye(Di(s,t))}${r?` ($${r})`:""}</button>`}).join("");for(let n of Jn("[data-qbet]"))n.addEventListener("click",()=>Kl(n.dataset.qbet))}async function fp(){if(!Ce?.token)return!1;try{if((await fetch(`/api/me?token=${encodeURIComponent(Ce.token)}`)).status===401){let e=Ce.name||"";return Ce=null,Ql.me=null,Jl(),P("#joinName")&&!P("#joinName").value&&e&&(P("#joinName").value=e),P("#joinError")&&(P("#joinError").textContent="Session reset \u2014 please sign in again."),ha(),!1}return!0}catch{return!0}}function Jl(){if(Hn){let i=Hn;Hn=null;try{i.close()}catch{}}Js=null,js=null,Zs=null,sa=null,Ui=!1,clearTimeout(aa),aa=null,oa=!1,nc(!1),tc(),da(),$l=null}function pp(i){if(Jl(),!Ce?.token)return ua("/");let t=`${location.protocol==="https:"?"wss:":"ws:"}//${location.host}/api/table/${i}/ws?token=${encodeURIComponent(Ce.token)}`;P("#conn").classList.remove("hidden");let n=new WebSocket(t);Hn=n;let s=!1;n.addEventListener("open",()=>{Hn===n&&(s=!0,Vf=0,P("#conn").classList.add("hidden"))}),n.addEventListener("close",async()=>{if(Hn!==n||(Hn=null,!s&&!await fp())||Qs!==i||!Ce)return;P("#conn").classList.remove("hidden");let r=Math.min(5e3,600*Math.pow(1.6,Vf++));setTimeout(()=>{Qs===i&&Ce&&!Hn&&pp(i)},r)}),n.addEventListener("message",r=>{let a;try{a=JSON.parse(r.data)}catch{return}if(a.now&&(Vl=a.now-Date.now()),a.t==="error"){Rt(a.msg,"err");return}if(a.t==="mg_sync"){Ys?.receiveRemoteSync(a.from,a.payload);return}if(a.t==="emote"&&a.emote){let c=()=>{P("#screenTable")?.classList.contains("hidden")||(dt?.avatars?.triggerEmote(a.playerId,a.emote,{lineIdx:a.lineIdx||0,customBubble:a.customBubble||null,customLine:a.customLine||null}),Sp(a.playerId,a.emote))};a.delayMs>0?setTimeout(c,Math.min(4e3,Number(a.delayMs)||0)):c();return}if(a.t==="roll"&&a.roll){let c=a.roll,h=ie?.players?.[Ce?.id]?.bankroll??null,d=Ni(ie?.players?.[Ce?.id]?.bets);Zs=a.table||ie,Ui=!0,P("#btnRoll").disabled=!0;let u=dt?.avatars?.getShooterHandWorldPos(c.shooter)||null;dt?.avatars?.onRollStart(c.shooter),be.diceThrow(),be.diceRoll();let f=()=>{Ui=!1,Zs&&(ie=Zs,Zs=null);let g=ie?.players?.[Ce?.id],_=g?.bankroll??h??0,m=Ni(g?.bets),p=h!==null?_-h:0,y=h!==null?m-d:0;Fl({suppressAutoDelta:!0});let E=c.results?.[Ce?.id];if(p!==0||y!==0){let b=E?.net>0?"gain":E?.net<0?"loss":p>0?"gain":"neutral",w=y>0?"neutral":E?.net<0?"loss":"neutral";Xl({bankFrom:h??_,bankTo:_,bankDelta:p,wagerFrom:d,wagerTo:m,wagerDelta:y,bankTone:b,wagerTone:w})}if(E&&E.lines?.length){let b=E.lines.map(x=>{if(x.outcome==="win"){let M=x.drinkMult&&x.drinkMult!==1?` [${x.drinkMult}\xD7\u{1F378}]`:"",I=x.stay?`+$${Le(x.win)}${M} (stays up)`:`+$${Le(x.win)}${M} (+$${Le(x.stake)} back)`;return{kind:"win",icon:"\u2713",label:x.label||gn(x.key),right:I}}return x.outcome==="lose"?{kind:"lose",icon:"\u2717",label:x.label||gn(x.key),right:`-$${Le(x.stake)}`}:x.outcome==="push"?{kind:"push",icon:"\u21BA",label:x.label||gn(x.key),right:`+$${Le(x.stake)} back`}:{kind:"move",icon:"\u2192",label:x.label||gn(x.key),right:`$${Le(x.stake)} moved`}});E.drinkBonus&&E.drinkLabel?b.push({kind:E.drinkBonus>0?"win":"lose",icon:"\u{1F378}",label:`${E.drinkLabel}${E.drinkMult?` (${E.drinkMult}\xD7)`:""}`,right:`${Xt(E.drinkBonus)}${E.chaosGain?` \xB7 +${E.chaosGain} Chaos`:""}`}):E.chaosGain&&b.push({kind:"chaos",icon:"\u2728",label:"Buzzed Bonus",right:`+${E.chaosGain} Chaos Pts`});let w=[];if(p!==0||h!==null){let x=p>0?"gain":p<0?"loss":"neutral";w.push(`<span>Chips $${Le(_)}${p?` <b class="${x}">(${Xt(p)})</b>`:""}</span>`)}(y!==0||m>0)&&w.push(`<span>On table $${Le(m)}${y?` <b class="neutral">(${Xt(y)})</b>`:""}</span>`);let T=Number(E.net)||0;Gl({title:`\u{1F3B2} ${c.d1}+${c.d2}=${c.total} \xB7 ${c.event}`,netText:T!==0?`${Xt(T)} net`:"Even",netTone:T>0?"gain":T<0?"loss":"neutral",tone:T>0?"gain":T<0?"loss":"neutral",lines:b,summaryHtml:w.join(" \xB7 "),announce:`Rolled ${c.d1} plus ${c.d2} equals ${c.total}. ${c.event}. Net ${Xt(T)}.`})}else Rt(`\u{1F3B2} ${c.d1} + ${c.d2} = ${c.total} \u2014 ${c.event}`,"");if(a.disaster&&ip(a.disaster),a.waitress&&ie&&(ie.waitress=a.waitress,ap(a.waitress)),c.shooterBuzz>=2&&Rt("\u{1F974} Drunk shooter throw! The dice flew sideways!","chaos"),a.minigame)Hl="closeup",Fl({suppressAutoDelta:!0}),Ys?.applyMinigameState(a.minigame),ra(a.minigame,"closeup");else{if(dt?.avatars?.onRollSettled(c,ie),a.botBailouts?.length){let b=a.botBailouts[0];setTimeout(()=>{!ie||ie.minigame||(be.bailoutTrombone(),dt?.avatars?.onBailout(b.playerId,b.name),Rt(`${b.name} took a $1,000 bailout!`,""))},1400)}ie?.winner||a.winner?Uh(ie):c.pointMade?be.crowdCheer(1.25):c.event?.includes("front line winner")?be.crowdCheer(1):c.sevenOut?be.crowdGroan(1.2):c.event?.startsWith("Craps")?be.crowdGroan(.85):E?.net>0&&be.crowdCheer(E.net>=100?1.1:.7)}};dt?dt.playDiceRoll(c.d1,c.d2,f,u,{shooterBuzz:c.shooterBuzz||0}):f();return}let o=ie?.players?.[Ce?.id]?.bankroll??null,l=Ni(ie?.players?.[Ce?.id]?.bets);if(a.table&&(Ui?Zs=a.table:(ie=a.table,Fl())),a.notice&&Rt(a.notice,"chaos"),a.t==="bailout")if(be.bailoutTrombone(),dt?.avatars?.onBailout(a.playerId,a.name),a.playerId===Ce?.id){let c=ie?.players?.[Ce?.id]?.bankroll??1e3,h=o!==null?Math.max(0,c-o):0;Gl({title:"\u{1F4B0} Bankroll Refilled",netText:h>0?Xt(h):`$${Le(c)}`,netTone:"gain",tone:"gain",lines:[{kind:"win",icon:"\u2713",label:"House Bailout",right:`Refilled to $${Le(c)}`}],summaryHtml:`<span>Chips $${Le(c)}${h>0?` <b class="gain">(${Xt(h)})</b>`:""}</span>`})}else Rt(`${a.name} refilled to $1,000`,"");if(a.t==="disaster"&&a.disaster&&ip(a.disaster,o,l),a.t==="waitress_arrive"&&a.waitress&&ap(a.waitress),a.t==="waitress_leave"&&(Bh=null,jl(null),dt?.syncWaitress(null),a.name&&Rt(`\u{1F378} ${a.name} headed back to the bar!`,"")),a.t==="drink_event"&&q_(a),a.t==="drunk_slip")if(a.playerId===Ce?.id){be.hiccup();let c=[];a.fromKey&&a.toKey&&c.push(`Meant ${gn(a.fromKey)} \u2192 slid to ${gn(a.toKey)}!`),a.sideHiccup&&c.push(`Hiccuped an extra $${a.sideHiccup.amount} onto ${gn(a.sideHiccup.key)}!`),Rt(`\u{1F974} ${a.quip||"Fat-fingered!"} ${c.join(" ")}`,"chaos")}else a.fromKey&&a.toKey&&Rt(`\u{1F974} ${a.name} hiccuped their bet from ${gn(a.fromKey)} \u2192 ${gn(a.toKey)}!`,"");if(a.t==="mg_phase"||a.t==="mg_outro"){let c=a.minigame||ie?.minigame;if(a.t==="mg_outro"&&c?.results?.rankings){let h=c.results.rankings.find(d=>d.id===Ce?.id);h&&(sa={title:c.meta?.title||"Mini-Game",rank:h.rank,payout:Number(h.payout)||0,exploded:!!h.exploded,score:h.score})}c?.phase==="morph"&&c.triggerRoll&&dt?.die1&&dt?.die2&&(dt.die1.userData.setValue(c.triggerRoll.d1||1),dt.die2.userData.setValue(c.triggerRoll.d2||1),Hl="closeup"),Ui||(Ys?.applyMinigameState(c),ra(c,Hl)),a.summary&&Rt(a.summary,"chaos")}if(a.t==="table_reset"||a.t==="table_endless"){Oh=[],Js=null,js=null,$l=null,da(),a.table&&(ie=a.table,Fl({suppressAutoDelta:!0}));return}if(a.t==="mg_end"){if(Ys?.applyMinigameState(null),ra(null),sa){let c=sa;sa=null;let h=ie?.players?.[Ce?.id]?.bankroll??0,d=h-c.payout;Xl({bankFrom:d,bankTo:h,bankDelta:c.payout,wagerFrom:Ni(ie?.players?.[Ce?.id]?.bets),wagerTo:Ni(ie?.players?.[Ce?.id]?.bets),wagerDelta:0});let u=c.payout>0?"gain":c.payout<0?"loss":"neutral";Gl({title:`\u{1F3AE} ${c.title}`,netText:Xt(c.payout),netTone:u,tone:u,lines:[{kind:c.payout>=0?"win":"lose",icon:c.exploded?"\u{1F4A5}":c.rank===1?"\u{1F3C6}":"\u{1F3AE}",label:`Finished #${c.rank} (${c.score} pts)`,right:Xt(c.payout)}],summaryHtml:`<span>Chips $${Le(h)}${c.payout?` <b class="${u}">(${Xt(c.payout)})</b>`:""}</span>`})}(ie?.winner||a.winner)&&Uh(ie)}a.t==="state"&&ie?.minigame&&(Ys?.applyMinigameState(ie.minigame),ra(ie.minigame))})}function ip(i,e=null,t=null){if(!i||i.seq===qf)return;qf=i.seq,Fh=!0,oa=!0,clearTimeout(aa),aa=setTimeout(()=>{aa=null,oa=!1,tr()},3800),tr(),be.disasterSfx(i.kind),F_(i),dt?.disasters.play(i),dt?.avatars?.onDisaster(i);let n=[],s=[];for(let r of i.effects||[])Ce?.id&&(r.playerId===Ce.id||r.toPlayerId===Ce.id)?n.push(r):s.push(r);if(n.length){let r=0,a=0,o=n.map(u=>{let f=u.fromKey?gn(u.fromKey):"",g=u.toKey?gn(u.toKey):"";if(u.type==="bonus")return r+=Number(u.amount)||0,{kind:"win",icon:"\u{1F4B0}",label:"Found on floor",right:Xt(u.amount)};if(u.type==="fry")return a-=Number(u.amount)||0,{kind:"lose",icon:"\u26A1",label:`${f} vaporized`,right:`-$${Le(u.amount)}`};if(u.type==="mutate")return a+=Number(u.delta)||0,{kind:"win",icon:"\u2622",label:`${f} mutated 2\xD7`,right:`+$${Le(u.delta)} (now $${Le(u.amount)})`};if(u.type==="melt")return a+=Number(u.delta)||0,{kind:"lose",icon:"\u{1F9EA}",label:`Acid ate ${f}`,right:Xt(u.delta)};if(u.type==="blast")return a+=Number(u.delta)||0,{kind:"chaos",icon:"\u2604",label:`${f} \u2192 ${g}`,right:`${Xt(u.delta)} ($${Le(u.amount)} left)`};if(u.type==="swap"){let _=u.toPlayerId===Ce.id&&u.playerId!==Ce.id,m=u.playerId===Ce.id&&u.toPlayerId!==Ce.id;return _?(a+=Number(u.amount)||0,{kind:"win",icon:"\u{1F32A}",label:`Blew from ${u.name} \u2192 ${g}`,right:Xt(u.amount)}):m?(a-=Number(u.amount)||0,{kind:"lose",icon:"\u{1F32A}",label:`${f} blew to ${u.toName}`,right:`-$${Le(u.amount)}`}):{kind:"move",icon:"\u{1F32A}",label:`${f} \u2192 ${g}`,right:`$${Le(u.amount)} moved`}}return{kind:"move",icon:"\u2192",label:`${f} \u2192 ${g}`,right:`$${Le(u.amount)} moved`}}),l=r+a,c=ie?.players?.[Ce?.id]?.bankroll??e??0,h=Ni(ie?.players?.[Ce?.id]?.bets),d=[];r!==0&&d.push(`<span>Chips $${Le(c)} <b class="${r>0?"gain":"loss"}">(${Xt(r)})</b></span>`),a!==0&&d.push(`<span>On table $${Le(h)} <b class="${a>0?"gain":"loss"}">(${Xt(a)})</b></span>`),Gl({title:i.title||"DISASTER!",netText:l!==0?Xt(l):"Moved",netTone:l>0?"gain":l<0?"loss":"neutral",tone:"chaos",lines:o,summaryHtml:d.join(" \xB7 ")}),e===null&&(r!==0||a!==0)&&Xl({bankFrom:c-r,bankTo:c,bankDelta:r,wagerFrom:h-a,wagerTo:h,wagerDelta:a,bankTone:r>0?"gain":"loss",wagerTone:a>0?"gain":"loss"})}for(let r of s.slice(0,3))Rt(r.text,r.type==="mutate"||r.type==="bonus"?"win":"chaos")}function Fl(i={}){if(!ie)return;let e=ie.players?.[Ce?.id],t=Math.max(0,Number(e?.buzz)||0),n=$s(t),s=e?.activeDrink?.id==="absinthe"&&!e?.activeDrink?.wateredDown;dt?.syncTable(ie,Ce?.id),dt?.syncWaitress(ie.minigame?null:ie.waitress),dt?.setDrunkState({buzz:t,wobble:e?.blackoutBuff?.kind==="drunken_master"?n.wobble*.35:n.wobble,hallucinate:s,blackoutBuff:e?.blackoutBuff?.kind||null}),dt?.avatars?.syncPlayers(ie,Ce?.id);let r=P("#screenTable");r&&(r.dataset.buzz=String(n.tier),r.dataset.absinthe=s?"1":"0",r.dataset.hangover=e?.blackoutBuff?.kind==="hangover"?"1":"0",r.dataset.drunkMaster=e?.blackoutBuff?.kind==="drunken_master"?"1":"0"),ie.chaosLevel&&(P("#chaosSelect").value=ie.chaosLevel);let a=P("#phasePill");ie.phase==="point"&&ie.point?(a.textContent=Di(`POINT: ${ie.point}`,t),a.style.borderColor="#e0b24c",a.style.color="#f0c969"):(a.textContent=Di("COME OUT",t),a.style.borderColor="#d4a23a",a.style.color="#f0c969");let o=P("#targetPill"),l=Number(ie.winTarget)||0;if(o)if(o.classList.toggle("won",!!ie.winner),o.classList.toggle("endless",!ie.winner&&!l),ie.winner)o.textContent="\u{1F3C6} WON",o.title=`${ie.winner.name} won with $${Le(ie.winner.netWorth)}`;else if(l>0){let A=e?(Number(e.bankroll)||0)+Ni(e.bets):0,H=Math.min(100,Math.round(A/l*100));o.textContent=`\u{1F3AF} $${Le(l)}`,o.title=`Win target: $${Le(l)} \xB7 Your total: $${Le(A)} (${H}%)`}else o.textContent="\u221E ENDLESS",o.title="Endless mode \u2014 no win target";let c=P("#players"),h=ie.order.map(A=>ie.players[A]).filter(A=>A&&(!A.isBot||A.connected)),d=new Map(h.map(A=>[A.id,(Number(A.bankroll)||0)+Ni(A.bets)])),u=h.reduce((A,H)=>Math.max(A,d.get(H.id)||0),0),f=u>1e3&&h.length>1?new Set(h.filter(A=>d.get(A.id)===u).map(A=>A.id)):new Set;c.innerHTML=h.map(A=>{let H=ie.shooter===A.id,X=A.connected?1:.45,W=d.get(A.id)||0,ne=l>0?Math.min(100,Math.round(W/l*100)):0,q=l>0&&ne>=75,Q=f.has(A.id)&&f.size===1,te=l>0?`${A.name}${A.isBot?" (BOT)":""}: $${Le(W)} / $${Le(l)} (${ne}%)`:`${A.name}${A.isBot?" (BOT)":""}: $${Le(W)}`,ve=zl.get(A.id),Ge=ve&&ve.until>Date.now()?`<span class="player-emote-badge" aria-hidden="true">${Ye(ve.emoji)}</span>`:"",K=A.isBot?'<span class="player-bot-tag">BOT</span>':"",le=$s(A.buzz||0),Se=le.tier>0?`<span class="bac-badge" title="${Ye(le.label)} \xB7 BAC ${Ul(A.buzz||0)}%">${le.icon}${Ul(A.buzz||0)}</span>`:"",Ie=["player-chip",H?"shooter":"",A.isBot?"is-bot":"",l>0?"has-target":"",q?"near-win":""].filter(Boolean).join(" "),xe=`opacity:${X}${l>0?`;--win-pct:${ne}%`:""}`;return`<div class="${Ie}" data-player-id="${Ye(A.id)}" title="${Ye(te)}" style="${xe}">
        <span class="player-dot" style="background:${A.color}"></span>
        <b>${Q?"\u{1F451} ":""}${H?"\u{1F3B2} ":""}${Ye(A.name)}</b>${K}
        <span>$${Le(A.bankroll)}</span>${Se}${Ge}
      </div>`}).join("");let g=P("#btnToggleBots");g&&(g.textContent=`\u{1F3AD} Table Bots: ${ie.botsEnabled!==!1?"AUTO":"OFF"}`),P("#historyStrip").innerHTML=(ie.history||[]).slice(0,8).map(A=>`<span class="roll-pip ${A.d1===1&&A.d2===1?"snake":A.total===7?"seven":""}">${A.d1}-${A.d2}</span>`).join(""),ie.minigame&&(Fh=!0);let _=e&&Number(e.bankroll)||0,m=Object.entries(e?.bets||{}).filter(([,A])=>(Number(A)||0)>0),p=m.reduce((A,[,H])=>A+(Number(H)||0),0),y=m.length,E=P("#myWagerInfo"),b=P("#myWagerVal"),w=P("#myWagerCount"),T=P("#myBankVal");E&&E.classList.toggle("empty",p<=0),w&&(w.textContent=String(y),w.classList.toggle("hidden",y<=0));let x=Js!==null?_-Js:0,M=js!==null?p-js:0;!i.suppressAutoDelta&&(x!==0||M!==0)&&!ie.minigame?Xl({bankFrom:Js,bankTo:_,bankDelta:x,wagerFrom:js,wagerTo:p,wagerDelta:M,bankTone:x>0?"gain":"loss",wagerTone:"neutral"}):(T&&(T.textContent=`$${Le(_)}`),b&&(b.textContent=`$${Le(p)}`)),Js=e?_:null,js=e?p:null;let I=!!ie.winner;P("#btnRefill").classList.toggle("hidden",I||!e||e.bankroll>=100);let C=ie.shooter===Ce?.id;P("#btnRoll").disabled=I||!C||!!ie.minigame||Ui;let N=P("#btnRoll span");if(N){let A=I?"GAME OVER":ie.minigame?"PLAYING":C?"ROLL":"Waiting\u2026";N.textContent=I||ie.minigame?A:Di(A,t)}P("#btnSkip").classList.toggle("hidden",I||C||!ie.shooter);let U=P("#myDrinkPill");if(U&&e){let A=t>0||!!e.activeDrink||!!e.blackoutBuff||!!e.waterShield;if(U.classList.toggle("hidden",!A),U.classList.toggle("master",e.blackoutBuff?.kind==="drunken_master"),U.classList.toggle("hangover",e.blackoutBuff?.kind==="hangover"),A){let H=Hf(e,()=>.5),X=e.blackoutBuff?.kind==="drunken_master"?`\u{1F94B} MASTER (${e.blackoutBuff.rollsLeft}r)`:e.blackoutBuff?.kind==="hangover"?`\u2600\uFE0F HANGOVER (${e.blackoutBuff.rollsLeft}r)`:e.activeDrink?`${e.activeDrink.icon||"\u{1F378}"} ${e.activeDrink.rollsLeft}r`:`${n.icon||"\u{1F37A}"} ${n.label}`;P("#myDrinkLabel").textContent=X,P("#myDrinkVal").textContent=H.isWild?"0.5\u20133.5\xD7":`${H.payoutMult}\xD7${e.waterShield?" \u{1F6E1}":""}`}}let k=!!ie.minigame&&!Ui;P("#betDock").classList.toggle("hidden",k),P("#hudChrome").classList.toggle("hidden",k),P("#chipEventRegion")?.classList.toggle("hidden",k),k?(Fi(!1),jl(null)):jl(ie.waitress),D_(e),z_(),tr(),Uh(ie)}function da(){let i=P("#victoryDialog");i?.open&&i.close()}function mp(){let i=P("#victoryTargetSelect"),e=P("#btnVictoryPlayAgain");!i||!e||(e.textContent=i.value==="endless"?"Play Again (Endless)":`Play Again ($${Le(Number(i.value))})`)}function Uh(i){let e=P("#victoryDialog");if(!e)return;let t=i?.winner;if(!t){da();return}if(i.minigame||Ui)return;let n=t.id===Ce?.id;P("#victoryTitle").textContent=n?"YOU WIN THE TABLE!":`${t.name} WINS!`;let s=t.rolls===1?"1 roll":`${Le(t.rolls)} rolls`;P("#victorySub").textContent=`Reached $${Le(t.netWorth)} vs the $${Le(t.target)} target in ${s}.`;let r=Array.isArray(t.standings)&&t.standings.length?t.standings:[{rank:1,id:t.id,name:t.name,color:t.color,netWorth:t.netWorth,bankroll:t.bankroll,onTable:t.onTable,bailouts:t.bailouts}];if(P("#victoryStandings").innerHTML=r.map(a=>{let o=a.rank===1?"outro-row first":"outro-row",l=a.onTable>0?` <span class="outro-score">($${Le(a.bankroll)} + $${Le(a.onTable)})</span>`:"",c=a.bailouts>0?` <span class="outro-score">\xB7 ${a.bailouts} bailout${a.bailouts===1?"":"s"}</span>`:"";return`<div class="${o}">
        <span class="outro-left">
          <span class="outro-rank">${a.rank===1?"\u{1F3C6}":`#${a.rank}`}</span>
          <span class="outro-dot" style="background:${Ye(a.color||"#f0c969")}"></span>
          <span>${Ye(a.name)}${a.id===Ce?.id?" (You)":""}</span>${l}${c}
        </span>
        <span class="outro-payout pos">$${Le(a.netWorth)}</span>
      </div>`}).join(""),$l!==t.wonAt){let a=P("#victoryTargetSelect");if(a){a.querySelector('option[data-custom="1"]')?.remove();let o=Number(t.target);if(o>0&&!P_.includes(o)){let l=document.createElement("option");l.value=String(o),l.textContent=`$${Le(o)}`,l.dataset.custom="1",a.insertBefore(l,a.querySelector('option[value="endless"]'))}a.value=o>0?String(o):"10000",mp()}$l=t.wonAt,be.victoryJingle(),be.crowdCheer(1.4)}e.open||e.showModal()}function ra(i,e="closeup"){let t=P("#mgOverlay");if(clearInterval(Wf),clearInterval($f),!i){xn.actionDown=!1,xn.actionPulse=!1,t.classList.remove("modal-dim"),t.classList.add("hidden"),tr();return}tr(),i.phase!=="playing"&&(xn.actionDown=!1,xn.actionPulse=!1),t.classList.remove("hidden"),t.classList.toggle("modal-dim",i.phase==="intro"||i.phase==="outro");let n=i.phase==="morph",s=n&&e==="closeup",r=n&&e!=="closeup";P("#mgRollCallout").classList.toggle("hidden",!s),P("#mgMorphBanner").classList.toggle("hidden",!r),P("#mgIntroCard").classList.toggle("hidden",i.phase!=="intro"),P("#mgCountdown").classList.toggle("hidden",i.phase!=="countdown"),P("#mgPlayHud").classList.toggle("hidden",i.phase!=="playing"),P("#mgOutroCard").classList.toggle("hidden",i.phase!=="outro");let a=i.triggerRoll||{d1:1,d2:1,headline:i.meta.triggerLabel,tease:"Hold on\u2026"},o=`${Ol(a.d1,!1)}${Ol(a.d2,!1)}`;if(s)P("#mgRollDice").innerHTML=`${Ol(a.d1,!0)}<span class="die-plus">+</span>${Ol(a.d2,!0)}`,P("#mgRollShooter").textContent=a.shooterName?`${a.shooterName} rolled`:"Rolled",P("#mgRollHeadline").textContent=a.headline||i.meta.triggerLabel.toUpperCase(),P("#mgRollTease").textContent=a.tease||"Wait\u2026 what is happening?";else if(r)P("#mgMorphSub").innerHTML=`${o} <span>${Ye((a.headline||i.meta.triggerLabel).toUpperCase())}</span>`,P("#mgMorphTitle").textContent=i.meta.title;else if(i.phase==="intro"){P("#mgIntroTrigger").innerHTML=`${o} <span>${Ye((a.headline||i.meta.triggerLabel).toUpperCase())}</span>`,P("#mgIntroTitle").textContent=i.meta.title,P("#mgIntroPremise").textContent=i.meta.flavor||i.meta.premise;let l=P("#mgIntroGoal");i.meta.objective?(l.innerHTML=`<span class="mg-goal-tag">GOAL</span> <span>${Ye(i.meta.objective)}</span>`,l.classList.remove("hidden")):(l.classList.add("hidden"),l.textContent=""),P("#mgCtrlDesktop").innerHTML=np(Zl[i.type]||Zl.brawl),P("#mgCtrlMobile").innerHTML=np(tp[i.type]||tp.brawl);let c=i.participants.find(f=>f.id===Ce?.id);c&&c.betAmount>0?P("#mgMyFighter").innerHTML=`<div class="mg-fighter-head"><span class="mg-fighter-label">YOUR FIGHTER</span><span class="mg-fighter-pwr">PWR ${Ye(String(c.power))}\xD7</span></div><div class="mg-fighter-main">$${Le(c.betAmount)} Chip \xB7 ${Ye(c.weapon)}</div>`:c?P("#mgMyFighter").innerHTML='<div class="mg-fighter-head"><span class="mg-fighter-label">YOUR FIGHTER</span></div><div class="mg-fighter-main">$0 \xB7 Pocket Lint</div><div class="mg-fighter-tip">Place a bigger bet next round to unlock stronger weapons (up to a Chainsaw!).</div>':P("#mgMyFighter").innerHTML='<div class="mg-fighter-head"><span class="mg-fighter-label">SPECTATING</span></div><div class="mg-fighter-main">Watching this round unfold</div>',P("#mgReadyList").innerHTML=i.participants.map(f=>{let g=!!i.ready?.[f.id];return`<span class="ready-pill ${g?"ready":""}"><span class="ready-ico" aria-hidden="true">${g?"\u2713":"\u25CB"}</span><span>${Ye(f.name)}${f.isBot?" (BOT)":""}</span></span>`}).join("");let h=!!i.ready?.[Ce?.id],d=P("#btnMgReady");d.disabled=h,d.textContent=h?"WAITING FOR OTHERS\u2026":"READY / LET'S GO!";let u=()=>{let f=Math.max(0,Math.ceil((i.phaseEndsAt-(Date.now()+Vl))/1e3));P("#mgIntroTimer").innerHTML=`Auto-start in <strong>${f}s</strong>`};u(),$f=setInterval(u,250)}else if(i.phase==="countdown"){let l=-1,c=()=>{let h=i.phaseEndsAt-(Date.now()+Vl),d=Math.max(0,Math.ceil(h/1e3));d!==l&&(l=d,P("#mgCountdown").textContent=d>0?String(d):"GO!",d>0&&be.countdownBeep(d))};c(),Wf=setInterval(c,120)}else i.phase==="playing"?(P("#btnMgAction").textContent=i.type==="brawl"?"SLASH":i.type==="launch"?"FIRE":i.type==="mitosis"?"SHOVE":"DIVE",P("#btnMgDash").textContent=i.type==="brawl"?"SLAM":"DASH",U_(i.type),sr()):i.phase==="outro"&&i.results&&(P("#mgOutroBadge").textContent=i.meta?.title?`${i.meta.title} \xB7 RESULTS`:"RESULTS",P("#mgOutroTitle").textContent=`${i.results.winnerName} WINS!`,P("#mgOutroList").innerHTML=i.results.rankings.map(l=>`<div class="outro-row ${l.rank===1?"first":""}">
          <span class="outro-left">
            <span class="outro-rank">#${l.rank}</span>
            <span class="outro-dot" style="background:${l.color}" aria-hidden="true"></span>
            <span class="outro-name">${Ye(l.name)}</span>
            <span class="outro-score">${l.score} pts${l.exploded?" \u{1F4A5}":""}</span>
          </span>
          <span class="outro-payout ${l.payout>=0?"pos":"neg"}">${l.payout>=0?"+":""}$${Le(l.payout)}</span>
        </div>`).join(""))}function G_(i){P("#mgHudTimer").textContent=`${i.timeLeft.toFixed(1)}s`,P("#mgHudScores").innerHTML=i.fighters.map(n=>`<div class="score-pill ${n.eliminated?"out":""}" style="border-color:${n.color}">
          ${n.isPotato?"\u{1F4A3} ":""}${Ye(n.name)}: ${n.score}${i.type==="brawl"?` \xB7 ${n.hp}HP`:""}
        </div>`).join("");let e=P("#mgHudSpecial");i.potatoTimer!==null?(e.classList.remove("hidden"),e.textContent=`\u{1F4A3} BOOM IN ${Math.max(0,i.potatoTimer).toFixed(1)}s`):i.launch?(e.classList.remove("hidden"),e.textContent=`SHOT ${i.launch.shot}/${i.launch.maxShots} \xB7 ${i.launch.mult}X`):i.drunkMod?.drunkMaster?(e.classList.remove("hidden"),e.textContent="\u{1F94B} DRUNKEN MASTER BONUS"):i.drunkMod?.buzz>=2?(e.classList.remove("hidden"),e.textContent="\u{1F974} DRUNK BONUS \xB7 HICCUP POWER"):e.classList.add("hidden");let t=P("#mgLaunchMeter");i.launch&&i.launch.subphase==="aim"?(t.classList.remove("hidden"),P("#mgLaunchFill").style.width=`${Math.round(i.launch.meter*100)}%`):t.classList.add("hidden")}function Ye(i){return String(i||"").replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e])}async function kh(){P("#lbModal").classList.remove("hidden"),P("#lbBody").innerHTML='<tr><td colspan="6">Loading\u2026</td></tr>';try{let i=await fetch("/api/leaderboard").then(s=>s.json()),e=i.find(s=>s.name&&Ce?.name&&s.name.toLowerCase()===Ce.name.toLowerCase()),t=e&&((e.chaosPoints||0)>0||(e.minigameWins||0)>0||(e.chipsFried||0)>0),n=Oi||Fh||!!t;for(let s of Jn(".chaos-col"))s.classList.toggle("hidden",!n);P("#lbBody").innerHTML=i.length?i.map((s,r)=>`<tr>
              <td>${r+1}</td>
              <td><b>${Ye(s.name)}</b></td>
              <td style="color:${s.net>=0?"#5bd18b":"#ff6b6b"}">${s.net>=0?"+":""}$${Le(s.net)}</td>
              <td>${(s.tableWins||0)>0?`\u{1F3C6} ${Le(s.tableWins)}`:"0"}</td>
              <td>$${Le(s.bigWin)}</td>
              <td>${Le(s.rollsShot)}</td>
              ${n?`<td>${Le(s.chaosPoints)}</td>
                     <td>${Le(s.minigameWins)}</td>
                     <td>$${Le(s.chipsFried)}</td>`:""}
            </tr>`).join(""):`<tr><td colspan="${n?9:6}">No players yet \u2014 start rolling!</td></tr>`}catch{P("#lbBody").innerHTML='<tr><td colspan="6">Could not load leaderboard.</td></tr>'}}P("#joinForm").addEventListener("submit",async i=>{i.preventDefault(),be.unlock(),P("#joinError").textContent="";let e=P("#joinName").value.trim(),t=P("#joinPin").value.trim(),n=await fetch("/api/join",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({name:e,pin:t})}),s=await n.json();if(!n.ok){P("#joinError").textContent=s.error||"Could not sign in";return}Ce=s,Ql.me=s,ha()});function gp(i){let e=String(i||"").replace(/[$,\s_]/g,"");if(!e||!/^\d+$/.test(e))return{error:`Enter a whole number between $${Le(Ih)} and $${Le(Lh)}.`};let t=Math.floor(Number(e));return!Number.isFinite(t)||t<Ih||t>Lh?{error:`Win target must be between $${Le(Ih)} and $${Le(Lh)}.`}:{value:t}}function nr(i){let e=P("#customTargetInput"),t=P("#customTargetError");t&&(t.textContent=i||""),e&&(i?e.setAttribute("aria-invalid","true"):e.removeAttribute("aria-invalid"))}for(let i of Jn('input[name="winTargetPreset"]'))i.addEventListener("change",()=>{let e=i.value==="custom"&&i.checked;P("#customTargetWrap")?.classList.toggle("hidden",!e),e?(nr(""),P("#customTargetInput")?.focus()):nr("")});P("#customTargetInput")?.addEventListener("input",()=>{nr("")});P("#customTargetInput")?.addEventListener("blur",()=>{let i=P("#customTargetInput");if(P('input[name="winTargetPreset"]:checked')?.value!=="custom"||!i?.value.trim())return;let t=gp(i.value);t.error&&nr(t.error)});P("#newTableForm").addEventListener("submit",async i=>{i.preventDefault(),be.unlock();let e=P('input[name="winTargetPreset"]:checked')?.value||"10000",t=1e4;if(e==="endless")t=null;else if(e==="custom"){let s=gp(P("#customTargetInput")?.value||"");if(s.error){nr(s.error),P("#customTargetInput")?.focus();return}t=s.value}else t=Number(e)||1e4;let n=P("#btnNewTable");n&&(n.disabled=!0);try{let s=await fetch("/api/table",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({winTarget:t})}),r=await s.json().catch(()=>({}));if(!s.ok||!r.code){Rt(r.error||"Could not start table","err"),e==="custom"&&nr(r.error||"Invalid win target");return}ua(`/t/${r.code}`)}catch{Rt("Could not start table","err")}finally{n&&(n.disabled=!1)}});P("#victoryDialog")?.addEventListener("cancel",i=>{ie?.winner&&i.preventDefault()});P("#victoryTargetSelect")?.addEventListener("change",mp);P("#btnVictoryPlayAgain")?.addEventListener("click",()=>{be.unlock();let i=P("#victoryTargetSelect")?.value||"10000",e=i==="endless"?null:Number(i);Pt({t:"table_reset",winTarget:e})});P("#btnVictoryEndless")?.addEventListener("click",()=>{be.unlock(),Pt({t:"table_continue_endless"})});P("#btnVictoryLobby")?.addEventListener("click",()=>{da(),ua("/")});P("#codeForm").addEventListener("submit",i=>{i.preventDefault(),be.unlock();let e=P("#codeInput").value.trim().toUpperCase().replace(/[^A-Z0-9]/g,"");e.length===4&&ua(`/t/${e}`)});P("#btnSignOut").addEventListener("click",()=>{Ce=null,Ql.me=null,ua("/")});P("#btnShare").addEventListener("click",async()=>{let i=Qs?`${location.origin}/t/${Qs}`:location.origin;try{await navigator.clipboard.writeText(i),Rt("Invite link copied!","win")}catch{Rt(`Share code: ${Qs}`,"win")}});P("#btnLeaderboard").addEventListener("click",kh);P("#btnLbJoin").addEventListener("click",kh);P("#btnLbLobby").addEventListener("click",kh);P("#btnCloseLb").addEventListener("click",()=>P("#lbModal").classList.add("hidden"));P("#lbModal").addEventListener("click",i=>{i.target===P("#lbModal")&&P("#lbModal").classList.add("hidden")});P("#btnMute").addEventListener("click",i=>{i.stopPropagation(),be.unlock();let e=P("#audioMixer")?.classList.contains("hidden");Fi(e)});P("#btnCloseMixer")?.addEventListener("click",()=>Fi(!1));P("#btnMixerMuteAll")?.addEventListener("click",()=>{be.unlock(),be.toggleMute(),ca()});for(let[i,e]of[["music","#volMusic"],["ambience","#volAmbience"],["sfx","#volSfx"]])P(e)?.addEventListener("input",t=>{be.unlock();let n=Math.max(0,Math.min(100,Number(t.target.value)||0))/100;n>0&&(ql[i]=n),be.setChannelVolume(i,n)});for(let i of Jn("[data-mute-channel]"))i.addEventListener("click",()=>{be.unlock();let e=i.dataset.muteChannel,t=be.getSettings()[e]??0;t>0?(ql[e]=t,be.setChannelVolume(e,0)):be.setChannelVolume(e,ql[e]||(e==="music"?.2:.5))});document.addEventListener("click",i=>{let e=P("#audioMixer");!e||e.classList.contains("hidden")||e.contains(i.target)||P("#btnMute")?.contains(i.target)||Fi(!1)});var xp=()=>{(be.tableActive||!P("#screenTable")?.classList.contains("hidden"))&&be.unlock()};window.addEventListener("pointerdown",xp,{passive:!0});window.addEventListener("keydown",xp,{passive:!0});ca();P("#btnCam").addEventListener("click",()=>{let i=dt?.cycleCameraPreset();Rt(`Camera: ${i}`,"")});P("#chaosSelect").addEventListener("change",i=>{Pt({t:"chaos_level",level:i.target.value})});P("#btnForceChaos").addEventListener("click",()=>{let i=P("#chaosDrawer").classList.contains("hidden");P("#chaosDrawer").classList.toggle("hidden"),i&&Fi(!1)});P("#btnCloseChaos").addEventListener("click",()=>P("#chaosDrawer").classList.add("hidden"));for(let i of Jn("[data-force]"))i.addEventListener("click",()=>{be.unlock();let e=i.dataset.force;Pt(e==="roll"?{t:"force_chaos",mode:"roll",d1:Number(i.dataset.d1),d2:Number(i.dataset.d2)}:{t:"force_chaos",mode:e,target:i.dataset.target}),P("#chaosDrawer").classList.add("hidden")});P("#btnQuickBets").addEventListener("click",()=>{let i=P("#quickBetSheet").classList.contains("hidden");P("#quickBetSheet").classList.toggle("hidden"),i&&nc(!1)});P("#btnEmote")?.addEventListener("click",()=>{let i=P("#emoteBar")?.classList.contains("hidden");nc(!!i),i&&P("#quickBetSheet")?.classList.add("hidden")});P("#btnToggleBots")?.addEventListener("click",()=>{be.unlock(),Pt({t:"toggle_bots"})});P("#btnBotEmote")?.addEventListener("click",()=>{be.unlock(),Pt({t:"bot_emote"})});P("#btnRemoveMode").addEventListener("click",()=>{Bi=!Bi,P("#btnRemoveMode").classList.toggle("remove-active",Bi),P("#hoverLabel").textContent=Bi?"Remove mode \u2014 tap a bet to pull it back":"Tap any zone on the table to bet"});P("#btnUndo").addEventListener("click",()=>{let i=Oh.pop();i&&Pt({t:"remove",key:i})});P("#btnClear").addEventListener("click",()=>Pt({t:"clear"}));P("#btnRefill").addEventListener("click",()=>Pt({t:"refill"}));P("#btnSkip").addEventListener("click",()=>Pt({t:"skip"}));P("#btnRoll").addEventListener("click",()=>{be.unlock(),Pt({t:"roll"})});P("#btnMgReady").addEventListener("click",()=>{be.unlock(),Pt({t:"mg_ready"}),P("#btnMgReady").disabled=!0,P("#btnMgReady").textContent="READY!"});P("#btnMgSkipOutro").addEventListener("click",()=>Pt({t:"mg_skip_outro"}));var kl=0,sp=null;P("#phasePill").addEventListener("click",()=>{if(kl++,clearTimeout(sp),kl>=5){kl=0,up();return}sp=setTimeout(()=>kl=0,1800)});window.addEventListener("keydown",i=>{if(i.key==="Escape"){P("#lbModal").classList.add("hidden"),P("#chaosDrawer").classList.add("hidden"),wp(),Fi(!1),nc(!1),tc();return}if(i.ctrlKey&&i.shiftKey&&i.code==="KeyC"){i.preventDefault(),up();return}let e=i.target?.tagName,t=e==="INPUT"||e==="TEXTAREA"||e==="SELECT";if(!t&&i.code==="KeyM"&&!i.ctrlKey&&!i.metaKey&&!i.altKey){be.unlock(),be.toggleMute(),ca();return}if(!t&&!i.ctrlKey&&!i.metaKey&&!i.altKey&&!ie?.minigame&&!P("#victoryDialog")?.open&&!P("#screenTable")?.classList.contains("hidden")&&/^[1-6]$/.test(i.key)){let n=Al[Number(i.key)-1];if(n){i.preventDefault(),Ep(n.id);return}}!t&&["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(i.code)&&ie?.minigame&&i.preventDefault(),!t&&B_.has(i.code)&&(P("#mgOverlay")?.classList.remove("touch-active"),P("#mgPlayHud")?.classList.remove("touch-active"),P(".mg-touch-controls")?.classList.remove("force-show")),mt.add(i.code),sr()});window.addEventListener("touchstart",()=>{P("#mgOverlay")?.classList.add("touch-active"),P("#mgPlayHud")?.classList.add("touch-active")},{passive:!0});window.addEventListener("keyup",i=>{mt.delete(i.code),sr()});P("#stage3d").addEventListener("pointerdown",i=>{i.pointerType==="touch"||i.button!==0||!ie?.minigame||ie.minigame.phase!=="playing"||(be.unlock(),xn.actionDown=!0,xn.actionPulse=!0,P("#mgOverlay")?.classList.remove("touch-active"),P("#mgPlayHud")?.classList.remove("touch-active"),P(".mg-touch-controls")?.classList.remove("force-show"),sr())});var yp=()=>{xn.actionDown&&(xn.actionDown=!1,sr())};window.addEventListener("pointerup",yp);window.addEventListener("pointercancel",yp);window.addEventListener("blur",dp);document.addEventListener("visibilitychange",()=>{document.hidden&&dp(),be.setTabHidden(document.hidden)});var ir=P("#joyBase"),_p=P("#joyKnob"),Hh=!1;function Mp(i,e){let t=ir.getBoundingClientRect(),n=t.left+t.width/2,s=t.top+t.height/2,r=t.width/2-18,a=i-n,o=e-s,l=Math.hypot(a,o);l>r&&(a=a/l*r,o=o/l*r),_p.style.transform=`translate(${a}px, ${o}px)`,wn.x=a/r,wn.z=o/r}ir.addEventListener("pointerdown",i=>{Hh=!0,ir.setPointerCapture(i.pointerId),Mp(i.clientX,i.clientY)});ir.addEventListener("pointermove",i=>{Hh&&Mp(i.clientX,i.clientY)});var vp=()=>{Hh=!1,wn.x=0,wn.z=0,_p.style.transform="translate(0, 0)"};ir.addEventListener("pointerup",vp);ir.addEventListener("pointercancel",vp);var bp=(i,e)=>{let t=P(i);t.addEventListener("pointerdown",s=>{s.preventDefault(),be.unlock(),wn[e]=!0});let n=()=>wn[e]=!1;t.addEventListener("pointerup",n),t.addEventListener("pointercancel",n),t.addEventListener("pointerleave",n)};bp("#btnMgAction","action");bp("#btnMgDash","dash");var qs=P("#chipEventCard");if(qs){let i=()=>{er=!0,clearTimeout(la)},e=()=>{er=!1,op()};qs.addEventListener("mouseenter",i),qs.addEventListener("focusin",i),qs.addEventListener("mouseleave",e),qs.addEventListener("focusout",t=>{qs.contains(t.relatedTarget)||e()})}function V_(){let i=P("#emoteBar");if(i){i.innerHTML=Al.map(e=>`<button type="button" class="emote-btn" data-emote="${Ye(e.id)}" style="--emote-color:${Ye(e.color)}" title="${Ye(e.label)} (${Ye(e.hotkey)})"><span class="emote-emoji" aria-hidden="true">${Ye(e.emoji)}</span><span>${Ye(e.label)}</span><kbd class="emote-key">${Ye(e.hotkey)}</kbd></button>`).join("");for(let e of i.querySelectorAll("[data-emote]"))e.addEventListener("click",()=>Ep(e.dataset.emote))}}function nc(i){let e=P("#emoteBar"),t=P("#btnEmote");!e||!t||(e.classList.toggle("hidden",!i),t.classList.toggle("active",i),t.setAttribute("aria-expanded",i?"true":"false"))}function rp(i){for(let e of Jn("#emoteBar .emote-btn"))e.classList.toggle("on-cooldown",i),e.disabled=i}function W_(i){let e=P("#selfEmoteBubble");!e||!i||(e.textContent=`${i.emoji} YOU: ${i.bubble}`,e.style.setProperty("--self-emote-color",i.color||"#ffd166"),e.classList.remove("hidden"),e.style.animation="none",e.offsetWidth,e.style.animation="",clearTimeout(Kf),Kf=setTimeout(()=>e.classList.add("hidden"),2250))}function Sp(i,e){let t=Vs[e];if(!t||!i)return;zl.set(i,{emoji:t.emoji,until:Date.now()+2600});let n=document.querySelector(`.player-chip[data-player-id="${CSS.escape(String(i))}"]`);if(!n)return;n.classList.remove("emote-pulse"),n.offsetWidth,n.classList.add("emote-pulse");let s=n.querySelector(".player-emote-badge");s||(s=document.createElement("span"),s.className="player-emote-badge",s.setAttribute("aria-hidden","true"),n.appendChild(s)),s.textContent=t.emoji,setTimeout(()=>{let r=zl.get(i);r&&r.until<=Date.now()&&(zl.delete(i),s.remove())},2650)}function Ep(i){let e=Vs[i];if(!e||!ie||ie.minigame||P("#screenTable")?.classList.contains("hidden"))return;let t=Date.now();if(t-Yf<1500)return;Yf=t,be.unlock();let n=Math.floor(Math.random()*16);Pt({t:"emote",emote:i,lineIdx:n}),be.playEmoteSfx(i);let s=Cl(Ce?.id||"local",Ce?.name||"You");be.speakLine(Rl(i,n),{pitch:s.voicePitch,rate:s.voiceRate,priority:!0}),W_(e),Sp(Ce?.id,i),i==="rage"&&dt?.addScreenShake(.16),rp(!0),clearTimeout(Zf),Zf=setTimeout(()=>rp(!1),1500)}function $_(){let i=ie?.players?.[Ce?.id];if(!i)return{buzz:0,wobble:0,minigameSpeedMult:1,drunkMaster:!1};let e=Math.max(0,Number(i.buzz)||0),t=$s(e);return{buzz:e,wobble:t.wobble,minigameSpeedMult:zf(i),drunkMaster:i.blackoutBuff?.kind==="drunken_master"}}function Tp(){!ie?.waitress?.active||ie.minigame||(ec=null,P("#drinkMenuCard")?.classList.remove("hidden"),zh(ie.waitress))}function wp(){ie?.waitress?.id&&(ec=ie.waitress.id),P("#drinkMenuCard")?.classList.add("hidden")}function ap(i){!i||!i.active||i.id===Bh||(Bh=i.id,ec=null,be.waitressBell(),Rt(`\u{1F378} ${i.name} arrived: "${i.greeting}"`,"chaos"),jl(i),dt?.syncWaitress(i))}function jl(i){let e=P("#waitressBanner"),t=P("#drinkMenuCard");if(clearInterval(Ph),Ph=null,!i||!i.active){e?.classList.add("hidden"),t?.classList.add("hidden");return}e?.classList.remove("hidden"),P("#waitressBannerName")&&(P("#waitressBannerName").textContent=`${i.name} is here!`),P("#drinkMenuTitle")&&(P("#drinkMenuTitle").textContent=`\u{1F378} ${i.name.toUpperCase()}'S TRAY`);let n=()=>{let r=`${Math.max(0,Math.ceil((i.leavesAt-(Date.now()+Vl))/1e3))}s`;P("#waitressBannerTimer")&&(P("#waitressBannerTimer").textContent=r),P("#drinkTimerChip")&&(P("#drinkTimerChip").textContent=r)};n(),Ph=setInterval(n,500),ec!==i.id&&!ie?.minigame&&t?.classList.remove("hidden"),zh(i)}function zh(i){if(!i||!ie)return;let e=ie.players?.[Ce?.id],t=e&&Number(e.bankroll)||0,n=Math.max(0,Number(e?.buzz)||0),s=$s(n),r=!!i.ordered?.[Ce?.id],a=!!i.socialUsed?.[Ce?.id];P("#drinkGreeting")&&(P("#drinkGreeting").textContent=`"${i.greeting}"`),P("#drinkBacLabel")&&(P("#drinkBacLabel").textContent=`BAC ${Ul(n)}% \xB7 ${s.icon?`${s.icon} `:""}${s.label} (${n}/${Uf})`),P("#stiffWarn")?.classList.toggle("hidden",!(e&&e.stiffStreak>=1));for(let u of Jn(".tip-btn")){let f=Number(u.dataset.tip)||0;u.classList.toggle("active",f===Ks),u.disabled=f>t}Ks>t&&(Ks=0);let o=P("#drinkGrid");if(o){o.innerHTML=Bf.map(u=>{let f=Bl[u],g=f.buzz>0?`+${f.buzz} buzz`:`${f.buzz} buzz`,_=r||Ks>t;return`<button type="button" class="drink-item" data-drink-id="${f.id}" style="--drink-col:${f.color}" ${_?"disabled":""}>
        <div class="drink-item-top">
          <span class="drink-ico" aria-hidden="true">${f.icon}</span>
          <span class="drink-buzz-tag">${g}</span>
        </div>
        <span class="drink-name">${Ye(f.name)}</span>
        <span class="drink-desc">${Ye(f.desc)}</span>
      </button>`}).join("");for(let u of o.querySelectorAll(".drink-item"))u.addEventListener("click",()=>{be.unlock();let f=u.dataset.drinkId;Pt({t:"drink_order",drinkId:f,tip:Ks})})}P("#drinkOrderedNote")?.classList.toggle("hidden",!r);let l=P("#btnBuyRound");l&&(l.disabled=a||t<Ff);let c=(ie.order||[]).map(u=>ie.players?.[u]).filter(u=>u&&u.connected&&u.id!==Ce?.id),h=P("#shotTargetSelect"),d=P("#btnSendShot");if(h){let u=h.value;h.innerHTML=c.length?c.map(f=>`<option value="${Ye(f.id)}">${Ye(f.name)}${ie.shooter===f.id?" (Shooter)":""}</option>`).join(""):'<option value="">No rivals seated</option>',u&&c.some(f=>f.id===u)&&(h.value=u)}d&&(d.disabled=a||!c.length||t<Of)}function X_(i){let e=P("#blackoutOverlay");if(!e||!i)return;be.blackoutThud(),P("#blackoutHeadline")&&(P("#blackoutHeadline").textContent=i.headline||"BLACKOUT!"),P("#blackoutSub")&&(P("#blackoutSub").textContent=i.subtext||"");let t=P("#blackoutSleepBet");t&&(i.sleepBet?(t.textContent=`Sleep-placed mystery bet: $${Le(i.sleepBet.amount)} on ${gn(i.sleepBet.key)}!`,t.classList.remove("hidden")):t.classList.add("hidden")),e.classList.remove("hidden"),clearTimeout(Nh),Nh=setTimeout(()=>e.classList.add("hidden"),3200)}function q_(i){let e=i.event;e&&(e.kind==="round"?(be.cheersClink(),Rt(e.summary,"win")):e.kind==="shot"?(be.drinkPour(!1),Rt(e.summary,"chaos")):e.kind==="order"&&(be.drinkPour(e.drinkId==="water"),e.playerId===Ce?.id?Rt(`${e.icon} ${e.drinkId==="water"?"Hydrated! -2 buzz & spill shield active.":`${e.drinkName} poured! Next rolls boosted!`}`,e.drinkId==="water"?"win":"chaos"):Rt(e.summary,""))),i.punishment&&(be.splashSpill(),Rt(i.punishment.message,"err"));let t=Array.isArray(i.blackouts)&&i.blackouts.length?i.blackouts:i.blackout?[i.blackout]:[];for(let n of t)n.playerId===Ce?.id?X_(n):Rt(`\u{1F635} ${n.name} BLACKED OUT \u2192 ${n.headline}!`,"chaos")}P("#waitressBanner")?.addEventListener("click",()=>{be.unlock(),Tp()});P("#btnCloseDrinkMenu")?.addEventListener("click",()=>wp());for(let i of Jn(".tip-btn"))i.addEventListener("click",()=>{Ks=Number(i.dataset.tip)||0,ie?.waitress&&zh(ie.waitress)});P("#btnBuyRound")?.addEventListener("click",()=>{be.unlock(),Pt({t:"drink_social",action:"round"})});P("#btnSendShot")?.addEventListener("click",()=>{be.unlock();let i=P("#shotTargetSelect")?.value;i&&Pt({t:"drink_social",action:"shot",targetId:i})});P("#blackoutOverlay")?.addEventListener("click",()=>{clearTimeout(Nh),P("#blackoutOverlay")?.classList.add("hidden")});H_();V_();hp();ha();Ce?.token&&fp();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
