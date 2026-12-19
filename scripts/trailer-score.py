"""Render the original instrumental 'By the Stepping Stone' for the trailer only.

Usage: python3 scripts/trailer-score.py path/to/score.wav
All voices and percussion are synthesized here. No samples or MIDI files.
"""
import sys

import numpy as np
from scipy import signal
from scipy.io import wavfile

RATE = 48000
BEAT = .8
rng = np.random.default_rng(14019)
BARS = 16
n = round(RATE * BARS * 4 * BEAT)
mix = np.zeros((n, 2))
room = np.zeros_like(mix)


def put(start, wave, gain, pan=0, send=.18):
    i = max(0, round(start * RATE))
    a = wave[:max(0, n-i)] * gain
    stereo = a[:, None] * np.sqrt([.5-.5*pan, .5+.5*pan])
    mix[i:i+len(a)] += stereo
    room[i:i+len(a)] += stereo * send


def note(at, midi, beats, amp, kind="keys", pan=0):
    gate = beats * BEAT
    t = np.arange(round(RATE * (gate + 1.6))) / RATE
    f = 440 * 2 ** ((midi-69)/12)
    tau = 2*np.pi
    w = tau*f*t
    # Slight pitch drift and a rapidly damped tine after the hammer strike.
    p = w + .018*np.sin(tau*3.1*t + at)
    attack, decay, release, send = .012, 1.24, .24, .26
    if kind == "keys":
        wave = np.sin(p+.68*np.exp(-6*t)*np.sin(2.003*w))
        wave += .16*np.sin(2.002*w)*np.exp(-1.6*t) + .21*np.sin(.998*w)
        wave += .08*np.sin(5.027*w)*np.exp(-11*t)
    elif kind == "chime":
        attack, decay, release, send = .008, .62, .32, .43
        wave = np.sin(p) + .15*np.sin(2.01*w)*np.exp(-2*t) + .22*np.sin(3.92*w)*np.exp(-9*t)
    elif kind == "reed":
        attack, decay, release, send = .043, 1.7, .19, .45
        vibrato = .13*np.sin(5.2*tau*t)*np.minimum(1,t*3.1)
        wave = np.sin(p+vibrato) + .083*np.sin(3*p+vibrato) + .09*np.sin(2*p)
        wave *= 1 + .024*np.sin(4.6*tau*t)
    elif kind == "bass":
        attack, decay, release, send = .024, 1.42, .11, .03
        wave = np.sin(w) + .26*np.sin(2*w) + .12*np.sin(3*w)*np.exp(-3*t)
    env = (1-np.exp(-t/attack)) * np.exp(-t/decay-np.maximum(0,t-gate)/release)
    put(.025 + at * BEAT, wave * env, amp, pan, send)


# Bass note, upper voicing, passing note. Leave space between the answers.
chords = [
    (43,[54,57,59,62],38),
    # A quiet four-bar introduction. A short answer in the upper voice
    # follows Skitty across the path, then settles into the lullaby.
    (42,[52,57,61,64],37), (35,[50,54,57,61],42),
    (40,[50,54,55,59],47), (43,[50,54,57,59],38),
    (45,[52,57,59,61],40), (42,[52,57,61,64],37),
    (35,[50,54,57,61],42), (40,[50,54,55,59],47), (33,[49,55,59,66],40),
    (38,[49,52,54,57],45), (43,[50,54,57,59],45), (35,[50,54,57,61],42),
    (40,[50,54,55,59],47), (33,[49,55,59,66],40), (38,[50,54,57,59,64],38)
]
assert len(chords) == BARS
for bar,(root,voicing,step) in enumerate(chords):
    base = bar*4
    final = bar == BARS-1
    note(base,root,2.38,.165,"bass")
    if not final:
        note(base+2.6,step,1.15,.095,"bass")
    for j,key in enumerate(voicing):
        note(base+.046*j,key,3.2 if final else 1.7,.085,pan=(j-1.6)*.23)
    if not final:
        for j,k in enumerate([1,3,2]):
            note(base+[1.56,2,2.57][j],voicing[k]+(12 if j==2 else 0),.81,.062,pan=.22-j*.26)

phrases = [
    [(0.48,74,.86),(1.54,78,.39),(2,81,.98),(3.23,78,.41)],
    [(.12,76,1.42),(1.94,73,.53),(2.62,69,1.1)],
    [(.32,71,.73),(1.56,74,.37),(2.14,78,.81),(3.30,81,.38)],
    [(.09,79,.82),(1.24,78,.39),(1.85,76,1.2),(3.38,74,.38)],
    [(.20,71,1.23),(1.96,69,.65),(2.86,74,.88)],
    [(.03,76,1.4),(1.76,73,.49),(2.52,71,.52),(3.2,69,.65)],
    [(.07,73,.95),(1.1,76,.45),(1.68,78,1.18),(3.22,73,.46)],
    [(.22,71,1.04),(1.57,74,.43),(2.10,78,.77),(3.02,81,.6)],
    [(.05,79,.62),(.83,78,.45),(1.5,76,1.09),(3.02,71,.68)],
    [(.15,73,.86),(1.18,76,.4),(1.75,78,.65),(2.79,81,.99)],
    [(.09,85,.74),(.99,83,.56),(1.73,81,1.08),(3.20,78,.56)],
    [(.11,79,.72),(1.08,78,.38),(1.63,74,1.05),(3.12,76,.67)],
    [(.05,78,1.04),(1.58,74,.48),(2.14,73,.56),(3.02,71,.76)],
    [(.19,71,.73),(1.16,74,.54),(1.97,76,.6),(2.63,79,1.07)],
    [(.08,78,.86),(1.32,76,.72),(2.55,73,.46),(3.12,69,.65)],
    [(.08,74,2.7),(1.64,69,.67),(2.54,74,.6)]
]
assert len(phrases) == BARS
for bar,phrase in enumerate(phrases):
    for j,(offset,midi,length) in enumerate(phrase):
        at = 4*bar + offset
        bell = bar in (0,2,4,7,8,11,14) or (bar==BARS-1 and j)
        note(at,midi,length,.094 if bell else .076,"chime" if bell else "reed",-.12 if bell else .10)
        if j==0 or length >= .95:
            note(at+.55,midi,.45,.023,"chime",.42)
    if bar in (9,10,11,14):
        # Two high drops answer the friends, the puddle and the lake lights.
        for j,key in enumerate(([83,86] if bar==10 else [81,78])):
            note(4*bar+.42+j*.31,key,.18,.033,"chime",-.38+.67*j)


def brush(beat, freq, gain, decay, pan):
    t = np.arange(int(.29*RATE))/RATE
    air = signal.sosfilt(signal.butter(2, freq, fs=RATE, btype="bandpass", output="sos"), rng.normal(size=t.size))
    put(beat*BEAT + rng.uniform(.002,.016), air*np.exp(-t/decay)*np.minimum(1,t*180),gain,pan,.09)


for bar in range(5,BARS-1):
    base = bar*4
    t = np.arange(int(.38*RATE))/RATE
    kick = np.sin(2*np.pi*(57*t + 1.8*(1-np.exp(-t*26)))) * np.exp(-13*t) * np.minimum(1,t*180)
    for pos in [0,2.55 if bar%2 else 2]:
        put((base+pos)*BEAT,kick,.125 if pos==0 else .094,0,.03)
    for pos in [1.035,3.025]:
        brush(base+pos,[700,4100],.073,.052,-.08)
        put((base+pos)*BEAT,np.sin(2*np.pi*187*t)*np.exp(-32*t),.031,.02)
    for pos in range(8):
        brush(base + pos//2 + .554*(pos%2),[5700,10300],rng.uniform(.013,.026),.019,.31)

# A short stereo room with unequal early reflections and a soft, filtered tail.
for ch in range(2):
    t = np.arange(round(RATE*1.55))/RATE
    tail = rng.normal(size=t.size) * np.exp(-4.2*t) * np.minimum(1,15*t)
    tail = signal.sosfilt(signal.butter(2,4300,fs=RATE,output="sos"),tail)
    tail *= .74/np.linalg.norm(tail)
    for delay,amp in [(.044,.27),(.089,.21),(.28,.17)]:
        tail[round((delay+.007*ch)*RATE)] += amp
    mix[:,ch] += signal.fftconvolve(room[:,ch],tail)[:n]
mix = signal.sosfilt(signal.butter(2,36,btype="highpass",fs=RATE,output="sos"),mix,axis=0)
mix *= np.clip(np.minimum(np.arange(n)/(RATE*.09),np.arange(n)[::-1]/(RATE*1.44)),0,1)[:,None]
mix = np.tanh(mix*2.52)
wavfile.write(sys.argv[1],RATE,np.round(mix * (27700/np.max(np.abs(mix)))).astype(np.int16))
